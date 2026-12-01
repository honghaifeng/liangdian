# 亮点旅行小程序

「亮点旅行」是面向周末短途、山野徒步、亲子、国内长线与国际旅行的微信小程序。本仓库包含 **Taro 小程序前端 + FastAPI 后端 + 微信支付 + 轻量订单管理页**，可直接部署上线。

- 品牌主色：`#1AAD6E`，深绿 `#0E7A4C`，价格橙 `#FF6B35`，页面背景 `#FAFAF7`
- 设计基准：750rpx（`config/index.ts` 中 `designWidth: 375`，布局统一使用 rpx）
- 小程序 AppID：`wx1475fdf8a884241d`

## 功能清单

### 用户端

| 模块 | 能力 |
| --- | --- |
| 首页 | 轮播 Banner、信任条、五大板块入口、营销入口、近期上新 |
| 全部路线 | 板块筛选 + 路线列表 |
| 板块页 | 周末/徒步/亲子/国内/国际分类筛选，空态与推荐 |
| 路线详情 | 头图、亮点、领队说、行程、费用、须知、收藏、团期选择 |
| 确认订单 | 登录、人数步进、出行人校验、常用出行人、优惠券、费用明细 |
| 微信支付 | 真实 JSAPI 支付（`Taro.requestPayment`）+ 主动查单 + 回调兜底 |
| 支付结果 | 支付状态、订单信息、订阅消息模拟 |
| 我的订单 | 全部/待付款/待出行/已完成/退款售后，倒计时、去支付、取消、退款 |
| 我的 | 微信登录、头像昵称设置（`chooseAvatar` + `nickname`）、优惠券、收藏、常用出行人 |
| 其他 | 收藏列表、旅行日历、电子合同、发票申请、隐私政策、分享海报 |

### 管理端

- 订单管理页：`/admin`，Basic Auth，支持状态筛选、出行人/手机号查看、CSV 导出、60 秒自动刷新
- 支付成功可推送飞书群机器人并 @ 提醒（配置 `ADMIN_FEISHU_WEBHOOK` / `ADMIN_FEISHU_AT`）

## 技术栈

- 前端：Taro 4.1.9 + React 18 + TypeScript + Sass（CSS Modules）
- 状态：zustand 4.5 + 本地持久化
- 后端：FastAPI + Uvicorn + SQLite
- 存储：阿里云 OSS（路线图片、上传文件）
- 支付：微信支付 API v3（JSAPI / 小程序支付、退款）
- 部署：Nginx + systemd + Let's Encrypt HTTPS

## 架构

```text
微信小程序 / H5
      │  HTTPS
      ▼
Nginx (ld.fronted.love)
      ├── /api/*      → FastAPI (127.0.0.1:8781)
      ├── /admin      → FastAPI 订单管理页（Basic Auth）
      └── /*          → 404（小程序不依赖 Web 页面）
                          │
                          ├── SQLite (/opt/liangdian-api/var/app.db)
                          ├── 阿里云 OSS（图片 / 上传）
                          └── 微信支付 API v3（下单 / 查单 / 退款 / 回调）
```

## 目录结构

```text
liangdian/
├── config/                     # Taro 构建配置
├── src/
│   ├── app.tsx / app.config.ts # 应用入口、页面与 tabBar 配置
│   ├── pages/                  # 16 个页面
│   │   ├── home/               # 首页
│   │   ├── board/              # 全部路线
│   │   ├── section/            # 板块列表
│   │   ├── detail/             # 路线详情
│   │   ├── order/              # 确认订单
│   │   ├── pay-result/         # 支付结果
│   │   ├── orders/             # 我的订单
│   │   ├── mine/               # 我的
│   │   ├── favorites/          # 收藏
│   │   ├── travelers/          # 常用出行人
│   │   ├── calendar/           # 旅行日历
│   │   ├── contracts/          # 合同与发票
│   │   └── privacy/            # 隐私政策
│   ├── components/             # RouteCard / OrderCard / SessionSheet / PosterSheet
│   ├── data/routes.ts          # 路线兜底数据（与后端 routes.json 对应）
│   ├── services/               # api.ts / payment.ts
│   ├── store/useAppStore.ts    # zustand 全局状态
│   ├── utils/format.ts         # 日期、倒计时、格式化
│   └── styles/                 # 主题与变量
├── server/
│   ├── app/main.py             # FastAPI 入口与全部接口
│   ├── app/db.py               # SQLite 表结构与初始化
│   ├── app/wxpay.py            # 微信支付 v3 封装
│   ├── data/routes.json        # 服务端路线数据
│   ├── deploy/deploy.sh        # 一键部署脚本
│   ├── requirements.txt
│   └── .env.example            # 环境变量模板
└── project.config.json         # 微信小程序项目配置（miniprogramRoot: dist/）
```

