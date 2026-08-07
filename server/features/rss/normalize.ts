import { createHash } from 'node:crypto';
import type { NewsItemInput } from '../../repositories/types';

interface RawFeedItem { guid?: string; id?: string; title?: string; link?: string; pubDate?: string; isoDate?: string; contentSnippet?: string; content?: string; summary?: string }

export function stableGuid(item: Pick<RawFeedItem, 'title' | 'link' | 'pubDate'>): string {
  return createHash('sha256').update([item.title ?? '', item.link ?? '', item.pubDate ?? ''].join('\u001f')).digest('hex');
}

export function normalizeItem(item: RawFeedItem, sourceId: number): NewsItemInput {
  const title = (item.title ?? '无标题').trim();
  const link = (item.link ?? '').trim();
  const pubDate = item.isoDate ?? item.pubDate ?? null;
  return {
    sourceId,
    guid: String(item.guid ?? item.id ?? stableGuid({ title, link, pubDate: pubDate ?? undefined })),
    title,
    summary: String(item.contentSnippet ?? item.summary ?? item.content ?? '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(),
    link,
    pubDate,
  };
}

export function containsBlockedKeyword(item: NewsItemInput, keywords: string[]): boolean {
  const text = `${item.title}\n${item.summary}`.toLocaleLowerCase();
  return keywords.some((keyword) => keyword.trim() && text.includes(keyword.trim().toLocaleLowerCase()));
}
