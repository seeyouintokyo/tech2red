# News to Card

News to Card 将 RSS/RSSHub 资讯聚合与文字卡片编辑器整合在一个应用中。用户可以管理信源、手动拉取资讯，并从任一资讯点击“做卡片”，自动带入标题、摘要、来源和原文链接。

## 功能

- RSS/RSSHub 信源新增、编辑、启停、删除。
- 并发拉取、关键词过滤、稳定 guid、数据库去重和失败汇总。
- 资讯列表、原文链接、移除和“做卡片”。
- 五种卡片主题、真实 DOM 高度分页、草稿自动恢复。
- 900 × 1200 单张 PNG 与有序 ZIP 下载。
- 本地 SQLite 与生产 Neon Postgres Repository。

## 本地运行

```bash
# 安装依赖
npm install

# 启动 Vite 与本地 API
npm run dev
```

- 前端开发地址：`http://localhost:5173`
- 本地 API：`http://localhost:3001`

生产构建模式：

```bash
# 生成 Vite 生产产物
npm run build

# 同源提供前端和 API
npm start
```

启动后访问 `http://localhost:3001/news`。

## 测试

```bash
# 单元、组件、Repository 与 API 测试
npm test

# 旧静态页面样式回归检查
npm run check-style

# TypeScript 与 Vite 生产构建
npm run build

# RSS 到卡片、PNG 与 ZIP 浏览器流程
npm run test:e2e
```

Playwright 首次运行缺少浏览器时：

```bash
# 安装端到端测试所需 Chromium
npx playwright install chromium
```

## 环境变量

复制 `.env.example` 并按环境填写：

| 变量 | 用途 |
|---|---|
| `DATABASE_URL` | Neon Postgres 连接串；存在时使用 Postgres |
| `RSSHUB_BASE_URL` | RSSHub 公共或自建实例地址 |
| `DATA_DIR` | 本地 SQLite 数据目录，默认 `./data` |
| `PORT` | 本地同源服务端口，默认 `3001` |
| `LLM_BASE_URL` | OpenAI 兼容 Chat Completions 地址 |
| `LLM_API_KEY` | 服务端 AI 密钥，不提交到 Git |
| `LLM_MODEL` | AI 模型名称 |
| `AI_MODE` | 本地可设为 `mock`，默认使用真实 API |

不要提交真实密钥或运行数据库。

## 预置信源

首次启动会预置一组精选 RSS/RSSHub 信源，全部默认停用，用户可以在“信源”页面逐个启用：少数派、TW93 潮流周刊、HelloGitHub、阮一峰的网络日志、美团技术团队、V2EX、极客公园、GitHub Trending（周榜）、知乎热榜、掘金前端。

清单参考了 [top-rss-list](https://github.com/weekend-project-space/top-rss-list)，只选取适合演示和技术资讯场景的条目；用户仍可手动复制该项目中的其他 RSS 地址添加到自己的实例。

## 页面与目录

- `/news`：资讯聚合首页。
- `/sources`：信源管理。
- `/settings`：RSSHub 和关键词设置。
- `/cards/:draftId`：卡片编辑与导出。

```text
src/app/                 应用壳与路由
src/features/news/       资讯、信源和设置界面
src/features/cards/      卡片、分页、主题与导出
server/features/         API 领域路由与 RSS 抓取
server/repositories/     SQLite / Postgres 实现
api/index.ts             Vercel Function 入口
tests/unit/              确定性单元与接口测试
tests/e2e/               浏览器完整流程
prompts/                 两份自包含教学提示词
```

## Vercel

生产环境必须配置 `DATABASE_URL`，不能依赖 Serverless 临时文件系统中的 SQLite。先在本地完成测试和构建，再关联 Vercel 项目并配置环境变量。未经前端确认，不执行生产部署。

详细验证结果见 [docs/VERIFICATION.md](docs/VERIFICATION.md)。
