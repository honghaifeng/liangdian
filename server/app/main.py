import base64
import copy
import csv
import hashlib
import hmac
import html
import io
import json
import logging
import os
import random
import shutil
import time
import uuid
from pathlib import Path
from typing import Literal
from urllib.parse import quote

import httpx
import jwt
from fastapi import Depends, FastAPI, Header, HTTPException, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse, RedirectResponse
from pydantic import BaseModel, Field

from . import wxpay
from .admin_ui import ADMIN_HTML
from .db import get_conn, init_db

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"
ROUTES_PATH = DATA_DIR / "routes.json"
CATEGORIES_PATH = DATA_DIR / "categories.json"
BACKUP_DIR = DATA_DIR / "backups"

# 首页分类入口的出厂配置；运营可在数据库/工作台调整名称与图标，key 保持不变以便前端稳定取值
DEFAULT_CATEGORIES = [
    {
        "key": "weekend",
        "name": "超级周末",
        "icon": "🌙",
        "color": "#FF6B35",
        "bg": "#FFF0E9",
        "note": "2-3天 · 不用请假 · 周五晚上出发，周一照常上班",
    },
    {
        "key": "hiking",
        "name": "山野徒步",
        "icon": "🥾",
        "color": "#1AAD6E",
        "bg": "#EAF7F0",
        "note": "体能分级 · 里程爬升透明 · 小团出发",
    },
    {
        "key": "smallgroup",
        "name": "小团出行",
        "icon": "🤝",
        "color": "#0EA5E9",
        "bg": "#E8F5FE",
        "note": "中文领队全程 · 行程节奏自由 · 深度慢玩",
    },
    {
        "key": "domestic",
        "name": "国内旅行",
        "icon": "🏔",
        "color": "#8B5CF6",
        "bg": "#F1EAFF",
        "note": "云南 / 新疆 / 四川 / 西藏，深度长线慢慢走",
    },
    {
        "key": "winter",
        "name": "精选冬景",
        "icon": "❄️",
        "color": "#2563EB",
        "bg": "#EAF1FF",
        "note": "雪国 · 冰湖 · 温泉，冬季限定精选路线",
    },
]

# 小程序端展示文案的出厂配置，可在数据库 app_config 表里覆盖，改完无需发版
DEFAULT_CONFIG = {
    "servicePhone": "13914501327",
    "servicePhoneTime": "9:00-21:00",
    "trustBadges": ["正规旅行社资质", "100%原创路线", "安全保障", "不成团赔付"],
    "promiseTitle": "🛡 报名无忧",
    "promises": [
        "不成团全额退款，并赔付高铁票损失",
        "出发前 7 天可无损改期一次",
        "全款支付，微信支付安全保障",
    ],
    "bannerRouteIds": [],
    "homeSectionTitle": "近期上新",
    "homeMoreText": "查看更多 ›",
    "homeBottomTitle": "还没有喜欢的？看看全部路线",
    "marketChips": [
        {"label": "⚡本周出发", "action": "weekend", "color": "#1AAD6E", "bg": "#EAF7F0"},
        {"label": "🔥临期特惠", "action": "toast", "color": "#FF6B35", "bg": "#FFF0E9"},
        {"label": "✨全新路线", "action": "board", "color": "#8B5CF6", "bg": "#F1EAFF"},
    ],
    "homeCards": [
        {
            "title": "🧭 按目的地找",
            "desc": "浙江 / 云南 / 新疆 / 广西…",
            "action": "board",
            "color1": "#1AAD6E",
            "color2": "#0F8A55",
        },
        {
            "title": "📅 旅行日历",
            "desc": "看看哪天有团出发",
            "action": "calendar",
            "color1": "#FF8A50",
            "color2": "#FF6B35",
        },
    ],
    "detailTabs": ["亮点", "行程", "费用", "须知"],
    "filterChips": {
        "weekend": ["本周", "下周", "2天", "3天"],
        "hiking": ["1-2星", "3星+", "露营"],
        "smallgroup": [],
        "domestic": ["云南", "新疆", "四川", "西藏"],
        "winter": [],
    },
}

ROUTES: dict[int, dict] = {}
CATEGORIES: list[dict] = []
APP_CONFIG: dict = dict(DEFAULT_CONFIG)


def _read_json(path: Path, default):
    try:
        return json.loads(path.read_text("utf-8"))
    except (OSError, json.JSONDecodeError):
        return default


def _seed_catalog(conn) -> None:
    """首次启动把 JSON 种子导入数据库；此后数据库即唯一数据源。"""
    if conn.execute("SELECT COUNT(*) AS c FROM catalog_routes").fetchone()["c"] == 0:
        items = _read_json(ROUTES_PATH, [])
        for idx, item in enumerate(items):
            conn.execute(
                "INSERT OR REPLACE INTO catalog_routes (id,payload,sort,published,category,updated_at)"
                " VALUES (?,?,?,?,?,?)",
                (
                    int(item["id"]),
                    json.dumps(item, ensure_ascii=False),
                    int(item.get("sort", idx * 10)),
                    1 if item.get("published", True) else 0,
                    str(item.get("category", "")),
                    now_ms(),
                ),
            )
    if conn.execute("SELECT COUNT(*) AS c FROM catalog_categories").fetchone()["c"] == 0:
        saved = {c.get("key"): c for c in _read_json(CATEGORIES_PATH, []) if c.get("key")}
        for idx, base in enumerate(DEFAULT_CATEGORIES):
            item = {**base, **{k: v for k, v in saved.get(base["key"], {}).items() if v}}
            conn.execute(
                "INSERT OR REPLACE INTO catalog_categories (key,name,icon,color,bg,note,sort)"
                " VALUES (?,?,?,?,?,?,?)",
                (
                    item["key"],
                    item.get("name", base["name"]),
                    item.get("icon", base["icon"]),
                    item.get("color", base["color"]),
                    item.get("bg", base["bg"]),
                    item.get("note", base["note"]),
                    idx,
                ),
            )


def reload_catalog() -> None:
    """从数据库重新加载路线、分类与展示配置；改库后调用即可即时生效。"""
    ROUTES.clear()
    CATEGORIES.clear()
    APP_CONFIG.clear()
    APP_CONFIG.update(DEFAULT_CONFIG)
    with get_conn() as conn:
        _seed_catalog(conn)
        for row in conn.execute(
            "SELECT id,payload,sort,published,category FROM catalog_routes ORDER BY sort, id"
        ):
            try:
                item = json.loads(row["payload"])
            except json.JSONDecodeError:
                continue
            item["id"] = int(row["id"])
            item["sort"] = int(row["sort"])
            item["published"] = bool(row["published"])
            item["category"] = row["category"]
            ROUTES[int(item["id"])] = item

        for row in conn.execute(
            "SELECT key,name,icon,color,bg,note FROM catalog_categories ORDER BY sort, key"
        ):
            CATEGORIES.append(
                {
                    "key": row["key"],
                    "name": row["name"],
                    "icon": row["icon"],
                    "color": row["color"],
                    "bg": row["bg"],
                    "note": row["note"],
                }
            )

        for row in conn.execute("SELECT key,value FROM app_config"):
            try:
                APP_CONFIG[row["key"]] = json.loads(row["value"])
            except json.JSONDecodeError:
                APP_CONFIG[row["key"]] = row["value"]
    _catalog_loaded_at["ts"] = time.time()


