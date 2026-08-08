# News to Card 项目级复刻提示词

请从零构建一个名为 **News to Card** 的中文 Web 应用，不依赖任何现有仓库。它的主流程是：RSS/RSSHub 聚合资讯 → 在卡片页调用 AI 翻译和润色 → 用户审核 → 生成文字卡片。

## 必须实现

- React + TypeScript + Vite 前端，Express + TypeScript API。
- SQLite 本地存储，PostgreSQL 生产适配，Repository 隔离数据库。
- `/news` 资讯页：拉取、过滤、去重、来源、原文链接和“做卡片”。
- `/sources` 信源管理：RSS/RSSHub 新增、编辑、启用、停用、删除。
- 首次启动预置少数派、TW93、HelloGitHub、阮一峰、美团技术、V2EX、极客公园、GitHub Trending、知乎热榜、掘金前端；默认停用，避免未经确认的外部请求。
- `/cards/:draftId` 卡片编辑页：原始摘要、AI 翻译/润色、人工修改、五种主题、真实高度分页、PNG 和 ZIP 导出。
- 首次启动预置清单和自定义信源都必须能在页面中编辑。

## AI 配置与行为

服务端调用 OpenAI 兼容 Chat Completions API，使用环境变量：

```env
LLM_BASE_URL=https://api.openai.com/v1
LLM_API_KEY=
LLM_MODEL=
```

本地没有密钥时支持 `AI_MODE=mock`，使测试和演示可运行。AI 输入原始标题、摘要、来源和链接，输出严格 JSON：

```json
{
  "cardTitle": "短卡片标题",
  "cardSubtitle": "卡片副标题",
  "noteTitle": "小红书标题",
  "summary": "中文卡片摘要",
  "body": "中文正文",
  "tags": ["AI"],
  "sourceNote": "来源说明"
}
```

AI 不得编造事实，不得覆盖原始资讯，失败时保留原文。用户必须能逐字段修改，并点击“应用到卡片”。不要自动发布到外部平台。

## 摘要策略

分别保存 `rawSummary`、`displaySummary`、`aiInputSummary` 和 `polishedSummary`：

- `rawSummary` 尽量完整保存 RSS 的 `content:encoded`、`content`、`description` 或 `contentSnippet`。
- 资讯列表只限制视觉行数，不改变原始数据。
- AI 输入设置明确字符上限。
- 卡片只使用 AI 处理后的标题和摘要。

## 卡片约束

- 卡片逻辑尺寸 450×600，导出 PNG 必须为 900×1200。
- 支持科技蓝、极简白、备忘录、大字报、极客黑。
- 标题最多 2–3 行；英文、URL 和长路径必须强制换行。
- 检测 `scrollWidth`、`scrollHeight`，标题超出时自动缩小字号；仍超出则禁止导出并提示用户。
- 分页使用真实 DOM 高度，不能按字符数估算。
- ZIP 文件名按 `01-cover.png`、`02-content.png` 顺序生成。

## 安全与测试

- RSS 仅允许 HTTP/HTTPS，DNS 解析后拒绝内网、环回、链路本地和云元数据地址。
- 抓取超时 20 秒，响应不超过 2MB，并发上限 4。
- API 使用 Zod 校验，错误统一为 `{ error: { code, message } }`。
- 所有内容按纯文本渲染，密钥不能进入前端构建产物。
- 用 Vitest、Testing Library、Supertest 和 Playwright 覆盖 RSS 去重、预置源、AI mock、AI 失败保留原文、标题防溢出、分页、PNG、ZIP 和移动端流程。

## 验收

执行 `npm test`、`npm run build`、`npm run test:e2e`。端到端流程必须完成：新增或使用预置源 → 拉取 → 二次拉取不重复 → 进入卡片 → AI mock 润色 → 应用到卡片 → 切换五种主题 → 下载并验证 900×1200 PNG 和有序非空 ZIP。项目 README 必须说明环境变量、预置源、运行命令和真实 AI 配置方式。