## 本地开发

### 环境要求

- Node.js ≥ 18（本项目在 Node 24 下验证）
- npm ≥ 9
- Python ≥ 3.11（后端）

### 小程序端

```bash
npm install --legacy-peer-deps
npm run build:weapp          # 生成 dist/，微信开发者工具导入项目根目录
```

开发监听：

```bash
npm run dev:weapp
```

> Taro 4.1.9 自带的 webpack 与部分依赖存在 peer 冲突，安装时需加 `--legacy-peer-deps`。

### H5 预览

```bash
npm run dev:h5
```

H5 仅用于本地预览；登录使用演示登录（需后端 `ALLOW_DEV_LOGIN=1`），支付为模拟流程。

### 后端

```bash
cd server
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
cp .env.example .env         # 填写真实配置
.venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8781
```

## 环境变量

完整模板见 [`server/.env.example`](server/.env.example)。

| 变量 | 说明 |
| --- | --- |
| `WX_APPID` / `WX_SECRET` | 小程序 AppID 与 AppSecret，用于 `code2session` |
| `JWT_SECRET` | 登录 token 签名密钥，务必随机 |
| `ALLOW_DEV_LOGIN` | `1` 允许演示登录（H5），线上必须为 `0` |
| `OSS_BUCKET` / `OSS_REGION` / `OSS_KEY_ID` / `OSS_KEY_SECRET` | 阿里云 OSS 直传配置 |
| `OSS_PUBLIC_BASE` | OSS 公网访问前缀 |
| `WXPAY_MCHID` | 微信支付商户号 |
| `WXPAY_SERIAL_NO` | 商户 API 证书序列号 |
| `WXPAY_APIV3_KEY` | APIv3 密钥（32 位） |
| `WXPAY_PRIVATE_KEY_PATH` | 商户私钥 `apiclient_key.pem` 路径 |
| `WXPAY_PUBLIC_KEY_PATH` / `WXPAY_PUBLIC_KEY_ID` | 微信支付公钥与公钥 ID（回调验签） |
| `WXPAY_NOTIFY_URL` | 支付回调地址，默认 `https://ld.fronted.love/api/pay/notify` |
| `ADMIN_USER` / `ADMIN_PASSWORD` | 管理后台 Basic Auth 账号密码 |
| `ADMIN_FEISHU_WEBHOOK` | 可选，支付成功推送飞书群机器人 |
| `ADMIN_FEISHU_AT` | 可选，群内 @ 提醒：`all`=@所有人（默认），留空=不 @，`ou_xxx`=@指定人 |

## 部署

### 一键部署

```bash
./server/deploy/deploy.sh
```

脚本会通过 SSH/rsync 同步代码到 `/opt/liangdian-api`，安装依赖并重启 `liangdian-api`。`var/`、`.env`、`certs/` 不会被覆盖。

### 服务器准备

1. 安装 Python 3.11+、Nginx
2. 创建 `/opt/liangdian-api/certs/`（权限 700），放入：
   - `apiclient_key.pem`（商户私钥，600）
   - `apiclient_cert.pem`（商户证书，600）
   - `wechatpay_pub_key.pem`（微信支付公钥，600）
3. 配置 systemd 服务 `liangdian-api`，读取 `/opt/liangdian-api/.env`
4. Nginx 站点 `ld.fronted.love`：

```nginx
location /api/ {
    proxy_pass http://127.0.0.1:8781;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
}

location /admin {
    proxy_pass http://127.0.0.1:8781;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
}
```

5. 用 certbot 签发 HTTPS 证书（微信要求 HTTPS + 已备案域名）

### 微信支付配置

1. 商户平台绑定小程序 AppID
2. 申请 API 证书，保存 `apiclient_key.pem` / `apiclient_cert.pem`
3. 设置 APIv3 密钥
4. 在「API安全 → 微信支付公钥」获取公钥与公钥 ID
5. 将以上配置写入 `.env` 并重启服务
6. 支付回调地址由下单请求自动携带，无需在商户平台单独配置

支付链路：

