// 系统配置读写（运行时可改、重启保留，存 SQLite config 表）
const express = require('express');
const { getSettings, saveSettings } = require('../db');

const router = express.Router();

router.get('/', (req, res) => {
  res.json(getSettings());
});

router.put('/', (req, res) => {
  try {
    res.json(saveSettings(req.body || {}));
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

module.exports = router;
