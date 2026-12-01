# AGENTS.md · liangdian 小程序

本文件对 `projects/liangdian/` 下的所有 AI 协作任务生效。

## 开始任务前

1. 读取工作区 [WORKSPACE_GUIDE.md](../../WORKSPACE_GUIDE.md)。
2. 读取本文件与 [README.md](file:///Users/haifeng2026/Desktop/mini2026/projects/liangdian/README.md)。
3. 涉及界面开发时，先加载 TRAE-generate-mini-app 技能的 `system-prompt.md` 与 `ui-ux-design-principles.md`，并遵守其开发流程。
4. 涉及数据时，先看 [config/data-sources.yml](file:///Users/haifeng2026/Desktop/mini2026/projects/liangdian/config/data-sources.yml)，不复制公共数据。

## 技术栈（固定）

- Taro 4.1.9 + React 18 + TypeScript + Sass
- 状态管理使用 zustand；日期处理使用 dayjs；类名组合使用 classnames
- 目录约定：页面放 `src/pages/`，服务放 `src/services/`，样式变量放 `src/styles/`
- 不擅自替换框架、构建器或引入第二套 UI 基础设施

## 小程序硬约束

- 初始化、构建、预览只能通过 TRAE-generate-mini-app 技能提供的脚本完成，禁止直接调用原生 Taro/NPM 命令。
- 禁止引导用户使用微信/支付宝/抖音等外部开发者工具；预览、调试、上传在当前 IDE 内闭环。
- 视觉与文案不得使用假数据冒充实拍/真实业务数据；素材必须是真实对应类型。
- 不写入任何密钥、AppSecret 或账号凭据。

## 设计

- 项目级设计规范尚未定义。进入 UI 开发前先补 `DESIGN.md`（色彩、字体、间距、圆角、阴影、响应式、组件状态、无障碍、动效、品牌禁用项）。
- 设计规范就绪前，默认遵循 `ui-ux-design-principles.md` 与工作区共享设计规则。
- 项目级规则优先于共享规则，但不得无理由破坏共享设计规范。

## 数据边界

- 原始输入只读，放 `data/projects/liangdian/input/`。
- 中间产物放 `data/projects/liangdian/working/`，可清理。
- 交付数据放 `data/projects/liangdian/export/`。
- 敏感信息只放 `data/secrets/`，禁止提交或复制到共享目录。

## 交付

- 完成后说明改动文件、验证方式与遗留问题。
- 最终交付物按工作区规则放 `outputs/liangdian-<日期>/`，临时文件不混入。
