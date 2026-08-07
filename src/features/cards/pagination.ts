import type { ArticleBlock } from './types';
const boundaries = /[。！？!?；;\n]/g;

export function splitTextAtBoundary(text: string, preferredIndex: number): [string, string] {
  const safe = Math.max(1, Math.min(preferredIndex, text.length - 1));
  let boundary = 0;
  for (const match of text.matchAll(boundaries)) { const end = (match.index ?? 0) + match[0].length; if (end <= safe) boundary = end; else break; }
  const cut = boundary || safe;
  return [text.slice(0, cut).trimEnd(), text.slice(cut).trimStart()];
}

function fittingPrefix(block: ArticleBlock, fits: (blocks: ArticleBlock[]) => boolean): [ArticleBlock, ArticleBlock | null] {
  let low = 1, high = block.text.length, best = 0;
  while (low <= high) { const middle = Math.floor((low + high) / 2); const [head] = splitTextAtBoundary(block.text, middle); if (fits([{ ...block, text: head }])) { best = Math.max(best, head.length); low = middle + 1; } else high = middle - 1; }
  const [head, tail] = splitTextAtBoundary(block.text, best || 1);
  return [{ ...block, text: head || block.text[0] }, tail ? { ...block, id: `${block.id}-rest`, text: tail } : null];
}

export function paginateBlocks(blocks: ArticleBlock[], fits: (blocks: ArticleBlock[]) => boolean): ArticleBlock[][] {
  const queue = blocks.filter((item) => item.text.trim()).map((item) => ({ ...item }));
  const pages: ArticleBlock[][] = []; let current: ArticleBlock[] = [];
  while (queue.length) { const item = queue.shift()!; if (fits([...current, item])) { current.push(item); continue; } if (current.length) { pages.push(current); current = []; queue.unshift(item); continue; } const [head, tail] = fittingPrefix(item, fits); pages.push([head]); if (tail) queue.unshift(tail); }
  if (current.length) pages.push(current);
  return pages;
}
export const exportFileName = (index: number) => `${String(index + 1).padStart(2, '0')}-${index === 0 ? 'cover' : 'content'}.png`;
