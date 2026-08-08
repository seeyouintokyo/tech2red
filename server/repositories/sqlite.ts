import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import Database from 'better-sqlite3';

import type { CardDraft, CardDraftInput, CreateSourceInput, NewsItem, NewsItemInput, Repository, RssSettings, Source } from './types';
import { DEFAULT_SOURCES } from './default-sources';

type Row = Record<string, unknown>;
const defaultSettings: RssSettings = { rssHubBaseUrl: 'https://rsshub.app', blockedKeywords: [] };

function mapSource(row: Row): Source {
  return { id: Number(row.id), name: String(row.name), type: row.type as Source['type'], source: String(row.source), enabled: Boolean(row.enabled), pullLimit: Number(row.pull_limit), createdAt: String(row.created_at) };
}

function mapItem(row: Row): NewsItem {
  return { id: Number(row.id), sourceId: Number(row.source_id), sourceName: String(row.source_name), guid: String(row.guid), title: String(row.title), summary: String(row.summary), link: String(row.link), pubDate: row.pub_date ? String(row.pub_date) : null, createdAt: String(row.created_at) };
}

function mapDraft(row: Row): CardDraft {
  return { id: String(row.id), article: JSON.parse(String(row.article_json)), sourceName: String(row.source_name), sourceUrl: String(row.source_url), theme: String(row.theme), style: JSON.parse(String(row.style_json)), createdAt: String(row.created_at), updatedAt: String(row.updated_at) };
}

export function createSqliteRepository(filename: string, options: { seedDefaults?: boolean } = {}): Repository {
  const database = new Database(filename);
  const schemaPath = join(dirname(fileURLToPath(import.meta.url)), 'schema.sql');
  database.exec(readFileSync(schemaPath, 'utf8'));
  const sourceCount = database.prepare('SELECT COUNT(*) AS count FROM sources').get() as { count: number };
  if (options.seedDefaults && Number(sourceCount.count) === 0) {
    const insert = database.prepare('INSERT INTO sources (name, type, source, enabled, pull_limit) VALUES (?, ?, ?, ?, ?)');
    const seed = database.transaction(() => { for (const item of DEFAULT_SOURCES) insert.run(item.name, item.type, item.source, Number(item.enabled), item.pullLimit); });
    seed();
  }

  return {
    async listSources() { return (database.prepare('SELECT * FROM sources ORDER BY id').all() as Row[]).map(mapSource); },
    async getSource(id) { const row = database.prepare('SELECT * FROM sources WHERE id = ?').get(id) as Row | undefined; return row ? mapSource(row) : null; },
    async createSource(input) {
      const result = database.prepare('INSERT INTO sources (name, type, source, enabled, pull_limit) VALUES (?, ?, ?, ?, ?)').run(input.name, input.type, input.source, Number(input.enabled), input.pullLimit);
      return mapSource(database.prepare('SELECT * FROM sources WHERE id = ?').get(result.lastInsertRowid) as Row);
    },
    async updateSource(id, input) {
      const result = database.prepare('UPDATE sources SET name = ?, type = ?, source = ?, enabled = ?, pull_limit = ? WHERE id = ?').run(input.name, input.type, input.source, Number(input.enabled), input.pullLimit, id);
      if (!result.changes) return null;
      return mapSource(database.prepare('SELECT * FROM sources WHERE id = ?').get(id) as Row);
    },
    async deleteSource(id) { return database.prepare('DELETE FROM sources WHERE id = ?').run(id).changes > 0; },
    async listItems() { return (database.prepare('SELECT items.*, sources.name AS source_name FROM items JOIN sources ON sources.id = items.source_id ORDER BY COALESCE(items.pub_date, items.created_at) DESC, items.id DESC').all() as Row[]).map(mapItem); },
    async getItem(id) { const row = database.prepare('SELECT items.*, sources.name AS source_name FROM items JOIN sources ON sources.id = items.source_id WHERE items.id = ?').get(id) as Row | undefined; return row ? mapItem(row) : null; },
    async removeItem(id) { return database.prepare('DELETE FROM items WHERE id = ?').run(id).changes > 0; },
    async upsertItems(items: NewsItemInput[]) {
      const insert = database.prepare('INSERT OR IGNORE INTO items (source_id, guid, title, summary, link, pub_date) VALUES (?, ?, ?, ?, ?, ?)');
      const transaction = database.transaction((values: NewsItemInput[]) => values.reduce((added, item) => added + insert.run(item.sourceId, item.guid, item.title, item.summary, item.link, item.pubDate).changes, 0));
      const added = transaction(items);
      return { added, skipped: items.length - added };
    },
    async createDraft(input: CardDraftInput) {
      const id = randomUUID();
      const now = new Date().toISOString();
      database.prepare('INSERT INTO drafts (id, article_json, source_name, source_url, theme, style_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(id, JSON.stringify(input.article), input.sourceName, input.sourceUrl, input.theme, JSON.stringify(input.style), now, now);
      return { id, ...input, createdAt: now, updatedAt: now };
    },
    async getDraft(id) { const row = database.prepare('SELECT * FROM drafts WHERE id = ?').get(id) as Row | undefined; return row ? mapDraft(row) : null; },
    async getRssSettings() { const row = database.prepare("SELECT value_json FROM settings WHERE key = 'rss'").get() as Row | undefined; return row ? JSON.parse(String(row.value_json)) : defaultSettings; },
    async saveRssSettings(settings) { database.prepare("INSERT INTO settings (key, value_json) VALUES ('rss', ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json").run(JSON.stringify(settings)); return settings; },
    async close() { database.close(); },
  };
}
