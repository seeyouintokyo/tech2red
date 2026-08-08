import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

import { createSqliteRepository } from '../../server/repositories/sqlite';

const directories: string[] = [];

afterEach(() => {
  for (const directory of directories.splice(0)) rmSync(directory, { recursive: true, force: true });
});

describe('SQLite repository', () => {
  it('seeds curated sources with a small enabled starter set', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'news-to-card-seed-'));
    directories.push(directory);
    const repository = createSqliteRepository(join(directory, 'test.db'), { seedDefaults: true });
    const sources = await repository.listSources();
    expect(sources.map((source) => source.name)).toContain('GitHub Trending（周榜）');
    expect(sources.filter((source) => source.enabled).map((source) => source.name)).toEqual(['少数派', 'TW93 潮流周刊', 'HelloGitHub']);
    await repository.close();
  });

  it('stores sources and deduplicates items by source and guid', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'news-to-card-'));
    directories.push(directory);
    const repository = createSqliteRepository(join(directory, 'test.db'));

    const source = await repository.createSource({
      name: 'OpenAI Blog',
      type: 'rss',
      source: 'https://example.com/feed.xml',
      enabled: true,
      pullLimit: 20,
    });
    expect((await repository.listSources())[0]?.id).toBe(source.id);

    const item = { sourceId: source.id, guid: 'g1', title: 'One', summary: 'Body', link: 'https://example.com/1', pubDate: null };
    expect((await repository.upsertItems([item])).added).toBe(1);
    expect((await repository.upsertItems([item])).added).toBe(0);
    expect(await repository.listItems()).toHaveLength(1);

    await repository.close();
  });

  it('persists card drafts and RSS settings', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'news-to-card-'));
    directories.push(directory);
    const repository = createSqliteRepository(join(directory, 'test.db'));
    const draft = await repository.createDraft({
      article: { title: 'One', subtitle: 'Source', blocks: [{ type: 'paragraph', text: 'Body' }] },
      sourceName: 'Source', sourceUrl: 'https://example.com/1', theme: 'warm', style: {},
    });
    expect(await repository.getDraft(draft.id)).toMatchObject({ id: draft.id, sourceName: 'Source' });

    await repository.saveRssSettings({ rssHubBaseUrl: 'https://rsshub.app', blockedKeywords: ['广告'] });
    expect(await repository.getRssSettings()).toEqual({ rssHubBaseUrl: 'https://rsshub.app', blockedKeywords: ['广告'] });
    await repository.close();
  });
});
