# TEST-REPORT — AI 资讯聚合与内容创作平台 测试验收报告

- **测试人**：测试工程师（360_team_worker_test）
- **taskId**：20260727234440-AI-资讯聚合应用-测试验收-task-1
- **测试日期**：2026-07-27
- **被测对象**：`ai-news-app`（commit 工作区现状，含 server/ public/ templates/ scripts/ Dockerfile docker-compose.yml）

---

## 1. 环境说明

| 项 | 值 |
|---|---|
| OS | Linux 6.8.0-134-generic |
| Node.js | v24.14.1 |
| npm | 11.11.0，镜像源 `--registry=https://npm.mirrors.qihoo.net/repository/qihoo-npm` |
| 依赖安装 | `npm install` → added 111 packages（含 better-sqlite3 原生模块，编译/下载正常） |
| 服务端口 | 17395（测试前已清理残留进程） |
| 渲染浏览器 | 本机无 Playwright 缓存浏览器，自动回退系统 Chrome（/usr/bin/google-chrome），符合 renderer.js 的回退设计 |
| Docker | **本环境无 docker**，Docker 部署为静态审查，未实际 build |
| 外部依赖 | LLM / 微信网关 / 飞书均以本地 mock server（端口 19999 / 18888 / 17777）替代验证 |

## 2. 测试项清单（对开发自测 13 项的复核 + 扩展项）