```text
下单 → /api/orders/{id}/prepay（v3 JSAPI 下单 + RSA 签名）
     → Taro.requestPayment 拉起收银台
     → 支付成功 /api/orders/{id}/confirm 主动查单
     → 微信异步回调 /api/pay/notify（验签 + AES-GCM 解密）兜底
     → 订单状态改为 paid
```

退款走 `/api/orders/{id}/refund` → 微信支付退款接口。

### 小程序域名

微信公众平台 → 开发管理 → 服务器域名：

- request：`https://ld.fronted.love`
- downloadFile：`https://liangdian-assets-2026.oss-cn-hangzhou.aliyuncs.com`
- uploadFile：`https://liangdian-assets-2026.oss-cn-hangzhou.aliyuncs.com`

## 管理后台

- 地址：`https://ld.fronted.love/admin`
- 认证：HTTP Basic（`ADMIN_USER` / `ADMIN_PASSWORD`）
- 能力：订单列表、状态筛选、出行人与手机号、金额、下单/支付时间、CSV 导出、60 秒自动刷新

## API 一览

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/health` | 健康检查 |
| GET | `/api/routes` | 路线列表 |
| POST | `/api/auth/login` | 微信登录（code）/ 演示登录 |
| GET | `/api/me` | 当前用户 |
| PUT | `/api/me` | 更新昵称 / 头像 |
| GET | `/api/orders` | 订单列表（支持 `status`） |
| POST | `/api/orders` | 创建订单 |
| POST | `/api/orders/{id}/prepay` | 微信支付下单 |
| POST | `/api/orders/{id}/confirm` | 支付后主动查单 |
| POST | `/api/orders/{id}/pay` | 模拟支付（H5，仅未配置微信支付时可用） |
| POST | `/api/orders/{id}/cancel` | 取消订单 |
| POST | `/api/orders/{id}/refund` | 申请退款 |
| POST | `/api/orders/{id}/notice` | 开启出团通知 |
| POST | `/api/pay/notify` | 微信支付回调 |
| GET/POST/DELETE | `/api/favorites` | 收藏 |
| GET/POST/DELETE | `/api/travelers` | 常用出行人 |
| GET/POST | `/api/contracts` | 电子合同 |
| POST | `/api/invoices` | 发票申请 |
| POST | `/api/upload/policy` | OSS 直传签名 |
| GET | `/admin` | 订单管理页（Basic Auth） |
| GET | `/admin/orders.csv` | 订单导出 |

## 数据库

SQLite，默认路径 `server/var/app.db`（线上 `/opt/liangdian-api/var/app.db`）。

| 表 | 说明 |
| --- | --- |
| `users` | 微信用户（openid、昵称、手机号、头像） |
| `orders` | 订单（路线、团期、出行人、金额、状态、支付时间） |
| `travelers` | 常用出行人 |
| `favorites` | 收藏 |
| `contracts` | 合同签署记录 |
| `invoices` | 发票申请 |

订单状态：`pending` 待付款 → `paid` 待出行 → `completed` 已完成；`cancelled` 已关闭；`refunded` 已退款。待付款订单 30 分钟自动过期。

## 内容更新

当前路线数据存放在 `server/data/routes.json`，前端 `src/data/routes.ts` 保留同结构兜底数据。修改后重新部署后端并重新构建小程序即可。

后续可扩展为「飞书多维表格 + 文档」内容源，通过发布脚本拉取、校验、转存 OSS 并生成版本快照，实现不发版更新路线。

## 上线检查清单

- [x] 微信登录（openid）
- [x] 真实微信支付与退款
- [x] 订单管理页与 CSV 导出
- [x] 隐私政策页
- [x] 服务器 HTTPS 与域名配置
- [ ] 小程序备案
- [ ] 服务类目与旅行社资质
- [ ] 微信公众平台《用户隐私保护指引》配置
- [ ] 正式环境关闭 `ALLOW_DEV_LOGIN`
- [ ] 移除 1 元支付测试产品（`id=99`）
- [ ] 管理后台使用强密码
- [ ] 核对营业执照主体与商户号主体一致

## 安全说明

- 小程序 AppSecret、APIv3 密钥、商户私钥只存放在服务器 `.env` 与 `certs/` 中（600 权限），不进入代码仓库
- 仓库 `.gitignore` 已排除 `.env`、`*.pem`、`*.p12`、`dist/`、`node_modules/`、`server/var/`、`server/certs/`
- 管理后台暴露客户手机号，请勿外传链接，上线后更换强密码
- 如密钥曾出现在聊天或日志中，建议在微信后台/商户平台重置后同步更新服务器
