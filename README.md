# AI 资讯聚合与内容创作本地应用（基于 RSSHub）

## 功能

- **信源管理**：RSSHub 路由源 / 普通 RSS 源的增删改查，支持启用开关、拉取条数上限、自动翻译
- **首页聚合**：按信源分组展示资讯，译文/原文切换，一键拉取（并发拉取 + 关键词屏蔽 + guid 去重）
- **AINews**：editor 模型改写 → 微信网关推送（私聊/群聊）→ 飞书知识库每日文档归档
- **内容创作**：上传配图（粘贴/文件）→ creator 模型生成封面与正文六字段 → Playwright 服务端渲染小红书风格 PNG（封面 1080×1440 + 详情图）→ 小红书样式预览与一键复制
- **系统配置**：LLM（通用 + translate/editor/creator 三用途覆盖）、飞书、微信、屏蔽关键词，运行时可改、重启保留（SQLite）

## 本地运行

```bash
npm install
npm start          # http://localhost:17395
```

- 本地无 RSSHub 时，可设 `RSSHUB_BASE_URL` 指向任意可达实例（如公共实例或 `docker run diygod/rsshub`）
- 渲染依赖 Playwright + Chromium：本机已有 Chrome 时自动回退到系统 Chrome；否则执行 `npx playwright install chromium`
- 数据（SQLite、上传图片、生成图片）保存在 `./data/`

## Docker 部署

```bash
docker compose up -d
```

- 应用：http://localhost:17395
- RSSHub：http://localhost:17200（容器内 `http://rsshub:1200`，已配置为 app 的 `RSSHUB_BASE_URL`）
- `./data` 挂载到容器 `/app/data`，重启数据不丢

## 目录结构

```
server/     Express 应用（routes / services / db）
public/     前端静态页面（index / sources / settings / makecontent + 本地化 assets）
templates/  渲染模板（cover.html、details.html，含字号自适应逻辑）
data/       SQLite 与上传/生成图片（docker 卷挂载）
scripts/    check-style.js 样式红线自检
```

## 适配点说明

- 微信推送 payload 字段名集中在 `server/services/wechat.js` 顶部 `PAYLOAD_FIELDS`，请按你的网关 API 文档调整
- 飞书接口路径与 docx 块类型集中在 `server/services/feishu.js` 顶部 `API` / `BLOCK_TYPE`
- LLM 走 OpenAI 兼容 chat/completions 协议，见 `server/services/llm.js`

## 样式红线自检

```bash
npm run check-style
```

扫描 `public/` 与 `templates/`，命中蓝紫色系关键词或 border-left 即非零退出。

## 环境变量

| 变量 | 默认 | 说明 |
|---|---|---|
| `PORT` | 17395 | 应用端口 |
| `RSSHUB_BASE_URL` | http://rsshub:1200 | RSSHub 实例地址 |
| `DATA_DIR` | ./data | 数据目录 |
| `CHROME_PATH` | - | 指定 Chrome/Chromium 可执行文件路径 |
