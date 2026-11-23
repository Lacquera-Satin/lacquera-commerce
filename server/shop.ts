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

export type ShopEnv = NotifyEnv & {DB?: D1Database; STRIPE_SECRET_KEY?: string; STRIPE_WEBHOOK_SECRET?: string};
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
    `Products: ${money(subtotal)}`,
    `Shipping (${customer.speed}): ${ship == null ? 'to confirm with proof' : money(ship)}`,
    `Total: ${money(total)}${quoted || ship == null ? ' (estimate)' : ''}`,
    '',
    `Ship to: ${customer.name}, ${customer.address}, ${customer.city} ${customer.postcode}, ${customer.country}${customer.phone ? ' · ' + customer.phone : ''}`,
    `Artwork: ${customer.artwork === 'link' ? customer.artworkLink : customer.artwork === 'design' ? 'needs design help' : 'will send after ordering'}`,
  ].join('\n');
  const message = customer.notes || 'New order placed on the website.';
  const threadId = crypto.randomUUID(), now = Date.now();
  await db.batch([
    db.prepare("INSERT INTO chat_threads (id,visitor_id,name,email,subject,context,status,created_at,updated_at,request_key) VALUES (?,?,?,?,?,?,'open',?,?,?)")
      .bind(threadId, v.id, customer.name, customer.email, `Order ${orderNo} · ${money(total)}`, summary.slice(0, 12000), now, now, 'order:' + clientId),
    db.prepare("INSERT INTO chat_messages (thread_id,sender,body,created_at,client_id) VALUES (?,'visitor',?,?,?)").bind(threadId, message.slice(0, 2000), now, clientId),
    db.prepare("INSERT INTO shop_orders (order_no,thread_id,email,name,country,items,subtotal,shipping,total,status,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)")
      .bind(orderNo, threadId, customer.email, customer.name, customer.country, JSON.stringify(priced.map(p => ({id: p.id, sel: p.sel, total: p.q.total}))), subtotal, ship, total, 'awaiting_proof', now, now),
  ]);
  const alert = notifyOwner(env, {kind: 'inquiry', name: customer.name, email: customer.email, subject: `New order ${orderNo} · ${money(total)}`, message, context: summary}).catch(() => undefined);
  if (ctx) ctx.waitUntil(alert); else await alert;

  // Pay now, only when everything is known and Stripe is switched on.
  let payUrl: string | undefined;
  if (b.mode === 'pay' && (settings as any).payments?.stripe && env.STRIPE_SECRET_KEY && ship != null && !quoted) {
    const lines = priced.map(p => ({name: `${p.name}: ${p.q.lines[0]?.label || ''}`, amount: p.q.total}));
    if (ship) lines.push({name: `Shipping (${customer.speed})`, amount: ship});
    const s = await stripeSession(env, url.origin, orderNo, customer.email, lines);
    if (s?.url) { payUrl = s.url; await db.prepare("UPDATE shop_orders SET status='awaiting_payment', stripe_session=? WHERE order_no=?").bind(s.id || '', orderNo).run(); }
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
    if (o) {
      const now = Date.now();
      await env.DB!.batch([
        env.DB!.prepare("UPDATE shop_orders SET status='paid', updated_at=? WHERE order_no=?").bind(now, orderNo),
        env.DB!.prepare("INSERT INTO chat_messages (thread_id,sender,body,created_at,client_id) VALUES (?,'studio',?,?,?)").bind(o.thread_id, `Payment received for ${orderNo}: ${money((s.amount_total || 0) / 100)}. We’ll send your proof shortly.`, now, 'stripe-' + s.id),
        env.DB!.prepare("UPDATE chat_threads SET updated_at=? WHERE id=?").bind(now, o.thread_id),
      ]);
      const a = notifyOwner(env, {kind: 'message', name: o.name, email: o.email, subject: `PAID ${orderNo}`, message: `Stripe payment received: ${money((s.amount_total || 0) / 100)}`}).catch(() => undefined);
      if (ctx) ctx.waitUntil(a); else await a;
    }
  }
  return json({received: true});
}

export async function handleShop(request: Request, env: ShopEnv, ctx?: ExecutionContext): Promise<Response> {
  try {
    if (!env.DB) throw new HttpError(503, 'Ordering is temporarily unavailable. Please email wanggan1028@gmail.com.');
    const path = new URL(request.url).pathname.replace(/\/$/, '');
    if (request.method !== 'POST') throw new HttpError(405, 'Method not allowed.');
    if (path === '/api/shop/order') return await createOrder(request, env, ctx);
    if (path === '/api/shop/stripe-webhook') return await stripeWebhook(request, env, ctx);
    throw new HttpError(404, 'Not found.');
  } catch (e) {
    if (e instanceof HttpError) return json({error: e.message}, e.status);
    console.error('Shop error', e instanceof Error ? e.message : 'unknown');
    return json({error: 'We could not place the order. Please try again or email wanggan1028@gmail.com.'}, 500);
  }
}

// Old URLs -> new pages (301). Keeps links and rankings from the previous site.
export const REDIRECTS: Record<string, string> = {
  '/print/': '/shop/', '/print/postcards/': '/cards-and-postcards/postcards/', '/print/invitations/': '/cards-and-postcards/invitations/',
  '/print/thank-you-cards/': '/cards-and-postcards/thank-you-cards/', '/print/stickers/': '/stickers-and-labels/',
  '/print/brochures/': '/flyers-and-brochures/brochures/', '/print/flyers/': '/flyers-and-brochures/flyers/',
  '/products/': '/shop/', '/products': '/shop/', '/pricing/': '/prices/',
  '/flyers-and-brochures/classic-standard': '/flyers-and-brochures/brochures/', '/flyers-and-brochures/classic-super': '/flyers-and-brochures/brochures/',
  '/flyers-and-brochures/classic-luxe': '/flyers-and-brochures/brochures/', '/flyers-and-brochures/quality': '/flyers-and-brochures/brochures/',
  '/flyers-and-brochures/special': '/flyers-and-brochures/brochures/', '/flyers-and-brochures/super': '/flyers-and-brochures/fine-paper-flyers/',
  '/stickers/classic': '/stickers-and-labels/paper/',
};
