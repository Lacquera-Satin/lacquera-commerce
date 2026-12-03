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

for (const [qty, expected] of [[50, 15.48], [100, 18.06], [200, 23.23], [500, 51.61], [1000, 98.06], [2000, 185.81], [3000, 263.23], [4000, 330.32], [5000, 387.10]]) {
  const result = quote(catalog, id, {...selection, qty});
  assert.equal(result.ok, true);
  assert.equal(result.total, expected, `Original ${qty}-piece price`);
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
  assert.equal(Math.round(result.total * 100), 2323 + Math.round(shipping * 100));
}

const browser = await chromium.launch({channel: process.env.PLAYWRIGHT_CHANNEL || 'chromium'});
try {
  const page = await browser.newPage();
  await page.route('**/*', route => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
  await page.goto(base + '/stickers-and-labels/paper/', {waitUntil: 'networkidle'});
  const root = page.locator('#lqx-config');
  await root.locator('[name=qty][value="200"]').check();
  assert.equal(await root.locator('.lqx-price-total').innerText(), '$23.23');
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
  assert.equal(await root.locator('.lqx-price-total').innerText(), '$23.23');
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
