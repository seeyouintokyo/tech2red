// 渲染服务：Playwright (chromium) 打开 HTML 模板截图生成 PNG
// 模板内 JS 实现字号自适应（见 templates/*.html），本服务只负责注入数据与截图
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { DATA_DIR } = require('../db');

const TEMPLATES_DIR = path.join(__dirname, '..', '..', 'templates');
const WIDTH = 1080;
const HEIGHT = 1440;
// 模板内 /uploads 等相对路径以 setContent 的 about:blank 为 base 无法解析，
// 注入 <base href> 指向本服务，使用户上传图片可加载（D1 修复）
const PORT = parseInt(process.env.PORT, 10) || 17395;
const BASE_HREF = `http://127.0.0.1:${PORT}/`;

async function launchBrowser() {
  const args = ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none'];
  if (process.env.CHROME_PATH) {
    return chromium.launch({ executablePath: process.env.CHROME_PATH, args });
  }
  try {
    return await chromium.launch({ args }); // docker 内使用 playwright 安装的 chromium
  } catch (e) {
    return chromium.launch({ channel: 'chrome', args }); // 本地回退到系统 Chrome
  }
}

function injectData(html, data) {
  // 转义 < 防止数据中的 </script> 破坏文档结构
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  return html.replace('<head>', `<head><base href="${BASE_HREF}"><script>window.__DATA__ = ${json};</script>`);
}

async function renderPage(browser, templateFile, data, outPath) {
  const html = fs.readFileSync(path.join(TEMPLATES_DIR, templateFile), 'utf8');
  const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT } });
  try {
    await page.setContent(injectData(html, data), { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts && document.fonts.ready);
    await page.screenshot({ path: outPath, clip: { x: 0, y: 0, width: WIDTH, height: HEIGHT } });
  } finally {
    await page.close();
  }
}

// fields: {cover_word, cover_title, cover_description, cover_emoji, title, content}
// images: 用户上传图片的 url 列表（/uploads/xxx）
// 生成到 data/generated/<renderId>/，返回可访问 url 列表
async function render(renderId, fields, images) {
  const outDir = path.join(DATA_DIR, 'generated', renderId);
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await launchBrowser();
  try {
    await renderPage(browser, 'cover.html', {
      word: fields.cover_word,
      title: fields.cover_title,
      description: fields.cover_description,
      emoji: fields.cover_emoji
    }, path.join(outDir, 'cover.png'));

    const urls = [`/generated/${renderId}/cover.png`];
    const list = Array.isArray(images) ? images : [];
    for (let i = 0; i < list.length; i++) {
      const name = `details_${i + 1}.png`;
      await renderPage(browser, 'details.html', {
        image: list[i],
        index: i + 1,
        total: list.length,
        title: fields.title
      }, path.join(outDir, name));
      urls.push(`/generated/${renderId}/${name}`);
    }
    return urls;
  } finally {
    await browser.close();
  }
}

module.exports = { render };
