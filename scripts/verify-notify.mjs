// Run: node --experimental-strip-types scripts/verify-notify.mjs
import assert from 'node:assert/strict';
import {notifyOwner, buildAlert} from '../server/notify.ts';

const calls = [];
const realFetch = globalThis.fetch;
const stub = (status = 200) => (globalThis.fetch = async (url, init) => { calls.push({url: String(url), init}); return new Response('{}', {status}); });
const alert = {kind: 'inquiry', name: 'Ada\nLovelace', email: 'ada@example.com', subject: 'Cotton cards', message: 'Hello '.repeat(300), context: 'Stock: Montericca 530 gsm'};

// 1. Nothing configured: no network calls, no error.
stub();
let r = await notifyOwner({ADMIN_EMAIL: 'owner@example.com'}, alert);
assert.deepEqual(r, {telegram: null, email: null});
assert.equal(calls.length, 0);

// 2. Both channels configured.
r = await notifyOwner({ADMIN_EMAIL: 'owner@example.com', TELEGRAM_BOT_TOKEN: 'T', TELEGRAM_CHAT_ID: '42', RESEND_API_KEY: 'K'}, alert);
assert.deepEqual(r, {telegram: true, email: true});
const tg = calls.find(c => c.url === 'https://api.telegram.org/botT/sendMessage');
const em = calls.find(c => c.url === 'https://api.resend.com/emails');
assert.ok(tg && em);
const tgBody = JSON.parse(tg.init.body), emBody = JSON.parse(em.init.body);
assert.equal(tgBody.chat_id, '42');
assert.ok(tgBody.text.length < 4096 && tgBody.text.includes('https://lacqueras.com/studio/'));
assert.equal(em.init.headers.Authorization, 'Bearer K');
assert.deepEqual(emBody.to, ['owner@example.com']);
assert.equal(emBody.reply_to, 'ada@example.com');
assert.ok(!emBody.subject.includes('\n'), 'subject must be single line');
assert.ok(emBody.text.includes('Stock: Montericca'));

// 3. HTTP failure and network failure never throw, and never log customer text.
const logged = [];
const realError = console.error; console.error = (...a) => logged.push(a.join(' '));
stub(500);
r = await notifyOwner({ADMIN_EMAIL: 'o@e.com', TELEGRAM_BOT_TOKEN: 'T', TELEGRAM_CHAT_ID: '1', RESEND_API_KEY: 'K'}, alert);
assert.deepEqual(r, {telegram: false, email: false});
globalThis.fetch = async () => { throw new Error('offline Ada Lovelace'); };
r = await notifyOwner({TELEGRAM_BOT_TOKEN: 'T', TELEGRAM_CHAT_ID: '1'}, alert);
assert.deepEqual(r, {telegram: false, email: null});
console.error = realError;
assert.ok(logged.length >= 3 && logged.every(l => !/Ada|Lovelace|Hello|example\.com/.test(l)), 'logs must not contain customer data');

// 4. Follow-up message wording.
assert.ok(buildAlert({...alert, kind: 'message'}).title.includes('New message'));

globalThis.fetch = realFetch;
console.log('notify checks passed');