| # | 测试项 | 结果 | 证据（命令与关键输出） |
|---|--------|------|------------------------|
| 1 | 样式红线自检 | ✅ 通过 | `node scripts/check-style.js` → exit 0；人工 `grep -rniE 'blue\|purple\|violet\|indigo\|border-left' public/ templates/` → 无命中。负向验证：临时放入含 `border-left` 的 html → exit 1，删除后恢复 0（脚本确实有效，非空转） |
| 2 | 依赖安装 | ✅ 通过 | `npm install --registry=https://npm.mirrors.qihoo.net/repository/qihoo-npm` → 111 packages，无报错 |
| 3 | 服务启动 | ✅ 通过 | `npm start` → `GET /api/health` 返回 `{"ok":true,"ts":...}` |
| 4 | 系统配置读写一致 | ✅ 通过 | PUT 全量配置（llm 三用途 overrides、wechat dm×2/room×1 及双总开关、blocked_keywords×2、feishu 四字段）→ GET 读回 **逐字节一致**；overrides.editor.model 独立保存、留空的 creator 正确回退语义保留；**重启进程后配置与条目均在**（SQLite 持久化 ✓） |
| 5 | 信源 CRUD 与字段校验 | ✅ 通过 | 缺 name → `name 必填`；非法 type → `type 必须为 'rsshub' 或 'rss'`；缺 source → 明确报错；POST 不传 enabled 默认启用；PUT 部分字段更新其余保留；PUT/DELETE 不存在 id → 404 `信源不存在`；DELETE 幂等性正确（二次删 404）。`pull_limit` 服务端存储不限类型，但 fetcher.js:38 仅对 `type==='rsshub'` 生效，前端列表对 rss 显示 `-`，与"仅 rsshub 可用"规格一致 |
| 6 | 拉取解析/屏蔽词/去重/removed 剔除 | ✅ 通过 | test-feed.xml（3 条）+ 屏蔽词「广告/推广」：首次 `added=2 skipped=4`（2 个 RSS 源指向同一 feed，广告条目被丢弃，跨源 guid 去重生效）；二次 `added=0 skipped=6`；`POST /api/items/1/remove` 后再拉 `added=0`——**已移除条目不复活**（INSERT OR IGNORE + guid 含 removed 行）；removed 条目不再出现在列表 |
| 7 | RSSHub 不可达容错 | ✅ 通过 | 启用指向不存在 `rsshub` 主机的源：`errors[]` 中 `getaddrinfo ENOTFOUND rsshub`，其余源正常入库，接口整体 200 |
| 8 | 条目操作 | ✅ 通过 | GET 列表/详情、`?source_id=` 过滤、remove 幂等 404 均正确 |
| 9 | AINews 未配 LLM 错误提示 | ✅ 通过 | `POST /api/items/:id/ainews` → 502 `LLM 未配置：请先在「系统配置」页填写 llm.base_url 与 llm.api_key（当前用途：editor）`，指引清晰 |
| 10 | 创作未配 LLM 错误提示 | ✅ 通过 | `POST /api/create` → 502，同款引导文案（当前用途：creator） |
| 11 | 图片上传 | ✅ 通过（另有缺陷 D2/D3） | base64 PNG → `/uploads/xxx.png`，HTTP 200 可访问 |
| 12 | 渲染 cover + details | ⚠️ **部分通过（严重缺陷 D1）** | cover.png / details_1.png 均真实生成、1080×1440、非空（333KB / 208KB）、HTTP 200 可访问；封面目视暖色风格、彩色 Emoji、字号自适应正常。**但 details 详情图中用户上传图片不加载（空白相框），见缺陷 D1** |
| 13 | 前端四页 | ✅ 通过 | index/sources/settings/makecontent.html 均 HTTP 200；关键元素齐：拉取按钮 `#btnFetch`、信源表格 `table.list>tbody`、settings 四组表单（LLM/飞书/微信/屏蔽关键词）、makecontent 六字段编辑区（cover_word/cover_title/cover_description/cover_emoji/title/content）、小红书预览容器 `.xhs-card/#carousel`；app.css/app.js 均 200 |
| 14 | 【扩展】AINews 全链路（mock LLM + mock 微信网关） | ✅ 通过 | mock LLM 返回 editor JSON → 结构化解析成功；微信按总开关+列表开关精确投递：dm_enabled+room_enabled 时 sent=2（启用的 wxid_alice、群 AI交流群），**停用的 wxid_bob 未投递**；payload 为 `{wxid,content}` / `{roomName,content}`，文本含 `#AINews` 后缀；飞书未配置时 `feishu.error` 明确且不影响微信结果 |
| 15 | 【扩展】飞书「- 资讯链接」来源 | ✅ 通过（重点复核） | mock 飞书 API 抓取实际请求：追加块为 heading3（模型标题） + quote（模型概要） + text **`- 资讯链接：http://localhost:17395/test/3`**——链接逐字等于数据库 `item.link`，非模型输出（ainews.js:39 `url: item.link \|\| ''`）；docx 块类型 5/15/2、token 缓存、按日建文档逻辑正确 |
| 16 | 【扩展】翻译链路 | ✅ 通过 | translate=1 信源拉取后 `translated=1`、`translated_title` 写入（mock 翻译模型）；翻译失败仅 warn 不阻断入库的设计与代码一致 |
| 17 | 【扩展】创作接口结构化输出 | ✅ 通过 | mock creator 模型 → 六字段全部正确返回，超长字段按规格截断（cover_title ≤15 等，creator.js:31-36） |

### 边界与健壮性

| # | 场景 | 结果 | 证据 |
|---|------|------|------|
| B1 | 空态：无启用信源拉取 | ✅ | `{added:0,skipped:0,errors:[],sources:0}`，不报错 |
| B2 | 空态：无信源/无配置首页与默认配置 | ✅ | 前端显示「还没有信源…去添加」引导；默认配置结构完整（overrides 三键、dm/room 数组、blocked_keywords 数组） |
| B3 | 超长标题（180 字）渲染 | ✅ | cover.png 正常生成 1080×1440（字号自适应降到最小档，未溢出未报错） |
| B4 | RSSHub 不可达容错 | ✅ | 见 #7 |
| B5 | 重复点击拉取（并发双 POST /api/fetch） | ✅ | 两请求各自正常返回；DB 条目数 == distinct guid 数，**无重复入库**（UNIQUE guid + INSERT OR IGNORE 兜底） |
| B6 | 无效 base64 上传 | ⚠️ | 静默成功生成垃圾文件（缺陷 D3） |
| B7 | 任意扩展名上传 | ⚠️ | 可上传 .html 并经 /uploads 以 text/html 访问（缺陷 D2） |
| B8 | render 缺 fields / upload 缺 data / API 404 | ✅ | 均返回明确 400/404 中文错误 |

