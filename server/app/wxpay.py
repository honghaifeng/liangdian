"""微信支付 API v3（JSAPI / 小程序支付）封装。"""
import base64
import json
import os
import time
import uuid
from pathlib import Path

import httpx
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import padding
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography import x509

API_BASE = "https://api.mch.weixin.qq.com"
MCHID = os.getenv("WXPAY_MCHID", "")
SERIAL_NO = os.getenv("WXPAY_SERIAL_NO", "")
APIV3_KEY = os.getenv("WXPAY_APIV3_KEY", "")
PRIVATE_KEY_PATH = os.getenv("WXPAY_PRIVATE_KEY_PATH", "")
PUBLIC_KEY_PATH = os.getenv("WXPAY_PUBLIC_KEY_PATH", "")
PUBLIC_KEY_ID = os.getenv("WXPAY_PUBLIC_KEY_ID", "")
CERT_DIR = Path(os.getenv("WXPAY_CERT_DIR", "/opt/liangdian-api/certs"))
NOTIFY_URL = os.getenv("WXPAY_NOTIFY_URL", "https://ld.fronted.love/api/pay/notify")
APPID = os.getenv("WX_APPID", "")
# 公众号（服务号）AppID：用于网页版 /r/{id} 的 JSAPI 支付；openid 必须在同一 AppID 下获取
MP_APPID = os.getenv("MP_APPID", "")
MP_SECRET = os.getenv("MP_SECRET", "")


def enabled() -> bool:
    return bool(MCHID and SERIAL_NO and APIV3_KEY and PRIVATE_KEY_PATH and Path(PRIVATE_KEY_PATH).exists())


def mp_enabled() -> bool:
    """公众号 JSAPI 可用：商户号已配置 + 公众号 AppID/Secret 已配置。"""
    return bool(enabled() and MP_APPID and MP_SECRET)


def _private_key():
    return serialization.load_pem_private_key(Path(PRIVATE_KEY_PATH).read_bytes(), password=None)


def _sign(message: str) -> str:
    signature = _private_key().sign(
        message.encode("utf-8"), padding.PKCS1v15(), hashes.SHA256()
    )
    return base64.b64encode(signature).decode()


def _authorization(method: str, url_path: str, body: str) -> str:
    timestamp = str(int(time.time()))
    nonce = uuid.uuid4().hex
    message = f"{method}\n{url_path}\n{timestamp}\n{nonce}\n{body}\n"
    signature = _sign(message)
    return (
        f'WECHATPAY2-SHA256-RSA2048 mchid="{MCHID}",nonce_str="{nonce}",'
        f'signature="{signature}",timestamp="{timestamp}",serial_no="{SERIAL_NO}"'
    )


async def _request(method: str, url_path: str, payload: dict | None = None) -> dict:
    body = "" if payload is None else json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
    headers = {
        "Authorization": _authorization(method, url_path, body),
        "Accept": "application/json",
        "Content-Type": "application/json",
    }
    async with httpx.AsyncClient(timeout=10) as client:
        resp = await client.request(method, API_BASE + url_path, content=body.encode("utf-8"), headers=headers)
    if resp.status_code >= 400:
        raise RuntimeError(f"微信支付请求失败：{resp.status_code} {resp.text}")
    return resp.json() if resp.content else {}


async def create_jsapi(
    openid: str, out_trade_no: str, amount_fen: int, description: str, appid: str | None = None
) -> str:
    data = await _request(
        "POST",
        "/v3/pay/transactions/jsapi",
        {
            "appid": appid or APPID,
            "mchid": MCHID,
            "description": description[:40],
            "out_trade_no": out_trade_no,
            "notify_url": NOTIFY_URL,
            "amount": {"total": amount_fen, "currency": "CNY"},
            "payer": {"openid": openid},
        },
    )
    prepay_id = data.get("prepay_id")
    if not prepay_id:
        raise RuntimeError("微信支付未返回 prepay_id")
    return prepay_id


def build_pay_params(prepay_id: str, appid: str | None = None) -> dict:
    timestamp = str(int(time.time()))
    nonce = uuid.uuid4().hex
    package = f"prepay_id={prepay_id}"
    message = f"{appid or APPID}\n{timestamp}\n{nonce}\n{package}\n"
    return {
        "timeStamp": timestamp,
        "nonceStr": nonce,
        "package": package,
        "signType": "RSA",
        "paySign": _sign(message),
    }


async def query(out_trade_no: str) -> dict:
    return await _request(
        "GET", f"/v3/pay/transactions/out-trade-no/{out_trade_no}?mchid={MCHID}"
    )


async def refund(out_trade_no: str, refund_fen: int, total_fen: int, reason: str) -> dict:
    return await _request(
        "POST",
        "/v3/refund/domestic/refunds",
        {
            "out_trade_no": out_trade_no,
            "out_refund_no": f"RF{out_trade_no}",
            "reason": reason[:80],
            "notify_url": NOTIFY_URL.replace("/pay/notify", "/pay/refund-notify"),
            "amount": {"refund": refund_fen, "total": total_fen, "currency": "CNY"},
        },
    )


def _load_verifier(serial: str):
    if PUBLIC_KEY_PATH and Path(PUBLIC_KEY_PATH).exists():
        if not PUBLIC_KEY_ID or PUBLIC_KEY_ID == serial:
            return serialization.load_pem_public_key(Path(PUBLIC_KEY_PATH).read_bytes())
    if CERT_DIR.exists():
        for path in CERT_DIR.glob("*.pem"):
            try:
                cert = x509.load_pem_x509_certificate(path.read_bytes())
            except ValueError:
                continue
            if f"{cert.serial_number:X}".upper() == serial.upper():
                return cert.public_key()
    raise RuntimeError(f"找不到序列号 {serial} 对应的微信支付验签公钥")


def verify_notify(headers: dict, body: str) -> None:
    timestamp = headers.get("wechatpay-timestamp", "")
    nonce = headers.get("wechatpay-nonce", "")
    signature = headers.get("wechatpay-signature", "")
    serial = headers.get("wechatpay-serial", "")
    if not all([timestamp, nonce, signature, serial]):
        raise RuntimeError("缺少微信支付签名头")
    message = f"{timestamp}\n{nonce}\n{body}\n"
    verifier = _load_verifier(serial)
    verifier.verify(
        base64.b64decode(signature), message.encode("utf-8"), padding.PKCS1v15(), hashes.SHA256()
    )


def decrypt_resource(resource: dict) -> dict:
    data = base64.b64decode(resource["ciphertext"])
    plaintext = AESGCM(APIV3_KEY.encode("utf-8")).decrypt(
        resource["nonce"].encode("utf-8"),
        data,
        resource.get("associated_data", "").encode("utf-8"),
    )
    return json.loads(plaintext.decode("utf-8"))
