# News to Card 完整项目提示词

请从零实现产品 **News to Card**：用户管理 RSS/RSSHub 信源、手动聚合资讯，并从任一资讯点击“做卡片”，在卡片页面先使用 AI 翻译和润色原始摘要，再由用户审核后生成小红书文字卡片。以下需求自包含，不依赖任何本地项目。

## AI 最小链路

卡片页面必须提供“AI 翻译并润色”区域。服务端读取原始标题、摘要、来源和原文链接，调用 OpenAI 兼容 Chat Completions API，返回结构化 JSON：`cardTitle`、`cardSubtitle`、`noteTitle`、`summary`、`body`、`tags`、`sourceNote`。AI 不得覆盖原始 RSS 内容，失败时保留原文；用户可以逐字段修改并点击“应用到卡片”。通过 `LLM_BASE_URL`、`LLM_API_KEY`、`LLM_MODEL` 配置部署环境；提供 `AI_MODE=mock` 让本地无密钥运行测试。不要自动发布到外部平台。

## 技术栈与架构

- React 19、TypeScript、Vite、React Router。
- Express、rss-parser、Zod。
- 本地 SQLite；生产 Neon Postgres；统一 Repository 接口。
- html2canvas、JSZip。
- Vitest、Testing Library、Supertest、Playwright。
- Vercel Functions 承载 API，Vite `dist` 承载前端。

应用分为独立模块：RSS 模块输出标准化资讯，卡片模块只接收标准化草稿。页面和抓取逻辑不得直接依赖数据库实现。移除任何与 RSS 到卡片主流程无关的推送、归档、独立创作或服务端浏览器渲染链路。

## 页面与交互

1. `/news`：资讯列表、拉取结果、原文、移除和主要操作“做卡片”。不得出现 AINews。
2. `/sources`：普通 RSS 与 RSSHub 信源的新增、编辑、启停、删除和拉取数量。
3. `/settings`：RSSHub 地址和屏蔽关键词。
4. `/cards/:draftId`：卡片编辑器，包含返回资讯、来源链接、摘要范围提示、内容编辑、视觉样式、实时预览、单张下载和全套下载。

点击“做卡片”时，服务端创建草稿并跳转到草稿路由，正文不得放进 URL。编辑器明确提示“当前卡片基于资讯摘要生成”，不能把摘要伪装为全文。

## 数据模型

`Source`：`id`、`name`、`type`、`source`、`enabled`、`pullLimit`、`createdAt`。

`NewsItem`：`id`、`sourceId`、`guid`、`title`、`summary`、`link`、`pubDate`、`createdAt`，唯一约束为 `(sourceId, guid)`。

`CardDraft`：`id`、`article { title, subtitle, blocks[] }`、`sourceName`、`sourceUrl`、`theme`、`style`、`createdAt`、`updatedAt`。

`RssSettings`：`rssHubBaseUrl`、`blockedKeywords[]`。

## API

- `GET/POST /api/sources`
- `PUT/DELETE /api/sources/:id`
- `POST /api/fetch`
- `GET /api/items`
- `DELETE /api/items/:id`
- `POST /api/items/:id/card-draft`
- `GET /api/drafts/:draftId`
- `GET/PUT /api/settings/rss`
- `GET /api/health`

Zod 校验所有输入，统一错误结构为 `{ error: { code, message } }`。资讯转草稿时：资讯标题映射为封面标题，来源名称映射为副标题，摘要映射为段落块，原文链接保存为 `sourceUrl`。

## RSS 聚合要求

- 启用信源并发抓取，并发上限 4；单个失败不影响其他信源。
- 超时 20 秒，响应体上限 2 MB，每个信源应用 `pullLimit`。
- 标题与摘要关键词过滤不区分大小写。
- guid/id 优先；缺失时用标题、链接、发布时间生成稳定 SHA-256。
- 写入前去除批次重复，数据库唯一约束去除历史重复。
- 结果显示信源数、失败数、新增数、跳过数和逐信源错误。

## SSRF 与内容安全

仅允许 HTTP/HTTPS。DNS 解析后拒绝环回、私网、链路本地、云元数据和非公网 IPv4/IPv6；拒绝 URL 用户信息和不受控重定向。RSS 及用户内容全部按纯文本渲染。密钥仅使用服务端环境变量。

