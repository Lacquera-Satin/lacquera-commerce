// Run only against the isolated configurator test worker.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {chromium} from 'playwright';
import {defaults, quote} from '../server/private-pricing/pricing.mjs';
import {pvcFreightCny, freightUsd} from '../public/shop/pvc-freight.mjs';
import catalog from '../server/private-pricing/catalog.json' with {type:'json'};
import settings from '../public/shop/settings.json' with {type:'json'};

const base = process.env.CONFIG_TEST_URL || 'http://127.0.0.1:19246';
assert.match(base, /^http:\/\/127\.0\.0\.1:\d+$/);
const post = (path, body, headers = {}) => fetch(base + path, {method:'POST',
  headers:{Origin:base,'Content-Type':'application/json','x-test-ip':randomUUID(),...headers}, body:JSON.stringify(body)});
const sample = {id:'sample-kit',sel:{qty:1}};
const pvc = {id:'bc-pvc',sel:defaults(catalog,'bc-pvc')};
const paper = {id:'bc-laminated',sel:defaults(catalog,'bc-laminated')};
const metal = {id:'bc-metal',sel:defaults(catalog,'bc-metal')};
const freight = (items,country='US') => post('/api/shop/freight',{items,country});
const mass = async item => (await (await post('/test/paper-mass',item)).json()).mass;
const expected = (grams,country='US') => pvcFreightCny(grams,country,settings.countries);

for (const [items,grams,country] of [
  [[sample],300,'US'], [[sample,sample],600,'CA'], [[{...sample,sel:{qty:10}}],3000,'US'],
  [[sample,pvc],300+await mass(pvc),'US'], [[sample,paper],300+await mass(paper),'CA'],
]) {
  const response = await freight(items,country);
  assert.equal(response.status,200,await response.clone().text());
  const result = (await response.json()).quote, tariff = expected(grams,country);
  assert.equal(result.weight,tariff.weight);
  assert.equal(result.usd,freightUsd(tariff.cny,7));
}
assert.equal((await freight([sample,metal])).status,422);
assert.equal((await freight([sample],'OTHER')).status,422);
assert.equal((await freight([{...sample,sel:{qty:0}}])).status,422);

const browser = await chromium.launch({channel:process.env.PLAYWRIGHT_CHANNEL || 'chromium'});
try {
  const page = await browser.newPage({viewport:{width:390,height:844}});
  const errors = [];
  page.on('pageerror',error => errors.push(error.message));
  await page.route('**/*',route => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
  await page.goto(base+'/sample-kit/',{waitUntil:'networkidle'});
  assert.match(await page.locator('main').innerText(),/approximately 36 types of cards/i);
  const root = page.locator('[data-sample-order]');
  await root.getByText('Shipping: $',{exact:false}).waitFor();
  await root.locator('[name=sample-country]').selectOption('CA');
  const amount = freightUsd(expected(300,'CA').cny,7);
  await root.getByText(`Shipping: $${amount.toFixed(2)} USD`).waitFor();
  await root.locator('[data-sample-add]').click();
  await root.getByText('Sample kit added to your cart.').waitFor();
  assert.deepEqual((await page.evaluate(() => JSON.parse(localStorage.getItem('lqx-cart-v1'))))[0].sel,{qty:1});
  await page.goto(base+'/configure/?material=cotton',{waitUntil:'networkidle'});
  const cotton = {id:'card-config',sel:await page.evaluate(() => window.LacqueraPricing.snapshot(document.querySelector('#config-form')))};
  const mixed = await freight([sample,cotton],'CA');
  assert.equal(mixed.status,200,await mixed.clone().text());
  assert.equal((await mixed.json()).quote.weight,expected(300+await mass(cotton),'CA').weight);
  await page.locator('#config-form [name=request]').evaluate(element => {element.value='samples';element.dispatchEvent(new Event('change',{bubbles:true}));});
  assert.equal(await page.locator('[data-sample-order-link] a').getAttribute('href'),'/sample-kit/');
  await page.goto(base+'/checkout/',{waitUntil:'networkidle'});
  await page.locator('[data-ship]').getByText(`$${amount.toFixed(2)}`).waitFor();
  assert.equal(await page.locator('[data-due]').innerText(),`$${amount.toFixed(2)}`);
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.deepEqual(errors,[]);

  const customer = {email:'test@example.invalid',name:'Test',country:'CA',address:'Test',city:'Test',postcode:'12345'};
  for (const provider of ['stripe','paypal']) {
    const body = {clientId:randomUUID(),customer,items:[sample],mode:'pay',provider,expectedShipping:amount,expectedTotal:amount};
    assert.equal((await post('/api/shop/order',{...body,expectedShipping:0})).status,409);
    const response = await post('/api/shop/order',body,{[provider==='stripe'?'x-test-stripe':'x-test-paypal']:'true'});
    assert.equal(response.status,201,await response.clone().text());
    const result = await response.json(), url = new URL(result.payUrl);
    assert.equal(result.total,amount);
    assert.equal(provider==='stripe'?Number(url.searchParams.get('cents')):Math.round(Number(url.searchParams.get('amount'))*100),Math.round(amount*100));
  }
  assert.equal(quote(catalog,'sample-kit',{qty:0}).ok,false);
  const originalSettings = await (await fetch(base+'/api/studio/settings')).json();
  try {
    assert.equal((await post('/api/studio/admin/settings',{samplesEnabled:false},{'x-test-admin':'true'})).status,200);
    assert.equal((await freight([sample])).status,403);
    const disabled = await post('/api/shop/order',{clientId:randomUUID(),customer,items:[sample],expectedShipping:amount,expectedTotal:amount});
    assert.equal(disabled.status,403);
  } finally {
    assert.equal((await post('/api/studio/admin/settings',{samplesEnabled:originalSettings.samplesEnabled},{'x-test-admin':'true'})).status,200);
  }
  console.log('Sample kit pricing, freight, mixed cart and payment checks passed.');
} finally {
  await browser.close();
}
