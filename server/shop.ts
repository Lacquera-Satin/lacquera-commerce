// Lacquera shop v42: one-page checkout endpoint.
//   POST /api/shop/order           create an order (price recomputed here, never trusted from the browser)
//   POST /api/shop/stripe-webhook  mark an order paid (only when Stripe is configured)
// Every order also opens a thread in the existing studio inbox and pushes a phone alert
// (server/notify.ts), so the owner handles orders where they already answer messages.
import catalog from '../public/shop/catalog.json';
import settings from '../public/shop/settings.json';
// @ts-ignore plain ES module shared with the browser
import {quote, PRODUCTS as PRODUCTS_} from '../public/shop/pricing.mjs';
const PRODUCTS = PRODUCTS_ as Record<string, {name: string; engine: string; path: string}>;
import {notifyOwner, type NotifyEnv} from './notify';
import {priceConfig, CONFIG_ID} from './config-price';
import {customerIdentity} from './customer-account';

export type ShopEnv = NotifyEnv & {DB?: D1Database; CUSTOMER_ACCOUNTS_ENABLED?: string; CUSTOMER_EMAIL_FROM?: string; STRIPE_SECRET_KEY?: string; STRIPE_WEBHOOK_SECRET?: string; PAYPAL_CLIENT_ID?: string; PAYPAL_CLIENT_SECRET?: string; PAYPAL_ENV?: string};
type Json = Record<string, unknown>;

class HttpError extends Error { constructor(public status: number, message: string) { super(message); } }
const json = (data: unknown, status = 200, headers: Record<string, string> = {}) =>
  Response.json(data, {status, headers: {'Cache-Control': 'no-store, private', 'X-Robots-Tag': 'noindex', ...headers}});
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map(n => n.toString(16).padStart(2, '0')).join('');
const sha = async (s: string) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const str = (v: unknown, max: number, required = false, label = 'field') => {
  const s = typeof v === 'string' ? v.trim() : '';
  if (required && !s) throw new HttpError(400, `Please fill in your ${label}.`);
  if (s.length > max) throw new HttpError(400, `Your ${label} is too long.`);
  return s;
};
const money = (n: number) => '$' + n.toFixed(2);

async function readJson(request: Request): Promise<Json> {
  if (!request.headers.get('content-type')?.includes('application/json')) throw new HttpError(415, 'Please send JSON.');
  const text = await request.text();
  if (text.length > 40000) throw new HttpError(413, 'This order is too large. Please split it or contact the studio.');
  try { const d = JSON.parse(text); if (d && typeof d === 'object' && !Array.isArray(d)) return d; } catch {}
  throw new HttpError(400, 'Invalid request.');
}

async function rate(db: D1Database, key: string, max: number, windowMs: number) {
  const now = Date.now();
  const r = await db.prepare('INSERT INTO chat_rate_limits (key,count,reset_at) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN reset_at <= ? THEN 1 ELSE count+1 END, reset_at=CASE WHEN reset_at <= ? THEN excluded.reset_at ELSE reset_at END RETURNING count')
    .bind(key, now + windowMs, now, now).first<{count: number}>();
  if ((r?.count || 0) > max) throw new HttpError(429, 'Please wait a moment before trying again.');
}

// Reuse (or create) the same visitor session the studio chat uses, so the customer can follow up in chat.
async function visitorId(request: Request, db: D1Database, secure: boolean) {
  const token = (request.headers.get('cookie') || '').split(';').map(s => s.trim()).find(s => s.startsWith('lacquera_visitor='))?.slice(17);
  if (token && /^[a-f0-9]{64}$/.test(token)) {
    const v = await db.prepare('SELECT id FROM chat_visitors WHERE token_hash=?').bind(await sha(token)).first<{id: string}>();
    if (v) return {id: v.id, cookie: ''};
  }
  const fresh = hex(crypto.getRandomValues(new Uint8Array(32)).buffer);
  const id = crypto.randomUUID();
  await db.prepare('INSERT INTO chat_visitors (id,token_hash,created_at) VALUES (?,?,?)').bind(id, await sha(fresh), Date.now()).run();
  return {id, cookie: `lacquera_visitor=${fresh}; HttpOnly; SameSite=Strict; Path=/; Max-Age=2592000${secure ? '; Secure' : ''}`};
}

