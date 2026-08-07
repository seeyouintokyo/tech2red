// 信源拉取服务：并发拉取 enabled 信源 → 屏蔽关键词过滤 → 去重入库 → 可选翻译
const crypto = require('crypto');
const Parser = require('rss-parser');
const { db } = require('../db');
const { translateItem } = require('./translate');

const parser = new Parser({
  timeout: 20000,
  headers: { 'User-Agent': 'ai-news-aggregator/1.0' }
});

const RSSHUB_BASE = (process.env.RSSHUB_BASE_URL || 'http://rsshub:1200').replace(/\/+$/, '');

function buildUrl(src) {
  if (src.type === 'rsshub') {
    const route = src.source.startsWith('/') ? src.source : '/' + src.source;
    return RSSHUB_BASE + route;
  }
  return src.source;
}

function guidOf(entry) {
  const raw = entry.guid || entry.id || entry.link || `${entry.title}|${entry.pubDate || entry.isoDate || ''}`;
  return crypto.createHash('sha256').update(String(raw)).digest('hex');
}

function isBlocked(entry, keywords) {
  if (!keywords || keywords.length === 0) return false;
  const hay = `${entry.title || ''}\n${entry.contentSnippet || entry.content || ''}`.toLowerCase();
  return keywords.some(k => k && hay.includes(String(k).toLowerCase()));
}

async function fetchOne(src, settings) {
  const url = buildUrl(src);
  const feed = await parser.parseURL(url);
  let entries = feed.items || [];
  if (src.type === 'rsshub' && src.pull_limit > 0) entries = entries.slice(0, src.pull_limit);

  const insert = db.prepare(`INSERT OR IGNORE INTO items
    (source_id, guid, title, summary, link, pub_date) VALUES (?, ?, ?, ?, ?, ?)`);
  const findByGuid = db.prepare('SELECT * FROM items WHERE guid = ?');
  const markTranslated = db.prepare(
    'UPDATE items SET translated_title = ?, translated_summary = ?, translated = 1 WHERE id = ?');

  let added = 0, skipped = 0;
  for (const e of entries) {
    if (isBlocked(e, settings.blocked_keywords)) { skipped++; continue; }
    const guid = guidOf(e);
    const summary = (e.contentSnippet || e.content || '').replace(/\s+/g, ' ').trim().slice(0, 800);
    const info = insert.run(src.id, guid, e.title || '(无标题)', summary, e.link || '',
      e.isoDate || e.pubDate || '');
    if (info.changes === 0) { skipped++; continue; } // 去重：guid 已存在（含已 removed 的，不再返回）
    added++;
    // 翻译：仅对 translate=1 的信源；失败不影响入库
    if (src.translate) {
      try {
        const row = findByGuid.get(guid);
        const t = await translateItem(settings, row);
        markTranslated.run(t.translated_title, t.translated_summary, row.id);
      } catch (err) {
        console.warn(`[translate] 条目翻译失败（${src.name}）：${err.message}`);
      }
    }
  }
  return { added, skipped };
}

// 并发拉取所有 enabled 信源，单源失败不影响整体
async function fetchAll(settings) {
  const sources = db.prepare('SELECT * FROM sources WHERE enabled = 1').all();
  if (sources.length === 0) return { added: 0, skipped: 0, errors: [], sources: 0 };
  const results = await Promise.allSettled(sources.map(s => fetchOne(s, settings)));
  let added = 0, skipped = 0;
  const errors = [];
  results.forEach((r, i) => {
    if (r.status === 'fulfilled') { added += r.value.added; skipped += r.value.skipped; }
    else errors.push({ source: sources[i].name, message: r.reason.message });
  });
  return { added, skipped, errors, sources: sources.length };
}

module.exports = { fetchAll, buildUrl };
