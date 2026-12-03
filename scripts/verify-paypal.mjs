// Isolated SQLite and PayPal mocks; never sends a network request.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {DatabaseSync} from 'node:sqlite';
import {randomUUID} from 'node:crypto';
import {nodeTestBundle} from './node-test-bundle.mjs';
import {defaults} from '../public/shop/pricing.mjs';

const bundled = await nodeTestBundle('server/shop.ts');
const {handleShop} = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].contents).toString('base64'));
const sql = new DatabaseSync(':memory:');
for (const name of ['0001_chat.sql', '0042_shop_orders.sql', '0043_order_payment.sql', '0048_checkout_requests.sql', '0049_paypal_webhook_events.sql']) {
  sql.exec(await readFile(`migrations/${name}`, 'utf8'));
}
const DB = {
  prepare(query) {
    let args = [];
    return {
      query,
      bind(...values) { args = values; return this; },
      async first() { return sql.prepare(query).get(...args) || null; },
      async run() { const result = sql.prepare(query).run(...args); return {meta: {changes: Number(result.changes)}}; },
    };
  },
  async batch(statements) {
    if (failMark && statements.some(s => s.query.startsWith("UPDATE shop_orders SET status='paid'"))) {
      failMark = false;
      throw new Error('simulated D1 outage');
    }
    sql.exec('BEGIN');
    try { const result = []; for (const statement of statements) result.push(await statement.run()); sql.exec('COMMIT'); return result; }
    catch (error) { sql.exec('ROLLBACK'); throw error; }
  },
};
const origin = 'https://shop.example.invalid';
const env = {DB, PAYPAL_ENABLED: 'true', PAYPAL_ENV: 'sandbox', PAYPAL_RETURN_ORIGIN: origin, PAYPAL_CLIENT_ID: 'test-id', PAYPAL_CLIENT_SECRET: 'test-secret', PAYPAL_WEBHOOK_ID: 'test-webhook'};
env.PAYMENT_SETTINGS_KEY=Buffer.alloc(32).toString('base64');
const freightKey=await crypto.subtle.importKey('raw',new Uint8Array(32),'AES-GCM',false,['encrypt']);
const freightIv=crypto.getRandomValues(new Uint8Array(12));
const freightCipher=await crypto.subtle.encrypt({name:'AES-GCM',iv:freightIv},freightKey,new TextEncoder().encode('local-test'));
sql.prepare("INSERT INTO studio_settings(key,value) VALUES('4px_credentials',?)").run(JSON.stringify({
  appKey:'local-test',iv:Buffer.from(freightIv).toString('base64'),cipher:Buffer.from(freightCipher).toString('base64'),
}));
const catalog = JSON.parse(await readFile('public/shop/catalog.json', 'utf8'));
let creation, capture, remote, createCount = 0, captureCount = 0, failCreate = false, captureTimeout = false, failMark = false, verified = true;
globalThis.fetch = async (url, init) => {
  url = String(url);
  if(url.startsWith('https://api.frankfurter.dev/'))return Response.json({rates:{CNY:7}});
  if(url.startsWith('https://open.4px.com/'))return Response.json({result:'1',data:[{logistics_product_code:'test',lump_sum_fee:7}]});
  assert.ok(url.startsWith('https://api-m.sandbox.paypal.com/'), `Unexpected network request: ${url}`);
  if (url.endsWith('/v1/oauth2/token')) return Response.json({access_token: 'mock'});
  if (url.endsWith('/v1/notifications/verify-webhook-signature')) {
    const data = JSON.parse(init.body);
    assert.equal(data.webhook_id, 'test-webhook');
    assert.equal(data.transmission_id, 'transmission');
    assert.ok(data.webhook_event.id);
    return Response.json({verification_status: verified ? 'SUCCESS' : 'FAILURE'});
  }
  if (url.endsWith('/v2/checkout/orders')) {
    createCount++;
    if (failCreate) return new Response('', {status: 503});
    creation = JSON.parse(init.body);
    return Response.json({id: 'PAYPAL-ORDER', links: [{rel: 'payer-action', href: 'https://www.sandbox.paypal.com/checkoutnow?token=PAYPAL-ORDER'}]});
  }
  if (url.endsWith('/capture')) {
    captureCount++;
    assert.equal(init.headers.Prefer, 'return=representation');
    assert.match(init.headers['PayPal-Request-Id'], /^cap-LQ-/);
    remote = capture;
    if (captureTimeout) throw new Error('simulated timeout');
    return Response.json(capture);
  }
  if (url.endsWith('/v2/checkout/orders/PAYPAL-ORDER')) return Response.json(remote);
  throw new Error(`Unexpected mock URL: ${url}`);
};
const orderRequest = body => new Request(origin + '/api/shop/order', {method: 'POST', headers: {origin, 'content-type': 'application/json'}, body: JSON.stringify(body)});
const makeOrder = () => ({clientId: randomUUID(), mode: 'pay', provider: 'paypal', total: 0.01,
  customer: {name: 'Test', email: 'test@example.invalid', country: 'US', address: 'Test', city: 'Test'},
  items: [{id: 'bc-laminated', sel: defaults(catalog, 'bc-laminated'), total: 0.01}]});
