import { describe, expect, it } from 'vitest';
import { exportFileName, paginateBlocks, splitTextAtBoundary } from '../../src/features/cards/pagination';

describe('card pagination', () => {
  it('splits long paragraphs at Chinese punctuation', () => {
    expect(splitTextAtBoundary('第一句话。第二句话很长；第三句话。', 11)).toEqual(['第一句话。', '第二句话很长；第三句话。']);
  });

  it('does not generate empty pages and preserves all text', () => {
    const blocks = [{ id: '1', type: 'paragraph' as const, text: '甲。乙。丙。丁。戊。' }];
    const pages = paginateBlocks(blocks, (candidate) => candidate.map((item) => item.text).join('').length <= 4);
    expect(pages.length).toBeGreaterThan(1);
    expect(pages.every((page) => page.length > 0)).toBe(true);
    expect(pages.flat().map((item) => item.text).join('')).toBe(blocks[0].text);
  });

  it('generates ordered export names', () => {
    expect([0, 1, 11].map(exportFileName)).toEqual(['01-cover.png', '02-content.png', '12-content.png']);
  });
});
