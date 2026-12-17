# 亮点旅行小程序

面向周末短途、山野徒步、小团出行、国内长线与冬季线路的微信小程序。本仓库包含 **Taro 小程序前端 + FastAPI 后端 + 微信支付 + 内容管理后台**，小程序内容（路线、分类、文案）全部由服务端下发，运营改数据不需要重新发版。

- 品牌主色：`#1AAD6E`，深绿 `#0E7A4C`，价格橙 `#FF6B35`，页面背景 `#FAFAF7`
- 设计基准：750rpx（`config/index.ts` 中 `designWidth: 375`，布局统一使用 rpx）
- 小程序 AppID：`wx1475fdf8a884241d`
- 生产域名：`https://ld.fronted.love`

## 当前状态

| 项 | 状态 |
| --- | --- |
| 在售路线 | 2 条真实路线（桂西南·边关海韵、冲啊！北京小分队） |
| 演示数据 | 已全部下线（1-10 号演示路线 `published=false`，本地兜底数据已清空） |
| 微信支付 | 已启用真实商户，支持 JSAPI 支付、主动查单、异步回调、退款 |
| 内容管理 | 后台可增删改路线、分类、展示文案，改完即时生效 |
| 待办 | 订阅消息模板、真实电子合同、真实开票、库存扣减（见文末「已知限制」） |

## 核心特性

### 用户端

| 模块 | 能力 |
| --- | --- |
| 首页 | 轮播 Banner、信任标签条、五大分类入口、快捷入口、功能卡、近期上新 |
| 全部路线 | 分类筛选 + 路线列表 |
| 板块页 | 按分类筛选、筛选项由服务端下发、空态提示 |
| 路线详情 | 头图、亮点、领队说、行程、费用、须知、收藏、团期选择、分享海报 |
| 确认订单 | 微信登录、人数步进、出行人校验、常用出行人、费用明细 |
| 微信支付 | 真实 JSAPI 支付（`Taro.requestPayment`）+ 主动查单 + 异步回调兜底 |
| 支付结果 | 支付状态、订单信息、出行提醒开关 |
| 我的订单 | 全部/待付款/待出行/已完成/退款售后，倒计时、去支付、取消、退款 |
| 我的 | 微信登录、头像昵称设置（`chooseAvatar` + `nickname`）、收藏、常用出行人 |
| 其他 | 收藏列表、旅行日历、电子合同、发票申请、隐私政策、小程序码海报 |

### 内容管理端

地址 `https://ld.fronted.love/admin`，HTTP Basic 认证，共四个标签页：

| 标签页 | 能力 |
| --- | --- |
| 订单 | 订单列表、状态筛选、出行人与手机号、金额、CSV 导出 |
| 路线 | 新建/编辑/复制/删除/上下架；封面图直接上传 OSS；编辑价格、团期余位、行程、费用包含与不含、注意事项、亮点、卖点、领队说、人数、年龄、标签、难度、省份、签证 |
| 首页分类 | 五大分类的名称、图标、配色、简介、排序 |
| 展示文案 | 栏目名、快捷入口、功能卡、详情页标签、筛选项、信任标签、报名承诺、客服电话、轮播指定路线 |

## 技术栈

- 前端：Taro 4.1.9 + React 18 + TypeScript + Sass（CSS Modules）
- 状态：zustand（`useAppStore` 用户态 / `useCatalogStore` 内容态）
- 后端：FastAPI + Uvicorn + SQLite
- 存储：阿里云 OSS（路线封面、用户头像）
- 支付：微信支付 API v3（JSAPI 下单、查单、退款、回调验签）
- 部署：Nginx + systemd + Let's Encrypt HTTPS

## 架构

