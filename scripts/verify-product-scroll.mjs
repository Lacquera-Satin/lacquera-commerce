import assert from 'node:assert/strict';
import sharp from 'sharp';
import { chromium } from 'playwright';

const base = process.env.SCROLL_TEST_URL || 'http://127.0.0.1:19248';
const browser = await chromium.launch({ channel: 'chromium' });
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
    await page.route('**/*', route => ['GET', 'HEAD'].includes(route.request().method()) ? route.continue() : route.abort());
    for (const path of ['/business-cards/cotton-letterpress/', '/business-cards/letterpress/',
      '/business-cards/pvc/', '/stickers-and-labels/paper/', '/cards-and-postcards/invitations/',
      '/flyers-and-brochures/brochures/', '/sleeves-envelopes-invitations/custom-envelopes/',
      '/en-gb/stickers-and-labels/paper/', '/en-ca/business-cards/fine-paper/']) {
      assert.equal((await page.goto(base + path, { waitUntil: 'domcontentloaded' })).status(), 200);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path);
      assert.equal(await page.locator('#pdx-design').count(), 1, path);
      assert((await page.locator('#pdx-guides li a').count()) >= 2, path);
      assert.equal(await page.locator('#pdx-services a').count(), 4, path);
      const region = path.match(/^\/(en-(?:gb|ca|us|au))\//)?.[1];
      if (region) {
        assert((await page.locator('#pdx-guides a').first().getAttribute('href')).startsWith(`/${region}/guides/`));
        assert.equal(await page.locator('#pdx-services a').first().getAttribute('href'), `/${region}/sample-kit/`);
      }
      if (path.includes('/stickers-and-labels/'))
        assert.equal(await page.locator('#pdx-guides a[href$="/sticker-materials/"]').count(), 1);
      if (path.includes('/pvc/')) {
        assert.equal(await page.locator('#pdx-guides a[href$="/pvc-and-metal-cards/"]').count(), 1);
        assert.equal(await page.locator('#pdx-guides a[href$="/letterpress-business-cards/"]').count(), 0);
      }
      assert.equal(await page.locator('#pd-more-products .pd-product-card').count(), 4, path);
      assert((await page.locator('#pdx-related .pdx-card').count()) >= 4, path);
      if (path.includes('/pvc/') || !path.includes('/business-cards/')) {
        assert.equal(await page.locator('#pdx-templates').count(), 0, path + ' must not claim standard card sizes');
      }
      for (const image of await page.locator('#pdx-design img,#pdx-related img,#pdx-finishes img').all()) {
        await image.scrollIntoViewIfNeeded();
        await page.waitForFunction(e => e.complete && e.naturalWidth > 0, await image.elementHandle());
      }
    }
    await page.goto(base + '/configure/?material=cotton&artwork=ready', { waitUntil: 'networkidle' });
    assert.equal(await page.locator('[data-price-total]').innerText(), '$56.00');
    assert.equal(await page.locator('[data-cotton-scroll]:visible').count(), 6);
    await page.locator('#pdx-design a[href="#cfg-file"]').click();
    assert(await page.locator('#cfg-file').isVisible());
    await page.locator('#pdx-templates details').nth(1).locator('summary').click();
    assert(await page.locator('#pdx-templates details').nth(1).evaluate(e => e.open));
    assert(!(await page.locator('#pdx-templates details').first().evaluate(e => e.open)));
    await page.locator('[name=material]').selectOption('laminated');
    assert.equal(await page.locator('[data-cotton-scroll]:visible').count(), 0);
    await page.locator('#cfg-paper').evaluate(e => { e.open = true; });
    await page.locator('[name=material]').selectOption('cotton');
    await page.locator('#reset-config').click();
    assert.equal(await page.locator('[data-cotton-scroll]:visible').count(), 6);
    assert.equal(await page.locator('[data-price-total]').innerText(), await page.evaluate(() => {
      const pricing = window.LacqueraPricing;
      return pricing.money(pricing.calculate(pricing.snapshot(document.querySelector('#config-form'))).subtotal);
    }));
    if (process.env.SCROLL_SCREENSHOT_DIR) {
      await page.locator('#pdx-finishes').scrollIntoViewIfNeeded();
      await page.screenshot({ path: `${process.env.SCROLL_SCREENSHOT_DIR}/product-scroll-${width}.png`, fullPage: true });
    }
    await page.goto(base + '/configure/?material=cotton&lang=fr', { waitUntil: 'networkidle' });
    assert.equal(await page.locator('#pdx-templates h2').innerText(), 'Formats et gabarits de création');
    assert.equal(await page.locator('#pdx-faq h2').innerText(), 'Questions sur vos cartes');
    assert.equal(await page.locator('#pdx-guides h2').innerText(), 'Guides pratiques');
    assert.equal(await page.locator('#pdx-guides a').first().innerText(), 'Préparer un fichier prêt à imprimer →');
    assert.equal(await page.locator('#pdx-services h2').innerText(), 'Un accompagnement pour votre projet');
    assert.equal(await page.locator('#pdx-services a').first().innerText(), 'Découvrir les échantillons\nDécouvrez les options d’échantillons disponibles.');
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.close();
  }
  const page = await browser.newPage({ acceptDownloads: true });
  await page.route('**/*', route => ['GET', 'HEAD'].includes(route.request().method()) ? route.continue() : route.abort());
  await page.goto(base + '/business-cards/cotton-letterpress/');
  for (const [name, width, height] of [['standard', 1121, 671], ['square', 839, 839]]) {
    if (name === 'square') await page.locator('#pdx-templates details').nth(1).locator('summary').click();
    const download = page.waitForEvent('download');
    await page.locator(`a[download][href="/templates/${name}-guide-300dpi.png"]`).click();
    const data = await (await download).createReadStream();
    const chunks = [];
    for await (const chunk of data) chunks.push(chunk);
    const meta = await sharp(Buffer.concat(chunks)).metadata();
    assert.equal(meta.width, width); assert.equal(meta.height, height); assert.equal(meta.density, 300);
    const svg = await page.request.get(base + `/templates/${name}.svg`);
    assert.equal(svg.status(), 200);
    assert.match(await svg.text(), /GUIDES-REMOVE-BEFORE-PRINT/);
  }
  await page.goto(base + '/design/', { waitUntil: 'networkidle' });
  assert((await page.locator('#dz-grid .dz-card').count()) >= 4);
  await page.locator('#dz-grid .dz-card').first().click();
  assert(await page.locator('#dz-pdf').isVisible());
  await page.close();
} finally {
  await browser.close();
}
console.log('Responsive, French, switching, real downloads and designer checks passed.');
