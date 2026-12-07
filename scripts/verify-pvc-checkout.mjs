import test from 'node:test';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {defaults, quote} from '../public/shop/pricing.mjs';
import {readFile} from 'node:fs/promises';
import {pvcFreightCny, freightUsd} from '../public/shop/pvc-freight.mjs';

if (!process.env.PVC_SHOP_BUNDLE) throw new Error('Set PVC_SHOP_BUNDLE to an esbuild bundle of server/shop.ts.');
const {handleShop, paperMass} = await import(pathToFileURL(process.env.PVC_SHOP_BUNDLE));
const catalog = JSON.parse(await readFile(new URL('../public/shop/catalog.json', import.meta.url)));
const settings = JSON.parse(await readFile(new URL('../public/shop/settings.json', import.meta.url)));
const pvc = {id: 'bc-pvc', sel: defaults(catalog, 'bc-pvc')};
const db = {
  prepare(sql) { return {bind() { return this; }, async first() { return sql.includes('chat_rate_limits') ? {count: 1} : null; }, async run() { return {}; }}; },
  async batch() { return []; },
};
const env = {DB: db};
const customer = {email: 'test@example.invalid', name: 'Test', country: 'US', address: 'Test', city: 'Test', postcode: '12345', artwork: 'later'};
const post = (path, data) => handleShop(new Request(`https://test.invalid${path}`, {
  method: 'POST', headers: {'Content-Type': 'application/json', Origin: 'https://test.invalid'}, body: JSON.stringify(data),
}), env);
const originalFetch = globalThis.fetch;
globalThis.fetch = async () => Response.json({rates: {CNY: 7}});

test('PVC shipping endpoint recomputes multiple items and one package', async () => {
  const second = {id: 'bc-pvc', sel: {...pvc.sel, variant: 'pvc076', qty: 200}};
  const response = await post('/api/shop/freight', {items: [pvc, second], country: 'CA'});
  const grams = 350 + 85.5 * 54 / 1e6 * (450 * 100 + 1000 * 200);
  assert.equal(response.status, 200);
  assert.equal((await response.json()).quote.usd, freightUsd(pvcFreightCny(grams, 'CA', settings.countries).cny, 7));
});

test('each PVC thickness uses its current shipping weight', async () => {
  for (const [variant, gsm] of [['pvc038', 450], ['pvc076', 1000], ['pvc084', 1260]]) {
    const item = {id:'bc-pvc', sel:{...pvc.sel, variant, qty:200}};
    const response = await post('/api/shop/freight', {items:[item], country:'US'});
    assert.equal(response.status, 200);
    const expected = pvcFreightCny(350 + 85.5 * 54 / 1e6 * gsm * 200, 'US', settings.countries);
    assert.equal((await response.json()).quote.weight, expected.weight);
  }
});

test('orders recompute shipping and reject stale prices', async () => {
  const rate = (await (await post('/api/shop/freight', {items: [pvc], country: 'US'})).json()).quote.usd;
  const total = Math.round((quote(catalog, pvc.id, pvc.sel).total + rate) * 100) / 100;
  const body = {customer, items: [pvc], clientId: '01234567-89ab-4cde-8f01-23456789abcd', mode: 'proof', expectedShipping: rate, expectedTotal: total};
  assert.equal((await post('/api/shop/order', {...body, expectedTotal: undefined})).status, 409);
  assert.equal((await post('/api/shop/order', {...body, expectedShipping: 0})).status, 409);
  assert.equal((await post('/api/shop/order', {...body, expectedTotal: total + 1})).status, 409);
  const response = await post('/api/shop/order', body);
  assert.equal(response.status, 201);
  assert.equal((await response.json()).total, total);
});

test('mixed carts include other supported items and reject unknown weights', async () => {
  const other = {id: 'bc-laminated', sel: defaults(catalog, 'bc-laminated')};
  const items = [pvc, other];
  const response = await post('/api/shop/freight', {items, country: 'US'});
  assert.equal(response.status, 200);
  const grams = 350 + paperMass(pvc) + paperMass(other);
  assert.equal((await response.json()).quote.usd, freightUsd(pvcFreightCny(grams, 'US', settings.countries).cny, 7));
  const unknown = {id: 'bc-metal', sel: defaults(catalog, 'bc-metal')};
  assert.equal((await post('/api/shop/freight', {items: [pvc, unknown], country: 'US'})).status, 422);
  assert.equal((await post('/api/shop/freight', {items, country: 'OTHER'})).status, 422);
});

test('unavailable exchange rates do not produce a shipping quote', async () => {
  globalThis.fetch = async () => new Response('', {status: 503});
  try { assert.equal((await post('/api/shop/freight', {items: [pvc], country: 'US'})).status, 503); }
  finally { globalThis.fetch = originalFetch; }
});
