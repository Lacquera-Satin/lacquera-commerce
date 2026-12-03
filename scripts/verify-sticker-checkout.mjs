// Run only against the isolated scripts/wrangler-configurator-test.jsonc worker.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {chromium} from 'playwright';
import {defaults, quote} from '../public/shop/pricing.mjs';
import catalog from '../public/shop/catalog.json' with {type: 'json'};

const base = process.env.CONFIG_TEST_URL || 'http://127.0.0.1:19257';
assert.match(base, /^http:\/\/127\.0\.0\.1:\d+$/, 'Use the isolated local worker only.');
const id = 'paper-stickers', selection = defaults(catalog, id);
const post = (body, headers = {}) => fetch(base + '/api/shop/order', {
  method: 'POST',
  headers: {Origin: base, 'Content-Type': 'application/json', 'x-test-ip': randomUUID(), ...headers},
  body: JSON.stringify(body),
});
const customer = {email: 'test@example.invalid', name: 'Test', country: 'US', address: 'Test', city: 'Test', postcode: '10001'};
const order = (sel, provider) => post({clientId: randomUUID(), customer, items: [{id, sel}], mode: 'pay', provider},
  provider === 'paypal' ? {'x-test-paypal': 'true'} : {'x-test-stripe': 'true'});
const validSelection = {...selection, qty: 50, designs: 4};
const freight = await fetch(base + '/api/shop/freight', {
  method: 'POST',
  headers: {Origin: base, 'Content-Type': 'application/json', 'x-test-ip': randomUUID()},
  body: JSON.stringify({items: [{id, sel: validSelection}], country: 'US', postcode: '10001'}),
});
assert.equal(freight.status, 200, await freight.clone().text());
const shipping = (await freight.json()).quote.usd;

for (const [qty, expected] of [[50, 17.34], [100, 20.23], [200, 26.01], [500, 57.81], [1000, 109.83], [2000, 208.10], [3000, 294.81], [4000, 369.96], [5000, 433.55]]) {
  const result = quote(catalog, id, {...selection, qty});
  assert.equal(result.ok, true);
  assert.equal(result.total, expected, `Marked-up ${qty}-piece price`);
}

for (const [qty, designs] of [[200, 2], [2000, 3], [50, 0], [50, 51], [50, 1.5]]) {
  for (const provider of ['stripe', 'paypal']) {
    const response = await order({...selection, qty, designs}, provider);
    assert.equal(response.status, 400, await response.clone().text());
    const result = await response.json();
    assert.equal(result.payUrl, undefined);
  }
}

for (const provider of ['stripe', 'paypal']) {
  const response = await order(validSelection, provider);
  assert.equal(response.status, 201, await response.clone().text());
  const result = await response.json();
  const paid = new URL(result.payUrl);
  assert.equal(provider === 'stripe' ? Number(paid.searchParams.get('cents')) : Math.round(Number(paid.searchParams.get('amount')) * 100),
    Math.round(result.total * 100));
  assert.equal(Math.round(result.total * 100), 2601 + Math.round(shipping * 100));
}

const cotton = {id:'bc-cotton', sel:{...defaults(catalog,'bc-cotton'), qty:50, finishes:{hotFoil:{on:true,sides:1,colours:1}}}};
const cottonPrice = quote(catalog, cotton.id, cotton.sel);
assert.equal(cottonPrice.total,70.93);
const cottonFreight = await fetch(base + '/api/shop/freight', {
  method:'POST', headers:{Origin:base,'Content-Type':'application/json','x-test-ip':randomUUID()},
  body:JSON.stringify({items:[cotton],country:'US',postcode:'10001'}),
});
assert.equal(cottonFreight.status,200,await cottonFreight.clone().text());
const cottonShipping = (await cottonFreight.json()).quote.usd;
for (const provider of ['stripe','paypal']) {
  const response = await post({clientId:randomUUID(),customer,items:[cotton],mode:'pay',provider},
    provider === 'paypal' ? {'x-test-paypal':'true'} : {'x-test-stripe':'true'});
  assert.equal(response.status,201,await response.clone().text());
  const result = await response.json(), url = new URL(result.payUrl);
  assert.equal(Math.round(result.total*100),Math.round((cottonPrice.total+cottonShipping)*100));
  assert.equal(provider === 'stripe' ? Number(url.searchParams.get('cents')) : Math.round(Number(url.searchParams.get('amount'))*100), Math.round(result.total*100));
}

const browser = await chromium.launch({channel: process.env.PLAYWRIGHT_CHANNEL || 'chromium'});
try {
  const page = await browser.newPage();
  await page.route('**/*', route => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
  await page.goto(base + '/stickers-and-labels/paper/', {waitUntil: 'networkidle'});
  const root = page.locator('#lqx-config');
  await root.locator('[name=qty][value="200"]').check();
  assert.equal(await root.locator('.lqx-price-total').innerText(), '$26.01');
  await root.locator('[name=designs]').fill('2');
  await root.locator('[name=designs]').dispatchEvent('change');
  assert.match(await root.locator('.lqx-msg.is-err').innerText(), /custom quotation/i);
  assert.equal(await root.locator('[data-go=checkout]').isDisabled(), true);
  assert.equal(await root.locator('[data-go=cart]').isDisabled(), true);
  await root.locator('[name=qty][value="2000"]').check();
  await root.locator('[name=designs]').fill('3');
  await root.locator('[name=designs]').dispatchEvent('change');
  assert.equal(await root.locator('[data-go=checkout]').isDisabled(), true);
  await root.locator('[name=qty][value="50"]').check();
  await root.locator('[name=designs]').fill('4');
  await root.locator('[name=designs]').dispatchEvent('change');
  assert.equal(await root.locator('.lqx-price-total').innerText(), '$26.01');
  assert.equal(await root.locator('[data-go=checkout]').isEnabled(), true);
  await page.evaluate(({id, selection}) => localStorage.setItem('lqx-cart-v1', JSON.stringify([{
    id, key: 'invalid-test', sel: {...selection, qty: 200, designs: 2},
  }])), {id, selection});
  await page.goto(base + '/checkout/', {waitUntil: 'networkidle'});
  await page.locator('.lqx-msg.is-err').first().waitFor();
  assert.match(await page.locator('.lqx-msg.is-err').first().innerText(), /custom quotation/i);
  assert.equal(await page.locator('#lqx-co-submit').isDisabled(), true);
} finally {
  await browser.close();
}