```text
微信小程序
      │  HTTPS
      ▼
Nginx (ld.fronted.love)
      ├── /api/*    → FastAPI (127.0.0.1:8781)
      ├── /admin    → FastAPI 内容管理后台（Basic Auth）
      └── /*        → 404（小程序不依赖 Web 页面）
                          │
                          ├── SQLite (/opt/liangdian-api/var/app.db)
                          │     ├── users / orders / travelers / favorites
                          │     ├── contracts / invoices
                          │     └── catalog_routes / catalog_categories / app_config
                          ├── 阿里云 OSS（图片）
                          └── 微信支付 API v3（下单 / 查单 / 退款 / 回调）
```

## 内容动态化机制

这是本项目的核心设计：**小程序不写死业务内容，启动时从服务端拉取**。

```text
SQLite（catalog_routes / catalog_categories / app_config）
        ↓  接口（命中后 2 秒缓存，改库 3 秒内生效）
GET /api/routes     路线全量（价格/团期/行程/费用/图文）
GET /api/categories 分类（名称/图标/配色/简介/顺序）
GET /api/app-config 展示文案（栏目名/快捷入口/标签/筛选项/客服电话）
        ↓
useCatalogStore（zustand）
        ↓
全部页面渲染
```

前端行为：

- 启动时并行拉取三个接口，成功后写入本地缓存（key `catalog_cache_v2`）
- 60 秒内不重复请求；切后台再回来会重新拉取
- 网络异常时用上一次成功拉取的真实数据兜底；**没有任何内置假数据**
- 分类名、图标、配色在详情页、板块页、首页全部使用服务端数据，本地字典仅作兜底

数据流说明：

- `catalog_routes.payload` 存单条路线的完整 JSON（含详情字段），列表接口按 `sort`、`published` 输出
- `catalog_categories.payload` 存分类对象，顺序即展示顺序
- `app_config` 为键值表，键不存在时回落到 `main.py` 里的 `DEFAULT_CONFIG`

## 目录结构

```text
liangdian/
├── config/                     # Taro 构建配置
├── src/
│   ├── app.tsx / app.config.ts # 应用入口、页面与 tabBar（启动时触发内容拉取）
│   ├── pages/                  # 13 个页面
│   │   ├── home/               # 首页（轮播/信任条/分类/快捷入口/列表）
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
│   ├── data/routes.ts          # 仅保留分类兜底字典，路线数据为空数组
│   ├── services/               # api.ts（含 wxacodeUrl）/ payment.ts
│   ├── store/
│   │   ├── useAppStore.ts      # 登录态、收藏、常用出行人
│   │   └── useCatalogStore.ts  # 路线/分类/配置的拉取、缓存、选择器
│   ├── utils/format.ts         # 日期、倒计时、格式化
│   └── styles/                 # 主题与变量
├── server/
│   ├── app/main.py             # FastAPI 入口与全部接口
│   ├── app/admin_ui.py         # 管理后台单页（HTML + JS，含图片直传）
│   ├── app/db.py               # SQLite 表结构与初始化
│   ├── app/wxpay.py            # 微信支付 v3 封装
│   ├── data/routes.json        # 首次启动导入数据库的种子数据
│   ├── deploy/deploy.sh        # 一键部署脚本
│   ├── requirements.txt
│   └── .env.example            # 环境变量模板
├── project.config.json         # 微信小程序项目配置（miniprogramRoot: dist/）
└── dist/                       # 构建产物（已 gitignore，调试器读取此目录）
```

## 本地开发

### 环境要求

- Node.js ≥ 18
- npm ≥ 9
- Python ≥ 3.11（后端）

### 小程序端

```bash
npm install --legacy-peer-deps
npm run build:weapp
```

> **重要**：`project.config.json` 中 `miniprogramRoot` 指向 `dist/`，微信调试器只加载构建产物，**不会**从 `src/` 打包。改完源码必须重新执行 `npm run build:weapp`，否则界面仍是旧内容。

开发监听：

```bash
npm run dev:weapp
```

### H5 预览

```bash
npm run dev:h5
```

H5 仅用于本地预览；演示登录需后端 `ALLOW_DEV_LOGIN=1`。