# 直接改数据库后无需重启：接口命中时若缓存超过该秒数即自动重新加载
CATALOG_TTL = 2.0
_catalog_loaded_at = {"ts": 0.0}


def ensure_catalog_fresh() -> None:
    if time.time() - _catalog_loaded_at["ts"] > CATALOG_TTL:
        reload_catalog()


def _save_routes(items: list[dict]) -> None:
    """整表覆盖写回数据库，同时把改动前快照留档到 data/backups。"""
    if ROUTES_PATH.exists():
        _backup_file(ROUTES_PATH, "routes")
    ROUTES_PATH.write_text(json.dumps(items, ensure_ascii=False, indent=2), "utf-8")
    ids = [int(item["id"]) for item in items]
    with get_conn() as conn:
        if ids:
            conn.execute(
                f"DELETE FROM catalog_routes WHERE id NOT IN ({','.join('?' * len(ids))})", ids
            )
        else:
            conn.execute("DELETE FROM catalog_routes")
        for idx, item in enumerate(items):
            conn.execute(
                "INSERT OR REPLACE INTO catalog_routes (id,payload,sort,published,category,updated_at)"
                " VALUES (?,?,?,?,?,?)",
                (
                    int(item["id"]),
                    json.dumps(item, ensure_ascii=False),
                    int(item.get("sort", idx * 10)),
                    1 if item.get("published", True) else 0,
                    str(item.get("category", "")),
                    now_ms(),
                ),
            )
    reload_catalog()


def save_categories(items: list[dict]) -> None:
    """保存分类；只传 key/name 时保留原有图标与配色。"""
    known = {c["key"]: c for c in CATEGORIES}
    with get_conn() as conn:
        conn.execute("DELETE FROM catalog_categories")
        for idx, item in enumerate(items):
            base = known.get(item["key"]) or next(
                (c for c in DEFAULT_CATEGORIES if c["key"] == item["key"]), DEFAULT_CATEGORIES[0]
            )
            conn.execute(
                "INSERT OR REPLACE INTO catalog_categories (key,name,icon,color,bg,note,sort)"
                " VALUES (?,?,?,?,?,?,?)",
                (
                    item["key"],
                    item.get("name") or base.get("name", ""),
                    item.get("icon") or base.get("icon", ""),
                    item.get("color") or base.get("color", ""),
                    item.get("bg") or base.get("bg", ""),
                    item.get("note") or base.get("note", ""),
                    idx,
                ),
            )
    reload_catalog()


def save_config(patch: dict) -> dict:
    """只写入允许运营调整的展示配置项。"""
    allowed = set(DEFAULT_CONFIG)
    with get_conn() as conn:
        for key, value in patch.items():
            if key not in allowed:
                continue
            conn.execute(
                "INSERT OR REPLACE INTO app_config (key,value) VALUES (?,?)",
                (key, json.dumps(value, ensure_ascii=False)),
            )
    reload_catalog()
    return dict(APP_CONFIG)


def _backup_file(path: Path, tag: str) -> None:
    if not path.exists():
        return
    BACKUP_DIR.mkdir(parents=True, exist_ok=True)
    shutil.copy2(path, BACKUP_DIR / f"{tag}-{time.strftime('%Y%m%d-%H%M%S')}.json")
    for old in sorted(BACKUP_DIR.glob(f"{tag}-*.json"))[:-50]:
        old.unlink(missing_ok=True)


def _sorted_routes(only_published: bool = False) -> list[dict]:
    items = [r for r in ROUTES.values() if not only_published or r.get("published", True)]
    return sorted(items, key=lambda r: (r.get("sort", 0), int(r["id"])))


def _routes_with_live_stock(conn, items: list[dict]) -> list[dict]:
    """配置的 left 是团期总库存，前台余位由有效订单实时抵扣。"""
    rows = conn.execute(
        """SELECT route_id,session_index,SUM(adults+children) AS used FROM orders
        WHERE status IN ('paid','completed') OR (status='pending' AND expire_at>?)
        GROUP BY route_id,session_index""",
        (now_ms(),),
    ).fetchall()
    used = {(row["route_id"], row["session_index"]): row["used"] for row in rows}
    result = copy.deepcopy(items)
    for route in result:
        for index, session in enumerate(route.get("sessions", [])):
            capacity = int(session.get("left") or 0)
            session["left"] = max(0, capacity - used.get((int(route["id"]), index), 0))
    return result


WX_APPID = os.getenv("WX_APPID", "")
WX_SECRET = os.getenv("WX_SECRET", "")
JWT_SECRET = os.getenv("JWT_SECRET", "liangdian-dev-secret")
ALLOW_DEV_LOGIN = os.getenv("ALLOW_DEV_LOGIN", "1") == "1"
OSS_BUCKET = os.getenv("OSS_BUCKET", "")
OSS_REGION = os.getenv("OSS_REGION", "cn-hangzhou")
OSS_KEY_ID = os.getenv("OSS_KEY_ID", "")
OSS_KEY_SECRET = os.getenv("OSS_KEY_SECRET", "")
OSS_PUBLIC_BASE = os.getenv("OSS_PUBLIC_BASE", "").rstrip("/")
UPLOAD_MAX_SIZE = int(os.getenv("UPLOAD_MAX_SIZE", str(100 * 1024 * 1024)))
UPLOAD_EXTS = {"jpg", "jpeg", "png", "webp", "gif", "mp4", "mov", "m4v"}
PAY_WINDOW = 30 * 60 * 1000
TOKEN_TTL = 30 * 24 * 3600
ADMIN_USER = os.getenv("ADMIN_USER", "admin")
ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD", "")
ADMIN_FEISHU_WEBHOOK = os.getenv("ADMIN_FEISHU_WEBHOOK", "")
ADMIN_FEISHU_AT = os.getenv("ADMIN_FEISHU_AT", "all")
ORDER_STATUS_CN = {
    "pending": "待付款",
    "paid": "待出行",
    "completed": "已完成",
    "cancelled": "已关闭",
    "refunded": "已退款",
}

# 网页版详情（/r/{id}）公众号 JSAPI 支付相关配置
PUBLIC_BASE = os.getenv("PUBLIC_BASE", "https://ld.fronted.love").rstrip("/")
MP_OPENID_PREFIX = "mp_"
H5_COOKIE = "ld_h5"
H5_TOKEN_TTL = 7 * 24 * 3600

app = FastAPI(title="liangdian-api", version="1.0.0")
logger = logging.getLogger("liangdian")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup() -> None:
    init_db()
    reload_catalog()


class LoginIn(BaseModel):
    code: str | None = None
    nickname: str | None = None
    phone: str | None = None


class TravelerIn(BaseModel):
    name: str = Field(min_length=1, max_length=30)
    phone: str = Field(min_length=1, max_length=20)
    idCard: str = ""
    type: Literal["adult", "child"] = "adult"


class OrderIn(BaseModel):
    routeId: int
    sessionIndex: int
    adults: int = Field(ge=0, le=20)
    children: int = Field(ge=0, le=20)
    travelers: list[TravelerIn]
    coupon: bool = False


class InvoiceIn(BaseModel):
    orderId: str
    titleType: Literal["personal", "company"]
    title: str = Field(min_length=1, max_length=60)
    taxNo: str | None = None


class UploadPolicyIn(BaseModel):
    ext: str = Field(min_length=1, max_length=10)