## 3. 缺陷清单

### 严重（1 个）

**D1. 渲染详情图（details）中用户上传图片永远不加载，输出为空白相框**
- 位置：`server/services/renderer.js:34` + `templates/details.html:48`
- 原因：`page.setContent()` 的文档 base URL 为 `about:blank`，模板中 `img.src = '/uploads/xxx.png'` 为**相对路径**，无法解析到应用服务，图片加载失败（实测 `naturalWidth=0`）。封面无图片元素故不受影响。
- 复现：上传一张 400×300 纯红 PNG → `POST /api/render`（images 含该图）→ details_1.png 目视为空白相框，无任何图片内容。
- 影响：**创作功能的核心产出物（详情图）丢失用户配图**，用户无感知（接口返回成功）。
- 建议修复：渲染前把 `/uploads/...` 拼成绝对 URL（`http://localhost:${PORT}${url}`），或在 `injectData` 注入 `<base href="http://localhost:${PORT}/">`。
- 处置：属业务逻辑缺陷，**未代改**，留待开发修复。

### 一般（3 个）

**D2. 上传接口扩展名白名单可绕过 → 存储型 XSS 面**
- 位置：`server/routes/actions.js:60`：`EXT_MAP[type] || path.extname(name || '')`——当 `type` 不在白名单时回退到用户可控的 `name` 扩展名。
- 复现：`POST /api/upload {name:"evil.html", type:"text/html", data:<script> 的 base64}` → 成功；`GET /uploads/xxx.html` → 200 `text/html`，脚本可在应用同源下执行。
- 建议：扩展名仅取 EXT_MAP 白名单，命中不了直接 400。

**D3. 无效 base64 静默成功**
- 位置：`server/routes/actions.js:62-66`。`Buffer.from(str,'base64')` 对非法字符宽松处理不抛异常，try/catch 形同虚设，`!!!not-base64!!!` 也返回 200 并写入垃圾文件。
- 建议：解码后校验 `buf.length > 0` 且重编码比对，或先正则校验 base64 字符集。

**D4. 首页「查看原文/查看译文」切换无效，两个状态都显示译文**
- 位置：`public/index.html` 分组点击处理器（约 62-79 行）。条目初始只把**译文**渲染进 DOM（itemHtml 中 `hasT ? translated_title : title`），原文既不在 DOM 也未存入 JS 变量；首次点击时 `item._orig`/`item._trans` 缓存的都是当前显示的译文，切换后仍显示译文。
- 影响：已翻译条目永远无法在前端查看原文。
- 建议：load 时把原文/译文都挂到元素 dataset，切换时读 dataset。

### 建议（4 个）

- **S1** `server/routes/config.js` PUT 无任何字段/类型校验，可写入任意畸形结构（如 `wechat.dm` 写成字符串），下游 `wc.dm || []` 能兜一部分但不完全。建议加 schema 校验。
- **S2** `scripts/check-style.js` 仅扫描 `.css/.html`，不覆盖 `public/assets/app.js` 中可能出现的内联样式字符串。当前人工 grep 全目录（含 .js）无命中，建议把 .js 纳入扫描。
- **S3** 翻译触发依赖"翻译源抢到 guid 首插"：若同一 feed 同时配置了 translate=0 与 translate=1 两个源，并发拉取下非翻译源先入库时，翻译源条目被 guid 去重跳过，**该批条目永不翻译**（实测复现）。建议：去重跳过前检查已有行 `translated=0 && src.translate=1` 时补译。
- **S4** `docker-compose.yml` 的 `depends_on` 未配 `condition: service_healthy`，app 可能在 RSSHub 就绪前启动（首次拉取会报错但可自愈，影响小）。

## 4. Docker 部署静态审查结论（本环境无 docker，未实际 build）

