# News to Card Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a deployable News to Card application that aggregates RSS/RSSHub items and turns any item into editable, downloadable Xiaohongshu cards.

**Architecture:** Replace the legacy static frontend with one React + TypeScript + Vite application. Keep RSS parsing and persistence behind an Express API, use repository interfaces with SQLite locally and Neon Postgres on Vercel, and migrate the card generator as an isolated frontend feature. The original `ai-news-app` and `card-generator-test` remain unchanged.

**Tech Stack:** React 19, TypeScript, Vite, React Router, Express, rss-parser, better-sqlite3, `@neondatabase/serverless`, Zod, html2canvas, JSZip, Vitest, Playwright, Vercel Functions.

---

## File map

- `src/app/`: application shell and routing only.
- `src/features/news/`: news list, source management, fetch summary, and API client.
- `src/features/cards/`: article parsing, pagination, themes, preview, and export.
- `src/shared/`: shared types and small UI primitives.
- `server/app.ts`: Express middleware and route composition without listening.
- `server/local.ts`: local-only HTTP listener.
- `server/features/rss/`: RSS URL resolution, safety validation, parsing, filtering, and normalization.
- `server/features/drafts/`: conversion from a news item into a card draft.
- `server/repositories/`: storage interface plus SQLite and Postgres implementations.
- `api/index.ts`: Vercel function entry.
- `tests/unit/`: deterministic domain tests.
- `tests/e2e/`: browser-level RSS-to-card and export tests.
- `prompts/`: two self-contained teaching prompts derived from the verified product.

### Task 1: Establish the unified TypeScript application

**Files:**
- Modify: `package.json`
- Create: `tsconfig.json`
- Create: `vite.config.ts`
- Create: `index.html`
- Create: `src/main.tsx`
- Create: `src/app/App.tsx`
- Create: `src/app/routes.tsx`
- Create: `src/shared/styles/global.css`
- Create: `tests/unit/app-shell.test.tsx`

- [ ] **Step 1: Write a failing route-shell test**

```tsx
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AppRoutes } from '../../src/app/routes';

it('shows the News to Card navigation', () => {
  render(<MemoryRouter initialEntries={['/news']}><AppRoutes /></MemoryRouter>);
  expect(screen.getByRole('link', { name: '资讯' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: '信源' })).toBeInTheDocument();
});
```

- [ ] **Step 2: Run the test and verify it fails**

```bash
# 新应用外壳尚未创建，测试应失败
npm test -- tests/unit/app-shell.test.tsx
```

Expected: FAIL because `src/app/routes.tsx` does not exist.

- [ ] **Step 3: Add React/Vite scripts and the minimal route shell**

```json
{
  "scripts": {
    "dev": "concurrently \"vite\" \"tsx watch server/local.ts\"",
    "build": "tsc --noEmit && vite build",
    "start": "tsx server/local.ts",
    "test": "vitest run",
    "test:e2e": "playwright test"
  }
}
```

`AppRoutes` must declare `/news`, `/sources`, `/cards/:draftId`, redirect `/` to `/news`, and render a not-found page. `App` must contain one navigation bar with the product name `News to Card`.

- [ ] **Step 4: Run type and shell tests**

```bash
# 验证应用外壳和 TypeScript 配置
npm test -- tests/unit/app-shell.test.tsx
npm run build
```

Expected: both commands exit 0.

- [ ] **Step 5: Commit the application shell**

```bash
# 提交统一 React 应用基础
git add package.json package-lock.json tsconfig.json vite.config.ts index.html src tests/unit/app-shell.test.tsx
git commit -m "feat: establish News to Card app shell"
```

### Task 2: Define storage contracts and local SQLite implementation

**Files:**
- Create: `server/repositories/types.ts`
- Create: `server/repositories/sqlite.ts`
- Create: `server/repositories/index.ts`
- Create: `server/repositories/schema.sql`
- Create: `tests/unit/sqlite-repository.test.ts`

- [ ] **Step 1: Write failing repository contract tests**

