# News to Card 验证记录

验证日期：2026-08-07（Asia/Shanghai）

## 已执行验证

### 单元、组件、Repository 与 API

```bash
# 运行全部 Vitest 测试
npm test
```

结果：10 个测试文件、22 个测试通过；1 个 Postgres 外部契约测试跳过。

覆盖范围：

- 应用路由和 News to Card 导航。
- SQLite 信源、去重、草稿和 RSS 设置。
- RSSHub URL、SSRF 拒绝、SHA-256 guid、过滤和批次去重。
- API 校验、抓取、资讯转草稿和设置清理。
- “做卡片”跳转、无 AINews、失败信源摘要。
- Markdown 解析、标点分页、无空白页、稳定导出命名。
- 卡片 CSS 兼容、PNG 数据非空和 900 × 1200 尺寸约束。
- 两份教学提示词的范围和本地依赖边界。

### 旧版静态资产回归检查

```bash
# 检查遗留 public/templates 的样式红线
npm run check-style
```

结果：通过。

### 类型检查与生产构建

```bash
# TypeScript 检查并构建 Vite 产物
npm run build
```

结果：退出码 0。Vite 提示主 JavaScript chunk 超过 500 kB；这是性能优化项，不影响当前功能验证。

### 浏览器端到端流程

```bash
# 运行本地 HTTP 完整流程
npm run test:e2e
```

结果：1 个 Playwright 测试通过。实际检查：

- 新增本地 fixture RSS 信源并拉取。
- 第二次拉取显示新增 0、跳过 1，列表只有一条资讯。
- 点击“做卡片”后标题、摘要和来源进入编辑器。
- 科技蓝、极简白、备忘录、大字报、极客黑均可切换。
- 所有可见卡片无水平或垂直内容溢出。
- 下载的单张 PNG 可解码，尺寸为 900 × 1200。
- ZIP 至少包含封面和正文，首项为 `01-cover.png`，全部条目非空。
- 1440 × 1000 桌面视口与 390 × 844 移动视口无横向溢出。

## 外部环境限制

- 未提供 `TEST_DATABASE_URL`，因此 Neon Postgres 共享契约测试未连接真实数据库，明确为 skipped。
- `npx vercel build` 已读取 CLI，但因本地未关联 Vercel 项目，以 `project_settings_required` 停止；没有执行预览或生产部署。
- 用户确认本地前端前，不运行 `vercel --prod`。

## 部署后仍需验证

配置生产 `DATABASE_URL` 并获得用户批准后，重新运行 Postgres 契约测试和 Vercel 构建；部署后检查 `/api/health`、信源 CRUD、RSS 拉取、草稿创建、卡片页面、PNG 与 ZIP 下载。
