# RSS 聚合平台入门项目提示词

请从零实现一个可本地运行、可部署的 RSS 资讯聚合平台。下面是完整需求，不依赖任何现有代码、文件或外部说明。范围严格限定为 RSS/RSSHub 信源管理、手动拉取、过滤、去重、资讯列表和基础设置。

## 技术栈

- 前端：React 19、TypeScript、Vite、React Router。
- 服务端：Express、TypeScript、rss-parser、Zod。
- 存储：本地使用 SQLite（better-sqlite3）；生产使用托管 Postgres，并通过 Repository 接口隔离实现。
- 测试：Vitest、Testing Library、Supertest、Playwright。
- 部署：Vercel Functions + Vite 静态产物。

## 页面

1. `/news`：资讯列表、手动拉取按钮、拉取结果摘要、原文链接和移除操作。
2. `/sources`：信源管理，支持新增、编辑、启用、停用、删除。
3. `/settings`：RSSHub 基础地址与屏蔽关键词，一行一个关键词。

页面必须包含加载、空数据、成功和错误状态；移动端不得横向溢出。

## 数据模型

`Source`：`id`、`name`、`type: rss | rsshub`、`source`、`enabled`、`pullLimit`、`createdAt`。

`NewsItem`：`id`、`sourceId`、`guid`、`title`、`summary`、`link`、`pubDate`、`createdAt`。数据库必须对 `(sourceId, guid)` 建唯一约束。

`RssSettings`：`rssHubBaseUrl`、`blockedKeywords: string[]`。

## API

- `GET /api/sources`
- `POST /api/sources`
- `PUT /api/sources/:id`
- `DELETE /api/sources/:id`
- `POST /api/fetch`
- `GET /api/items`
- `DELETE /api/items/:id`
- `GET /api/settings/rss`
- `PUT /api/settings/rss`
- `GET /api/health`

输入使用 Zod 校验。错误统一返回 `{ "error": { "code": "...", "message": "..." } }`。

## 拉取规则

对所有已启用信源执行并发上限为 4 的抓取。普通 RSS 直接使用 URL；RSSHub 路由由设置中的基础地址与路由安全拼接。单个信源失败不能中断其他信源。

每次响应汇总：信源总数、失败数、新增数、跳过数和逐信源错误。每个信源只处理 `pullLimit` 条。标题和摘要按纯文本保存与展示。屏蔽词匹配不区分大小写，同时检查标题和摘要。

优先使用 feed 的 guid 或 id；缺失时对标题、链接、发布时间组成的稳定字符串计算 SHA-256。写库前去除本次响应内重复项，写库时依赖唯一约束处理历史重复项。

## 安全边界

- 仅允许 HTTP/HTTPS。
- 抓取前解析 DNS，拒绝环回、私网、链路本地、云元数据地址及用户信息字段。
- 抓取超时 20 秒，响应体上限 2 MB，禁止不受控重定向。
- 所有 RSS 内容按纯文本渲染，不使用未经清理的 HTML 注入。
- 密钥仅进入服务端环境变量。
- 本地 SQLite 数据和测试临时文件不得提交到 Git。

## 工程结构

前端按 `app`、`features/news`、`shared` 分层；服务端按 `features/rss`、`features/sources`、`features/items`、`features/settings`、`repositories` 分层。路由层不得直接写 SQL，页面不得直接访问数据库。

采用测试先行：每个行为先写失败测试，再实现最小代码使其通过。至少覆盖 URL 拼接、SSRF 拒绝、稳定 guid、关键词过滤、重复拉取、部分信源失败、API 校验和移动端主流程。

## 运行方式

```bash
# 安装依赖
npm install

# 同时启动前端与本地 API
npm run dev

# 运行单元与接口测试
npm test

# 验证生产构建
npm run build

# 运行浏览器端到端测试
npm run test:e2e
```

提供 `.env.example`，至少说明 `DATABASE_URL`、`RSSHUB_BASE_URL`、`DATA_DIR`，不得放入真实凭据。

## 验收标准

1. 能新增普通 RSS 与 RSSHub 信源，并完成启用、停用、编辑、删除。
2. 手动拉取后显示资讯标题、摘要、来源和原文链接。
3. 同一 feed 连续拉取两次不会产生重复资讯。
4. 关键词过滤对标题和摘要有效。
5. 一个信源失败时其他信源仍能成功，页面显示准确汇总。
6. 非公网 URL 被拒绝；超时、响应上限和并发上限有自动化测试。
7. 本地刷新后数据保留，移动端无横向溢出。
8. 类型检查、单元测试、接口测试、生产构建和端到端测试全部通过。
9. README 记录安装、环境变量、运行、测试和部署步骤。

请只实现以上范围。完成后逐项列出实际执行过的验证命令、结果和仍需外部环境验证的事项。