```ts
const source = await repository.createSource({
  name: 'OpenAI Blog', type: 'rss', source: 'https://example.com/feed.xml',
  enabled: true, pullLimit: 20,
});
expect((await repository.listSources())[0].id).toBe(source.id);

await repository.upsertItems([{ sourceId: source.id, guid: 'g1', title: 'One', summary: 'Body', link: 'https://example.com/1', pubDate: null }]);
const second = await repository.upsertItems([{ sourceId: source.id, guid: 'g1', title: 'One', summary: 'Body', link: 'https://example.com/1', pubDate: null }]);
expect(second.added).toBe(0);
```

- [ ] **Step 2: Run the contract test and verify it fails**

```bash
# repository 尚未实现，测试应失败
npm test -- tests/unit/sqlite-repository.test.ts
```

Expected: FAIL on missing repository modules.

- [ ] **Step 3: Implement the repository boundary**

Define `Source`, `NewsItem`, `CardDraft`, `RssSettings`, `CreateSourceInput`, and a `Repository` interface with source CRUD, item list/remove/upsert, draft create/get, and RSS settings get/save methods. `RssSettings` contains `rssHubBaseUrl` and `blockedKeywords`. SQLite tables must use unique `(source_id, guid)` and foreign keys; deleting a source deletes its items.

- [ ] **Step 4: Run repository tests**

```bash
# 验证本地持久化、去重和草稿读写
npm test -- tests/unit/sqlite-repository.test.ts
```

Expected: PASS with temporary databases only; repository tests must not touch `data/app.db`.

- [ ] **Step 5: Commit repository contracts**

```bash
# 提交数据边界和 SQLite 本地实现
git add server/repositories tests/unit/sqlite-repository.test.ts
git commit -m "feat: add News to Card repositories"
```

### Task 3: Build safe RSS/RSSHub fetching

**Files:**
- Create: `server/features/rss/source-url.ts`
- Create: `server/features/rss/network-safety.ts`
- Create: `server/features/rss/normalize.ts`
- Create: `server/features/rss/fetch-feed.ts`
- Create: `server/features/rss/fetch-all.ts`
- Create: `tests/unit/rss-fetch.test.ts`

- [ ] **Step 1: Write failing RSS behavior tests**

```ts
expect(buildSourceUrl({ type: 'rsshub', source: '/github/trending/daily' }, 'https://rsshub.app'))
  .toBe('https://rsshub.app/github/trending/daily');
expect(() => assertPublicHttpUrl('http://127.0.0.1/feed')).toThrow(/内网地址/);
expect(stableGuid({ title: 'A', link: '', pubDate: '2026-08-07' })).toHaveLength(64);
```

Add a fixture feed containing a duplicate guid and a blocked keyword; verify only one permitted item reaches `upsertItems`.

- [ ] **Step 2: Run the RSS tests and verify they fail**

```bash
# RSS 安全与规范化模块尚未创建
npm test -- tests/unit/rss-fetch.test.ts
```

Expected: FAIL on missing exports.

- [ ] **Step 3: Implement the minimal safe fetch pipeline**

Allow only `http:` and `https:`. Resolve DNS before fetching and reject loopback, link-local, private IPv4/IPv6, and cloud metadata addresses. Apply a 20-second timeout, 2 MB response cap, concurrency limit of 4, source pull limit, case-insensitive keyword filtering, and stable SHA-256 fallback guid.

- [ ] **Step 4: Run RSS unit tests**

