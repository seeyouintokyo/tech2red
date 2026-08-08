import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('standalone teaching prompts', () => {
  it('keeps the RSS starter limited to aggregation', () => {
    const rss = readFileSync('prompts/01-rss-aggregator-starter.md', 'utf8');
    for (const forbidden of ['微信', '飞书', '做卡片', 'PNG', 'ZIP', 'AI 改写']) expect(rss).not.toContain(forbidden);
    for (const required of ['RSSHub', '信源管理', '去重', '关键词过滤', '验收标准']) expect(rss).toContain(required);
  });

  it('specifies the complete News to Card flow without local dependencies', () => {
    const complete = readFileSync('prompts/02-news-to-card-complete.md', 'utf8');
    for (const required of ['做卡片', 'AI 翻译并润色', '真实渲染高度', '900 × 1200', 'Vercel', '验收标准']) expect(complete).toContain(required);
    for (const local of ['/Users/', 'ai-news-app', 'card-generator-test']) expect(complete).not.toContain(local);
  });
});
