import type { Repository, RssSettings, Source } from '../../repositories/types';
import { fetchFeedText, parseFeed } from './fetch-feed';
import { containsBlockedKeyword, normalizeItem } from './normalize';
import { buildSourceUrl } from './source-url';

export interface FetchFailure { sourceId: number; sourceName: string; message: string }
export interface FetchSummary { sources: number; failed: number; added: number; skipped: number; failures: FetchFailure[] }

async function fetchSource(repository: Repository, source: Source, settings: RssSettings, fetchText: (url: string) => Promise<string>) {
  const xml = await fetchText(buildSourceUrl(source, settings.rssHubBaseUrl));
  const feed = await parseFeed(xml);
  const seen = new Set<string>();
  let filtered = 0;
  const items = feed.items.slice(0, source.pullLimit).map((item) => normalizeItem(item, source.id)).filter((item) => {
    if (seen.has(item.guid) || containsBlockedKeyword(item, settings.blockedKeywords)) { filtered += 1; return false; }
    seen.add(item.guid);
    return true;
  });
  const persisted = await repository.upsertItems(items);
  return { added: persisted.added, skipped: persisted.skipped + filtered };
}

export async function fetchAllSources(repository: Repository, settings: RssSettings, dependencies: { fetchText?: (url: string) => Promise<string> } = {}): Promise<FetchSummary> {
  const sources = (await repository.listSources()).filter((source) => source.enabled);
  const summary: FetchSummary = { sources: sources.length, failed: 0, added: 0, skipped: 0, failures: [] };
  const fetchText = dependencies.fetchText ?? fetchFeedText;
  for (let index = 0; index < sources.length; index += 4) {
    const batch = sources.slice(index, index + 4);
    await Promise.all(batch.map(async (source) => {
      try {
        const result = await fetchSource(repository, source, settings, fetchText);
        summary.added += result.added;
        summary.skipped += result.skipped;
      } catch (error) {
        summary.failed += 1;
        summary.failures.push({ sourceId: source.id, sourceName: source.name, message: error instanceof Error ? error.message : '未知错误' });
      }
    }));
  }
  return summary;
}
