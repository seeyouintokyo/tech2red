export interface Source { id: number; name: string; type: 'rss' | 'rsshub'; source: string; enabled: boolean; pullLimit: number; createdAt: string }
export interface SourceInput { name: string; type: Source['type']; source: string; enabled: boolean; pullLimit: number }
export interface NewsItem { id: number; sourceId: number; sourceName: string; guid: string; title: string; summary: string; link: string; pubDate: string | null; createdAt: string }
export interface FetchResult { sources: number; failed: number; added: number; skipped: number; failures: Array<{ sourceId: number; sourceName: string; message: string }> }
export interface RssSettings { rssHubBaseUrl: string; blockedKeywords: string[] }

async function json<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, { ...init, headers: { 'content-type': 'application/json', ...init?.headers } });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.error?.message ?? `请求失败：${response.status}`);
  }
  return response.status === 204 ? undefined as T : response.json();
}

export const listItems = () => json<NewsItem[]>('/api/items');
export const fetchNews = () => json<FetchResult>('/api/fetch', { method: 'POST' });
export const removeItem = (id: number) => json<void>(`/api/items/${id}`, { method: 'DELETE' });
export const createDraft = (id: number) => json<{ id: string }>(`/api/items/${id}/card-draft`, { method: 'POST' });
export const listSources = () => json<Source[]>('/api/sources');
export const createSource = (input: SourceInput) => json<Source>('/api/sources', { method: 'POST', body: JSON.stringify(input) });
export const updateSource = (id: number, input: SourceInput) => json<Source>(`/api/sources/${id}`, { method: 'PUT', body: JSON.stringify(input) });
export const deleteSource = (id: number) => json<void>(`/api/sources/${id}`, { method: 'DELETE' });
export const getRssSettings = () => json<RssSettings>('/api/settings/rss');
export const saveRssSettings = (settings: RssSettings) => json<RssSettings>('/api/settings/rss', { method: 'PUT', body: JSON.stringify(settings) });
