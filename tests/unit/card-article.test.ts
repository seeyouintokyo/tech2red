import { describe, expect, it } from 'vitest';
import { draftToEditorState, parseArticle } from '../../src/features/cards/article';

describe('card article parsing', () => {
  it('recognizes Markdown headings, paragraphs, and lists', () => {
    const result = parseArticle('# 做难而正确的事\n\n## 第一章 起点\n\n这是第一段。\n\n- 保持专注\n- 保持耐心');
    expect(result.title).toBe('做难而正确的事');
    expect(result.blocks.map((block) => block.type)).toEqual(['heading', 'paragraph', 'list', 'list']);
  });

  it('loads news title, summary and source into editor state', () => {
    const state = draftToEditorState({ id: 'd1', article: { title: 'Title', subtitle: 'Source', blocks: [{ type: 'paragraph', text: 'Summary' }] }, sourceName: 'Source', sourceUrl: 'https://example.com', theme: 'tech', style: {}, createdAt: '', updatedAt: '' });
    expect(state.article.title).toBe('Title');
    expect(state.source).toContain('Summary');
    expect(state.sourceUrl).toBe('https://example.com');
  });
});
