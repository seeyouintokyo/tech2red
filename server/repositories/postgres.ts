import { randomUUID } from 'node:crypto';
import { neon } from '@neondatabase/serverless';
import type { CardDraft, CardDraftInput, NewsItem, NewsItemInput, Repository, RssSettings, Source } from './types';
import { DEFAULT_SOURCES } from './default-sources';

type Row = Record<string, unknown>;
const defaults: RssSettings = { rssHubBaseUrl: 'https://rsshub.app', blockedKeywords: [] };
const source = (row: Row): Source => ({ id: Number(row.id), name: String(row.name), type: row.type as Source['type'], source: String(row.source), enabled: Boolean(row.enabled), pullLimit: Number(row.pull_limit), createdAt: new Date(String(row.created_at)).toISOString() });
const item = (row: Row): NewsItem => ({ id: Number(row.id), sourceId: Number(row.source_id), sourceName: String(row.source_name), guid: String(row.guid), title: String(row.title), summary: String(row.summary), link: String(row.link), pubDate: row.pub_date ? new Date(String(row.pub_date)).toISOString() : null, createdAt: new Date(String(row.created_at)).toISOString() });
const draft = (row: Row): CardDraft => ({ id: String(row.id), article: row.article_json as CardDraft['article'], sourceName: String(row.source_name), sourceUrl: String(row.source_url), theme: String(row.theme), style: row.style_json as Record<string, unknown>, createdAt: new Date(String(row.created_at)).toISOString(), updatedAt: new Date(String(row.updated_at)).toISOString() });

export function createPostgresRepository(databaseUrl: string): Repository {
  const sql = neon(databaseUrl);
  const ready = (async () => {
    await sql`CREATE TABLE IF NOT EXISTS sources (id BIGSERIAL PRIMARY KEY, name TEXT NOT NULL, type TEXT NOT NULL CHECK (type IN ('rss','rsshub')), source TEXT NOT NULL, enabled BOOLEAN NOT NULL DEFAULT TRUE, pull_limit INTEGER NOT NULL DEFAULT 20, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`;
    await sql`CREATE TABLE IF NOT EXISTS items (id BIGSERIAL PRIMARY KEY, source_id BIGINT NOT NULL REFERENCES sources(id) ON DELETE CASCADE, guid TEXT NOT NULL, title TEXT NOT NULL, summary TEXT NOT NULL DEFAULT '', link TEXT NOT NULL DEFAULT '', pub_date TIMESTAMPTZ, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), UNIQUE(source_id,guid))`;
    await sql`CREATE TABLE IF NOT EXISTS drafts (id UUID PRIMARY KEY, article_json JSONB NOT NULL, source_name TEXT NOT NULL, source_url TEXT NOT NULL, theme TEXT NOT NULL, style_json JSONB NOT NULL, created_at TIMESTAMPTZ NOT NULL, updated_at TIMESTAMPTZ NOT NULL)`;
    await sql`CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value_json JSONB NOT NULL)`;
    const counts = await sql`SELECT COUNT(*)::int AS count FROM sources` as Array<{ count: number }>;
    if (Number(counts[0]?.count ?? 0) === 0) {
      for (const item of DEFAULT_SOURCES) await sql`INSERT INTO sources (name,type,source,enabled,pull_limit) VALUES (${item.name},${item.type},${item.source},${item.enabled},${item.pullLimit})`;
    }
  })();
  return {
    async listSources() { await ready; return (await sql`SELECT * FROM sources ORDER BY id` as Row[]).map(source); },
    async getSource(id) { await ready; const rows = await sql`SELECT * FROM sources WHERE id = ${id}` as Row[]; return rows[0] ? source(rows[0]) : null; },
    async createSource(input) { await ready; const rows = await sql`INSERT INTO sources (name,type,source,enabled,pull_limit) VALUES (${input.name},${input.type},${input.source},${input.enabled},${input.pullLimit}) RETURNING *` as Row[]; return source(rows[0]); },
    async updateSource(id, input) { await ready; const rows = await sql`UPDATE sources SET name=${input.name},type=${input.type},source=${input.source},enabled=${input.enabled},pull_limit=${input.pullLimit} WHERE id=${id} RETURNING *` as Row[]; return rows[0] ? source(rows[0]) : null; },
    async deleteSource(id) { await ready; const rows = await sql`DELETE FROM sources WHERE id=${id} RETURNING id` as Row[]; return rows.length > 0; },
    async listItems() { await ready; return (await sql`SELECT items.*,sources.name AS source_name FROM items JOIN sources ON sources.id=items.source_id ORDER BY COALESCE(items.pub_date,items.created_at) DESC,items.id DESC` as Row[]).map(item); },
    async getItem(id) { await ready; const rows = await sql`SELECT items.*,sources.name AS source_name FROM items JOIN sources ON sources.id=items.source_id WHERE items.id=${id}` as Row[]; return rows[0] ? item(rows[0]) : null; },
    async removeItem(id) { await ready; const rows = await sql`DELETE FROM items WHERE id=${id} RETURNING id` as Row[]; return rows.length > 0; },
    async upsertItems(values: NewsItemInput[]) { await ready; let added = 0; for (const value of values) { const rows = await sql`INSERT INTO items (source_id,guid,title,summary,link,pub_date) VALUES (${value.sourceId},${value.guid},${value.title},${value.summary},${value.link},${value.pubDate}) ON CONFLICT (source_id,guid) DO NOTHING RETURNING id` as Row[]; added += rows.length; } return { added, skipped: values.length - added }; },
    async createDraft(input: CardDraftInput) { await ready; const id = randomUUID(), now = new Date().toISOString(); const rows = await sql`INSERT INTO drafts (id,article_json,source_name,source_url,theme,style_json,created_at,updated_at) VALUES (${id},${JSON.stringify(input.article)}::jsonb,${input.sourceName},${input.sourceUrl},${input.theme},${JSON.stringify(input.style)}::jsonb,${now},${now}) RETURNING *` as Row[]; return draft(rows[0]); },
    async getDraft(id) { await ready; const rows = await sql`SELECT * FROM drafts WHERE id=${id}` as Row[]; return rows[0] ? draft(rows[0]) : null; },
    async getRssSettings() { await ready; const rows = await sql`SELECT value_json FROM settings WHERE key='rss'` as Row[]; return rows[0] ? rows[0].value_json as RssSettings : defaults; },
    async saveRssSettings(settings) { await ready; await sql`INSERT INTO settings (key,value_json) VALUES ('rss',${JSON.stringify(settings)}::jsonb) ON CONFLICT(key) DO UPDATE SET value_json=EXCLUDED.value_json`; return settings; },
    async close() { await ready; },
  };
}