### 后端

```bash
cd server
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
cp .env.example .env          # 填写真实配置
.venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8781
```

首次启动会自动建表，并把 `server/data/routes.json` 导入 `catalog_routes`（已存在则跳过）。

## 环境变量

完整模板见 [`server/.env.example`](server/.env.example)。

| 变量 | 说明 |
| --- | --- |
| `WX_APPID` / `WX_SECRET` | 小程序 AppID 与 AppSecret，用于 `code2session` |
| `JWT_SECRET` | 登录 token 签名密钥，务必随机 |
| `ALLOW_DEV_LOGIN` | `1` 允许演示登录（H5），线上必须为 `0` |
| `OSS_BUCKET` / `OSS_REGION` / `OSS_KEY_ID` / `OSS_KEY_SECRET` | 阿里云 OSS 直传配置 |
| `OSS_PUBLIC_BASE` | OSS 公网访问前缀，留空时按 `https://{bucket}.oss-{region}.aliyuncs.com` 拼接 |
| `WXPAY_MCHID` | 微信支付商户号 |
| `WXPAY_SERIAL_NO` | 商户 API 证书序列号 |
| `WXPAY_APIV3_KEY` | APIv3 密钥（32 位） |
| `WXPAY_PRIVATE_KEY_PATH` | 商户私钥 `apiclient_key.pem` 路径 |
| `WXPAY_PUBLIC_KEY_PATH` / `WXPAY_PUBLIC_KEY_ID` | 微信支付公钥与公钥 ID（回调验签） |
| `WXPAY_NOTIFY_URL` | 支付回调地址，默认 `https://ld.fronted.love/api/pay/notify` |
| `MP_APPID` / `MP_SECRET` | 认证服务号 AppID/Secret，用于网页版 `/r/{id}` 的 JSAPI 支付，留空则降级为小程序码 |
| `PUBLIC_BASE` | 对外站点根地址，默认 `https://ld.fronted.love`，用于拼接公众号授权回调 |
| `ADMIN_USER` / `ADMIN_PASSWORD` | 管理后台 Basic Auth 账号密码 |
| `ADMIN_FEISHU_WEBHOOK` | 可选，支付成功推送飞书群机器人 |
| `ADMIN_FEISHU_AT` | 可选，群内 @ 提醒：`all`=@所有人（默认），留空=不 @，`ou_xxx`=@指定人 |

## API 一览