class ProfileIn(BaseModel):
    nickname: str | None = Field(default=None, max_length=30)
    avatar: str | None = Field(default=None, max_length=500)


class SessionIn(BaseModel):
    date: str = Field(min_length=1, max_length=20)
    week: str = Field(default="", max_length=10)
    left: int = Field(default=99, ge=0, le=999)


class ItineraryIn(BaseModel):
    day: str = Field(default="", max_length=20)
    title: str = Field(default="", max_length=60)
    detail: str = Field(default="", max_length=300)


class RouteIn(BaseModel):
    name: str = Field(min_length=1, max_length=60)
    subtitle: str = Field(default="", max_length=120)
    image: str = Field(default="", max_length=500)
    level: str = Field(default="标准", max_length=10)
    category: str = Field(default="", max_length=30)
    price: int = Field(ge=0, le=1000000)
    childPrice: int = Field(default=0, ge=0, le=1000000)
    departCity: str = Field(default="", max_length=30)
    duration: str = Field(default="", max_length=30)
    sort: int = Field(default=0, ge=0, le=100000)
    published: bool = True
    # 详情页样式：留空=小程序原生详情；web=网页版 /r/{id}（需先在微信后台配置业务域名）
    detailMode: str = Field(default="", max_length=10)
    sessions: list[SessionIn] = Field(min_length=1)
    slogan: str = Field(default="", max_length=120)
    tags: list[str] = []
    sellPoints: list[str] = []
    highlights: list[str] = []
    story: str = Field(default="", max_length=1000)
    groupSize: str = Field(default="", max_length=30)
    ageLimit: str = Field(default="", max_length=30)
    ageRange: str = Field(default="", max_length=30)
    difficulty: int | None = Field(default=None, ge=0, le=5)
    stats: str = Field(default="", max_length=60)
    province: str = Field(default="", max_length=20)
    visa: str = Field(default="", max_length=30)
    days: str = Field(default="", max_length=20)
    includes: list[str] = []
    excludes: list[str] = []
    notes: str = Field(default="", max_length=4000)
    itinerary: list[ItineraryIn] = []


class PublishIn(BaseModel):
    published: bool


class CategoryIn(BaseModel):
    key: str = Field(min_length=1, max_length=30)
    name: str = Field(min_length=1, max_length=20)
    icon: str = Field(default="", max_length=8)
    color: str = Field(default="", max_length=20)
    bg: str = Field(default="", max_length=20)
    note: str = Field(default="", max_length=100)


def now_ms() -> int:
    return int(time.time() * 1000)


def issue_token(openid: str) -> str:
    return jwt.encode({"sub": openid, "exp": int(time.time()) + TOKEN_TTL}, JWT_SECRET, algorithm="HS256")


def user_payload(row) -> dict:
    return {
        "loggedIn": True,
        "nickname": row["nickname"],
        "phone": row["phone"],
        "avatar": row["avatar"],
    }


def current_openid(authorization: str | None = Header(default=None)) -> str:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="未登录")
    try:
        payload = jwt.decode(authorization[7:], JWT_SECRET, algorithms=["HS256"])
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="登录已失效")
    openid = payload.get("sub")
    if not openid:
        raise HTTPException(status_code=401, detail="登录已失效")
    if openid.startswith("dev_") and not ALLOW_DEV_LOGIN:
        raise HTTPException(status_code=401, detail="演示登录已关闭，请使用微信登录")
    return openid


def gen_id(prefix: str) -> str:
    return f"{prefix}{int(time.time() * 1000)}{random.randint(10, 99)}"


def order_dict(row) -> dict:
    return {
        "id": row["id"],
        "routeId": row["route_id"],
        "routeName": row["route_name"],
        "routeImage": row["route_image"],
        "level": row["level"],
        "sessionIndex": row["session_index"],
        "sessionDate": row["session_date"],
        "sessionWeek": row["session_week"],
        "adults": row["adults"],
        "children": row["children"],
        "adultPrice": row["adult_price"],
        "childPrice": row["child_price"],
        "travelers": json.loads(row["travelers"]),
        "couponAmount": row["coupon_amount"],
        "total": row["total"],
        "status": row["status"],
        "createdAt": row["created_at"],
        "expireAt": row["expire_at"],
        "paidAt": row["paid_at"],
        "refundedAt": row["refunded_at"],
        "noticeEnabled": bool(row["notice_enabled"]),
    }


def traveler_dict(row) -> dict:
    return {
        "id": row["id"],
        "name": row["name"],
        "phone": row["phone"],
        "idCard": row["id_card"],
        "type": row["type"],
    }


def expire_pending(conn, openid: str | None = None) -> None:
    if openid is None:
        conn.execute(
            "UPDATE orders SET status='cancelled' WHERE status='pending' AND expire_at<=?",
            (now_ms(),),
        )
        return
    conn.execute(
        "UPDATE orders SET status='cancelled' WHERE openid=? AND status='pending' AND expire_at<=?",
        (openid, now_ms()),
    )


def coupon_available(conn, openid: str, exclude_id: str | None = None) -> bool:
    sql = "SELECT COUNT(*) AS c FROM orders WHERE openid=? AND coupon_amount>0 AND status!='cancelled'"
    args: list = [openid]
    if exclude_id:
        sql += " AND id!=?"
        args.append(exclude_id)
    return conn.execute(sql, args).fetchone()["c"] == 0


@app.get("/api/health")
def health() -> dict:
    return {"ok": True, "service": "liangdian-api", "time": now_ms()}


_wx_token_cache = {"token": "", "expire_at": 0.0}


async def get_wx_access_token() -> str:
    now = time.time()
    if _wx_token_cache["token"] and _wx_token_cache["expire_at"] > now + 60:
        return _wx_token_cache["token"]
    if not WX_APPID or not WX_SECRET:
        raise RuntimeError("服务端未配置微信 AppID/Secret")
    async with httpx.AsyncClient(timeout=10) as client:
        resp = await client.get(
            "https://api.weixin.qq.com/cgi-bin/token",
            params={"grant_type": "client_credential", "appid": WX_APPID, "secret": WX_SECRET},
        )
    data = resp.json()
    if not data.get("access_token"):
        raise RuntimeError(f"获取 access_token 失败：{data.get('errmsg')}")
    _wx_token_cache["token"] = data["access_token"]
    _wx_token_cache["expire_at"] = now + int(data.get("expires_in", 7200))
    return data["access_token"]


@app.get("/api/wxacode/{route_id}")
async def wxacode(route_id: int) -> Response:
    """生成路线详情页的真实小程序码，供分享海报使用。"""
    ensure_catalog_fresh()
    if route_id not in ROUTES:
        raise HTTPException(status_code=404, detail="路线不存在")
    try:
        token = await get_wx_access_token()
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    async with httpx.AsyncClient(timeout=15) as client:
        resp = await client.post(
            "https://api.weixin.qq.com/wxa/getwxacodeunlimit",
            params={"access_token": token},
            json={
                "scene": str(route_id),
                "page": "pages/detail/index",
                "check_path": False,
                "width": 430,
            },
        )
    if "json" in resp.headers.get("Content-Type", ""):
        data = resp.json()
        raise HTTPException(status_code=502, detail=f"小程序码生成失败：{data.get('errmsg')}")
    return Response(
        content=resp.content,
        media_type="image/png",
        headers={"Cache-Control": "public, max-age=86400"},
    )