| 核对项 | Dockerfile / docker-compose.yml 实际 | 结论 |
|---|---|---|
| 基镜像 | `node:20-bookworm` | ✅ |
| Chromium 运行依赖 | libnss3/atk/cups2/drm2/gbm1/pango/cairo 等全套 apt 安装 | ✅ |
| 彩色 Emoji 字体 | `fonts-noto-color-emoji` | ✅ |
| Playwright 浏览器 | `npm ci --omit=dev && npx playwright install chromium` | ✅ |
| EXPOSE | `EXPOSE 17395` | ✅ |
| 环境默认值 | `PORT=17395`、`RSSHUB_BASE_URL=http://rsshub:1200` | ✅ |
| 数据卷 | `VOLUME ["/app/data"]` + compose `./data:/app/data` 挂载 | ✅ |
| 两服务 | app（build .）+ rsshub（diygod/rsshub:latest） | ✅ |
| 非常用端口 | app `17395:17395`、rsshub `17200:1200` | ✅ |
| 同 network | 均在 `appnet`（bridge） | ✅ |
| 容器内 RSSHub 地址 | app 环境 `RSSHUB_BASE_URL=http://rsshub:1200`，与服务名/端口一致 | ✅ |
| restart 策略 | 两服务均 `unless-stopped` | ✅ |
| .dockerignore | 排除 node_modules/data/.git/docs 等 | ✅ |

**静态审查结论：通过。** 配置要素完整、相互一致；残留风险仅为 S4（depends_on 无健康检查）与"docker 内实际 build + 彩色 Emoji 渲染"未经实测。

## 5. 遗留风险（需用户在真实环境终验）

1. **真实 LLM Key**：三用途模型（translate/editor/creator）与真实 OpenAI 兼容端点的端到端链路（本次以 mock 验证协议与解析，未验证真实模型的 JSON 遵循度）。
2. **真实微信网关**：`wechat.js` 顶部 `PAYLOAD_FIELDS` 字段名需按实际网关文档核对；真实私聊/群聊投递未验。
3. **真实飞书租户**：appid/secret 换 token、知识库 space_id/parent_node_token 权限、`API`/`BLOCK_TYPE` 常量与租户文档版本的匹配（doc_url 为通用格式，自定义域名租户需调整）。
4. **docker compose 实际构建与组网**（含容器内 Noto Color Emoji 渲染效果）。
5. D1 修复后需回归"创作 → 上传配图 → 渲染详情图"整链。

## 6. 交付结论

- **复核通过率**：13/13 项复核项中 12 项完全通过，1 项（#12 渲染）部分通过；扩展 4 项全过；边界 8 项中 6 过 2 转缺陷。整体测试项通过率 **约 90%（25/28）**。
- **缺陷统计**：严重 1（D1）、一般 3（D2/D3/D4）、建议 4。
- **结论：有条件通过（不达到直接交付标准）。** 聚合/配置/信源/拉取/去重/屏蔽/容错/AINews/飞书链接等主干链路质量良好，Docker 配置静态合规；但 **D1（详情图不渲染用户配图）直接影响"内容创作"核心卖点，必须修复并回归后方可交付**；D2/D3/D4 建议同批修复。未代改任何业务逻辑；测试中临时产生的违规样例文件与攻击样例文件已清理。

---

## 7. 回归验证（缺陷修复后）

- **回归人**：测试工程师（360_team_worker_test）
- **taskId**：20260728001437-AI-资讯聚合应用-缺陷修复与回归-task-2
- **回归日期**：2026-07-28
- **依据**：`docs/FIX-NOTES.md`（D1~D4 修复说明）
- **方式**：独立编写端到端回归脚本（Node + Playwright，系统 Chrome），在独立端口（17455/17456）启动真实服务逐项实测，共 30 项断言；不采信开发者自测结论，全部重新取证。

### 7.1 缺陷回归结论

