# DEV-NOTES — 开发自测记录

> 说明：任务书中提到的 `docs/PRD.md` 与 `docs/UI-SPEC.md` 在本执行环境中不存在，实现以任务说明内嵌的 19 条功能规格与样式红线为准。

## 环境

- Node.js v24.14.1（本地）/ Docker 镜像 node:20-bookworm
- npm 镜像源：`--registry=https://npm.mirrors.qihoo.net/repository/qihoo-npm`
- 渲染：Playwright + 系统 Chrome 回退（docker 内为 `npx playwright install chromium` + fonts-noto-color-emoji）

## 自测结果（2026-07-27，全部通过）

| # | 测试项 | 方法 | 结果 |
|---|--------|------|------|
| 1 | 样式红线自检 | `node scripts/check-style.js` | ✅ 通过，public/ 与 templates/ 无蓝紫色系、无 border-left |
| 2 | 依赖安装 | `npm install`（qihoo 镜像源） | ✅ 111 packages，含 better-sqlite3 原生模块 |
| 3 | 服务启动 | `npm start` → `/api/health` | ✅ `{"ok":true}` |
| 4 | 系统配置读写 | PUT `/api/config`（含 blocked_keywords、wechat dm 列表）→ GET 读回 | ✅ 写入即读回一致，重启保留（SQLite config 表） |
| 5 | 信源 CRUD | POST 创建 rss/rsshub 两个源、PUT 改名、GET 列表 | ✅ 校验、默认值、更新均正常（修复：POST 未传 enabled 时默认启用） |
| 6 | 拉取 + 屏蔽关键词 + 去重 | POST `/api/fetch`（本地 test-feed.xml 3 条，配置屏蔽词「广告」） | ✅ 首次 added=2 skipped=1（广告条目被丢弃）；二次拉取 added=0 skipped=3（guid 去重生效） |
| 7 | RSSHub 不可达容错 | 启用指向不存在 `rsshub` 主机的源后拉取 | ✅ 单源错误进入 `errors[]`（`getaddrinfo ENOTFOUND rsshub`），其余源正常处理，接口不失败 |
| 8 | 条目操作 | GET `/api/items`、POST `/api/items/2/remove` | ✅ removed=1 持久化，列表不再返回 |
| 9 | AINews 未配置 LLM | POST `/api/items/1/ainews` | ✅ 明确报错「LLM 未配置：请先在「系统配置」页填写 llm.base_url 与 llm.api_key（当前用途：editor）」，不影响其余功能 |
| 10 | 创作未配置 LLM | POST `/api/create` | ✅ 同样返回清晰配置引导错误 |
| 11 | 图片上传 | POST `/api/upload`（base64 PNG） | ✅ 存至 data/uploads/，返回 url 且可 HTTP 访问（200） |
| 12 | 渲染 | POST `/api/render`（cover + 1 张 details） | ✅ 生成 cover.png / details_1.png，均为 1080×1440 PNG，可通过 /generated/ 访问；封面目视检查暖色风格、彩色 Emoji、字号自适应均正常 |
| 13 | 前端四页 | curl index/sources/settings/makecontent.html | ✅ 均 200 |

## 外部依赖降级策略

- **LLM 未配置**：translate / editor / creator 调用均抛出带配置引导的错误，AINews 与创作接口返回 502 + 明确文案；拉取时翻译失败仅记日志不影响入库
- **RSSHub 不可达**：单源失败计入 `errors[]`，整体拉取不中断
- **微信/飞书未配置**：AINews 流程中各自捕获错误分别返回 `wechat.error` / `feishu.error`，互不影响

## 适配点（用户按真实文档微调处）

- 微信 payload 字段名：`server/services/wechat.js` 顶部 `PAYLOAD_FIELDS`
- 飞书接口路径 / docx 块类型：`server/services/feishu.js` 顶部 `API` / `BLOCK_TYPE`（当前：heading3=5、quote=15、text=2）
- LLM 端点拼接规则：`server/services/llm.js` 的 `endpoint()`（OpenAI 兼容）

## 待用户在真实环境验证

- docker compose 构建与两服务组网（本环境未执行 docker build）
- 真实 LLM/微信网关/飞书租户下的端到端 AINews 与创作链路
- docker 内 fonts-noto-color-emoji 的彩色 Emoji 渲染（本地已用系统 Emoji 字体验证）