_urllink_cache: dict[str, tuple[str, float]] = {}


@app.get("/api/urllink/{route_id}")
async def urllink(route_id: int, sessionIndex: int = 0, adults: int = 0, children: int = 0) -> dict:
    """生成从小程序外一键打开「下单页」的 URL Link（微信内可直接拉起小程序）。"""
    ensure_catalog_fresh()
    if route_id not in ROUTES:
        raise HTTPException(status_code=404, detail="路线不存在")
    query = f"routeId={route_id}&sessionIndex={sessionIndex}"
    if adults > 0:
        query += f"&adults={adults}"
    if children > 0:
        query += f"&children={children}"
    key = query
    cached = _urllink_cache.get(key)
    if cached and cached[1] > time.time():
        return {"url": cached[0]}
    try:
        token = await get_wx_access_token()
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    async with httpx.AsyncClient(timeout=15) as client:
        resp = await client.post(
            "https://api.weixin.qq.com/wxa/generate_urllink",
            params={"access_token": token},
            json={
                "path": "pages/order/index",
                "query": query,
                "is_expire": False,
            },
        )
    data = resp.json() if "json" in resp.headers.get("Content-Type", "") else {}
    url = (data.get("url_link") or "").strip()
    if not url:
        raise HTTPException(
            status_code=502, detail=f"URL Link 生成失败：{data.get('errmsg') or resp.text[:80]}"
        )
    _urllink_cache[key] = (url, time.time() + 86400)
    return {"url": url}


@app.post("/api/auth/login")
async def login(body: LoginIn) -> dict:
    is_wechat = bool(body.code and not body.code.startswith("mock:"))
    nickname = (body.nickname or "").strip()
    phone = (body.phone or "").strip()

    if is_wechat:
        if not WX_APPID or not WX_SECRET:
            raise HTTPException(status_code=500, detail="服务端未配置微信 AppID/Secret")
        async with httpx.AsyncClient(timeout=8) as client:
            resp = await client.get(
                "https://api.weixin.qq.com/sns/jscode2session",
                params={"appid": WX_APPID, "secret": WX_SECRET, "js_code": body.code, "grant_type": "authorization_code"},
            )
        data = resp.json()
        if data.get("errcode"):
            raise HTTPException(status_code=400, detail=f"微信登录失败：{data.get('errmsg')}")
        openid = data["openid"]
    else:
        if not ALLOW_DEV_LOGIN:
            raise HTTPException(status_code=403, detail="当前环境仅支持微信登录")
        seed_key = phone or nickname or "guest"
        openid = "dev_" + hashlib.sha1(seed_key.encode()).hexdigest()[:16]

    now = now_ms()
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM users WHERE openid=?", (openid,)).fetchone()
        if row is None:
            profile_name = "微信用户" if is_wechat else (nickname or "体验用户")
            conn.execute(
                "INSERT INTO users (openid,nickname,phone,avatar,created_at) VALUES (?,?,?,?,?)",
                (openid, profile_name, "" if is_wechat else phone, "", now),
            )
        elif not is_wechat:
            # 演示登录允许主动覆盖资料；微信登录的资料由 /api/me 修改
            conn.execute(
                "UPDATE users SET nickname=?, phone=? WHERE openid=?",
                (nickname or row["nickname"], phone or row["phone"], openid),
            )
        user = conn.execute("SELECT * FROM users WHERE openid=?", (openid,)).fetchone()

    return {"token": issue_token(openid), "user": user_payload(user)}


@app.get("/api/me")
def me(openid: str = Depends(current_openid)) -> dict:
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM users WHERE openid=?", (openid,)).fetchone()
    if row is None:
        raise HTTPException(status_code=404, detail="用户不存在")
    return user_payload(row)


@app.put("/api/me")
def update_me(body: ProfileIn, openid: str = Depends(current_openid)) -> dict:
    nickname = (body.nickname or "").strip()
    avatar = (body.avatar or "").strip()
    if body.nickname is not None and not nickname:
        raise HTTPException(status_code=400, detail="昵称不能为空")
    if avatar and not avatar.startswith("https://"):
        raise HTTPException(status_code=400, detail="头像地址不合法")
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM users WHERE openid=?", (openid,)).fetchone()
        if row is None:
            raise HTTPException(status_code=404, detail="用户不存在")
        conn.execute(
            "UPDATE users SET nickname=?, avatar=? WHERE openid=?",
            (nickname or row["nickname"], avatar or row["avatar"], openid),
        )
        row = conn.execute("SELECT * FROM users WHERE openid=?", (openid,)).fetchone()
    return user_payload(row)


@app.get("/api/routes")
def list_routes(category: str | None = None) -> list[dict]:
    ensure_catalog_fresh()
    items = _sorted_routes(only_published=True)
    if category:
        items = [r for r in items if r.get("category") == category]
    with get_conn() as conn:
        return _routes_with_live_stock(conn, items)


@app.get("/api/categories")
def list_categories() -> list[dict]:
    ensure_catalog_fresh()
    return CATEGORIES


@app.get("/api/app-config")
def app_config() -> dict:
    """小程序端展示文案与配置，改库即时生效，无需重新发版。"""
    ensure_catalog_fresh()
    return APP_CONFIG


@app.get("/api/favorites")
def list_favorites(openid: str = Depends(current_openid)) -> dict:
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT route_id FROM favorites WHERE openid=? ORDER BY created_at DESC", (openid,)
        ).fetchall()
    return {"routeIds": [row["route_id"] for row in rows]}


@app.post("/api/favorites/toggle/{route_id}")
def toggle_favorite(route_id: int, openid: str = Depends(current_openid)) -> dict:
    if route_id not in ROUTES:
        raise HTTPException(status_code=404, detail="路线不存在")
    with get_conn() as conn:
        exists = conn.execute(
            "SELECT 1 FROM favorites WHERE openid=? AND route_id=?", (openid, route_id)
        ).fetchone()
        if exists:
            conn.execute("DELETE FROM favorites WHERE openid=? AND route_id=?", (openid, route_id))
            favorited = False
        else:
            conn.execute(
                "INSERT INTO favorites (openid,route_id,created_at) VALUES (?,?,?)",
                (openid, route_id, now_ms()),
            )
            favorited = True
        rows = conn.execute(
            "SELECT route_id FROM favorites WHERE openid=? ORDER BY created_at DESC", (openid,)
        ).fetchall()
    return {"favorited": favorited, "routeIds": [row["route_id"] for row in rows]}


@app.get("/api/travelers")
def list_travelers(openid: str = Depends(current_openid)) -> list[dict]:
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM travelers WHERE openid=? ORDER BY created_at DESC", (openid,)
        ).fetchall()
    return [traveler_dict(row) for row in rows]


@app.post("/api/travelers")
def add_traveler(body: TravelerIn, openid: str = Depends(current_openid)) -> dict:
    tid = gen_id("C")
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO travelers (id,openid,name,phone,id_card,type,created_at) VALUES (?,?,?,?,?,?,?)",
            (tid, openid, body.name.strip(), body.phone.strip(), body.idCard.strip(), body.type, now_ms()),
        )
        row = conn.execute("SELECT * FROM travelers WHERE id=?", (tid,)).fetchone()
    return traveler_dict(row)


