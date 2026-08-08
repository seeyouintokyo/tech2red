import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { afterEach, describe, expect, it } from 'vitest';

import { createApp } from '../../server/app';
import { createSqliteRepository } from '../../server/repositories/sqlite';

const dirs: string[] = [];
afterEach(() => { delete process.env.AI_MODE; for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true }); });

describe('AI polish', () => {
  it('polishes a card draft in local mock mode', async () => {
    process.env.AI_MODE = 'mock';
    const dir = mkdtempSync(join(tmpdir(), 'news-to-card-ai-')); dirs.push(dir);
    const repository = createSqliteRepository(join(dir, 'app.db'));
    const draft = await repository.createDraft({ article: { title: 'New AI Tool', subtitle: 'Source', blocks: [{ type: 'paragraph', text: 'This tool helps teams ship software faster.' }] }, sourceName: 'Source', sourceUrl: 'https://example.com', theme: 'tech', style: {} });
    const app = createApp({ repository });
    const response = await request(app).post(`/api/drafts/${draft.id}/ai-polish`).send({ style: '小红书口语化' }).expect(200);
    expect(response.body).toMatchObject({ cardTitle: expect.any(String), summary: expect.any(String), body: expect.any(String), tags: expect.any(Array), sourceNote: '来源：Source' });
    expect(response.body.cardTitle.length).toBeLessThanOrEqual(36);
    await repository.close();
  });
});
