// Run only against the isolated configurator test worker.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {chromium} from 'playwright';
import {quote} from '../public/shop/pricing.mjs';
import catalog from '../public/shop/catalog.json' with {type:'json'};
import {pvcFreightCny, freightUsd} from '../public/shop/pvc-freight.mjs';
import settings from '../public/shop/settings.json' with {type:'json'};

const base = process.env.CONFIG_TEST_URL || 'http://127.0.0.1:19246';
assert.match(base, /^http:\/\/127\.0\.0\.1:\d+$/);
const post = (path, body, headers = {}) => fetch(base + path, {method:'POST',
  headers:{Origin:base,'Content-Type':'application/json','x-test-ip':randomUUID(),...headers}, body:JSON.stringify(body)});
const browser = await chromium.launch({channel:process.env.PLAYWRIGHT_CHANNEL || 'chromium'});
try {
  const page = await browser.newPage({viewport:{width:390,height:844}});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
  await page.goto(base + '/business-cards/pvc/', {waitUntil:'networkidle'});
  const root = page.locator('#lqx-config');
  await root.getByText('Shipping: $', {exact:false}).waitFor();
  await root.locator('[name=variant][value=pvc076]').check();
  await root.locator('summary').click();
  await root.locator('[data-fin=printNumber]').check();
  await root.locator('[data-sub=pvcSide][data-f=printNumber]').selectOption('both');
  await root.locator('[data-fin=hotFoil]').check();
  await root.locator('[data-sub=pvcColour][value="Bright Silver"]').check();
  await root.locator('[data-sub=pvcColourSides][data-colour="Bright Silver"]').selectOption('2');
  await root.locator('[name=pvc-country]').selectOption('CA');
  await root.getByText('Shipping: $', {exact:false}).waitFor();
  assert.doesNotMatch(await root.innerText(), /¥|人民币|体积重|volumetric|\/8000/);
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await root.locator('[data-go=cart]').click();
  const item = await page.evaluate(() => JSON.parse(localStorage.getItem('lqx-cart-v1'))[0]);
  assert.equal(item.sel.finishes.printNumber.sides, 2);
  assert.equal(item.sel.finishes.hotFoil.pvcColours.find(c => c.name === 'Bright Silver').sides, 2);
  const price = quote(catalog, item.id, item.sel).total;
  const rate = await post('/api/shop/freight', {items:[item],country:'CA'});
  assert.equal(rate.status, 200);
  const freight = (await rate.json()).quote;
  const expected = freightUsd(pvcFreightCny(350 + 85.5 * 54 / 1e6 * 1000 * item.sel.qty, 'CA', settings.countries).cny, 7);
  assert.equal(freight.usd, expected);

  await page.goto(base + '/configure/?material=cotton', {waitUntil:'networkidle'});
  const cotton = {id:'card-config',sel:await page.evaluate(() => window.LacqueraPricing.snapshot(document.querySelector('#config-form')))};
  const mass = (await (await post('/test/paper-mass', cotton)).json()).mass;
  const mixed = await post('/api/shop/freight', {items:[item,cotton],country:'CA'});
  assert.equal(mixed.status, 200);
  const mixedRate = (await mixed.json()).quote;
  assert.equal(mixedRate.usd, freightUsd(pvcFreightCny(350 + 85.5 * 54 / 1e6 * 1000 * item.sel.qty + mass, 'CA', settings.countries).cny, 7));

  await page.goto(base + '/checkout/', {waitUntil:'networkidle'});
  await page.locator('[name=country]').selectOption('CA');
  await page.locator('[data-ship]').getByText(`$${expected.toFixed(2)}`).waitFor();
  assert.doesNotMatch(await page.locator('.lqx-checkout-prices').innerText(), /¥|人民币|volumetric|packaging|\/8000/);
  assert.equal(await page.locator('[data-due]').innerText(), `$${(price + expected).toFixed(2)}`);
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.deepEqual(errors, []);

  const customer = {email:'test@example.invalid',name:'Test',country:'CA',address:'Test',city:'Test',postcode:'12345'};
  for (const provider of ['stripe','paypal']) {
    const response = await post('/api/shop/order', {clientId:randomUUID(),customer,items:[item],mode:'pay',provider,
      expectedShipping:expected,expectedTotal:Math.round((price+expected)*100)/100},
      {[provider === 'stripe' ? 'x-test-stripe' : 'x-test-paypal']:'true'});
    assert.equal(response.status, 201, await response.clone().text());
    const order = await response.json(), url = new URL(order.payUrl);
    assert.equal(provider === 'stripe' ? Number(url.searchParams.get('cents')) : Math.round(Number(url.searchParams.get('amount')) * 100), Math.round(order.total * 100));
  }
  console.log('PVC product, mixed freight and checkout checks passed.');
} finally {
  await browser.close();
}