const payments = config => handleShop(new Request(origin + '/api/shop/payments'), config).then(r => r.json());
assert.equal((await payments({...env, PAYPAL_ENABLED: undefined})).paypal, false);
assert.equal((await payments({...env, PAYPAL_WEBHOOK_ID: undefined})).paypal, true);
assert.equal((await payments({...env, PAYPAL_ENV: 'typo'})).paypal, false);
assert.equal((await payments({...env, PAYPAL_RETURN_ORIGIN: 'https://other.invalid'})).paypal, false);
assert.equal((await payments(env)).paypal, true);

const body = makeOrder();
let response = await handleShop(orderRequest(body), {...env, PAYPAL_WEBHOOK_ID: undefined});
assert.equal(response.status, 201, await response.clone().text());
const order = await response.json();
assert.ok(order.total > 0.01);
assert.equal(creation.purchase_units[0].amount.value, order.total.toFixed(2));
assert.equal(creation.purchase_units[0].amount.currency_code, 'USD');
assert.equal(creation.purchase_units[0].custom_id, order.order);
response = await handleShop(orderRequest(body), env);
assert.equal(response.status, 200);
assert.deepEqual(await response.json(), order);
assert.equal(createCount, 1);
response = await handleShop(orderRequest({...body, customer: {...body.customer, name: 'Different'}}), env);
assert.equal(response.status, 409);

const callback = (token = 'PAYPAL-ORDER') => new Request(`${origin}/api/shop/paypal-return?order=${order.order}&token=${token}`);
capture = {id: 'PAYPAL-ORDER', status: 'COMPLETED', intent: 'CAPTURE', purchase_units: [{reference_id: order.order, custom_id: order.order, amount: {currency_code: 'USD', value: order.total.toFixed(2)},
  payments: {captures: [{id: 'CAPTURE', status: 'COMPLETED', amount: {currency_code: 'USD', value: order.total.toFixed(2)}}]}}]};
await handleShop(callback('wrong-token'), env);
assert.equal(captureCount, 0);
for (const bad of [
  {...capture, id: 'WRONG'},
  {...capture, status: 'PENDING'},
  {...capture, purchase_units: [{...capture.purchase_units[0], custom_id: 'WRONG'}]},
  {...capture, purchase_units: [{...capture.purchase_units[0], payments: {captures: [{...capture.purchase_units[0].payments.captures[0], amount: {currency_code: 'EUR', value: order.total.toFixed(2)}}]}}]},
  {...capture, purchase_units: [{...capture.purchase_units[0], payments: {captures: [{...capture.purchase_units[0].payments.captures[0], amount: {currency_code: 'USD', value: '0.01'}}]}}]},
]) {
  remote = bad;
  assert.match((await handleShop(callback(), env)).headers.get('location'), /paid=0/);
  assert.equal(sql.prepare('SELECT paid_at FROM shop_orders WHERE order_no=?').get(order.order).paid_at, null);
}
remote = {...capture, status: 'APPROVED'};
captureTimeout = true;
assert.match((await handleShop(callback(), env)).headers.get('location'), /paid=1/);
assert.equal(sql.prepare('SELECT status FROM shop_orders WHERE order_no=?').get(order.order).status, 'paid');
const captured = captureCount;
assert.match((await handleShop(callback(), env)).headers.get('location'), /paid=1/);
assert.equal(captureCount, captured);
assert.equal(sql.prepare("SELECT count(*) AS n FROM chat_messages WHERE client_id=?").get('paid-' + order.order).n, 1);

