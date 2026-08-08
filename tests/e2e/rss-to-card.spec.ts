import { expect, test } from '@playwright/test';
import JSZip from 'jszip';
import { PNG } from 'pngjs';

test('RSS item becomes editable cards and downloads as PNG and ZIP', async ({ page }) => {
  await page.goto('/sources');
  await page.getByLabel('名称').fill('Fixture Feed');
  await page.getByLabel('RSS URL').fill('http://127.0.0.1:3001/test-feed.xml');
  await page.getByRole('button', { name: '添加信源' }).click();
  await expect(page.getByText('Fixture Feed')).toBeVisible();

  await page.goto('/news');
  await page.getByRole('button', { name: '立即拉取' }).click();
  await expect(page.getByText('Fixture AI News')).toBeVisible();
  await page.getByRole('button', { name: '立即拉取' }).click();
  await expect(page.getByText(/新增 0 · 跳过 1/)).toBeVisible();
  await expect(page.getByText('Fixture AI News')).toHaveCount(1);
  await page.getByRole('button', { name: '做卡片' }).click();
  await expect(page).toHaveURL(/\/cards\//);
  await expect(page.getByLabel('封面标题')).toHaveValue('Fixture AI News');
  await expect(page.getByText(/用于验证资讯到卡片完整流程的摘要/).first()).toBeVisible();
  await page.getByRole('button', { name: 'AI 翻译并润色' }).click();
  await expect(page.getByLabel('卡片摘要')).toBeVisible();
  await page.getByRole('button', { name: '应用到卡片' }).click();

  await page.getByRole('button', { name: '视觉样式' }).click();
  for (const theme of ['科技蓝', '极简白', '备忘录', '大字报', '极客黑']) {
    await page.getByRole('button', { name: new RegExp(theme) }).click();
    await expect(page.getByRole('button', { name: new RegExp(theme) })).toHaveAttribute('aria-pressed', 'true');
  }
  const overflows = await page.locator('.card-canvas').evaluateAll((cards) => cards.map((card) => ({ x: card.scrollWidth > card.clientWidth, y: card.scrollHeight > card.clientHeight })));
  expect(overflows.every(({ x, y }) => !x && !y)).toBe(true);

  const pngDownload = page.waitForEvent('download');
  await page.getByRole('button', { name: '下载 PNG' }).first().click();
  const png = PNG.sync.read(await (await pngDownload).createReadStream().then(async (stream) => { const chunks: Buffer[] = []; for await (const chunk of stream) chunks.push(Buffer.from(chunk)); return Buffer.concat(chunks); }));
  expect([png.width, png.height]).toEqual([900, 1200]);

  const zipDownload = page.waitForEvent('download');
  await page.getByRole('button', { name: '下载全套 ZIP' }).click();
  const zipStream = await (await zipDownload).createReadStream(); const chunks: Buffer[] = []; for await (const chunk of zipStream) chunks.push(Buffer.from(chunk));
  const zip = await JSZip.loadAsync(Buffer.concat(chunks)); const names = Object.keys(zip.files);
  expect(names[0]).toBe('01-cover.png');
  expect(names.length).toBeGreaterThanOrEqual(2);
  for (const name of names) expect((await zip.file(name)!.async('uint8array')).byteLength).toBeGreaterThan(0);

  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(await page.locator('.card-editor').evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
});