### 用户端

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/health` | 健康检查 |
| POST | `/api/auth/login` | 微信登录（code）/ 演示登录 |
| GET / PUT | `/api/me` | 当前用户信息 / 更新昵称头像 |
| GET | `/api/routes` | 路线列表（含详情字段） |
| GET | `/api/categories` | 分类列表 |
| GET | `/api/app-config` | 小程序展示文案配置 |
| GET | `/api/wxacode/{route_id}` | 路线小程序码（微信 getwxacodeunlimit，带 token 缓存） |
| GET | `/api/favorites` | 收藏列表 |
| POST | `/api/favorites/toggle/{route_id}` | 收藏 / 取消收藏 |
| GET / POST | `/api/travelers` | 常用出行人列表 / 新增 |
| PUT / DELETE | `/api/travelers/{tid}` | 修改 / 删除出行人 |
| GET | `/api/orders` | 订单列表（支持 `status`） |
| POST | `/api/orders` | 创建订单 |
| POST | `/api/orders/{id}/prepay` | 微信支付下单 |
| POST | `/api/orders/{id}/confirm` | 支付后主动查单 |
| POST | `/api/orders/{id}/pay` | 模拟支付（H5，仅未配置微信支付时可用） |
| POST | `/api/orders/{id}/cancel` | 取消订单 |
| POST | `/api/orders/{id}/refund` | 申请退款 |
| POST | `/api/orders/{id}/notice` | 记录出团通知开关 |
| POST | `/api/pay/notify` | 微信支付回调（验签 + 解密） |
| GET | `/api/coupons` | 可用优惠券 |
| GET / POST | `/api/contracts` | 合同记录 / 签署记录 |
| GET / POST | `/api/invoices` | 发票记录 / 申请 |
| POST | `/api/upload/policy` | OSS 直传签名（用户头像） |
| GET | `/api/h5/session` | 网页版登录态（是否已公众号授权、公众号支付是否可用） |
| GET | `/api/h5/oauth` | 公众号网页授权跳转（`next=/r/{id}`） |
| GET | `/api/h5/oauth/cb` | 授权回调：换 openid 并写入 cookie |
| POST | `/api/h5/orders` | 网页下单 + 公众号 JSAPI 下单，返回支付参数 |
| GET | `/api/h5/orders/{id}` | 网页订单状态 |
| POST | `/api/h5/orders/{id}/confirm` | 支付后主动查单补单 |

### 管理端（Basic Auth）

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/admin` | 管理后台页面 |
| GET | `/admin/orders.csv` | 订单导出 |
| GET | `/admin/api/orders` | 订单列表 |
| GET / POST | `/admin/api/routes` | 路线列表 / 新建 |
| PUT / DELETE | `/admin/api/routes/{rid}` | 合并保存（只覆盖提交字段）/ 删除 |
| POST | `/admin/api/routes/{rid}/publish` | 上架 / 下架 |
| POST | `/admin/api/routes/{rid}/duplicate` | 复制路线 |
| GET / PUT | `/admin/api/categories` | 分类读取 / 整组保存 |
| GET / PUT | `/admin/api/config` | 展示文案读取 / 保存 |
| POST | `/admin/api/upload/policy` | 封面图直传 OSS 签名 |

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
| `catalog_routes` | 路线内容（`payload` 为完整 JSON，含 `published` / `sort`） |
| `catalog_categories` | 分类内容（`payload` 为分类对象） |
| `app_config` | 展示文案配置，键值对 |

订单状态：`pending` 待付款 → `paid` 待出行 → `completed` 已完成；`cancelled` 已关闭；`refunded` 已退款。待付款订单 30 分钟自动过期。

## 内容更新流程

运营侧（推荐，全程不发版）：

1. 打开 `https://ld.fronted.love/admin`
2. 在「路线 / 首页分类 / 展示文案」中修改并保存
3. 用户在微信里重新打开小程序即看到最新内容（启动时会拉取，最长 60 秒）

开发侧：

- 只有改动**界面结构或样式**才需要重新构建并上传小程序
- 直接改库也生效，例如改文案：

```bash
sqlite3 /opt/liangdian-api/var/app.db \
  "INSERT OR REPLACE INTO app_config(key,value) VALUES('homeSectionTitle','\"本周精选\"');"
```

## 部署

### 一键部署

```bash
./server/deploy/deploy.sh
```

脚本通过 SSH/rsync 同步代码到 `/opt/liangdian-api`，安装依赖并重启 `liangdian-api`。`var/`、`.env`、`certs/` 不会被覆盖。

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

### 网页版路线详情（`/r/{id}`）与公众号支付

`/r/{id}` 由独立进程 `server/page/page.py` 提供（systemd `liangdian-page`，监听 127.0.0.1:8790，nginx `location /r/` 反代），纯标准库直读同一份 SQLite。是否用网页版详情由运营在管理后台**逐条路线**勾选「用网页版详情页」，默认走小程序原生详情。它的报名按钮按运行环境分三种走法：

| 打开环境 | 行为 |
| --- | --- |
| 小程序 `web-view` 内 | `wx.miniProgram.navigateTo('/pages/order/index?routeId=…')` 回到小程序原生下单页，走小程序支付 |
| 微信内浏览器（公众号 JSAPI 已配置） | 公众号网页授权拿 openid → `/api/h5/orders` 建单并下单 → `WeixinJSBridge.getBrandWCPayRequest` 拉起收银台 → `/r/paid` 结果页 |
| 微信外浏览器 / 未配置公众号 | 弹层展示路线小程序码，提示长按识别到小程序内支付 |