function shippingFor(country: string, speed: string, subtotal: number): number | null {
  const s = (settings as any).shipping;
  if (!s?.enabled) return null;
  const zone = s.zones.find((z: any) => z.countries.includes(country)) || s.zones.find((z: any) => z.countries.includes('*'));
  const r = zone?.rates?.[speed === 'express' ? 'express' : 'standard'];
  if (r == null) return null;
  if (speed !== 'express' && s.freeOver && subtotal >= s.freeOver) return 0;
  return Number(r);
}

async function stripeSession(env: ShopEnv, origin: string, orderNo: string, email: string, lines: {name: string; amount: number}[]) {
  const f = new URLSearchParams();
  f.set('mode', 'payment');
  f.set('customer_email', email);
  f.set('client_reference_id', orderNo);
  f.set('metadata[order]', orderNo);
  f.set('success_url', `${origin}/order/thanks/?order=${encodeURIComponent(orderNo)}&paid=1`);
  f.set('cancel_url', `${origin}/order/thanks/?order=${encodeURIComponent(orderNo)}&paid=0`);
  lines.forEach((l, i) => {
    f.set(`line_items[${i}][quantity]`, '1');
    f.set(`line_items[${i}][price_data][currency]`, 'usd');
    f.set(`line_items[${i}][price_data][unit_amount]`, String(Math.round(l.amount * 100)));
    f.set(`line_items[${i}][price_data][product_data][name]`, l.name.slice(0, 250));
  });
  const r = await fetch('https://api.stripe.com/v1/checkout/sessions', {method: 'POST', body: f,
    headers: {Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, 'Content-Type': 'application/x-www-form-urlencoded'}, signal: AbortSignal.timeout(10000)});
  if (!r.ok) { console.error('Stripe session failed', r.status); return null; }
  const d = await r.json() as {url?: string; id?: string};
  return d.url ? d : null;
}