```bash
# 验证 URL 拼接、SSRF 防护、过滤和去重输入
npm test -- tests/unit/rss-fetch.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit RSS domain logic**

```bash
# 提交独立 RSS 抓取模块
git add server/features/rss tests/unit/rss-fetch.test.ts
git commit -m "feat: add safe RSS aggregation pipeline"
```

### Task 4: Expose sources, fetch, items, and drafts APIs

**Files:**
- Create: `server/app.ts`
- Create: `server/local.ts`
- Create: `server/features/sources/routes.ts`
- Create: `server/features/rss/routes.ts`
- Create: `server/features/items/routes.ts`
- Create: `server/features/drafts/routes.ts`
- Create: `server/features/drafts/from-item.ts`
- Create: `server/features/settings/routes.ts`
- Create: `tests/unit/api.test.ts`

- [ ] **Step 1: Write failing API tests**

```ts
await request(app).post('/api/sources').send({ name: 'Test', type: 'rss', source: fixtureUrl, enabled: true, pullLimit: 10 }).expect(201);
await request(app).post('/api/fetch').expect(200).expect(({ body }) => {
  expect(body).toMatchObject({ sources: 1, failed: 0, added: 1 });
});
const draft = await request(app).post('/api/items/1/card-draft').expect(201);
expect(draft.body.article.title).toBe('Fixture title');
expect(draft.body.sourceUrl).toBe('https://example.com/item');
await request(app).put('/api/settings/rss').send({ rssHubBaseUrl: 'https://rsshub.app', blockedKeywords: ['广告'] }).expect(200);
```

- [ ] **Step 2: Run API tests and verify they fail**

```bash
# API 组合层尚未创建
npm test -- tests/unit/api.test.ts
```

Expected: FAIL on missing `server/app.ts`.

- [ ] **Step 3: Implement Zod-validated APIs**

Return JSON errors as `{ error: { code, message } }`. `POST /api/items/:id/card-draft` must map item title to article title, source name to subtitle, summary to paragraph blocks, and persist `sourceUrl`. `GET/PUT /api/settings/rss` must expose only RSSHub base URL and blocked keywords. Do not include AINews, translation, WeChat, Feishu, creator, render, or upload routes.

- [ ] **Step 4: Run all server tests**

```bash
# 验证 API 状态码、响应结构和资讯转草稿
npm test -- tests/unit/api.test.ts tests/unit/rss-fetch.test.ts tests/unit/sqlite-repository.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit the API**

```bash
# 提交 RSS 到卡片草稿的服务端接口
git add server tests/unit/api.test.ts
git commit -m "feat: expose RSS and card draft APIs"
```

### Task 5: Implement the news and source-management UI

**Files:**
- Create: `src/features/news/api.ts`
- Create: `src/features/news/NewsPage.tsx`
- Create: `src/features/news/NewsItemCard.tsx`
- Create: `src/features/news/SourcesPage.tsx`
- Create: `src/features/news/SettingsPage.tsx`
- Create: `src/features/news/FetchSummary.tsx`
- Create: `src/features/news/news.css`
- Create: `tests/unit/news-ui.test.tsx`

- [ ] **Step 1: Write failing UI tests**

```tsx
it('creates a draft from 做卡片 and navigates', async () => {
  renderNewsPageWithItems([{ id: 7, title: 'Agent News', summary: 'Summary' }]);
  await user.click(screen.getByRole('button', { name: '做卡片' }));
  expect(mockCreateDraft).toHaveBeenCalledWith(7);
  expect(mockNavigate).toHaveBeenCalledWith('/cards/draft-7');
});
```

Also assert that no `AINews` control exists, a failed source appears in the fetch summary, and the settings page saves RSSHub URL plus trimmed non-empty blocked keywords.

- [ ] **Step 2: Run UI tests and verify they fail**

```bash
# 新资讯页面尚未实现
npm test -- tests/unit/news-ui.test.tsx
```

Expected: FAIL on missing components.

- [ ] **Step 3: Implement responsive news workflows**

Use semantic buttons and forms, loading/empty/error states, source grouping, original links, remove action, and one primary `做卡片` action. Source forms must support RSS/RSSHub, enabled state, and pull limit. Add `/settings` for RSSHub base URL and blocked keywords. Keep desktop and mobile navigation consistent.

- [ ] **Step 4: Run UI tests and production build**

```bash
# 验证资讯交互和前端构建
npm test -- tests/unit/news-ui.test.tsx
npm run build
```

Expected: PASS.

- [ ] **Step 5: Commit the RSS user interface**

```bash
# 提交资讯列表与信源管理页面
git add src/features/news src/app tests/unit/news-ui.test.tsx
git commit -m "feat: add RSS aggregation interface"
```

### Task 6: Migrate the card editor without changing its source project

**Files:**
- Create: `src/features/cards/types.ts`
- Create: `src/features/cards/data.ts`
- Create: `src/features/cards/article.ts`
- Create: `src/features/cards/pagination.ts`
- Create: `src/features/cards/export.ts`
- Create: `src/features/cards/Card.tsx`
- Create: `src/features/cards/CardEditorPage.tsx`
- Create: `src/features/cards/cards.css`
- Create: `tests/unit/card-article.test.ts`
- Create: `tests/unit/card-pagination.test.ts`
- Create: `tests/unit/card-export.test.ts`

