import type { SourceType } from '../../repositories/types';

export function buildSourceUrl(source: Pick<{ type: SourceType; source: string }, 'type' | 'source'>, rssHubBaseUrl: string): string {
  if (source.type === 'rss') return new URL(source.source).toString();
  const base = rssHubBaseUrl.replace(/\/+$/, '');
  const route = source.source.startsWith('/') ? source.source : `/${source.source}`;
  return new URL(`${base}${route}`).toString();
}