公众号 JSAPI 支付需要同时满足（缺一则自动降级为小程序码）：

1. 认证服务号，`.env` 配置 `MP_APPID` / `MP_SECRET`
2. 公众号后台「网页授权域名」填 `ld.fronted.love`
3. 商户平台「AppID 账号管理」关联该服务号
4. 商户平台「支付授权目录」填 `https://ld.fronted.love/r/`

> 微信支付 H5（MWEB）产品权限未开通，故网页端不走 H5 支付。

### 小程序域名

微信公众平台 → 开发管理 → 开发设置 → 服务器域名：

| 类型 | 域名 |
| --- | --- |
| request | `https://ld.fronted.love` |
| downloadFile | `https://liangdian-assets-2026.oss-cn-hangzhou.aliyuncs.com`、`https://ld.fronted.love` |
| uploadFile | `https://liangdian-assets-2026.oss-cn-hangzhou.aliyuncs.com` |

> 调试器能访问是因为 `project.config.json` 里 `urlCheck: false`；真机必须配置上述域名，且必须为 HTTPS。

## 管理后台

- 地址：`https://ld.fronted.love/admin`
- 认证：HTTP Basic（`ADMIN_USER` / `ADMIN_PASSWORD`，配置在服务器 `.env`）
- 建议使用 16 位以上强密码，修改后重启服务生效

## 上线检查清单

- [x] 微信登录（openid）
- [x] 真实微信支付与退款
- [x] 内容服务端驱动（路线 / 分类 / 文案）
- [x] 管理后台（订单、路线、分类、文案）
- [x] 隐私政策页与客服电话
- [x] 服务器 HTTPS 与域名配置
- [x] 演示数据全部下线
- [ ] 微信公众平台《用户隐私保护指引》配置
- [ ] 小程序备案
- [ ] 服务类目与旅行社业务经营许可证
- [ ] 订阅消息模板 ID 接入（出团通知）
- [ ] 正式环境确认 `ALLOW_DEV_LOGIN=0`
- [ ] 管理后台强密码
- [ ] 核对营业执照主体、旅行社资质、商户号主体一致
- [ ] 补充真实在售路线（价格、团期、余位、行程）

## 已知限制

| 项 | 现状 |
| --- | --- |
| 余位库存 | 下单时校验余位，但**未扣减**，存在超卖风险，需补扣减与退回逻辑 |
| 出团通知 | 仅记录用户开关，未接入微信订阅消息，不会真实发送 |
| 电子合同 | 仅写入签署记录，未生成合同文件，详情页已改为「以签署合同为准」 |
| 发票 | 仅记录申请，无真实开票与推送卡包 |
| 退款 | 调用微信退款接口，到账时间以微信与银行为准 |
| 分类 key | 五大分类 key 固定（weekend/hiking/smallgroup/domestic/winter），新增分类需发版 |
| 网页版详情 | `/pages/webview` 打开 `/r/{id}` 需要小程序后台「业务域名」校验 `ld.fronted.love`（待配置，校验文件放 `/var/www/ld-verify/`） |
| 公众号支付 | 代码已就绪但需认证服务号 `MP_APPID`/`MP_SECRET` 与商户号关联，未配置时网页端只展示小程序码 |

## 安全说明

- 小程序 AppSecret、APIv3 密钥、商户私钥只存放在服务器 `.env` 与 `certs/` 中（600 权限），不进入代码仓库
- 仓库 `.gitignore` 已排除 `.env`、`*.pem`、`*.p12`、`dist/`、`node_modules/`、`server/var/`、`server/certs/`
- 管理后台可查看客户手机号，请勿外传链接，上线后更换强密码
- 如密钥曾出现在聊天或日志中，建议在微信后台/商户平台重置后同步更新服务器