- [ ] **Step 1: Copy card tests and make import paths target the new feature**

Preserve the existing assertions for article parsing, sentence-aware pagination, forbidden `color-mix()`, ordered names, non-zero PNG bytes, and 900 × 1200 dimensions. Add a draft-loading assertion that source title and summary populate the editor.

- [ ] **Step 2: Run migrated tests and verify they fail**

```bash
# 卡片模块尚未迁入新 worktree
npm test -- tests/unit/card-article.test.ts tests/unit/card-pagination.test.ts tests/unit/card-export.test.ts
```

Expected: FAIL on missing card feature modules.

- [ ] **Step 3: Copy and adapt card-generator-test modules**

Copy source content, never move it. Rename product branding from `Cardly` to `News to Card`. Change storage keys to `news-to-card:draft:<draftId>`. Load `/api/drafts/:draftId`, retain preview/export component identity, five themes, actual-height measurement, single PNG, ZIP, background image, watermark, and style controls.

- [ ] **Step 4: Run card tests and build**

```bash
# 验证迁移后的解析、分页和导出契约
npm test -- tests/unit/card-article.test.ts tests/unit/card-pagination.test.ts tests/unit/card-export.test.ts
npm run build
```

Expected: PASS; build contains no reference to an absolute `card-generator-test` path.

- [ ] **Step 5: Commit the card editor**

```bash
# 提交复制并适配后的卡片编辑器
git add src/features/cards tests/unit/card-*.test.ts package.json package-lock.json
git commit -m "feat: integrate Xiaohongshu card editor"
```

### Task 7: Add Postgres and Vercel deployment adapters

**Files:**
- Create: `server/repositories/postgres.ts`
- Create: `server/repositories/postgres-schema.sql`
- Create: `api/index.ts`
- Create: `vercel.json`
- Create: `.env.example`
- Create: `tests/unit/postgres-repository.test.ts`
- Modify: `server/repositories/index.ts`
- Modify: `vite.config.ts`

- [ ] **Step 1: Write a shared repository contract suite**

Export `repositoryContract(makeRepository)` and run it for SQLite. Run the Postgres variant only when `TEST_DATABASE_URL` exists; fail CI deployment verification when production configuration lacks `DATABASE_URL`.

- [ ] **Step 2: Run the contract suite and verify Postgres is unimplemented**

```bash
# Postgres adapter 尚未实现
npm test -- tests/unit/postgres-repository.test.ts
```

Expected: FAIL on missing `createPostgresRepository`.

- [ ] **Step 3: Implement Neon Postgres and Vercel entrypoints**

Use parameterized SQL only. Select Postgres when `DATABASE_URL` is present and SQLite otherwise. `api/index.ts` exports the Express app without calling `listen`. Configure Vercel to build Vite, serve `dist`, and route `/api/*` to the function. `.env.example` documents `DATABASE_URL`, `RSSHUB_BASE_URL`, and `DATA_DIR` without real secrets.

- [ ] **Step 4: Verify deployment build locally**

```bash
# 验证生产构建和 Vercel 配置可解析
npm test -- tests/unit/postgres-repository.test.ts
npm run build
npx vercel build
```

Expected: tests and build pass; `vercel build` may request environment linkage but must not report an invalid config.

- [ ] **Step 5: Commit deployment adapters**

```bash
# 提交生产数据库和 Vercel 入口
git add server/repositories api vercel.json .env.example vite.config.ts tests/unit/postgres-repository.test.ts
git commit -m "feat: add Vercel deployment adapters"
```

### Task 8: Verify the complete RSS-to-card flow

**Files:**
- Create: `tests/fixtures/feed.xml`
- Create: `tests/e2e/rss-to-card.spec.ts`
- Create: `playwright.config.ts`
- Modify: `package.json`

- [ ] **Step 1: Write the failing end-to-end test**

The test must add the fixture RSS source, fetch it, click `做卡片`, assert the editor contains the fixture title and summary, switch all five themes, verify every visible card has no overflow, download one PNG, decode it as 900 × 1200, download ZIP, and verify ordered non-empty entries.