// Buyer never returns: a verified approval triggers capture. A D1 failure after
// capture must be retried without another capture and the event is then deduplicated.
sql.prepare("UPDATE shop_orders SET status='awaiting_payment', paid_at=NULL, paid_by=NULL WHERE order_no=?").run(order.order);
sql.prepare("DELETE FROM chat_messages WHERE client_id=?").run('paid-' + order.order);
remote = {...capture, status: 'APPROVED'};
captureTimeout = false;
const event = {id: 'EVENT-1', event_type: 'CHECKOUT.ORDER.APPROVED', resource: {id: 'PAYPAL-ORDER'}};
const webhook = data => new Request(origin + '/api/shop/paypal-webhook', {method: 'POST', headers: {
  'content-type': 'application/json', 'paypal-auth-algo': 'SHA256withRSA', 'paypal-cert-url': 'https://example.invalid/cert',
  'paypal-transmission-id': 'transmission', 'paypal-transmission-sig': 'signature', 'paypal-transmission-time': '2026-01-01T00:00:00Z',
}, body: JSON.stringify(data)});
assert.equal((await handleShop(webhook(event), {...env, PAYPAL_WEBHOOK_ID: undefined})).status, 503);
verified = false;
assert.equal((await handleShop(webhook(event), env)).status, 400);
assert.equal(captureCount, captured);
verified = true;
assert.equal((await handleShop(new Request(origin + '/api/shop/paypal-webhook', {method: 'POST', body: '{}'}), env)).status, 400);
remote = {...capture, status: 'APPROVED', purchase_units: [{...capture.purchase_units[0], amount: {currency_code: 'USD', value: '0.01'}}]};
assert.equal((await handleShop(webhook(event), env)).status, 503);
assert.equal(captureCount, captured);
remote = {...capture, status: 'APPROVED'};
failMark = true;
assert.equal((await handleShop(webhook(event), env)).status, 503);
assert.equal(captureCount, captured + 1);
assert.equal(sql.prepare('SELECT paid_at FROM shop_orders WHERE order_no=?').get(order.order).paid_at, null);
assert.equal(sql.prepare('SELECT count(*) AS n FROM paypal_webhook_events').get().n, 0);
assert.equal((await handleShop(webhook(event), env)).status, 200);
assert.equal(captureCount, captured + 1);
assert.equal(sql.prepare('SELECT status FROM shop_orders WHERE order_no=?').get(order.order).status, 'paid');
assert.equal((await handleShop(webhook(event), env)).status, 200);
assert.equal(captureCount, captured + 1);
assert.equal(sql.prepare('SELECT count(*) AS n FROM paypal_webhook_events').get().n, 1);
assert.equal(sql.prepare("SELECT count(*) AS n FROM chat_messages WHERE client_id=?").get('paid-' + order.order).n, 1);
verified = false;
assert.equal((await handleShop(webhook(event), env)).status, 400);
verified = true;

// A capture-completed event must match the capture fetched from PayPal.
sql.prepare("UPDATE shop_orders SET status='awaiting_payment', paid_at=NULL, paid_by=NULL WHERE order_no=?").run(order.order);
sql.prepare("DELETE FROM chat_messages WHERE client_id=?").run('paid-' + order.order);
const completed = {id: 'EVENT-2', event_type: 'PAYMENT.CAPTURE.COMPLETED', resource: {id: 'WRONG', supplementary_data: {related_ids: {order_id: 'PAYPAL-ORDER'}}}};
assert.equal((await handleShop(webhook(completed), env)).status, 503);
assert.equal(sql.prepare('SELECT paid_at FROM shop_orders WHERE order_no=?').get(order.order).paid_at, null);
completed.resource.id = 'CAPTURE';
assert.equal((await handleShop(webhook(completed), env)).status, 200);
assert.equal(captureCount, captured + 1);

failCreate = true;
const failed = makeOrder();
response = await handleShop(orderRequest(failed), env);
assert.equal(response.status, 502);
assert.match((await response.json()).error, /is saved/);
response = await handleShop(orderRequest(failed), env);
assert.equal(response.status, 409);
assert.equal(sql.prepare('SELECT count(*) AS n FROM checkout_requests').get().n, 2);
sql.prepare("INSERT INTO studio_settings(key,value) VALUES('free_shipping','0.01')").run();
const thresholdOrder={...makeOrder(),mode:'proof',expectedTotal:order.total-1};
response=await handleShop(orderRequest(thresholdOrder),env);
assert.equal(response.status,201,await response.clone().text());
const thresholdResult=await response.json();
assert.equal(sql.prepare('SELECT shipping FROM shop_orders WHERE order_no=?').get(thresholdResult.order).shipping,0);
const changedTotal={...makeOrder(),mode:'proof',expectedTotal:order.total+1};
assert.equal((await handleShop(orderRequest(changedTotal),env)).status,409);
const changedShipping={...makeOrder(),mode:'proof',expectedTotal:order.total,expectedShipping:0,customer:{...body.customer,speed:'express'}};
assert.equal((await handleShop(orderRequest(changedShipping),env)).status,409);
assert.equal(sql.prepare('SELECT count(*) AS n FROM checkout_requests').get().n,3);
console.log('PayPal mock checks passed');
