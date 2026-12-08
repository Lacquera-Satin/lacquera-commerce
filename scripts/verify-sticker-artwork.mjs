import assert from 'node:assert/strict';
import {readFile, access} from 'node:fs/promises';
import path from 'node:path';
import {chromium} from 'playwright';
import {defaults, options, quote, preset, PRODUCTS} from '../public/shop/pricing.mjs';
import catalog from '../public/shop/catalog.json' with {type:'json'};
import experience from '../public/shop/sticker-experience.json' with {type:'json'};
import artwork from '../public/shop/sticker-artwork.json' with {type:'json'};
import audit from '../content/sticker-source-audit.json' with {type:'json'};

const base = process.env.STICKER_TEST_URL || 'http://127.0.0.1:19248';
assert.match(base, /^http:\/\/127\.0\.0\.1:\d+$/, 'Use local preview only; no orders are created.');
const regions = ['', '/en-us', '/en-gb', '/en-ca', '/en-au'];
const route = (slug, region = '') => `${region}/stickers-and-labels/${slug}/`;
const file = url => {
  const pathname = new URL(url, base).pathname;
  return path.join('public', pathname, pathname.endsWith('/') ? 'index.html' : '');
};
const defaultFor = p => ({...defaults(catalog,p.product),...p.defaults});
for (const region of regions) {
  const category = await readFile(`public${region}/stickers-and-labels/index.html`,'utf8');
  for (const [heading, slugs] of experience.navigation) {
    assert(category.includes(heading), heading);
    for (const slug of slugs) assert(category.includes(`href="${route(slug,region)}"`), route(slug,region));
  }
  for (const [slug, p] of Object.entries(experience.profiles)) {
    const url = route(slug,region), html = await readFile(file(url),'utf8');
    assert(html.includes(`data-product="${p.product}"`), url);
    assert(html.includes(`data-sticker-profile="${slug}"`), url);
    const selection = defaultFor(p), q = quote(catalog,p.product,selection);
    assert(q.ok && !q.quoted.length, `${slug}: ${JSON.stringify(q.errors)}`);
    const o = options(catalog,p.product,selection);
    assert(o.materials.some(m => m.id === selection.material), slug);
    for (const match of html.matchAll(/href="(\/[^"]+)"/g)) await access(file(match[1]));
    for (const match of html.matchAll(/src="(\/sticker-artwork\/([^"]+)\.webp)"/g)) {
      await access(file(match[1]));
    }
    assert(!html.includes('class="sticker-thumbnails"'), url);
    assert(!html.includes('data-scene-caption'), url);
    assert(!html.includes('class="sticker-gallery-note"'), url);
    assert(html.includes('data-material-scenes='), url);
    assert.equal((html.match(/class="sticker-zoom"/g) || []).length, 1, url);
  }
}
assert.equal(Object.keys(artwork).length,160);
for (const record of audit) {
  assert(record.status && record.sha256 && record.reason, record.source);
  if (['used','duplicate'].includes(record.status)) assert(artwork[record.asset], record.source);
  else assert(!record.asset, record.source);
}
assert.equal(audit.filter(a=>a.status==='used').length,160);
assert.equal(audit.filter(a=>a.status==='duplicate').length,1);
assert.equal(audit.filter(a=>a.reason.includes('InkPavo')).length,4);

