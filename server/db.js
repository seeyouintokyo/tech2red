// SQLite 持久化层：信源、资讯条目、系统配置
const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(path.join(DATA_DIR, 'uploads'), { recursive: true });
fs.mkdirSync(path.join(DATA_DIR, 'generated'), { recursive: true });

const db = new Database(path.join(DATA_DIR, 'app.db'));
db.pragma('journal_mode = WAL');

db.exec(`
CREATE TABLE IF NOT EXISTS sources (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('rsshub','rss')),
  source TEXT NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 1,
  pull_limit INTEGER NOT NULL DEFAULT 10,
  translate INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source_id INTEGER NOT NULL REFERENCES sources(id),
  guid TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  summary TEXT DEFAULT '',
  link TEXT DEFAULT '',
  pub_date TEXT DEFAULT '',
  translated_title TEXT DEFAULT '',
  translated_summary TEXT DEFAULT '',
  translated INTEGER NOT NULL DEFAULT 0,
  removed INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS config (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
`);

const DEFAULT_SETTINGS = {
  llm: {
    base_url: '',
    api_key: '',
    model: '',
    // 三个用途可用 overrides 覆盖通用 model（留空则回退到通用 model）
    overrides: {
      translate: { model: '' },
      editor: { model: '' },
      creator: { model: '' }
    }
  },
  feishu: { appid: '', secret: '', space_id: '', parent_node_token: '' },
  wechat: {
    gateway_url: '',
    dm: [],        // [{ wxid, enabled }]
    room: [],      // [{ roomName, enabled }]
    dm_enabled: false,
    room_enabled: false
  },
  blocked_keywords: []
};

function deepMerge(base, patch) {
  if (patch === undefined || patch === null) return base;
  if (Array.isArray(base) || Array.isArray(patch)) return patch;
  if (typeof base === 'object' && typeof patch === 'object') {
    const out = { ...base };
    for (const k of Object.keys(patch)) out[k] = deepMerge(base[k], patch[k]);
    return out;
  }
  return patch;
}

function getSettings() {
  const row = db.prepare("SELECT value FROM config WHERE key = 'settings'").get();
  const stored = row ? JSON.parse(row.value) : {};
  return deepMerge(DEFAULT_SETTINGS, stored);
}

function saveSettings(patch) {
  const merged = deepMerge(getSettings(), patch);
  db.prepare("INSERT INTO config (key, value) VALUES ('settings', ?) " +
    "ON CONFLICT(key) DO UPDATE SET value = excluded.value")
    .run(JSON.stringify(merged));
  return merged;
}

module.exports = { db, DATA_DIR, getSettings, saveSettings, DEFAULT_SETTINGS };
