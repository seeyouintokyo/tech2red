import Parser from 'rss-parser';

import { assertPublicHttpUrl } from './network-safety';

const parser = new Parser();
const maxBytes = 2 * 1024 * 1024;

export async function fetchFeedText(url: string): Promise<string> {
  const parsed = new URL(url);
  const isFixture = process.env.E2E_FIXTURE_FEED === '1' && parsed.pathname === '/test-feed.xml' && ['127.0.0.1', 'localhost'].includes(parsed.hostname);
  const safeUrl = isFixture ? parsed : await assertPublicHttpUrl(url);
  const response = await fetch(safeUrl, { signal: AbortSignal.timeout(20_000), redirect: 'error', headers: { 'user-agent': 'News-to-Card/1.0' } });
  if (!response.ok) throw new Error(`抓取失败：HTTP ${response.status}`);
  const declaredLength = Number(response.headers.get('content-length') ?? 0);
  if (declaredLength > maxBytes) throw new Error('RSS 响应超过 2 MB');
  const buffer = await response.arrayBuffer();
  if (buffer.byteLength > maxBytes) throw new Error('RSS 响应超过 2 MB');
  return new TextDecoder().decode(buffer);
}

export async function parseFeed(xml: string) {
  return parser.parseString(xml);
}
