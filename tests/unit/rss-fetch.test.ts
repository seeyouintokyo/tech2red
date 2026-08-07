import { describe, expect, it, vi } from 'vitest';

import { fetchAllSources } from '../../server/features/rss/fetch-all';
import { assertPublicHttpUrl } from '../../server/features/rss/network-safety';
import { stableGuid } from '../../server/features/rss/normalize';
import { buildSourceUrl } from '../../server/features/rss/source-url';
import type { Repository, Source } from '../../server/repositories/types';

describe('RSS fetching', () => {
  it('builds RSSHub URLs and rejects private hosts', async () => {
    expect(buildSourceUrl({ type: 'rsshub', source: '/github/trending/daily' }, 'https://rsshub.app'))
      .toBe('https://rsshub.app/github/trending/daily');
    await expect(assertPublicHttpUrl('http://127.0.0.1/feed')).rejects.toThrow(/内网地址/);
  });

  it('creates a stable SHA-256 guid', () => {
    expect(stableGuid({ title: 'A', link: '', pubDate: '2026-08-07' })).toHaveLength(64);
    expect(stableGuid({ title: 'A', link: '', pubDate: '2026-08-07' }))
      .toBe(stableGuid({ title: 'A', link: '', pubDate: '2026-08-07' }));
  });

  it('filters blocked items and duplicate guids before persistence', async () => {
    const source: Source = { id: 1, name: 'Fixture', type: 'rss', source: 'https://example.com/feed.xml', enabled: true, pullLimit: 20, createdAt: '' };
    const upsertItems = vi.fn(async (items) => ({ added: items.length, skipped: 0 }));
    const repository = { listSources: async () => [source], upsertItems } as unknown as Repository;
    const xml = `<?xml version="1.0"?><rss version="2.0"><channel><title>Fixture</title>
      <item><guid>one</guid><title>Allowed</title><description>Body</description><link>https://example.com/1</link></item>
      <item><guid>one</guid><title>Duplicate</title><description>Body</description><link>https://example.com/2</link></item>
      <item><guid>two</guid><title>广告 item</title><description>Body</description><link>https://example.com/3</link></item>
    </channel></rss>`;

    const result = await fetchAllSources(repository, { rssHubBaseUrl: 'https://rsshub.app', blockedKeywords: ['广告'] }, {
      fetchText: async () => xml,
    });

    expect(result).toMatchObject({ sources: 1, failed: 0, added: 1, skipped: 2 });
    expect(upsertItems.mock.calls[0]?.[0]).toHaveLength(1);
  });
});
