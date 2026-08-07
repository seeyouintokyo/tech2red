// 资讯条目：列表 / 移除 / AINews
const express = require('express');
const { db, getSettings } = require('../db');
const { runAinews } = require('../services/ainews');

const router = express.Router();

// 列表：按信源分组需要的数据一次返回；removed=1 的不返回
router.get('/', (req, res) => {
  const { source_id } = req.query;
  let rows;
  if (source_id) {
    rows = db.prepare('SELECT * FROM items WHERE removed = 0 AND source_id = ? ORDER BY id DESC LIMIT 500')
      .all(source_id);
  } else {
    rows = db.prepare('SELECT * FROM items WHERE removed = 0 ORDER BY id DESC LIMIT 500').all();
  }
  res.json(rows);
});

router.get('/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM items WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: '条目不存在' });
  res.json(row);
});

router.post('/:id/remove', (req, res) => {
  const info = db.prepare('UPDATE items SET removed = 1 WHERE id = ?').run(req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: '条目不存在' });
  res.json({ ok: true });
});

router.post('/:id/ainews', async (req, res) => {
  const item = db.prepare('SELECT * FROM items WHERE id = ?').get(req.params.id);
  if (!item) return res.status(404).json({ error: '条目不存在' });
  try {
    const result = await runAinews(getSettings(), item);
    res.json(result);
  } catch (e) {
    res.status(502).json({ error: e.message });
  }
});

module.exports = router;
