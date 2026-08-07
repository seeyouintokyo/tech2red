// 拉取 / 创作 / 渲染 / 上传
const express = require('express');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { db, DATA_DIR, getSettings } = require('../db');
const { fetchAll } = require('../services/fetcher');
const { createContent } = require('../services/creator');
const { render } = require('../services/renderer');

const router = express.Router();

// 并发拉取所有 enabled 信源
router.post('/fetch', async (req, res) => {
  try {
    res.json(await fetchAll(getSettings()));
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// 创作内容：非图片文本送 creator 模型
router.post('/create', async (req, res) => {
  const { item_id, extra_info, images } = req.body || {};
  let item = null;
  if (item_id) {
    item = db.prepare('SELECT * FROM items WHERE id = ?').get(item_id);
    if (!item) return res.status(404).json({ error: '条目不存在' });
  }
  try {
    const fields = await createContent(getSettings(), {
      item, extraInfo: extra_info, imageCount: Array.isArray(images) ? images.length : 0
    });
    res.json(fields);
  } catch (e) {
    res.status(502).json({ error: e.message });
  }
});

// 渲染：接收编辑后的字段 + 图片列表 → 生成 PNG
router.post('/render', async (req, res) => {
  const { fields, images } = req.body || {};
  if (!fields || typeof fields !== 'object') {
    return res.status(400).json({ error: 'fields 必填（cover_word/cover_title/cover_description/cover_emoji/title/content）' });
  }
  const renderId = `${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
  try {
    const urls = await render(renderId, fields, images || []);
    res.json({ id: renderId, images: urls });
  } catch (e) {
    res.status(500).json({ error: `渲染失败：${e.message}` });
  }
});

// 图片上传（base64 JSON，兼容粘贴与文件选择转 base64 的前端实现）
// D2：扩展名严格取自 MIME 白名单，不回退到用户可控的 name，杜绝 .html 等上传
const EXT_MAP = { 'image/png': '.png', 'image/jpeg': '.jpg', 'image/gif': '.gif', 'image/webp': '.webp' };

// D3：按文件魔数识别真实图片格式，防止无效 base64 静默生成垃圾文件
function sniffImage(buf) {
  if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 &&
      buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a) return 'png';
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.length >= 6 && /^GIF8[79]a/.test(buf.toString('ascii', 0, 6))) return 'gif';
  if (buf.length >= 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return null;
}

router.post('/upload', (req, res) => {
  const { name, type, data } = req.body || {};
  if (!data) return res.status(400).json({ error: 'data（base64）必填' });
  const ext = EXT_MAP[type];
  if (!ext) return res.status(400).json({ error: '仅支持 png/jpg/jpeg/webp/gif 图片（type 必须为 image/png、image/jpeg、image/gif、image/webp）' });
  const b64 = String(data).replace(/^data:[^,]*,/, '').replace(/\s/g, '');
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(b64) || b64.length % 4 !== 0) {
    return res.status(400).json({ error: 'base64 数据不合法' });
  }
  const buf = Buffer.from(b64, 'base64');
  if (buf.length === 0) return res.status(400).json({ error: '图片内容为空' });
  if (buf.length > 10 * 1024 * 1024) return res.status(413).json({ error: '图片不能超过 10MB' });
  const fmt = sniffImage(buf);
  if (!fmt) return res.status(400).json({ error: '文件内容不是有效的图片（需为 PNG/JPEG/WEBP/GIF）' });
  if (fmt !== ext.slice(1)) return res.status(400).json({ error: `图片内容（${fmt}）与声明的类型（${type}）不符` });
  const fname = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`;
  fs.writeFileSync(path.join(DATA_DIR, 'uploads', fname), buf);
  res.json({ url: `/uploads/${fname}` });
});

module.exports = router;
