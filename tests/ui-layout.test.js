const test = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const APP_URL = 'http://127.0.0.1:17395/index.html';

test('item actions sit in the top-right corner on desktop', async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });

  try {
    await page.goto(APP_URL);
    const item = page.locator('.item').first();
    const actions = item.locator('.ops');
    const [itemBox, actionsBox] = await Promise.all([item.boundingBox(), actions.boundingBox()]);

    assert.ok(itemBox, 'expected at least one news item');
    assert.ok(actionsBox, 'expected the item action group');
    assert.ok(actionsBox.x > itemBox.x + itemBox.width / 2, 'actions should be on the right half');
    assert.ok(actionsBox.y - itemBox.y < 24, 'actions should align to the item top');
  } finally {
    await browser.close();
  }
});

test('global color tokens use blue and orange contrast', async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });

  try {
    await page.goto(APP_URL);
    const tokens = await page.evaluate(() => {
      const styles = getComputedStyle(document.documentElement);
      return {
        primary: styles.getPropertyValue('--primary').trim().toLowerCase(),
        accent: styles.getPropertyValue('--accent').trim().toLowerCase()
      };
    });

    assert.equal(tokens.primary, '#2563eb');
    assert.equal(tokens.accent, '#f97316');
  } finally {
    await browser.close();
  }
});

test('pages do not overflow or overlap item actions', async () => {
  const browser = await chromium.launch({ headless: true });
  const viewports = [
    { name: 'desktop', width: 1440, height: 1000 },
    { name: 'mobile', width: 390, height: 844 }
  ];
  const paths = ['/index.html', '/sources.html', '/settings.html', '/makecontent.html'];

  try {
    for (const viewport of viewports) {
      const page = await browser.newPage({ viewport });
      for (const path of paths) {
        await page.goto(`http://127.0.0.1:17395${path}`);
        const audit = await page.evaluate(() => {
          const overlaps = [...document.querySelectorAll('.item')].filter(item => {
            const content = item.querySelector('.item-content')?.getBoundingClientRect();
            const actions = item.querySelector('.ops')?.getBoundingClientRect();
            if (!content || !actions || window.innerWidth <= 760) return false;
            return content.right > actions.left && content.top < actions.bottom && content.bottom > actions.top;
          });
          return {
            overflow: document.documentElement.scrollWidth - window.innerWidth,
            overlaps: overlaps.length
          };
        });

        assert.equal(audit.overflow, 0, `${viewport.name} ${path} should not overflow horizontally`);
        assert.equal(audit.overlaps, 0, `${viewport.name} ${path} should not overlap item actions`);
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
});
