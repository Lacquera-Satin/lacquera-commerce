import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const base = process.env.READY_STOCK_URL || 'http://127.0.0.1:8789';
const browser = await chromium.launch({ channel: 'chromium', headless: true });
try {
  for (const locale of ['', 'fr/']) {
    for (const width of [1440, 375]) {
      const page = await browser.newPage({ viewport: { width, height: 650 } });
      await page.goto(`${base}/${locale}ready-stock/`, { waitUntil: 'domcontentloaded' });
      assert.equal(await page.locator('.ready-card:visible').count(), 32);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      if (width === 375) {
        const toggle = page.locator('.ready-toggle');
        assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
        await toggle.focus();
        await page.keyboard.press('Enter');
        assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
      }
      const category = page.locator('.ready-category [data-category="0"]');
      await category.focus();
      await page.keyboard.press('Enter');
      assert.equal(await category.getAttribute('aria-pressed'), 'true');
      assert.equal(await page.locator('.ready-card:visible').count(), 5);
      await page.locator('[data-material-filter][value="cotton"]').check();
      assert.equal(await page.locator('.ready-card:visible').count(), 3);
      await page.locator('[data-material-filter][value="cotton"]').uncheck();
      await page.locator('[data-material-filter][value="sticker"]').check();
      assert.equal(await page.locator('.ready-card:visible').count(), 0);
      assert.equal(await page.locator('.ready-empty').isVisible(), true);
      assert.match(await page.locator('.ready-count').innerText(), /^0 /);
      const reset = page.locator('[data-ready-reset]');
      await reset.focus();
      await page.keyboard.press('Enter');
      assert.equal(await page.locator('.ready-card:visible').count(), 32);
      assert.equal(await page.locator('.ready-empty').isVisible(), false);
      assert.equal(await page.locator('[data-material-filter]:checked').count(), 0);
      assert.equal(await page.locator('.ready-category [data-category="all"]').getAttribute('aria-pressed'), 'true');
      assert.equal(await page.locator('.ready-card a[href^="mailto:"]').count(), 32);
      assert.equal(await page.locator('.ready-results button, .ready-results input').count(), 0);
      if (width === 375) {
        await page.locator('.ready-toggle').click();
        assert.equal(await page.locator('#ready-filters').isVisible(), false);
      }
      console.log(`${locale || 'en'} ${width}: filters, reset, keyboard and layout OK`);
      await page.close();
    }
  }
  const noJs = await browser.newPage({ javaScriptEnabled: false });
  await noJs.goto(`${base}/ready-stock/`);
  assert.equal(await noJs.locator('.ready-card:visible').count(), 32);
  assert.equal(await noJs.locator('#ready-filters').isVisible(), false);
  await noJs.close();
} finally {
  await browser.close();
}
