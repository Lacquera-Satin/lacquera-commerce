import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {defaults} from '../public/shop/pricing.mjs';

const base = process.argv[2] || 'http://127.0.0.1:19245';
assert.equal(new URL(base).hostname, '127.0.0.1', 'Run only against the isolated local harness.');
const email = `test-${randomUUID()}@example.invalid`;
const testIp = randomUUID();
async function request(action, {data, cookie, origin = base} = {}) {
  const response = await fetch(`${base}/api/customer/${action}`, {
    method: data ? 'POST' : 'GET',
    headers: {'x-test-ip': testIp, ...(data ? {'Content-Type': 'application/json', Origin: origin} : {}), ...(cookie ? {Cookie: cookie} : {})},
    body: data ? JSON.stringify(data) : undefined,
  });
  return {status: response.status, data: await response.json(), cookie: response.headers.get('set-cookie')?.split(';')[0], headers: response.headers};
}
async function tokenFor(purpose) {
  const response = await fetch(`${base}/test/outbox`);
  const mail = (await response.json()).results.filter(x => x.recipient === email).at(-1);
  const match = mail.text.match(new RegExp(`#${purpose}=([a-f0-9]{64})`));
  assert(match, `Missing ${purpose} link`);
  return match[1];
}
assert.equal((await request('register', {data: {email}, origin: 'https://untrusted.invalid'})).status, 403);
assert.equal((await request('register', {data: {email}})).status, 200);
const verify = await tokenFor('verify');
assert.equal((await request('login', {data: {email, password: 'a strong password'}})).status, 401);
assert.equal((await request('verify', {data: {token: verify, password: 'short'}})).status, 400);
assert.equal((await request('verify', {data: {token: verify, password: 'a strong password'}})).status, 200);
assert.equal((await request('verify', {data: {token: verify, password: 'another password'}})).status, 400);
assert.equal((await request('login', {data: {email, password: 'wrong password'}})).status, 401);
const login = await request('login', {data: {email, password: 'a strong password'}});
assert.equal(login.status, 200);
assert.match(login.headers.get('set-cookie'), /HttpOnly; SameSite=Strict/);
assert.equal((await request('session', {cookie: login.cookie})).data.email, email);
assert.equal((await request('session', {cookie: 'lacquera_admin=' + 'a'.repeat(64)})).data.signedIn, false);
assert.equal((await request('summary')).status, 401);
assert.equal((await request('profile', {cookie: login.cookie, data: {name: 'Local test', company: 'Studio', country: 'GB'}})).status, 200);
assert.equal((await request('photo-add', {cookie: login.cookie, data: {ids: ['quiet-relief']}})).status, 200);
assert.equal((await request('photo-add', {cookie: login.cookie, data: {ids: ['quiet-relief', 'quiet-relief']}})).status, 400);
const visitorResponse = await fetch(`${base}/api/studio/session`, {method: 'POST', headers: {'Content-Type': 'application/json', Origin: base, 'x-test-ip': testIp}, body: '{}'});
const visitorCookie = visitorResponse.headers.get('set-cookie').split(';')[0];
const created = await fetch(`${base}/api/studio/threads`, {
  method: 'POST', headers: {'Content-Type': 'application/json', Origin: base, Cookie: `${login.cookie}; ${visitorCookie}`, 'x-test-ip': testIp},
  body: JSON.stringify({name: 'Local test', subject: 'Real request', message: 'A test request', clientId: randomUUID()}),
});
assert.equal(created.status, 201);
const requestId = (await created.json()).id;
const summary = await request('summary', {cookie: login.cookie});
assert.equal(summary.data.profile.name, 'Local test');
assert.deepEqual(summary.data.photos, ['quiet-relief']);
assert(summary.data.requests.some(item => item.id === requestId));
assert.equal((await request(`request/${requestId}`, {cookie: login.cookie})).data.messages[0].body, 'A test request');
const catalog = JSON.parse(await readFile(new URL('../public/shop/catalog.json', import.meta.url)));
const order = await fetch(`${base}/api/shop/order`, {
  method: 'POST', headers: {'Content-Type': 'application/json', Origin: base, Cookie: `${login.cookie}; ${visitorCookie}`, 'x-test-ip': testIp},
  body: JSON.stringify({clientId: randomUUID(), customer: {email, name: 'Local test', country: 'US', address: 'Local only', city: 'Test'}, items: [{id: 'bc-laminated', sel: defaults(catalog, 'bc-laminated')}]}),
});
assert.equal(order.status, 201, await order.clone().text());
const orderNo = (await order.json()).order;
assert((await request('summary', {cookie: login.cookie})).data.orders.some(item => item.order_no === orderNo));
assert.equal((await request(`order/${orderNo}`, {cookie: login.cookie})).data.order.order_no, orderNo);
assert.equal((await request(`order/${orderNo}`)).status, 401);
const configured = {paper:'c320',size:'standard',tone:'white',surface:'matte',corners:'square',front:'full',back:'0',foil:'Warm gold',edge:'Navy blue',finishSide:'front',request:'cards',designs:'2',artwork:'Print-ready artwork',quantity:'100',finishes:[]};
async function configOrder(sel) {
  return fetch(`${base}/api/shop/order`, {method:'POST', headers:{'Content-Type':'application/json',Origin:base,Cookie:`${login.cookie}; ${visitorCookie}`,'x-test-ip':randomUUID()}, body:JSON.stringify({clientId:randomUUID(),customer:{email,name:'Local test',country:'US',address:'Local only',city:'Test'},items:[{id:'card-config',sel}]})});
}
const pricedConfig = await configOrder(configured);
assert.equal(pricedConfig.status, 201, await pricedConfig.clone().text());
assert.equal((await pricedConfig.json()).total, 36);
for (const selection of [{...configured, surface:'invalid'}, {...configured, finishes:['nfc']}, {...configured, size:'custom'}, {...configured, foil:'invalid'}]) {
  assert.equal((await configOrder(selection)).status, 400);
}
const otherEmail = `other-${randomUUID()}@example.invalid`;
assert.equal((await request('register', {data: {email: otherEmail}})).status, 200);
const outbox = (await (await fetch(`${base}/test/outbox`)).json()).results;
const otherToken = outbox.findLast(item => item.recipient === otherEmail).text.match(/#verify=([a-f0-9]{64})/)[1];
assert.equal((await request('verify', {data: {token: otherToken, password: 'a different password'}})).status, 200);
const other = await request('login', {data: {email: otherEmail, password: 'a different password'}});
const otherSummary = await request('summary', {cookie: other.cookie});
assert.deepEqual(otherSummary.data.requests, []);
assert.deepEqual(otherSummary.data.photos, []);
assert.deepEqual(otherSummary.data.orders, []);
assert.equal((await request(`order/${orderNo}`, {cookie: other.cookie})).status, 404);
assert.equal((await request(`request/${requestId}`, {cookie: other.cookie})).status, 404);
await request('claim-browser', {cookie: `${other.cookie}; ${visitorCookie}`, data: {}});
assert.deepEqual((await request('summary', {cookie: other.cookie})).data.requests, [], 'An already-linked request cannot be claimed by another account');
const almostFull = Array.from({length: 49}, (_, index) => `photo-${index}`);
assert.equal((await request('photo-add', {cookie: other.cookie, data: {ids: almostFull}})).status, 200);
assert.equal((await request('photo-add', {cookie: other.cookie, data: {ids: ['extra-1', 'extra-2']}})).status, 409);
assert.equal((await request('summary', {cookie: other.cookie})).data.photos.length, 49, 'A failed batch must not partially save');
const guestSession = await fetch(`${base}/api/studio/session`, {method: 'POST', headers: {'Content-Type': 'application/json', Origin: base, 'x-test-ip': testIp}, body: '{}'});
const guestCookie = guestSession.headers.get('set-cookie').split(';')[0];
const guestRequest = await fetch(`${base}/api/studio/threads`, {
  method: 'POST', headers: {'Content-Type': 'application/json', Origin: base, Cookie: guestCookie, 'x-test-ip': testIp},
  body: JSON.stringify({name: 'Guest', subject: 'Existing request', message: 'A guest request', clientId: randomUUID()}),
});
const guestId = (await guestRequest.json()).id;
const guestOrder = await fetch(`${base}/api/shop/order`, {
  method: 'POST', headers: {'Content-Type': 'application/json', Origin: base, Cookie: guestCookie, 'x-test-ip': testIp},
  body: JSON.stringify({clientId: randomUUID(), customer: {email: 'guest@example.invalid', name: 'Guest', country: 'US', address: 'Local only', city: 'Test'}, items: [{id: 'bc-laminated', sel: defaults(catalog, 'bc-laminated')}]}),
});
assert.equal(guestOrder.status, 201, await guestOrder.clone().text());
const guestOrderNo = (await guestOrder.json()).order;
assert(!(await request('summary', {cookie: login.cookie})).data.requests.some(item => item.id === guestId));
assert(!(await request('summary', {cookie: login.cookie})).data.orders.some(item => item.order_no === guestOrderNo));
const claimed = await request('claim-browser', {cookie: `${login.cookie}; ${guestCookie}`, data: {}});
assert.equal(claimed.data.requests, 2);
assert.equal(claimed.data.orders, 1);
assert((await request('summary', {cookie: login.cookie})).data.requests.some(item => item.id === guestId));
assert((await request('summary', {cookie: login.cookie})).data.orders.some(item => item.order_no === guestOrderNo));
assert.equal((await request('forgot', {data: {email}})).status, 200);
const reset = await tokenFor('reset');
assert.equal((await request('reset', {data: {token: reset, password: '1234567'}})).status, 400);
assert.equal((await request('reset', {data: {token: reset, password: '12345678'}})).status, 200);
assert.equal((await request('reset', {data: {token: reset, password: 'a third password'}})).status, 400);
assert.equal((await request('session', {cookie: login.cookie})).data.signedIn, false);
assert.equal((await request('login', {data: {email, password: 'a strong password'}})).status, 401);
const second = await request('login', {data: {email, password: '12345678'}});
assert.equal(second.status, 200);
assert.equal((await request('logout', {data: {}, cookie: second.cookie})).status, 200);
assert.equal((await request('session', {cookie: second.cookie})).data.signedIn, false);
const frenchEmail = `fr-${randomUUID()}@example.invalid`;
assert.equal((await request('register', {data: {email: frenchEmail, language: 'fr'}})).status, 200);
const frenchOutbox = (await (await fetch(`${base}/test/outbox`)).json()).results;
const frenchMail = frenchOutbox.findLast(item => item.recipient === frenchEmail);
assert.match(frenchMail.text, /\/account\/login\/\?lang=fr#verify=[a-f0-9]{64}/);
assert.match(frenchMail.text, /vérifier votre adresse/);
const frenchToken = frenchMail.text.match(/#verify=([a-f0-9]{64})/)[1];
assert.equal((await request('verify', {data: {token: frenchToken, password: 'a French test password'}})).status, 200);
assert.equal((await request('forgot', {data: {email: frenchEmail, language: 'fr'}})).status, 200);
const frenchResetMail = (await (await fetch(`${base}/test/outbox`)).json()).results.findLast(item => item.recipient === frenchEmail);
assert.match(frenchResetMail.text, /\/account\/login\/\?lang=fr#reset=[a-f0-9]{64}/);
assert.match(frenchResetMail.text, /réinitialiser votre mot de passe/);
console.log('Customer authentication integration checks passed.');