- [ ] **Step 2: Run E2E and verify the first missing behavior**

```bash
# 首次运行用于确认端到端测试能够捕获未完成链路
npm run test:e2e -- tests/e2e/rss-to-card.spec.ts
```

Expected: FAIL at the earliest incomplete user flow.

- [ ] **Step 3: Make only fixes required by the E2E evidence**

Limit changes to the files responsible for the observed failure. Do not restore legacy AINews, creator, WeChat, Feishu, or Playwright server rendering.

- [ ] **Step 4: Run the complete verification set**

```bash
# 验证单元测试、构建和完整用户流程
npm test
npm run build
npm run test:e2e
```

Expected: all commands exit 0.

- [ ] **Step 5: Commit verified integration fixes**

```bash
# 提交端到端测试及必要修正
git add tests playwright.config.ts package.json package-lock.json src server
git commit -m "test: verify RSS to card workflow"
```

### Task 9: Write the two standalone teaching prompts

**Files:**
- Create: `prompts/01-rss-aggregator-starter.md`
- Create: `prompts/02-news-to-card-complete.md`
- Create: `tests/unit/prompts.test.ts`

- [ ] **Step 1: Write prompt-boundary tests**

```ts
const rss = readFileSync('prompts/01-rss-aggregator-starter.md', 'utf8');
for (const forbidden of ['微信', '飞书', '做卡片', 'PNG', 'ZIP', 'AI 改写']) expect(rss).not.toContain(forbidden);
for (const required of ['RSSHub', '信源管理', '去重', '关键词过滤', '验收标准']) expect(rss).toContain(required);

const complete = readFileSync('prompts/02-news-to-card-complete.md', 'utf8');
for (const required of ['做卡片', '真实渲染高度', '900 × 1200', 'Vercel', '验收标准']) expect(complete).toContain(required);
```

- [ ] **Step 2: Run prompt tests and verify they fail**

```bash
# 两份教学提示词尚未创建
npm test -- tests/unit/prompts.test.ts
```

Expected: FAIL on missing prompt files.

- [ ] **Step 3: Write self-contained prompts based on verified behavior**

Each prompt must define product goal, exact scope, pages, data types, APIs, behavior, safety constraints, run commands, deployment model, and numbered acceptance checks. Neither prompt may mention local paths or require either source project. The RSS prompt must explicitly exclude all creative and distribution features.

- [ ] **Step 4: Run prompt tests and inspect for local dependencies**

```bash
# 验证教学范围和提示词自包含性
npm test -- tests/unit/prompts.test.ts
grep -RIn '/Users/\|ai-news-app\|card-generator-test' prompts && exit 1 || true
```

Expected: tests pass and grep prints nothing.

- [ ] **Step 5: Commit teaching prompts**

```bash
# 提交 RSS 入门版和完整合并版提示词
git add prompts tests/unit/prompts.test.ts
git commit -m "docs: add staged News to Card teaching prompts"
```

### Task 10: Frontend review and Vercel deployment gate

**Files:**
- Modify: `README.md`
- Create: `docs/VERIFICATION.md`

- [ ] **Step 1: Start the production-like local app**

```bash
# 启动合并版供用户检查前端
npm run build
npm start
```

Expected: `/news`, `/sources`, and a generated `/cards/:draftId` route are reachable over HTTP.

- [ ] **Step 2: Record objective verification evidence**

Document exact commands, test counts, build result, tested viewport sizes, PNG dimensions, ZIP entry count, RSS duplicate behavior, and known external constraints in `docs/VERIFICATION.md`.

- [ ] **Step 3: Ask the user to approve the frontend**

Provide the Local URL. Do not run `vercel --prod` until the user explicitly approves the rendered frontend.

- [ ] **Step 4: Deploy after approval**

```bash
# 用户确认前端后创建 Vercel 生产部署
vercel --prod
```

Expected: command returns a production URL; health, news, source creation, RSS fetch, draft creation, and card page checks pass against that URL.

- [ ] **Step 5: Commit delivery documentation**

```bash
# 记录最终运行与部署验证证据
git add README.md docs/VERIFICATION.md
git commit -m "docs: document News to Card delivery"
```
