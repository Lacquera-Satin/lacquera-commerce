import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const base = process.env.STICKER_TEST_URL || 'http://127.0.0.1:19248';
const regions = ['', '/en-us', '/en-gb', '/en-ca', '/en-au'];
const products = ['paper', 'fine-paper', 'clear-waterproof', 'logo-stickers',
  'circle-stickers', 'custom-sticker-sheets', 'thank-you-stickers', 'envelope-seals',
  'return-address-labels', 'candle-wine-labels', 'clear-labels', 'waterproof-labels'];
const browser = await chromium.launch({ channel: 'chromium' });
try {
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    for (const region of regions) {
      for (const slug of ['', ...products]) {
        const path = `${region}/stickers-and-labels/${slug ? slug + '/' : ''}`;
        assert.equal((await page.goto(base + path, { waitUntil: 'domcontentloaded' })).status(), 200, path);
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path);
        if (slug) {
          assert.equal(await page.locator('#lqx-config').count(), 1, path);
          assert.equal(await page.locator('#pd-more-products .pd-product-card').count(), 4, path);
          assert(await page.locator('#sticker-gallery figure').count() >= 4, path);
          const hero = page.locator('.lqx-gallery img');
          await hero.waitFor({ state: 'visible' });
          await page.waitForFunction(e => e.complete && e.naturalWidth > 0, await hero.elementHandle());
          await page.locator('#lqx-config [data-go=cart]').waitFor();
        } else {
          assert.equal(await page.locator('.sticker-use').count(), 13, path);
          assert.equal(await page.locator('.lqx-tile').count(), 12, path);
          for (const link of await page.locator('.sticker-section a').all()) {
            const href = await link.getAttribute('href');
            assert(href.startsWith(`${region}/stickers-and-labels/`), `${path}: ${href}`);
          }
        }
      }
    }
    await page.goto(base + '/stickers-and-labels/', { waitUntil: 'domcontentloaded' });
    for (const group of await page.locator('.sticker-use').all()) {
      await group.locator('summary').click();
      assert(await group.evaluate(e => e.open));
      for (const image of await group.locator('img').all()) {
        await image.scrollIntoViewIfNeeded();
        await page.waitForFunction(e => e.complete && e.naturalWidth > 0, await image.elementHandle());
      }
      await group.locator('summary').click();
    }
    await page.goto(base + '/stickers-and-labels/paper/', { waitUntil: 'domcontentloaded' });
    assert.equal(await page.locator('.sticker-option-grid').first().locator('a').count(), 6);
    assert.equal(await page.locator('.sticker-size').count(), 5);
    for (const image of await page.locator('.sticker-section img').all()) {
      await image.scrollIntoViewIfNeeded();
      await page.waitForFunction(e => e.complete && e.naturalWidth > 0, await image.elementHandle());
    }
    const root = page.locator('#lqx-config');
    await root.locator('[name=qty][value="50"]').check();
    assert.equal(await root.locator('.lqx-price-total').innerText(), '$17.34');
    await root.locator('[name=qty][value="100"]').check();
    assert.equal(await root.locator('.lqx-price-total').innerText(), '$20.23');
    if (process.env.STICKER_SCREENSHOT_DIR) {
      await page.screenshot({ path: `${process.env.STICKER_SCREENSHOT_DIR}/sticker-paper-${width}.png`, fullPage: true });
    }
  }
  const css = await readFile('public/sticker-artwork.css', 'utf8');
  assert.match(css, /object-fit:contain/);
} finally {
  await browser.close();
}
console.log('Sticker artwork regional, responsive, image-loading and pricing checks passed.');
