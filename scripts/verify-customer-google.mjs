import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';

const base = process.argv[2] || 'http://127.0.0.1:19246';
assert.equal(new URL(base).hostname, '127.0.0.1', 'Run only against the isolated local fixture.');
const origin = 'https://lacqueras.com';
const subject = randomUUID();
const testIp = randomUUID();
const post = (path, data, cookie, requestOrigin = origin) => fetch(base + path, {
  method: 'POST', headers: {'Content-Type': 'application/json', Origin: requestOrigin, 'x-test-ip': testIp, ...(cookie ? {Cookie: cookie} : {})}, body: JSON.stringify(data),
});
const account = email => post('/test/account', {email}).then(r => r.json());
async function start(flow = 'login', cookie, language = 'en', requestOrigin = origin) {
  const response = await post('/api/customer/google/start', {flow, language}, cookie, requestOrigin);
  if (!response.ok) return {response};
  const authorization = new URL((await response.json()).url);
  assert.equal(authorization.origin, 'https://accounts.google.com');
  assert.equal(authorization.searchParams.get('redirect_uri'), `${origin}/api/customer/google/callback`);
  assert.equal(authorization.searchParams.get('code_challenge_method'), 'S256');
  return {response, authorization, cookie: response.headers.get('set-cookie').split(';')[0]};
}
async function callback(attempt, claims = {}, options = {}) {
  const p = attempt.authorization.searchParams;
  const code = Buffer.from(JSON.stringify({nonce: p.get('nonce'), challenge: options.challenge || p.get('code_challenge'), claims, badSignature: options.badSignature})).toString('base64');
  const params = new URLSearchParams({state: options.state || p.get('state'), code});
  return fetch(`${base}/api/customer/google/callback?${params}`, {headers: {Cookie: options.cookie || attempt.cookie}, redirect: 'manual'});
}
const result = response => new URL(response.headers.get('location')).searchParams.get('google');
const sessionCookie = response => response.headers.getSetCookie().find(c => c.startsWith('lacquera_customer='))?.split(';')[0];

assert.equal((await (await fetch(base + '/api/customer/google/status')).json()).enabled, true);
assert.equal((await (await fetch(base + '/test/disabled')).json()).enabled, false);
assert.equal((await start('login', undefined, 'en', 'https://evil.invalid')).response.status, 403);
assert.equal((await start('link')).response.status, 401);
const email = `${randomUUID()}@example.invalid`;
const initial = await start();
assert.match(initial.response.headers.get('set-cookie'), /HttpOnly; Secure; SameSite=Lax/);
const success = await callback(initial, {email, sub: subject + '-one'});
assert.equal(result(success), null);
const newCookie = sessionCookie(success);
assert(newCookie);
assert.equal((await (await fetch(base + '/api/customer/session', {headers: {Cookie: newCookie}})).json()).email, email);
assert.equal(result(await callback(initial, {email, sub: subject + '-one'})), 'failed', 'State must be single-use');
const expired = await start();
await post('/test/expire', {state: expired.authorization.searchParams.get('state')});
assert.equal(result(await callback(expired)), 'failed', 'Expired state must not be accepted');
const second = await callback(await start(), {email: 'changed@example.invalid', sub: subject + '-one'});
assert(sessionCookie(second), 'The stable subject identifies a returning user even if email changes');
assert.equal((await (await fetch(base + '/api/customer/session', {headers: {Cookie: sessionCookie(second)}})).json()).email, email);

for (const [label, claims, options] of [
  ['wrong issuer', {iss: 'https://evil.invalid'}, {}],
  ['wrong audience', {aud: 'other-client'}, {}],
  ['wrong authorized party', {aud: ['local-test-client', 'other'], azp: 'other'}, {}],
  ['expired', {exp: 1}, {}],
  ['future issued-at', {iat: Math.floor(Date.now() / 1000) + 3600}, {}],
  ['wrong nonce', {nonce: 'wrong'}, {}],
  ['unverified email', {email_verified: false}, {}],
  ['wrong signature', {}, {badSignature: true}],
  ['wrong PKCE', {}, {challenge: 'wrong'}],
  ['wrong state', {}, {state: 'a'.repeat(64)}],
  ['missing cookie', {}, {cookie: 'other=1'}],
]) {
  const response = await callback(await start(), claims, options);
  assert.equal(result(response), 'failed', label);
  assert.equal(sessionCookie(response), undefined, label);
}
const owner = await account(`owner-${randomUUID()}@example.invalid`);
const ownerEmail = (await (await fetch(base + '/api/customer/session', {headers: {Cookie: owner.cookie}})).json()).email;
assert.equal(result(await callback(await start(), {email: ownerEmail, sub: subject + '-conflict'})), 'conflict');
const link = await start('link', owner.cookie);
assert.equal(result(await callback(link, {email: ownerEmail, sub: subject + '-linked'})), 'linked');
const linkedLogin = await callback(await start(), {email: ownerEmail, sub: subject + '-linked'});
assert.equal((await (await fetch(base + '/api/customer/session', {headers: {Cookie: sessionCookie(linkedLogin)}})).json()).email, ownerEmail);
const other = await account(`other-${randomUUID()}@example.invalid`);
assert.equal(result(await callback(await start('link', other.cookie), {sub: subject + '-linked'})), 'conflict');
const stale = await start('link', other.cookie);
await post('/api/customer/logout', {}, other.cookie);
assert.equal(result(await callback(stale, {sub: subject + '-after-logout'})), 'conflict');
const identities = (await (await fetch(base + '/test/identities')).json()).results;
assert(!identities.some(item => item.google_sub === subject + '-after-logout'));
assert.equal(identities.filter(item => item.google_sub === subject + '-linked').length, 1);
console.log('Google customer authentication checks passed.');