## 卡片编辑器

编辑器必须让同一个 `Card` 组件同时承担预览和导出，避免两套 DOM 产生样式偏差。

提供五种完整主题：科技蓝、极简白、备忘录、大字报、极客黑。支持标题、正文块、字体、标题字号、正文字号、行高、背景色、文字色、强调色、背景图、遮罩、水印及水印开关。

草稿自动保存到 `localStorage`，键名为 `news-to-card:draft:<draftId>`；刷新同一路由后恢复。来源草稿首次加载后必须自动出现资讯标题、摘要和来源。

## 真实高度分页

分页必须使用与正式正文卡片相同尺寸、字体和 CSS 的隐藏 DOM 测量容器，根据真实渲染高度判断内容是否适配，不能仅按字符数估算。样式、字体、字号、行高或内容变化后重新分页。

分页优先按内容块边界；单个长段落放不下时用二分查找寻找最大可容纳前缀，并优先在中文句号、问号、感叹号、分号或换行处分割。不得生成空白正文页、裁切文字或出现卡片滚动条。

## 导出

卡片逻辑尺寸为 450 × 600，使用 `scale: 2` 生成 **900 × 1200** PNG。导出前等待 `document.fonts.ready` 和背景图加载。每次导出都检查尺寸、可解码性和非零字节。

文件按顺序命名：`01-cover.png`、`02-content.png`、`03-content.png`。单张可直接下载；全套使用 JSZip，ZIP 内条目顺序与页面一致且均非空。CSS 不使用 html2canvas 不支持的 `color-mix()`。

## 本地与 Vercel

本地 API 使用 SQLite 和独立数据目录；生产存在 `DATABASE_URL` 时选择 Neon Postgres。API 入口导出 Express app，不在 Vercel 函数中调用 `listen`。前端路由回退到 `index.html`，`/api/*` 路由到函数。

提供 `.env.example`，说明 `DATABASE_URL`、`RSSHUB_BASE_URL`、`DATA_DIR`，不包含真实密钥。标准 Vercel Serverless 不依赖 SQLite 持久化、长驻进程或 Playwright 服务端渲染。

## 测试策略

严格测试先行：先写失败测试并确认失败原因，再写最小实现。至少覆盖：

- Repository 共享契约、SQLite 去重、草稿与设置持久化。
- URL 拼接、SSRF 拒绝、稳定 guid、关键词过滤、部分失败。
- API 状态码、校验错误、资讯转草稿字段映射。
- “做卡片”跳转、无 AINews、设置关键词清理。
- 文章解析、标点分页、无空白页、导出命名、尺寸和字节。
- 浏览器端完整 RSS → 做卡片 → 五主题 → PNG → ZIP 流程。
- 1440px 桌面和 390px 移动端无横向溢出。

## 运行命令

```bash
# 安装项目依赖
npm install

# 启动前端和本地 API
npm run dev

# 运行全部单元与接口测试
npm test

# 运行类型检查和生产构建
npm run build

# 运行完整浏览器流程
npm run test:e2e

# 启动生产构建供本地检查
npm start
```

## 验收标准

1. 普通 RSS 与 RSSHub 信源可以新增、编辑、启停、删除。
2. 重复拉取不重复入库；关键词过滤有效；部分失败有准确汇总。
3. 每条资讯只有清晰的“做卡片”主操作，标题、摘要、来源自动进入草稿。
4. 编辑器刷新可恢复，来源链接和摘要范围提示可见。
5. 五种主题都按真实渲染高度分页，无裁切、空白正文页或滚动条。
6. 单张 PNG 可解码且为 900 × 1200；ZIP 条目数量、顺序、命名和字节正确。
7. 桌面与移动端均无横向溢出。
8. 类型检查、单元测试、API 测试、生产构建和端到端测试全部通过。
9. 本地通过 HTTP 完成主流程验证。
10. 用户检查本地前端并明确批准后，才允许执行 Vercel 生产部署；部署后再次验证健康检查、信源、拉取、草稿和卡片页面。

交付 README、环境变量示例、数据库 schema、自动化测试和验证记录。最终报告必须区分“已实际验证”和“因缺少外部环境尚未验证”的事项。