async function createOrder(request: Request, env: ShopEnv, ctx?: ExecutionContext) {
  const db = env.DB!;
  const url = new URL(request.url);
  if (request.headers.get('origin') !== url.origin) throw new HttpError(403, 'Please order from the Lacquera website.');
  await rate(db, 'shop:ip:' + await sha(request.headers.get('cf-connecting-ip') || 'local'), 20, 3600000);
  const b = await readJson(request);
  const c = (b.customer || {}) as Json;
  const customer = {
    email: str(c.email, 160, true, 'email'), name: str(c.name, 100, true, 'name'), country: str(c.country, 8, true, 'country'),
    address: str(c.address, 200, true, 'street address'), city: str(c.city, 100, true, 'city'), postcode: str(c.postcode, 20),
    phone: str(c.phone, 40), notes: str(c.notes, 1500), artwork: str(c.artwork, 10) || 'later', artworkLink: str(c.artworkLink, 500), speed: str(c.speed, 10) || 'standard',
  };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email)) throw new HttpError(400, 'Please enter a valid email address.');
  if (customer.artworkLink && !/^https:\/\//.test(customer.artworkLink)) throw new HttpError(400, 'Artwork links must start with https://');
  const clientId = str(b.clientId, 80, true, 'request');
  const items = Array.isArray(b.items) ? b.items.slice(0, 20) : [];
  if (!items.length) throw new HttpError(400, 'Your cart is empty.');

  // Recompute every line from the catalog.
  const priced = items.map((it: any) => {
    if (it && it.id === CONFIG_ID) {
      const cq = priceConfig(it.sel);
      if (!cq.ok) throw new HttpError(400, cq.errors[0]);
      const artworkLink = str(it.sel?.artworkLink, 500);
      if (artworkLink && !/^https:\/\//i.test(artworkLink)) throw new HttpError(400, 'Artwork links must start with https://');
      str(it.sel?.notes, 2000);
      return {id: CONFIG_ID, sel: it.sel, name: cq.name, q: cq};
    }
    if (!it || typeof it.id !== 'string' || !PRODUCTS[it.id]) throw new HttpError(400, 'A product in your cart is no longer available.');
    const q = quote(catalog, it.id, it.sel || {});
    if (!q.ok) throw new HttpError(400, `${PRODUCTS[it.id].name}: ${q.errors[0]}`);
    return {id: it.id, sel: it.sel, name: PRODUCTS[it.id].name, q};
  });
  const subtotal = Math.round(priced.reduce((s, p) => s + p.q.total, 0) * 100) / 100;
  const quoted = priced.some(p => p.q.quoted.length);
  const ship = shippingFor(customer.country, customer.speed, subtotal);
  const total = Math.round((subtotal + (ship || 0)) * 100) / 100;

  // Idempotency: the same checkout submitted twice returns the same order.
  const v = await visitorId(request, db, url.protocol === 'https:');
  const existing = await db.prepare('SELECT id FROM chat_threads WHERE visitor_id=? AND request_key=?').bind(v.id, 'order:' + clientId).first<{id: string}>();
  if (existing) {
    const o = await db.prepare('SELECT order_no,total FROM shop_orders WHERE thread_id=?').bind(existing.id).first<{order_no: string; total: number}>();
    return json({order: o?.order_no, total: o?.total}, 200);
  }

  const orderNo = 'LQ-' + new Date().toISOString().slice(2, 10).replace(/-/g, '') + '-' + hex(crypto.getRandomValues(new Uint8Array(3)).buffer).toUpperCase();
  const summary = [
    `Order ${orderNo}`,
    ...priced.flatMap((p, i) => [`${i + 1}. ${p.name}: ${money(p.q.total)}`, ...p.q.lines.map((l: any) => `   - ${l.label}: ${l.amount == null ? 'price at proof' : money(l.amount)}`)]),
    ...priced.filter(p => p.id === CONFIG_ID).flatMap(p => [p.sel?.tone ? `Paper colour: ${str(p.sel.tone, 80)}` : '', p.sel?.artworkLink ? `Artwork link: ${str(p.sel.artworkLink, 500)}` : '', p.sel?.notes ? `Project notes: ${str(p.sel.notes, 2000)}` : ''].filter(Boolean)),
    `Products: ${money(subtotal)}`,
    `Shipping (${customer.speed}): ${ship == null ? 'billed separately after proof' : money(ship)}`,
    `Total due now: ${money(total)}${quoted || ship == null ? ' (known items only; the rest is billed after proof)' : ''}`,
    '',
    `Ship to: ${customer.name}, ${customer.address}, ${customer.city} ${customer.postcode}, ${customer.country}${customer.phone ? ' · ' + customer.phone : ''}`,
    ...priced.filter(p => /^[a-f0-9]{24}$/.test(String(p.sel?.designId))).map(p => `Online design: ${url.origin}/api/shop/design/${p.sel.designId}/front.jpg · back.jpg`),
    `Artwork: ${customer.artwork === 'link' ? customer.artworkLink : customer.artwork === 'design' ? 'needs design help' : 'will send after ordering'}`,
  ].join('\n');
  const message = customer.notes || 'New order placed on the website.';
  const threadId = crypto.randomUUID(), now = Date.now();
  const account = env.CUSTOMER_ACCOUNTS_ENABLED === 'true' && env.CUSTOMER_EMAIL_FROM && env.RESEND_API_KEY ? await customerIdentity(request, db) : null;
  await db.batch([
    db.prepare("INSERT INTO chat_threads (id,visitor_id,name,email,subject,context,status,created_at,updated_at,request_key) VALUES (?,?,?,?,?,?,'open',?,?,?)")
      .bind(threadId, v.id, customer.name, customer.email, `Order ${orderNo} · ${money(total)}`, summary.slice(0, 12000), now, now, 'order:' + clientId),
    db.prepare("INSERT INTO chat_messages (thread_id,sender,body,created_at,client_id) VALUES (?,'visitor',?,?,?)").bind(threadId, message.slice(0, 2000), now, clientId),
    db.prepare("INSERT INTO shop_orders (order_no,thread_id,email,name,country,items,subtotal,shipping,total,status,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)")
      .bind(orderNo, threadId, customer.email, customer.name, customer.country, JSON.stringify(priced.map(p => ({id: p.id, sel: p.sel, total: p.q.total}))), subtotal, ship, total, 'awaiting_proof', now, now),
    ...(account ? [
      db.prepare('INSERT INTO customer_request_links(thread_id,customer_id,linked_at) VALUES(?,?,?)').bind(threadId, account.id, now),
      db.prepare('INSERT INTO customer_order_links(order_no,customer_id,linked_at) VALUES(?,?,?)').bind(orderNo, account.id, now),
    ] : []),
  ]);
  const alert = notifyOwner(env, {kind: 'inquiry', name: customer.name, email: customer.email, subject: `New order ${orderNo} · ${money(total)}`, message, context: summary}).catch(() => undefined);
  if (ctx) ctx.waitUntil(alert); else await alert;

  // Pay now: the known amount is charged; anything still priced at proof is billed later.
  let payUrl: string | undefined;
  const provider = b.provider === 'paypal' ? 'paypal' : 'stripe';
  if (b.mode === 'pay' && total > 0) {
    const lines = priced.map(p => ({name: `${p.name}: ${p.q.lines[0]?.label || ''}`, amount: p.q.total}));
    if (ship) lines.push({name: `Shipping (${customer.speed})`, amount: ship});
    if (provider === 'paypal' && env.PAYPAL_CLIENT_ID && env.PAYPAL_CLIENT_SECRET) {
      const pp = await paypalCreate(env, url.origin, orderNo, total);
      if (pp) { payUrl = pp.url; await db.prepare("UPDATE shop_orders SET status='awaiting_payment', stripe_session=? WHERE order_no=?").bind('pp:' + pp.id, orderNo).run(); }
    } else if (provider === 'stripe' && env.STRIPE_SECRET_KEY) {
      const s = await stripeSession(env, url.origin, orderNo, customer.email, lines);
      if (s?.url) { payUrl = s.url; await db.prepare("UPDATE shop_orders SET status='awaiting_payment', stripe_session=? WHERE order_no=?").bind(s.id || '', orderNo).run(); }
    }
    if (!payUrl) throw new HttpError(502, 'Online payment is not available right now. Your order is saved; the studio will email you a payment link.');
  }
  return json({order: orderNo, total, payUrl}, 201, v.cookie ? {'Set-Cookie': v.cookie} : {});
}

async function stripeWebhook(request: Request, env: ShopEnv, ctx?: ExecutionContext) {
  if (!env.STRIPE_WEBHOOK_SECRET) throw new HttpError(404, 'Not found.');
  const payload = await request.text();
  const sig = request.headers.get('stripe-signature') || '';
  const t = sig.match(/t=(\d+)/)?.[1], v1s = [...sig.matchAll(/v1=([a-f0-9]+)/g)].map(m => m[1]);
  if (!t || !v1s.length || Math.abs(Date.now() / 1000 - Number(t)) > 300) throw new HttpError(400, 'Bad signature.');
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.STRIPE_WEBHOOK_SECRET), {name: 'HMAC', hash: 'SHA-256'}, false, ['sign']);
  const expected = hex(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${t}.${payload}`)));
  if (!v1s.includes(expected)) throw new HttpError(400, 'Bad signature.');
  const event = JSON.parse(payload);
  if (event.type === 'checkout.session.completed') {
    const s = event.data.object, orderNo = s.metadata?.order || s.client_reference_id;
    const o = await env.DB!.prepare('SELECT thread_id,name,email,total FROM shop_orders WHERE order_no=?').bind(orderNo).first<{thread_id: string; name: string; email: string; total: number}>();
    if (o) await markPaid(env, ctx, orderNo, (s.amount_total || 0) / 100, 'Stripe');
  }
  return json({received: true});
}

const ppBase = (env: ShopEnv) => env.PAYPAL_ENV === 'sandbox' ? 'https://api-m.sandbox.paypal.com' : 'https://api-m.paypal.com';
async function ppToken(env: ShopEnv) {
  const r = await fetch(ppBase(env) + '/v1/oauth2/token', {method: 'POST', body: 'grant_type=client_credentials', signal: AbortSignal.timeout(10000),
    headers: {Authorization: 'Basic ' + btoa(`${env.PAYPAL_CLIENT_ID}:${env.PAYPAL_CLIENT_SECRET}`), 'Content-Type': 'application/x-www-form-urlencoded'}});
  if (!r.ok) { console.error('PayPal auth failed', r.status); return null; }
  return (await r.json() as {access_token: string}).access_token;
}
async function paypalCreate(env: ShopEnv, origin: string, orderNo: string, total: number) {
  const t = await ppToken(env); if (!t) return null;
  const r = await fetch(ppBase(env) + '/v2/checkout/orders', {method: 'POST', signal: AbortSignal.timeout(10000),
    headers: {Authorization: 'Bearer ' + t, 'Content-Type': 'application/json', 'PayPal-Request-Id': 'lq-' + orderNo},
    body: JSON.stringify({intent: 'CAPTURE', purchase_units: [{reference_id: orderNo, custom_id: orderNo, invoice_id: orderNo, description: `Lacquera order ${orderNo}`, amount: {currency_code: 'USD', value: total.toFixed(2)}}],
      payment_source: {paypal: {experience_context: {brand_name: 'Lacquera', user_action: 'PAY_NOW', shipping_preference: 'NO_SHIPPING',
        return_url: `${origin}/api/shop/paypal-return?order=${encodeURIComponent(orderNo)}`, cancel_url: `${origin}/order/thanks/?order=${encodeURIComponent(orderNo)}&paid=0`}}}})});
  if (!r.ok) { console.error('PayPal order failed', r.status); return null; }
  const d = await r.json() as {id: string; links?: {rel: string; href: string}[]};
  const href = d.links?.find(l => l.rel === 'payer-action' || l.rel === 'approve')?.href;
  return href ? {id: d.id, url: href} : null;
}
async function markPaid(env: ShopEnv, ctx: ExecutionContext | undefined, orderNo: string, amount: number, via: string) {
  const o = await env.DB!.prepare('SELECT thread_id,name,email,total,paid_at FROM shop_orders WHERE order_no=?').bind(orderNo).first<{thread_id: string; name: string; email: string; total: number; paid_at: number | null}>();
  if (!o || o.paid_at) return;
  const now = Date.now();
  await env.DB!.batch([
    env.DB!.prepare("UPDATE shop_orders SET status='paid', paid_at=?, paid_by=?, updated_at=? WHERE order_no=? AND paid_at IS NULL").bind(now, via, now, orderNo),
    env.DB!.prepare("INSERT INTO chat_messages (thread_id,sender,body,created_at,client_id) VALUES (?,'studio',?,?,?)").bind(o.thread_id, `Payment received for ${orderNo}: ${money(amount)} via ${via}. We’ll send your proof shortly.`, now, 'paid-' + orderNo),
    env.DB!.prepare("UPDATE chat_threads SET updated_at=? WHERE id=?").bind(now, o.thread_id),
  ]);
  const a = notifyOwner(env, {kind: 'message', name: o.name, email: o.email, subject: `PAID ${orderNo}`, message: `${via} payment received: ${money(amount)}`}).catch(() => undefined);
  if (ctx) ctx.waitUntil(a); else await a;
}
async function paypalReturn(request: Request, env: ShopEnv, ctx?: ExecutionContext) {
  const u = new URL(request.url), orderNo = u.searchParams.get('order') || '', ppId = u.searchParams.get('token') || '';
  const back = (paid: number) => Response.redirect(`${u.origin}/order/thanks/?order=${encodeURIComponent(orderNo)}&paid=${paid}`, 302);
  const o = await env.DB!.prepare('SELECT total,stripe_session FROM shop_orders WHERE order_no=?').bind(orderNo).first<{total: number; stripe_session: string | null}>();
  if (!o || o.stripe_session !== 'pp:' + ppId) return back(0);
  const t = await ppToken(env); if (!t) return back(0);
  const r = await fetch(`${ppBase(env)}/v2/checkout/orders/${encodeURIComponent(ppId)}/capture`, {method: 'POST', signal: AbortSignal.timeout(15000),
    headers: {Authorization: 'Bearer ' + t, 'Content-Type': 'application/json', 'PayPal-Request-Id': 'cap-' + orderNo}, body: '{}'});
  const d = await r.json().catch(() => ({})) as any;
  const cap = d?.purchase_units?.[0]?.payments?.captures?.[0];
  if (d?.status === 'COMPLETED' && cap?.status === 'COMPLETED' && Math.abs(Number(cap.amount?.value) - o.total) < 0.005 && cap.amount?.currency_code === 'USD') {
    await markPaid(env, ctx, orderNo, o.total, 'PayPal');
    return back(1);
  }
  return back(0);
}

const B64 = /^[A-Za-z0-9+/]+=*$/;
async function saveDesign(request: Request, env: ShopEnv) {
  const db = env.DB!, url = new URL(request.url);
  if (request.headers.get('origin') !== url.origin) throw new HttpError(403, 'Please use the Lacquera website.');
  if (!request.headers.get('content-type')?.includes('application/json')) throw new HttpError(415, 'Please send JSON.');
  const text = await request.text();
  if (text.length > 1900000) throw new HttpError(413, 'This design is too large. Try a smaller logo image.');
  let b: any; try { b = JSON.parse(text); } catch { throw new HttpError(400, 'Invalid request.'); }
  await rate(db, 'design:ip:' + await sha(request.headers.get('cf-connecting-ip') || 'local'), 30, 3600000);
  const orient = b?.orient === 'portrait' ? 'portrait' : 'landscape';
  for (const k of ['front', 'back']) if (typeof b?.[k] !== 'string' || b[k].length > 900000 || !b[k].startsWith('/9j/') || !B64.test(b[k])) throw new HttpError(400, 'The design image was not valid.');
  const id = hex(crypto.getRandomValues(new Uint8Array(12)).buffer);
  await db.prepare('INSERT INTO shop_designs (id,orient,front,back,created_at) VALUES (?,?,?,?,?)').bind(id, orient, b.front, b.back, Date.now()).run();
  return json({id}, 201);
}
async function designImage(env: ShopEnv, id: string, side: string) {
  const r = await env.DB!.prepare(`SELECT ${side === 'back' ? 'back' : 'front'} AS img FROM shop_designs WHERE id=?`).bind(id).first<{img: string}>();
  if (!r) throw new HttpError(404, 'Not found.');
  const bin = atob(r.img), bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Response(bytes, {headers: {'Content-Type': 'image/jpeg', 'Cache-Control': 'private, max-age=3600', 'X-Robots-Tag': 'noindex'}});
}

export async function handleShop(request: Request, env: ShopEnv, ctx?: ExecutionContext): Promise<Response> {
  try {
    if (!env.DB) throw new HttpError(503, 'Ordering is temporarily unavailable. Please email lacqueras@gmail.com.');
    const path = new URL(request.url).pathname.replace(/\/$/, '');
    const dm = path.match(/^\/api\/shop\/design\/([a-f0-9]{24})\/(front|back)\.jpg$/);
    if (request.method === 'GET' && dm) return await designImage(env, dm[1], dm[2]);
    if (request.method === 'GET' && path === '/api/shop/payments') return json({stripe: !!env.STRIPE_SECRET_KEY, paypal: !!(env.PAYPAL_CLIENT_ID && env.PAYPAL_CLIENT_SECRET)});
    if (request.method === 'GET' && path === '/api/shop/paypal-return') return await paypalReturn(request, env, ctx);
    if (request.method !== 'POST') throw new HttpError(405, 'Method not allowed.');
    if (path === '/api/shop/design') return await saveDesign(request, env);
    if (path === '/api/shop/order') return await createOrder(request, env, ctx);
    if (path === '/api/shop/stripe-webhook') return await stripeWebhook(request, env, ctx);
    throw new HttpError(404, 'Not found.');
  } catch (e) {
    if (e instanceof HttpError) return json({error: e.message}, e.status);
    console.error('Shop error', e instanceof Error ? e.message : 'unknown');
    return json({error: 'We could not place the order. Please try again or email lacqueras@gmail.com.'}, 500);
  }
}

// Old URLs -> new pages (301). Keeps links and rankings from the previous site.
export const REDIRECTS: Record<string, string> = {
  '/print/': '/shop/', '/print/postcards/': '/cards-and-postcards/postcards/', '/print/invitations/': '/cards-and-postcards/invitations/',
  '/print/thank-you-cards/': '/cards-and-postcards/thank-you-cards/', '/print/stickers/': '/stickers-and-labels/',
  '/print/brochures/': '/flyers-and-brochures/brochures/', '/print/flyers/': '/flyers-and-brochures/flyers/',
  '/pricing/': '/prices/',
  '/flyers-and-brochures/classic-standard': '/flyers-and-brochures/brochures/', '/flyers-and-brochures/classic-super': '/flyers-and-brochures/brochures/',
  '/flyers-and-brochures/classic-luxe': '/flyers-and-brochures/brochures/', '/flyers-and-brochures/quality': '/flyers-and-brochures/brochures/',
  '/flyers-and-brochures/special': '/flyers-and-brochures/brochures/', '/flyers-and-brochures/super': '/flyers-and-brochures/fine-paper-flyers/',
  '/stickers/classic': '/stickers-and-labels/paper/',
};