@app.put("/api/travelers/{tid}")
def update_traveler(tid: str, body: TravelerIn, openid: str = Depends(current_openid)) -> dict:
    with get_conn() as conn:
        result = conn.execute(
            "UPDATE travelers SET name=?, phone=?, id_card=?, type=? WHERE id=? AND openid=?",
            (body.name.strip(), body.phone.strip(), body.idCard.strip(), body.type, tid, openid),
        )
        if result.rowcount == 0:
            raise HTTPException(status_code=404, detail="出行人不存在")
        row = conn.execute("SELECT * FROM travelers WHERE id=?", (tid,)).fetchone()
    return traveler_dict(row)


@app.delete("/api/travelers/{tid}")
def remove_traveler(tid: str, openid: str = Depends(current_openid)) -> dict:
    with get_conn() as conn:
        result = conn.execute("DELETE FROM travelers WHERE id=? AND openid=?", (tid, openid))
    if result.rowcount == 0:
        raise HTTPException(status_code=404, detail="出行人不存在")
    return {"ok": True}


@app.get("/api/orders")
def list_orders(
    status: str | None = None,
    openid: str = Depends(current_openid),
) -> list[dict]:
    with get_conn() as conn:
        expire_pending(conn, openid)
        sql = "SELECT * FROM orders WHERE openid=?"
        args: list = [openid]
        if status:
            items = [s for s in status.split(",") if s]
            if items:
                sql += f" AND status IN ({','.join('?' * len(items))})"
                args.extend(items)
        sql += " ORDER BY created_at DESC"
        rows = conn.execute(sql, args).fetchall()
    return [order_dict(row) for row in rows]


