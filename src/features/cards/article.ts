import { DEFAULT_STYLE } from './data';
import type { ApiDraft, Article, ArticleBlock, BlockType, EditorState, ThemeId } from './types';

let sequence = 0;
const block = (type: BlockType, text: string): ArticleBlock => ({ id: `block-${++sequence}`, type, text });

export function parseArticle(source: string): Article {
  const groups = source.replace(/\r\n?/g, '\n').trim().split(/\n{2,}/).map((value) => value.trim()).filter(Boolean);
  if (!groups.length) return { title: '未命名笔记', subtitle: '基于资讯摘要生成', blocks: [] };
  const first = groups.shift()!;
  const lines = first.split('\n');
  const title = lines.shift()?.replace(/^#{1,6}\s*/, '').trim() || '未命名笔记';
  if (lines.join('\n').trim()) groups.unshift(lines.join('\n').trim());
  const blocks: ArticleBlock[] = [];
  for (const group of groups) for (const segment of group.split(/(?=^#{2,6}\s|^[-*+]\s+)/m)) {
    const text = segment.trim();
    if (!text) continue;
    if (/^#{2,6}\s+/.test(text)) blocks.push(block('heading', text.replace(/^#{2,6}\s+/, '')));
    else if (/^[-*+]\s+/.test(text)) blocks.push(block('list', text.replace(/^[-*+]\s+/, '')));
    else blocks.push(block('paragraph', text));
  }
  return { title, subtitle: '基于资讯摘要生成', blocks };
}

export function draftToEditorState(draft: ApiDraft): EditorState {
  const blocks = draft.article.blocks.map((item) => block(item.type === 'heading' ? 'heading' : item.type === 'list' ? 'list' : 'paragraph', item.text));
  const article = { title: draft.article.title, subtitle: draft.article.subtitle || draft.sourceName, blocks };
  return { source: [article.title, ...blocks.map((item) => item.text)].join('\n\n'), article, sourceName: draft.sourceName, sourceUrl: draft.sourceUrl, theme: (['tech', 'minimal', 'memo', 'poster', 'geek'].includes(draft.theme) ? draft.theme : 'tech') as ThemeId, style: { ...DEFAULT_STYLE, ...draft.style } };
}
