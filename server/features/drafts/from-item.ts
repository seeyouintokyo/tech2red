import type { CardDraftInput, NewsItem } from '../../repositories/types';

export function draftFromItem(item: NewsItem): CardDraftInput {
  const paragraphs = item.summary.split(/\n{2,}/).map((text) => text.trim()).filter(Boolean);
  return {
    article: {
      title: item.title,
      subtitle: item.sourceName,
      blocks: (paragraphs.length ? paragraphs : ['当前资讯未提供摘要']).map((text) => ({ type: 'paragraph' as const, text })),
    },
    sourceName: item.sourceName,
    sourceUrl: item.link,
    theme: 'warm',
    style: {},
  };
}