@app.post("/api/orders")
def create_order(body: OrderIn, openid: str = Depends(current_openid)) -> dict:
    people = body.adults + body.children
    if people <= 0:
        raise HTTPException(status_code=400, detail="请至少选择 1 位出行人")
    if len(body.travelers) != people:
        raise HTTPException(status_code=400, detail="出行人数量与人数不一致")

    now = now_ms()
    with get_conn() as conn:
        # 同一数据库写事务内重读库存并占位，避免并发下单超卖。
        conn.execute("BEGIN IMMEDIATE")
        expire_pending(conn)
        route_row = conn.execute(
            "SELECT payload FROM catalog_routes WHERE id=? AND published=1", (body.routeId,)
        ).fetchone()
        if route_row is None:
            raise HTTPException(status_code=404, detail="路线不存在或已下架")
        route = json.loads(route_row["payload"])
        route["id"] = body.routeId
        if not (0 <= body.sessionIndex < len(route.get("sessions", []))):
            raise HTTPException(status_code=400, detail="团期不存在")
        session = route["sessions"][body.sessionIndex]
        existing = conn.execute(
            "SELECT * FROM orders WHERE openid=? AND status='pending' AND route_id=? AND session_index=?",
            (openid, body.routeId, body.sessionIndex),
        ).fetchone()
        used = conn.execute(
            """SELECT COALESCE(SUM(adults+children),0) AS used FROM orders
            WHERE route_id=? AND session_index=? AND id!=?
            AND (status IN ('paid','completed') OR (status='pending' AND expire_at>?))""",
            (body.routeId, body.sessionIndex, existing["id"] if existing else "", now),
        ).fetchone()["used"]
        remaining = max(0, int(session.get("left") or 0) - used)
        if people > remaining:
            raise HTTPException(status_code=409, detail=f"余位不足，当前可报名 {remaining} 人")
        child_price = route.get("childPrice") or route["price"]
        subtotal = route["price"] * body.adults + child_price * body.children
        coupon_amount = (
            30
            if body.coupon and subtotal > 30 and coupon_available(conn, openid, existing["id"] if existing else None)
            else 0
        )
        total = max(0, subtotal - coupon_amount)
        travelers_json = json.dumps(
            [t.model_dump() for t in body.travelers], ensure_ascii=False
        )

        if existing:
            conn.execute(
                """UPDATE orders SET adults=?, children=?, travelers=?, coupon_amount=?, total=?,
                expire_at=? WHERE id=?""",
                (body.adults, body.children, travelers_json, coupon_amount, total, now + PAY_WINDOW, existing["id"]),
            )
            oid = existing["id"]
        else:
            oid = f"LD{time.strftime('%Y%m%d')}{random.randint(100, 999)}"
            while conn.execute("SELECT 1 FROM orders WHERE id=?", (oid,)).fetchone():
                oid = f"LD{time.strftime('%Y%m%d')}{random.randint(100, 999)}"
            conn.execute(
                """INSERT INTO orders (id,openid,route_id,route_name,route_image,level,session_index,session_date,
                session_week,adults,children,adult_price,child_price,travelers,coupon_amount,total,status,
                created_at,expire_at,paid_at,refunded_at,notice_enabled)
                VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
                (
                    oid, openid, route["id"], route["name"], route["image"], route["level"], body.sessionIndex,
                    session["date"], session["week"], body.adults, body.children, route["price"],
                    child_price, travelers_json, coupon_amount, total, "pending", now, now + PAY_WINDOW,
                    None, None, 0,
                ),
            )
        row = conn.execute("SELECT * FROM orders WHERE id=?", (oid,)).fetchone()
    return order_dict(row)


def _get_order(conn, openid: str, order_id: str):
    row = conn.execute("SELECT * FROM orders WHERE id=? AND openid=?", (order_id, openid)).fetchone()
    if row is None:
        raise HTTPException(status_code=404, detail="订单不存在")
    return row


@app.post("/api/orders/{order_id}/pay")
def pay_order(order_id: str, openid: str = Depends(current_openid)) -> dict:
    if wxpay.enabled():
        raise HTTPException(status_code=409, detail="请使用微信支付")
    with get_conn() as conn:
        expire_pending(conn, openid)
        row = _get_order(conn, openid, order_id)
        if row["status"] != "pending":
            raise HTTPException(status_code=409, detail="订单状态不可支付")
        conn.execute("UPDATE orders SET status='paid', paid_at=? WHERE id=?", (now_ms(), order_id))
        row = _get_order(conn, openid, order_id)
    return order_dict(row)


@app.post("/api/orders/{order_id}/prepay")
async def prepay_order(order_id: str, openid: str = Depends(current_openid)) -> dict:
    if not wxpay.enabled():
        raise HTTPException(status_code=503, detail="微信支付尚未配置")
    with get_conn() as conn:
        expire_pending(conn, openid)
        row = _get_order(conn, openid, order_id)
        if row["status"] != "pending":
            raise HTTPException(status_code=409, detail="订单状态不可支付")
    try:
        prepay_id = await wxpay.create_jsapi(
            openid, order_id, row["total"] * 100, row["route_name"]
        )
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    return {"order": order_dict(row), "payParams": wxpay.build_pay_params(prepay_id)}


@app.post("/api/orders/{order_id}/confirm")
async def confirm_order(order_id: str, openid: str = Depends(current_openid)) -> dict:
    if not wxpay.enabled():
        raise HTTPException(status_code=503, detail="微信支付尚未配置")
    with get_conn() as conn:
        row = _get_order(conn, openid, order_id)
        if row["status"] == "paid":
            return order_dict(row)
        if row["status"] != "pending":
            raise HTTPException(status_code=409, detail="订单状态不可支付")
    try:
        data = await wxpay.query(order_id)
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    if data.get("trade_state") != "SUCCESS":
        raise HTTPException(status_code=409, detail="支付尚未完成")
    with get_conn() as conn:
        cur = conn.execute(
            "UPDATE orders SET status='paid', paid_at=? WHERE id=? AND status='pending'",
            (now_ms(), order_id),
        )
        changed = cur.rowcount
        row = _get_order(conn, openid, order_id)
    if changed:
        await notify_admin_paid(order_id)
    return order_dict(row)


@app.post("/api/pay/notify")
async def wxpay_notify(request: Request) -> Response:
    body = (await request.body()).decode("utf-8")
    try:
        wxpay.verify_notify(dict(request.headers), body)
        payload = json.loads(body)
        data = wxpay.decrypt_resource(payload.get("resource", {}))
    except Exception as exc:  # noqa: BLE001
        logger.warning("微信支付回调校验失败：%s", exc)
        return Response(
            content=json.dumps({"code": "FAIL", "message": "签名校验失败"}, ensure_ascii=False),
            status_code=401,
            media_type="application/json",
        )

    if data.get("trade_state") == "SUCCESS":
        order_id = data.get("out_trade_no", "")
        amount = (data.get("amount") or {}).get("total")
        changed = 0
        with get_conn() as conn:
            row = conn.execute("SELECT * FROM orders WHERE id=?", (order_id,)).fetchone()
            if row and amount and row["total"] * 100 == amount:
                cur = conn.execute(
                    "UPDATE orders SET status='paid', paid_at=? WHERE id=? AND status='pending'",
                    (now_ms(), order_id),
                )
                changed = cur.rowcount
        if changed:
            await notify_admin_paid(order_id)
    return Response(
        content=json.dumps({"code": "SUCCESS", "message": "成功"}, ensure_ascii=False),
        media_type="application/json",
    )


@app.post("/api/orders/{order_id}/cancel")
def cancel_order(order_id: str, openid: str = Depends(current_openid)) -> dict:
    with get_conn() as conn:
        row = _get_order(conn, openid, order_id)
        if row["status"] != "pending":
            raise HTTPException(status_code=409, detail="订单状态不可取消")
        conn.execute("UPDATE orders SET status='cancelled' WHERE id=?", (order_id,))
        row = _get_order(conn, openid, order_id)
    return order_dict(row)


# ---------- 网页版详情（公众号 H5）JSAPI 支付 ----------


class H5TravelerIn(BaseModel):
    name: str = Field(min_length=1, max_length=30)
    phone: str = Field(min_length=1, max_length=20)
    type: Literal["adult", "child"] = "adult"


class H5OrderIn(BaseModel):
    routeId: int
    sessionIndex: int = Field(ge=0)
    travelers: list[H5TravelerIn] = Field(min_length=1, max_length=20)


def _h5_openid(request: Request) -> str | None:
    """读取公众号授权后写入的 cookie，返回带 mp_ 前缀的 openid。"""
    token = request.cookies.get(H5_COOKIE)
    if not token:
        return None
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=["HS256"])
    except jwt.PyJWTError:
        return None
    openid = str(payload.get("sub") or "")
    return openid if openid.startswith(MP_OPENID_PREFIX) else None


def _safe_next(target: str) -> str:
    """只允许站内相对路径，避免开放重定向。"""
    return target if target.startswith("/") and not target.startswith("//") else "/"


@app.get("/api/h5/session")
def h5_session(request: Request) -> dict:
    openid = _h5_openid(request)
    enabled = wxpay.mp_enabled()
    return {
        "mpEnabled": enabled,
        "loggedIn": bool(openid),
        "authUrl": "/api/h5/oauth" if enabled and not openid else "",
    }


@app.get("/api/h5/oauth")
def h5_oauth(next: str = "/") -> Response:
    if not wxpay.mp_enabled():
        raise HTTPException(status_code=503, detail="公众号网页授权未配置")
    redirect_uri = quote(f"{PUBLIC_BASE}/api/h5/oauth/cb", safe="")
    url = (
        "https://open.weixin.qq.com/connect/oauth2/authorize"
        f"?appid={wxpay.MP_APPID}&redirect_uri={redirect_uri}"
        f"&response_type=code&scope=snsapi_base&state={quote(_safe_next(next), safe='')}#wechat_redirect"
    )
    return RedirectResponse(url)


@app.get("/api/h5/oauth/cb")
async def h5_oauth_cb(code: str = "", state: str = "/") -> Response:
    target = _safe_next(state)
    if not code:
        return RedirectResponse(target)
    async with httpx.AsyncClient(timeout=10) as client:
        resp = await client.get(
            "https://api.weixin.qq.com/sns/oauth2/access_token",
            params={
                "appid": wxpay.MP_APPID,
                "secret": wxpay.MP_SECRET,
                "code": code,
                "grant_type": "authorization_code",
            },
        )
    data = resp.json()
    openid = data.get("openid")
    if not openid:
        logger.warning("公众号网页授权失败：%s", data)
        raise HTTPException(status_code=502, detail=f"公众号授权失败：{data.get('errmsg', '未知错误')}")
    token = jwt.encode(
        {"sub": f"{MP_OPENID_PREFIX}{openid}", "exp": int(time.time()) + H5_TOKEN_TTL},
        JWT_SECRET,
        algorithm="HS256",
    )
    response = RedirectResponse(target)
    response.set_cookie(
        H5_COOKIE,
        token,
        max_age=H5_TOKEN_TTL,
        path="/",
        httponly=True,
        samesite="lax",
        secure=True,
    )
    return response


@app.post("/api/h5/orders")
async def h5_create_order(body: H5OrderIn, request: Request) -> dict:
    """网页下单：建单后直接返回公众号 JSAPI 支付参数。"""
    openid = _h5_openid(request)
    if not openid:
        raise HTTPException(status_code=401, detail="请先在微信中完成授权")
    if not wxpay.mp_enabled():
        raise HTTPException(status_code=503, detail="公众号支付未配置")
    adults = sum(1 for t in body.travelers if t.type == "adult")
    children = len(body.travelers) - adults
    order = create_order(
        OrderIn(
            routeId=body.routeId,
            sessionIndex=body.sessionIndex,
            adults=adults,
            children=children,
            travelers=[TravelerIn(name=t.name, phone=t.phone, type=t.type) for t in body.travelers],
        ),
        openid,
    )
    try:
        prepay_id = await wxpay.create_jsapi(
            openid[len(MP_OPENID_PREFIX):],
            order["id"],
            order["total"] * 100,
            order["routeName"],
            appid=wxpay.MP_APPID,
        )
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    return {
        "order": order,
        "payParams": wxpay.build_pay_params(prepay_id, appid=wxpay.MP_APPID),
    }


@app.get("/api/h5/orders/{order_id}")
def h5_order_detail(order_id: str, request: Request) -> dict:
    openid = _h5_openid(request)
    if not openid:
        raise HTTPException(status_code=401, detail="请先在微信中完成授权")
    with get_conn() as conn:
        row = _get_order(conn, openid, order_id)
    return order_dict(row)


@app.post("/api/h5/orders/{order_id}/confirm")
async def h5_order_confirm(order_id: str, request: Request) -> dict:
    """支付回调可能延迟，前端支付成功后调用一次主动查询补单。"""
    openid = _h5_openid(request)
    if not openid:
        raise HTTPException(status_code=401, detail="请先在微信中完成授权")
    if not wxpay.enabled():
        raise HTTPException(status_code=503, detail="微信支付尚未配置")
    with get_conn() as conn:
        row = _get_order(conn, openid, order_id)
        if row["status"] == "paid":
            return order_dict(row)
        if row["status"] != "pending":
            raise HTTPException(status_code=409, detail="订单状态不可支付")
    try:
        data = await wxpay.query(order_id)
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    if data.get("trade_state") != "SUCCESS":
        raise HTTPException(status_code=409, detail="支付尚未完成")
    with get_conn() as conn:
        cur = conn.execute(
            "UPDATE orders SET status='paid', paid_at=? WHERE id=? AND status='pending'",
            (now_ms(), order_id),
        )
        changed = cur.rowcount
        row = _get_order(conn, openid, order_id)
    if changed:
        await notify_admin_paid(order_id)
    return order_dict(row)


@app.post("/api/orders/{order_id}/refund")
async def refund_order(order_id: str, openid: str = Depends(current_openid)) -> dict:
    with get_conn() as conn:
        row = _get_order(conn, openid, order_id)
        if row["status"] != "paid":
            raise HTTPException(status_code=409, detail="订单状态不可退款")
    if wxpay.enabled():
        try:
            await wxpay.refund(order_id, row["total"] * 100, row["total"] * 100, "用户申请退款")
        except RuntimeError as exc:
            raise HTTPException(status_code=502, detail=f"退款失败：{exc}") from exc
    with get_conn() as conn:
        conn.execute("UPDATE orders SET status='refunded', refunded_at=? WHERE id=?", (now_ms(), order_id))
        row = _get_order(conn, openid, order_id)
    return order_dict(row)


@app.post("/api/orders/{order_id}/notice")
def enable_notice(order_id: str, openid: str = Depends(current_openid)) -> dict:
    with get_conn() as conn:
        _get_order(conn, openid, order_id)
        conn.execute("UPDATE orders SET notice_enabled=1 WHERE id=?", (order_id,))
        row = _get_order(conn, openid, order_id)
    return order_dict(row)


@app.get("/api/coupons")
def coupons(openid: str = Depends(current_openid)) -> dict:
    with get_conn() as conn:
        expire_pending(conn, openid)
        available = coupon_available(conn, openid)
    return {"newUserAvailable": available, "amount": 30 if available else 0}


@app.get("/api/contracts")
def list_contracts(openid: str = Depends(current_openid)) -> dict:
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT order_id FROM contracts WHERE openid=? ORDER BY signed_at DESC", (openid,)
        ).fetchall()
    return {"orderIds": [row["order_id"] for row in rows]}


@app.post("/api/contracts/{order_id}")
def sign_contract(order_id: str, openid: str = Depends(current_openid)) -> dict:
    with get_conn() as conn:
        row = _get_order(conn, openid, order_id)
        if row["status"] not in ("paid", "completed"):
            raise HTTPException(status_code=409, detail="该订单暂不可签署合同")
        conn.execute(
            "INSERT OR IGNORE INTO contracts (openid,order_id,signed_at) VALUES (?,?,?)",
            (openid, order_id, now_ms()),
        )
    return {"ok": True}


@app.get("/api/invoices")
def list_invoices(openid: str = Depends(current_openid)) -> list[dict]:
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM invoices WHERE openid=? ORDER BY created_at DESC", (openid,)
        ).fetchall()
    return [
        {
            "orderId": row["order_id"],
            "titleType": row["title_type"],
            "title": row["title"],
            "taxNo": row["tax_no"],
            "amount": row["amount"],
            "status": row["status"],
            "createdAt": row["created_at"],
        }
        for row in rows
    ]


@app.post("/api/invoices")
def apply_invoice(body: InvoiceIn, openid: str = Depends(current_openid)) -> dict:
    with get_conn() as conn:
        order = _get_order(conn, openid, body.orderId)
        existing = conn.execute("SELECT * FROM invoices WHERE order_id=?", (body.orderId,)).fetchone()
        if existing:
            return {"ok": True, "status": existing["status"]}
        if order["status"] not in ("paid", "completed"):
            raise HTTPException(status_code=409, detail="该订单暂不可开票")
        conn.execute(
            """INSERT INTO invoices (order_id,openid,title_type,title,tax_no,amount,status,created_at)
            VALUES (?,?,?,?,?,?,?,?)""",
            (body.orderId, openid, body.titleType, body.title.strip(), body.taxNo, order["total"], "processing", now_ms()),
        )
    return {"ok": True, "status": "processing"}


@app.post("/api/upload/policy")
def upload_policy(body: UploadPolicyIn, openid: str = Depends(current_openid)) -> dict:
    return _build_upload_policy(body.ext, openid)


def _build_upload_policy(ext: str, scope: str = "uploads") -> dict:
    ext = ext.lower().lstrip(".")
    if ext not in UPLOAD_EXTS:
        raise HTTPException(status_code=400, detail="不支持的文件类型")
    if not (OSS_BUCKET and OSS_KEY_ID and OSS_KEY_SECRET):
        raise HTTPException(status_code=500, detail="服务端未配置 OSS 上传")

    expire = int(time.time()) + 600
    prefix = f"{scope}/"
    key = f"{prefix}{time.strftime('%Y%m%d')}/{uuid.uuid4().hex}.{ext}"
    policy_doc = {
        "expiration": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(expire)),
        "conditions": [
            ["content-length-range", 0, UPLOAD_MAX_SIZE],
            ["starts-with", "$key", prefix],
        ],
    }
    policy = base64.b64encode(
        json.dumps(policy_doc, separators=(",", ":")).encode()
    ).decode()
    signature = base64.b64encode(
        hmac.new(OSS_KEY_SECRET.encode(), policy.encode(), hashlib.sha1).digest()
    ).decode()
    host = OSS_PUBLIC_BASE or f"https://{OSS_BUCKET}.oss-{OSS_REGION}.aliyuncs.com"
    return {
        "host": host,
        "key": key,
        "policy": policy,
        "signature": signature,
        "accessId": OSS_KEY_ID,
        "expire": expire,
        "maxSize": UPLOAD_MAX_SIZE,
    }


def require_admin(authorization: str | None = Header(default=None)) -> None:
    if not ADMIN_PASSWORD:
        raise HTTPException(status_code=503, detail="管理后台未启用")
    expected = "Basic " + base64.b64encode(f"{ADMIN_USER}:{ADMIN_PASSWORD}".encode()).decode()
    if not authorization or not hmac.compare_digest(authorization, expected):
        raise HTTPException(
            status_code=401,
            detail="需要管理员登录",
            headers={"WWW-Authenticate": 'Basic realm="liangdian-admin"'},
        )


def _fmt_time(ms) -> str:
    return time.strftime("%Y-%m-%d %H:%M", time.localtime(ms / 1000)) if ms else "-"


def _admin_rows(status: str) -> list:
    with get_conn() as conn:
        sql = (
            "SELECT o.*, u.nickname AS user_nickname FROM orders o "
            "LEFT JOIN users u ON u.openid=o.openid"
        )
        if status in ORDER_STATUS_CN:
            rows = conn.execute(sql + " WHERE o.status=? ORDER BY o.created_at DESC LIMIT 500", (status,)).fetchall()
        else:
            rows = conn.execute(sql + " ORDER BY o.created_at DESC LIMIT 500").fetchall()
    return rows


@app.get("/admin", response_class=HTMLResponse)
def admin_page(_: None = Depends(require_admin)) -> HTMLResponse:
    return HTMLResponse(ADMIN_HTML)


@app.get("/admin/api/orders")
def admin_orders(status: str = "", _: None = Depends(require_admin)) -> list[dict]:
    out = []
    for row in _admin_rows(status):
        travelers = json.loads(row["travelers"])
        first = travelers[0] if travelers else {}
        out.append(
            {
                "id": row["id"],
                "status": row["status"],
                "statusText": ORDER_STATUS_CN.get(row["status"], row["status"]),
                "routeName": row["route_name"],
                "session": f'{row["session_date"]} {row["session_week"]}',
                "people": row["adults"] + row["children"],
                "total": row["total"],
                "name": first.get("name", ""),
                "phone": first.get("phone", ""),
                "createdAt": _fmt_time(row["created_at"]),
                "paidAt": _fmt_time(row["paid_at"]),
            }
        )
    return out


@app.get("/admin/api/routes")
def admin_routes(_: None = Depends(require_admin)) -> list[dict]:
    return _sorted_routes()


@app.post("/admin/api/routes")
def admin_create_route(body: RouteIn, _: None = Depends(require_admin)) -> dict:
    items = _sorted_routes()
    item = body.model_dump()
    item["id"] = (max(ROUTES) + 1) if ROUTES else 1
    item["createdAt"] = now_ms()
    item["updatedAt"] = now_ms()
    items.append(item)
    _save_routes(items)
    return item


@app.put("/admin/api/routes/{rid}")
def admin_update_route(rid: int, body: RouteIn, _: None = Depends(require_admin)) -> dict:
    if rid not in ROUTES:
        raise HTTPException(status_code=404, detail="路线不存在")
    items = _sorted_routes()
    updated = None
    for idx, item in enumerate(items):
        if int(item["id"]) == rid:
            # 以现有数据为底，仅覆盖工作台提交的字段，保留详情等扩展字段
            merged = dict(item)
            merged.update(body.model_dump(exclude_unset=True))
            merged["id"] = rid
            merged["createdAt"] = item.get("createdAt", now_ms())
            merged["updatedAt"] = now_ms()
            items[idx] = merged
            updated = merged
    if updated is None:
        raise HTTPException(status_code=404, detail="路线不存在")
    _save_routes(items)
    return updated


@app.delete("/admin/api/routes/{rid}")
def admin_delete_route(rid: int, _: None = Depends(require_admin)) -> dict:
    if rid not in ROUTES:
        raise HTTPException(status_code=404, detail="路线不存在")
    with get_conn() as conn:
        used = conn.execute("SELECT COUNT(*) AS c FROM orders WHERE route_id=?", (rid,)).fetchone()["c"]
    if used:
        raise HTTPException(status_code=409, detail=f"该路线已有 {used} 笔订单，请改为下架")
    _save_routes([r for r in _sorted_routes() if int(r["id"]) != rid])
    return {"ok": True}


@app.post("/admin/api/routes/{rid}/publish")
def admin_publish_route(rid: int, body: PublishIn, _: None = Depends(require_admin)) -> dict:
    if rid not in ROUTES:
        raise HTTPException(status_code=404, detail="路线不存在")
    items = _sorted_routes()
    for item in items:
        if int(item["id"]) == rid:
            item["published"] = body.published
            item["updatedAt"] = now_ms()
            _save_routes(items)
            return item
    raise HTTPException(status_code=404, detail="路线不存在")


@app.post("/admin/api/routes/{rid}/duplicate")
def admin_duplicate_route(rid: int, _: None = Depends(require_admin)) -> dict:
    src = ROUTES.get(rid)
    if not src:
        raise HTTPException(status_code=404, detail="路线不存在")
    items = _sorted_routes()
    item = json.loads(json.dumps(src, ensure_ascii=False))
    item["id"] = (max(ROUTES) + 1) if ROUTES else 1
    item["name"] = f'{src["name"]}（副本）'[:60]
    item["published"] = False
    item["sort"] = int(src.get("sort", 0)) + 5
    item["createdAt"] = now_ms()
    item["updatedAt"] = now_ms()
    items.append(item)
    _save_routes(items)
    return item


@app.get("/admin/api/categories")
def admin_categories(_: None = Depends(require_admin)) -> list[dict]:
    return CATEGORIES


@app.put("/admin/api/categories")
def admin_save_categories(body: list[CategoryIn], _: None = Depends(require_admin)) -> list[dict]:
    save_categories([c.model_dump() for c in body])
    return CATEGORIES


@app.get("/admin/api/config")
def admin_get_config(_: None = Depends(require_admin)) -> dict:
    return APP_CONFIG


@app.put("/admin/api/config")
def admin_save_config(body: dict, _: None = Depends(require_admin)) -> dict:
    return save_config(body)


@app.post("/admin/api/upload/policy")
def admin_upload_policy(body: UploadPolicyIn, _: None = Depends(require_admin)) -> dict:
    """工作台封面图直传 OSS，前端拿到 policy 后直传，无需走服务器中转。"""
    return _build_upload_policy(body.ext, "routes")


@app.get("/admin/orders.csv")
def admin_orders_csv(_: None = Depends(require_admin)) -> Response:
    rows = _admin_rows("")
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["订单号", "状态", "路线", "团期", "人数", "金额", "出行人", "手机号", "下单时间", "支付时间"])
    for row in rows:
        travelers = json.loads(row["travelers"])
        first = travelers[0] if travelers else {}
        writer.writerow([
            row["id"],
            ORDER_STATUS_CN.get(row["status"], row["status"]),
            row["route_name"],
            f'{row["session_date"]} {row["session_week"]}',
            row["adults"] + row["children"],
            row["total"],
            first.get("name", ""),
            first.get("phone", ""),
            _fmt_time(row["created_at"]),
            _fmt_time(row["paid_at"]),
        ])
    return Response(
        content="\ufeff" + buf.getvalue(),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": "attachment; filename=liangdian-orders.csv"},
    )


async def notify_admin_paid(order_id: str) -> None:
    if not ADMIN_FEISHU_WEBHOOK:
        return
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM orders WHERE id=?", (order_id,)).fetchone()
    if row is None:
        return
    travelers = json.loads(row["travelers"])
    first = travelers[0] if travelers else {}
    if ADMIN_FEISHU_AT == "all":
        mention = '<at user_id="all">所有人</at> '
    elif ADMIN_FEISHU_AT:
        mention = f'<at user_id="{ADMIN_FEISHU_AT}"></at> '
    else:
        mention = ""
    text = mention + "\n".join([
        "💰 收到新订单",
        f"订单号：{row['id']}",
        f"路线：{row['route_name']}",
        f"团期：{row['session_date']} {row['session_week']}",
        f"人数：{row['adults'] + row['children']} 人",
        f"金额：¥{row['total']}",
        f"出行人：{first.get('name', '')} {first.get('phone', '')}",
        f"支付时间：{_fmt_time(row['paid_at'])}",
    ])
    try:
        async with httpx.AsyncClient(timeout=5) as client:
            await client.post(
                ADMIN_FEISHU_WEBHOOK,
                json={"msg_type": "text", "content": {"text": text}},
            )
    except Exception as exc:  # noqa: BLE001
        logger.warning("飞书订单通知失败：%s", exc)