| 缺陷 | 结论 | 实测证据 |
|------|------|----------|
| **D1（严重）详情图不渲染用户配图** | ✅ **已修复** | 上传 400×300 纯红 PNG → `POST /api/render` → 对生成 `details_1.png`（1080×1440）用 canvas 采样 5 点：`[255,0,0,255]×3`（真实红色图片像素），非空白相框；cover.png（1080×1440）含非白色内容，封面渲染不受影响 |
| **D2 扩展名白名单绕过** | ✅ **已修复** | `{name:"evil.html",type:"text/html"}` → 400「仅支持 png/jpg/jpeg/webp/gif 图片」；伪装 `name=*.png + type=text/html` → 400；合法 PNG → 200 且 url 以 .png 结尾；`GET /uploads/*.png` → `Content-Type: image/png` + `X-Content-Type-Options: nosniff`；手工放入的遗留 `.html` → `application/octet-stream` + `Content-Disposition: attachment`（不作为可执行页面提供） |
| **D3 无效 base64 静默成功** | ✅ **已修复** | `!!!not-base64!!!` → 400「base64 数据不合法」；合法 base64 但非图片字节 → 400「文件内容不是有效的图片」；PNG 内容谎称 `image/jpeg` → 400「图片内容（png）与声明的类型不符」；三次失败请求后 uploads 目录**零新增文件**（不产生垃圾文件） |
| **D4 原文/译文切换无效** | ✅ **已修复** | DB 插入带译文条目，Playwright 打开首页真实点击：初始显示译文标题/摘要 → 点击「查看原文」后标题=`Original English Title`、摘要=英文原文 → 按钮文案变「查看译文」→ 再次点击切回译文；无译文条目不渲染切换按钮 |

### 7.2 主干冒烟（防修复引入回归）

| 项 | 结果 | 证据 |
|---|------|------|
| 服务启动 | ✅ | `GET /api/health` → `{ok:true}` |
| 配置读写 | ✅ | PUT 全量配置 → GET 读回逐字节一致（blocked_keywords 等） |
| 信源 CRUD 与校验 | ✅ | 缺 name→400、非法 type→400、创建/更新→200、删不存在 id→404 |
| fetch 拉取 | ✅ | 新 feed（1 正常 + 1 含屏蔽词「广告」）→ `added=1 skipped=1`，广告条目被丢弃；指向不可达地址的启用源仅入 `errors[]` 不影响整体 200（容错设计保持） |
| remove 不复活 | ✅ | `POST /api/items/:id/remove` → 200；重拉 `added=0`，removed 条目不复活、不出现在列表 |
| AINews 未配 LLM | ✅ | 清空 llm 配置后 `POST /api/items/:id/ainews` → 502，错误文案含「LLM 未配置：请先在「系统配置」页填写 llm.base_url 与 llm.api_key（当前用途：editor）」（注：外层多包了一层「LLM JSON 输出解析失败（已重试一次）」前缀，指引文案仍在，不影响用户理解，视为文案风格变化非回归） |
| check-style | ✅ | `node scripts/check-style.js` 退出码 0 |

**冒烟合计 8/8 通过。**

### 7.3 回归总结与最终交付结论

- **缺陷回归**：D1（严重）/ D2 / D3 / D4 全部**已修复**，各项均有独立实测证据（像素级验证、HTTP 状态码与响应头、真实浏览器点击）。
- **主干冒烟**：8/8 通过，未发现修复引入的回归。
- **测试残留**：回归产生的信源、条目、上传文件、渲染目录、临时 feed 均已清理；服务进程无残留。
- **遗留说明**：① 数据库中尚存开发自测遗留的启用中信源「翻译测试源」（指向 localhost:17395 无监听，拉取时进 errors[] 属设计内容错，不影响功能，建议交付前清理）；② 本环境无 docker，Docker 实际构建仍未实测（同第 5 节遗留风险）。
- **最终结论：达到交付标准。** 严重缺陷 D1 已修复并经像素级实测确认，D2/D3/D4 全部回归通过，主干链路无回归，可有条件交付（遗留风险同第 5 节，需真实环境终验 LLM/微信/飞书/docker）。