const browser = await chromium.launch({channel:process.env.PLAYWRIGHT_CHANNEL || 'chromium'});
try {
  const page = await browser.newPage({reducedMotion:'reduce'});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
  const ready = async slug => {
    await page.goto(base+route(slug), {waitUntil:'domcontentloaded'});
    await page.locator('#lqx-config .sticker-material-options').waitFor();
    assert(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth), slug);
  };
  for (const width of [1440,390]) {
    await page.setViewportSize({width,height:960});
    for (const [slug,p] of Object.entries(experience.profiles)) {
      await ready(slug);
      const root = page.locator('#lqx-config'), expected = defaultFor(p);
      assert.equal(await root.locator('[name=material]:checked').inputValue(),expected.material,slug);
      assert.equal(await root.locator('.sticker-material').count(),preset(catalog,PRODUCTS[p.product]).materials.allow.length,slug);
      assert.equal(await root.locator('[data-go=cart]').isEnabled(),true,slug);
      const image = page.locator('.sticker-zoom img');
      await page.waitForFunction(e=>e.complete && e.naturalWidth>0,await image.elementHandle());
    }
    await ready('product-labels');
    const root = page.locator('#lqx-config'), gallery = page.locator('[data-sticker-gallery]');
    await root.locator('[name=qty][value="100"]').check();
    const before = await root.locator('.lqx-price-total').innerText();
    assert.equal(await gallery.locator('[data-scene], [data-scene-caption], .sticker-gallery-note, .sticker-thumbnails').count(),0);
    await gallery.locator('.sticker-zoom').click();
    assert.equal(await gallery.locator('dialog').evaluate(e=>e.open),true);
    await gallery.locator('[data-close]').press('Escape');
    assert.equal(await gallery.locator('dialog').evaluate(e=>e.open),false);
    assert.equal(await gallery.locator('.sticker-zoom').evaluate(e=>e===document.activeElement),true);
    assert.equal(await root.locator('.lqx-price-total').innerText(),before);
    assert.equal(await root.locator('[name=material]:checked').inputValue(),'m1');
    await root.locator('[name=material][value="m4"]').check();
    assert.equal(await root.locator('[name=qty]:checked').inputValue(),'100');
    assert.equal(await root.locator('[name=shape]:checked').inputValue(),'rounded');
    assert.equal(await root.locator('[name=size]').inputValue(),'s2x3');
    assert.match(await gallery.locator('.sticker-zoom img').getAttribute('src'),/product-5/);
    await root.locator('[data-go=cart]').click();
    const cart = await page.evaluate(()=>JSON.parse(localStorage.getItem('lqx-cart-v1')));
    const item = cart.at(-1);
    assert.equal(item.id,'paper-stickers');
    assert.deepEqual(item.sel,{...defaults(catalog,'paper-stickers'),...experience.profiles['product-labels'].defaults,qty:100,material:'m4'});
    assert.equal(item.total,quote(catalog,item.id,item.sel).total);
    await ready('paper');
    await root.locator('[name=qty][value="50"]').check();
    assert.equal(await root.locator('.lqx-price-total').innerText(),'$17.34');
    await root.locator('[name=qty][value="100"]').check();
    assert.equal(await root.locator('.lqx-price-total').innerText(),'$20.23');
    await root.locator('[name=qty][value="200"]').check();
    await root.locator('[name=designs]').fill('2');
    await root.locator('[name=designs]').dispatchEvent('change');
    assert.equal(await root.locator('[data-go=cart]').isDisabled(),true);
    await ready('cotton-paper-stickers');
    assert.equal(await root.locator('[name=material]:checked').inputValue(),'m7');
    assert.match(await root.locator('.sticker-material:has([name=material]:checked)').innerText(),/No exact photo/);
    await root.locator('[name=material][value="m10"]').check();
    assert.equal(await root.locator('[name=shape]:checked').inputValue(),'circle');
    await ready('paper');
    await root.locator('[name=shape][value="square"]').check();
    await root.locator('[name=size]').selectOption('custom');
    await root.locator('[name=cw]').fill('44');
    await root.locator('[name=cw]').dispatchEvent('change');
    await root.locator('[name=ch]').fill('72');
    await root.locator('[name=ch]').dispatchEvent('change');
    await root.locator('[name=designs]').fill('2');
    await root.locator('[name=designs]').dispatchEvent('change');
    await root.locator('[name=qty][value="50"]').check();
    await root.locator('.lqx-more summary').click();
    await root.locator('[name=lamination][value="matte"]').check();
    await root.locator('[name=material][value="m4"]').check();
    assert.equal(await root.locator('[name=size]').inputValue(),'custom');
    assert.equal(await root.locator('[name=cw]').inputValue(),'44');
    assert.equal(await root.locator('[name=ch]').inputValue(),'72');
    assert.equal(await root.locator('[name=designs]').inputValue(),'2');
    assert.equal(await root.locator('[name=qty]:checked').inputValue(),'50');
    assert.equal(await root.locator('[data-go=cart]').isEnabled(),true);
    await root.locator('[data-go=cart]').click();
    const customItem = await page.evaluate(()=>JSON.parse(localStorage.getItem('lqx-cart-v1')).at(-1));
    assert.equal(customItem.sel.lamination,'none');
    assert.deepEqual(customItem.sel.custom,{w:44,h:72});
    assert.equal(customItem.total,quote(catalog,customItem.id,customItem.sel).total);
    if (width > 1100) {
      await page.locator('[aria-controls=product-category-3]').click();
      assert.equal(await page.locator('#product-category-3 .compact-product-column').count(),4);
      const menuImage = page.locator('#product-category-3 .compact-product-image img');
      assert.equal(await menuImage.isVisible(),true);
      await page.waitForFunction(e=>e.complete && e.naturalWidth>0,await menuImage.elementHandle());
      assert(await page.locator('#product-category-3').evaluate(e=>e.scrollWidth<=e.clientWidth));
      await page.locator('[aria-controls=product-category-3]').press('Escape');
    } else {
      await page.locator('.compact-menu-toggle').click();
      await page.locator('#home-menu .compact-product-category').nth(3).locator('summary').click();
      assert.equal(await page.locator('#home-menu .compact-product-category').nth(3).locator('h3').count(),4);
      await page.locator('#home-menu a[href="/stickers-and-labels/product-labels/"]').click();
      await page.locator('#lqx-config .sticker-material-options').waitFor();
      assert.equal(new URL(page.url()).pathname,route('product-labels'));
    }
    if(process.env.STICKER_SCREENSHOT_DIR) {
      await page.evaluate(()=>scrollTo(0,0));
      await page.screenshot({path:`${process.env.STICKER_SCREENSHOT_DIR}/sticker-config-${width}.png`});
    }
  }
  await page.goto(base+route('jar-labels')+'?material=m19&qty=200&shape=circle&size=s2in',{waitUntil:'domcontentloaded'});
  await page.locator('#lqx-config .sticker-material-options').waitFor();
  assert.equal(await page.locator('#lqx-config [name=material]:checked').inputValue(),'m19');
  assert.equal(await page.locator('#lqx-config [name=qty]:checked').inputValue(),'200');
  assert.equal(await page.locator('#lqx-config [name=shape]:checked').inputValue(),'circle');
  for (const [region, expected] of [['', '$17.34'],['/en-us','$17.34'],['/en-gb','£13.53'],['/en-au','A$26.01'],['/en-ca','C$23.58']]) {
    await page.goto(base+route('paper',region),{waitUntil:'domcontentloaded'});
    await page.locator('#lqx-config .sticker-material-options').waitFor();
    await page.locator('#lqx-config [name=qty][value="50"]').check();
    assert.equal(await page.locator('.lqx-price-total').innerText(),expected,region);
  }
  assert.deepEqual(errors,[]);
} finally {
  await browser.close();
}
console.log('Sticker routes, source coverage, responsive gallery, materials and price/cart preservation passed.');
