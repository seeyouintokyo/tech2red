# FIX-NOTES — 测试验收缺陷修复说明

- **修复人**：全栈开发工程师（360_team_worker_coder）
- **taskId**：20260728001437-AI-资讯聚合应用-缺陷修复与回归-task-1
- **修复日期**：2026-07-28
- **对应报告**：`docs/TEST-REPORT.md` 缺陷清单 D1（严重）/ D2 / D3 / D4

验证方式：临时端到端脚本（Node + Playwright，系统 Chrome）启动真实服务逐项实测，共 16 项断言全部通过；脚本运行完毕后已清理测试数据与残留进程。关键输出摘录见各项「验证证据」。

---

## D1（严重）详情图 details 中用户上传图片永远不加载

**原因**：`server/services/renderer.js` 用 `page.setContent()` 注入模板，文档 base URL 为 `about:blank`，模板内 `/uploads/xxx.png` 相对路径无法解析到应用服务，图片加载失败（`naturalWidth=0`），输出为空白相框。

**改法**（`server/services/renderer.js`）：采用报告建议方案——`injectData()` 在 `<head>` 注入 `<base href="http://127.0.0.1:${PORT}/">`（PORT 取 `process.env.PORT`，默认 17395）。模板内所有相对路径（含未来新增资源）均可解析到本服务。cover 与 details 共用同一渲染路径，一并覆盖；cover 模板无图片元素，回归确认不受影响。

**验证证据**：上传 400×300 纯红 PNG → `POST /api/render`（images 含该图）→ 用 Playwright canvas 对生成的 `details_1.png` 中心区域采样 3 个像素点：
```
D1.1 /api/render 成功返回 — ["/generated/.../cover.png","/generated/.../details_1.png"]
D1.2 details PNG 中心区域像素为纯红 — 1080x1440 采样=[[255,0,0,255],[255,0,0,255],[255,0,0,255]]
D1.3 cover PNG 正常渲染（1080x1440 且含非白色内容） — {"w":1080,"h":1440,"nonWhite":432}
```
红色图片区域真实渲染，非空白相框；cover 回归正常。

## D2 上传接口扩展名白名单可绕过（存储型 XSS 面）

**原因**：`server/routes/actions.js` 中 `EXT_MAP[type] || path.extname(name || '')`，`type` 不在白名单时回退到用户可控的 `name` 扩展名，可上传 `.html` 并经 `/uploads` 以 `text/html` 同源执行脚本。

**改法**：
1. `server/routes/actions.js`：扩展名**仅**取自 MIME 白名单 `EXT_MAP`（image/png/jpeg/gif/webp），`type` 不在白名单直接 `400` 拒绝，不再回退 `name`。
2. `server/index.js`：`/uploads` 静态响应按扩展名白名单强制输出 `Content-Type`（png/jpg/jpeg/gif/webp），统一加 `X-Content-Type-Options: nosniff`；白名单外（如修复前遗留的 .html）一律 `application/octet-stream` + `Content-Disposition: attachment`，不作为可执行页面提供。

**验证证据**：
```
D2.1 {name:"evil.html",type:"text/html"} → HTTP 400 {"error":"仅支持 png/jpg/jpeg/webp/gif 图片..."}
D2.2 name=evil.html 但 type=image/png 的合法图片 → 200，url 以 .png 结尾
D2.3 GET /uploads/*.png → Content-Type: image/png
D2.4 GET /uploads/*.png → X-Content-Type-Options: nosniff
D2.5 手工放入的遗留 legacy-evil.html → Content-Type: application/octet-stream + Content-Disposition: attachment
```

## D3 无效 base64 上传静默成功生成垃圾文件

**原因**：`Buffer.from(str,'base64')` 对非法字符宽松处理不抛异常，`!!!not-base64!!!` 也能解码出垃圾字节并写入文件，接口返回 200。

**改法**（`server/routes/actions.js`）：三重校验——
1. base64 字符集与长度严格校验（去空白后须匹配 `^[A-Za-z0-9+/]*={0,2}$` 且长度为 4 的倍数）；
2. 解码后 `buf.length > 0`；
3. **魔数嗅探**（`sniffImage`）：PNG（`89 50 4E 47…`）/ JPEG（`FF D8 FF`）/ GIF（`GIF87a|GIF89a`）/ WEBP（`RIFF…WEBP`）文件头必须匹配其一，且识别出的格式必须与 `type` 声明一致，否则 `400` 并给出明确中文错误。

**验证证据**：
```
D3.1 "!!!not-base64!!!" → HTTP 400 base64 数据不合法
D3.2 合法 base64 但非图片字节 → HTTP 400 文件内容不是有效的图片（需为 PNG/JPEG/WEBP/GIF）
D3.3 PNG 内容声称 image/jpeg → HTTP 400 图片内容（png）与声明的类型（image/jpeg）不符
D3.4 合法 PNG → HTTP 200 正常上传
```

## D4 首页「查看原文/译文」切换无效（两侧都显示译文）

**原因**：`public/index.html` 的 `itemHtml()` 只把**译文**渲染进 DOM，原文既不在 DOM 也未存入 JS 变量；切换处理器里 `item._orig`/`item._trans` 首次缓存的都是当前显示的译文，切换后仍显示译文。

**改法**（`public/index.html`）：`itemHtml()` 把原文与译文两份标题/摘要分别挂到元素 `data-orig-t`/`data-orig-s`/`data-trans-t`/`data-trans-s`（经 `esc()` 属性转义）；点击处理器改为直接读 `dataset` 切换显示，不再依赖 DOM 缓存。无译文条目本就不渲染切换按钮（`hasT` 条件），保持不变。列表接口本身 `SELECT *` 已返回原文与译文，无需改动。

**验证证据**（DB 插入带译文条目，Playwright 打开首页真实点击）：
```
D4.1 初始显示译文 — 已翻译中文标题
D4.2 点击「查看原文」→ 标题=Original English Title，摘要=Original summary EN
D4.3 按钮文案变为「查看译文」
D4.4 再次点击切回译文 — 已翻译中文标题
```

---

## 回归确认

| 项 | 结果 |
|---|---|
| `node scripts/check-style.js` | ✅ 退出码 0：「样式红线检查通过：public/ 与 templates/ 未发现禁用样式」 |
| 端到端断言 | ✅ 16/16 通过（D1×3 + D2×5 + D3×4 + D4×4） |
| 前端兼容性 | ✅ `makecontent.html` 上传传 `file.type` 真实 MIME，白名单内图片不受影响；非白名单类型（如 SVG）会被 400 拒绝并 toast 提示（符合安全预期） |
| 测试数据清理 | ✅ D4 测试条目/信源、遗留攻击样例文件、测试进程均已清理 |
