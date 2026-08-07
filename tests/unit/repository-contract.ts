import { expect } from 'vitest';
import type { Repository } from '../../server/repositories/types';

export async function repositoryContract(repository: Repository) {
  const source = await repository.createSource({ name: 'Contract', type: 'rss', source: 'https://example.com/feed.xml', enabled: true, pullLimit: 10 });
  expect((await repository.getSource(source.id))?.name).toBe('Contract');
  const input = { sourceId: source.id, guid: `g-${Date.now()}-${Math.random()}`, title: 'One', summary: 'Body', link: 'https://example.com/1', pubDate: null };
  expect((await repository.upsertItems([input])).added).toBe(1);
  expect((await repository.upsertItems([input])).added).toBe(0);
  const draft = await repository.createDraft({ article: { title: 'One', subtitle: 'Contract', blocks: [{ type: 'paragraph', text: 'Body' }] }, sourceName: 'Contract', sourceUrl: input.link, theme: 'tech', style: {} });
  expect((await repository.getDraft(draft.id))?.article.title).toBe('One');
  await repository.deleteSource(source.id);
}
