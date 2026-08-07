// 信源 CRUD
const express = require('express');
const { db } = require('../db');

const router = express.Router();

function validate(body) {
  const errors = [];
  if (!body.name || !String(body.name).trim()) errors.push('name 必填');
  if (!['rsshub', 'rss'].includes(body.type)) errors.push("type 必须为 'rsshub' 或 'rss'");
  if (!body.source || !String(body.source).trim()) errors.push('source 必填（rsshub 填路由，rss 填完整 URL）');
  return errors;
}

router.get('/', (req, res) => {
  res.json(db.prepare('SELECT * FROM sources ORDER BY id DESC').all());
});

router.post('/', (req, res) => {
  const b = req.body || {};
  const errors = validate(b);
  if (errors.length) return res.status(400).json({ error: errors.join('；') });
  const info = db.prepare(`INSERT INTO sources (name, type, source, enabled, pull_limit, translate)
    VALUES (?, ?, ?, ?, ?, ?)`).run(
    String(b.name).trim(), b.type, String(b.source).trim(),
    b.enabled === undefined ? 1 : (b.enabled ? 1 : 0),
    Math.max(0, parseInt(b.pull_limit, 10) || 0),
    b.translate ? 1 : 0
  );
  res.json(db.prepare('SELECT * FROM sources WHERE id = ?').get(info.lastInsertRowid));
});

router.put('/:id', (req, res) => {
  const cur = db.prepare('SELECT * FROM sources WHERE id = ?').get(req.params.id);
  if (!cur) return res.status(404).json({ error: '信源不存在' });
  const b = { ...cur, ...req.body };
  const errors = validate(b);
  if (errors.length) return res.status(400).json({ error: errors.join('；') });
  db.prepare(`UPDATE sources SET name=?, type=?, source=?, enabled=?, pull_limit=?, translate=? WHERE id=?`)
    .run(String(b.name).trim(), b.type, String(b.source).trim(),
      b.enabled ? 1 : 0, Math.max(0, parseInt(b.pull_limit, 10) || 0), b.translate ? 1 : 0, cur.id);
  res.json(db.prepare('SELECT * FROM sources WHERE id = ?').get(cur.id));
});

router.delete('/:id', (req, res) => {
  const info = db.prepare('DELETE FROM sources WHERE id = ?').run(req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: '信源不存在' });
  res.json({ ok: true });
});

module.exports = router;
