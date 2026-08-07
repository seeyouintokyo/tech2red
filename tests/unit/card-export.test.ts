import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { assertCanvasDimensions, buildDataUrl, dataUrlPayload } from '../../src/features/cards/export';

describe('card export compatibility', () => {
  it('does not use color-mix in card CSS', async () => {
    expect(await readFile('src/features/cards/cards.css', 'utf8')).not.toMatch(/color-mix\(/);
  });

  it('keeps non-empty PNG bytes in self-contained data URLs', () => {
    const payload = dataUrlPayload('data:image/png;base64,iVBORw0KGgo=');
    expect(payload.length).toBeGreaterThan(0);
    expect(buildDataUrl('image/png', payload)).toBe('data:image/png;base64,iVBORw0KGgo=');
  });

  it('requires 900 × 1200 export dimensions', () => {
    expect(() => assertCanvasDimensions({ width: 900, height: 1200 })).not.toThrow();
    expect(() => assertCanvasDimensions({ width: 450, height: 600 })).toThrow(/尺寸/);
  });
});
