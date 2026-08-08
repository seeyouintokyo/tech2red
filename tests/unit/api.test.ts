import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { afterEach, describe, expect, it } from 'vitest';

import { createApp } from '../../server/app';
import { createSqliteRepository } from '../../server/repositories/sqlite';

const directories: string[] = [];
afterEach(() => { for (const directory of directories.splice(0)) rmSync(directory, { recursive: true, force: true }); });

describe('News to Card API', () => {
  it('runs the source-to-draft workflow', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'news-to-card-api-'));
    directories.push(directory);
    const repository = createSqliteRepository(join(directory, 'test.db'));
    const xml = `<?xml version="1.0"?><rss version="2.0"><channel><title>Fixture</title><item><guid>one</guid><title>Fixture title</title><description>Fixture summary</description><link>https://example.com/item</link></item></channel></rss>`;
    const app = createApp({ repository, fetchText: async () => xml });

    await request(app).post('/api/sources').send({ name: 'Test', type: 'rss', source: 'https://example.com/feed.xml', enabled: true, pullLimit: 10 }).expect(201);
    await request(app).post('/api/fetch').expect(200).expect(({ body }) => {
      expect(body).toMatchObject({ sources: 1, failed: 0, added: 1 });
    });
    const items = await request(app).get('/api/items').expect(200);
    const draft = await request(app).post(`/api/items/${items.body[0].id}/card-draft`).expect(201);
    expect(draft.body.article.title).toBe('Fixture title');
    expect(draft.body.article.blocks[0].text).toBe('Fixture summary');
    expect(draft.body.sourceUrl).toBe('https://example.com/item');
    await request(app).get(`/api/drafts/${draft.body.id}`).expect(200);

    await request(app).put('/api/settings/rss').send({ rssHubBaseUrl: 'https://rsshub.app', blockedKeywords: [' 广告 ', ''] }).expect(200).expect(({ body }) => {
      expect(body.blockedKeywords).toEqual(['广告']);
    });
    await repository.close();
  });

  it('returns structured validation errors', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'news-to-card-api-'));
    directories.push(directory);
    const repository = createSqliteRepository(join(directory, 'test.db'));
    const app = createApp({ repository });
    await request(app).post('/api/sources').send({ name: '' }).expect(400).expect(({ body }) => {
      expect(body.error).toMatchObject({ code: 'VALIDATION_ERROR' });
    });
    await repository.close();
  });

  it('configures an OpenAI-compatible LLM without returning the API key', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'news-to-card-api-'));
    directories.push(directory);
    const repository = createSqliteRepository(join(directory, 'test.db'));
    const app = createApp({ repository });

    await request(app).get('/api/settings/ai').expect(200).expect(({ body }) => {
      expect(body).toHaveProperty('configured');
      expect(body).not.toHaveProperty('apiKey');
    });
    await request(app).put('/api/settings/ai').send({ baseUrl: 'https://api.openai.com/v1', apiKey: 'secret', model: 'gpt-4o-mini' }).expect(200).expect(({ body }) => {
      expect(body).toMatchObject({ baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini', configured: true });
      expect(body).not.toHaveProperty('apiKey');
    });
    await request(app).get('/api/settings/ai').expect(200).expect(({ body }) => {
      expect(body).toMatchObject({ baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini', configured: true });
      expect(body).not.toHaveProperty('apiKey');
    });
    await repository.close();
  });
});
