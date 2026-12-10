import {logPayment} from './payment-log';
import {checkoutEnv} from './payment-settings';
// Lacquera shop v42: one-page checkout endpoint.
//   POST /api/shop/order           create an order (price recomputed here, never trusted from the browser)
//   POST /api/shop/stripe-webhook  mark an order paid (only when Stripe is configured)
// Every order also opens a thread in the existing studio inbox and pushes a phone alert
// (server/notify.ts), so the owner handles orders where they already answer messages.
import catalog from './private-pricing/catalog.json';
import settings from '../public/shop/settings.json';
// @ts-ignore plain ES module shared with the browser
import {quote, pvcShippingWeight, PRODUCTS as PRODUCTS_} from './private-pricing/pricing.mjs';
// @ts-ignore plain ES module shared with the browser
import {pvcFreightCny} from '../public/shop/pvc-freight.mjs';
const PRODUCTS = PRODUCTS_ as Record<string, {name: string; engine: string; path: string}>;
import {notifyOwner, type NotifyEnv} from './notify';
import {priceConfig, CONFIG_ID} from './config-price';
import {customerIdentity} from './customer-account';
import {checkoutArtwork} from './artwork';
import {getPvcQuote, pricedPvcQuote} from './pvc-quote';
import {getProductQuote, pricedProductQuote} from './product-quote';
// @ts-ignore shared storefront quantity representation
import {designQuantities} from '../public/shop/design-quantities.mjs';
// @ts-ignore shared sample weight and valid destination directory
import {SAMPLE_GRAMS, sampleDestinations} from '../public/shop/sample-destinations.mjs';

export type ShopEnv = NotifyEnv & {DB?: D1Database; CUSTOMER_ACCOUNTS_ENABLED?: string; CUSTOMER_EMAIL_FROM?: string; STRIPE_SECRET_KEY?: string; STRIPE_WEBHOOK_SECRET?: string; PAYPAL_CLIENT_ID?: string; PAYPAL_CLIENT_SECRET?: string; PAYMENT_SETTINGS_KEY?: string; PAYPAL_ENV?: string; PAYPAL_ENABLED?: string; PAYPAL_RETURN_ORIGIN?: string; PAYPAL_WEBHOOK_ID?: string};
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
const paypalConfigured = (env: ShopEnv, origin: string) => {
  if (env.PAYPAL_ENABLED !== 'true' || !env.PAYPAL_CLIENT_ID || !env.PAYPAL_CLIENT_SECRET ||
      !['sandbox', 'live'].includes(env.PAYPAL_ENV || '') || env.PAYPAL_RETURN_ORIGIN !== origin) return false;
  try { return new URL(origin).protocol === 'https:'; } catch { return false; }
};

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

function shippingFor(country: string, speed: string, subtotal: number, freeOver: number | null): number | null {
  const s = (settings as any).shipping;
  if (speed !== 'express' && freeOver && subtotal >= freeOver) return 0;
  if (!s?.enabled) return null;
  const zone = s.zones.find((z: any) => z.countries.includes(country)) || s.zones.find((z: any) => z.countries.includes('*'));
  const r = zone?.rates?.[speed === 'express' ? 'express' : 'standard'];
  if (r == null) return null;
  if (speed !== 'express' && s.freeOver && subtotal >= s.freeOver) return 0;
  return Number(r);
}

type CartLine={id:string;sel:any};
function hasCotton(items:CartLine[]):boolean {
  return items.some(item=>item?.id===CONFIG_ID && (globalThis as any).LacqueraCatalog.papers.some((p:any)=>p.id===item.sel?.paper&&p.family==='cotton'));
}
function hasPvc(items:CartLine[]):boolean {
  return items.some(item=>item?.id==='bc-pvc');
}
function hasSamples(items:CartLine[]):boolean {
  return items.some(item=>item?.id==='sample-kit');
}
async function ensureSamplesEnabled(db:D1Database,items:CartLine[]) {
  if(!hasSamples(items))return;
  const setting=await db.prepare("SELECT value FROM studio_settings WHERE key='samples_enabled'").first<{value:string}>();
  if(setting?.value==='false')throw new HttpError(403,'Sample kits are currently unavailable. Please contact the studio.');
}
export function paperMass(item:CartLine):number|null {
  const s=item.sel||{},c:any=catalog,p=PRODUCTS[item.id] as {engine:string;line?:string}|undefined;
  try{if(s.designQuantities!==undefined)designQuantities(s,item.id===CONFIG_ID?'quantity':'qty');}catch{return null;}
  if(item.id==='sample-kit')return Number.isSafeInteger(s.qty)&&s.qty>=1&&s.qty<=20?SAMPLE_GRAMS*s.qty:null;
  let width=0,height=0,gsm=0,count=Number(s.qty);
  const grams=(variant:any)=>Number(/([0-9.]+)\s*gsm/i.exec(variant?.thickness||'')?.[1]);
  if(item.id===CONFIG_ID){
    const paper=(globalThis as any).LacqueraCatalog.papers.find((v:any)=>v.id===s.paper);
    if(!paper||['metal','pvc','nfc'].includes(paper.family))return null;
    if(!Number.isSafeInteger(Number(s.quantity))||Number(s.quantity)<=0||!Number.isSafeInteger(Number(s.designs))||Number(s.designs)<=0)return null;
    gsm=Number(paper.paperProfiles?.find((profile:any)=>profile.name===s.surface)?.weight??paper.weight);count=Number(s.quantity)*(s.designQuantities ? 1 : Number(s.designs));
    width=s.size==='square'?65.024:s.size==='standard'?88.9:Number(s.width);
    height=s.size==='square'?65.024:s.size==='standard'?50.8:Number(s.height);
    if(s.finishes?.includes('duplex'))return null;
  }else if(p?.engine==='bc'){
    if(p.line==='pvc'){const weight=pvcShippingWeight(s);return weight===null?null:weight-350;}
    if(p.line==='metal')return null;
    gsm=grams(c.businessCards[p.line!].variants.find((v:any)=>v.id===s.variant));
    width=s.size==='sq'?65.024:88.9;height=s.size==='sq'?65.024:50.8;
  }else if(p?.engine==='card'||p?.engine==='flyer'||p?.engine==='sticker'){
    const group=p.engine==='card'?c.cards:p.engine==='flyer'?c.flyers:c.stickers;
    const size=s.size==='custom'?s.custom:group.sizes.find((v:any)=>v.id===s.size);
    width=Number(size?.w);height=Number(s.shape==='circle'?size?.w:size?.h);
    if(p.engine==='card')gsm=grams(group.variants.find((v:any)=>v.id===s.variant));
    else if(p.engine==='flyer')gsm=group.papers.find((v:any)=>v.id===s.paper)?.gsm;
    else {
      if(!Number.isSafeInteger(count)||count<=0||!Number.isSafeInteger(Number(s.designs))||Number(s.designs)<=0)return null;
      gsm=157;if(!s.designQuantities)count*=Number(s.designs);
    }
  }
  const mass=width*height*gsm*count/1e6;
  return Number.isFinite(mass)&&width>0&&height>0&&gsm>0&&Number.isSafeInteger(count)&&count>0?mass:null;
}
export function siteFreightCny(grams:number,country:string,inclusiveUpperBounds=false) {
  if(!Number.isFinite(grams)||grams<=0||!settings.countries.some(c=>c.code===country&&c.code!=='OTHER'))return null;
  const weight=Math.max(50,Math.ceil(grams/50)*50);
  if(weight>3000)return null;
  const bands=[{below:100,rate:162,fee:25},{below:200,rate:161,fee:25},
    {below:340,rate:163,fee:27},{below:450,rate:163,fee:28},
    {below:700,rate:164,fee:38},{below:1000,rate:163,fee:38},
    {below:2000,rate:163,fee:38},{below:3000,rate:163,fee:38}];
  // Preserve published non-cotton boundaries; cotton uses half-open brackets.
  const band=bands.find(b=>weight<b.below||(inclusiveUpperBounds&&weight===b.below)||b.below===3000&&weight===3000)!;
  const baseCny=Math.round((weight*band.rate/1000+band.fee)*100)/100;
  const cny=inclusiveUpperBounds?Math.round(baseCny*(country==='US'?1:1.05)*100)/100:
    Math.round((weight*band.rate+band.fee*1000)*(country==='US'?100:105)/1000)/100;
  return {weight,cny};
}
async function cartFreight(items:CartLine[],country:string){
  if(!Array.isArray(items)||!items.length||items.length>20)throw new HttpError(422,'Shipping cannot be calculated for this cart.');
  const cotton=hasCotton(items),pvc=hasPvc(items),samples=hasSamples(items);
  let grams=samples?0:pvc?350:300;
  for(const line of items){
    if(!line||typeof line.id!=='string')throw new HttpError(422,'Shipping cannot be calculated for this selection.');
    if(cotton||pvc||samples){
      const config=line.id===CONFIG_ID?priceConfig(line.sel):null;
      const valid=config ? config.ok||config.errors[0]==='This selection needs a quotation first.' : !!PRODUCTS[line.id]&&quote(catalog,line.id,line.sel||{}).ok;
      if(!valid)throw new HttpError(422,'Shipping cannot be calculated for this selection.');
    }
    const mass=paperMass(line);
    if(!mass)throw new HttpError(422,'Shipping cannot be calculated for this selection.');
    grams+=mass;
  }
  const sampleOnly=items.every(item=>item.id==='sample-kit');
  const estimate=pvc||samples?pvcFreightCny(grams,country,sampleOnly?sampleDestinations(settings.countries):settings.countries):siteFreightCny(grams,country,!cotton);
  if(!estimate)throw new HttpError(422,'Shipping is unavailable for this destination or parcel weight.');
  try{
    const fx=await fetch('https://api.frankfurter.dev/v1/latest?base=USD&symbols=CNY',{cf:{cacheTtl:3600,cacheEverything:true},signal:AbortSignal.timeout(7000)});
    const rate=(await fx.json<{rates:{CNY:number}}>()).rates.CNY;
    if(!fx.ok||!Number.isFinite(rate)||rate<=0)throw Error('Invalid exchange rate');
    return {...estimate,usd:Math.ceil(estimate.cny/rate*100)/100,channel:'Site estimate',source:'site',markupPercent:country==='US'?0:5};
  }catch(error){console.error('Site shipping exchange rate unavailable',error);throw new HttpError(503,'Shipping exchange rate is temporarily unavailable. Please try again.');}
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
    phone: str(c.phone, 40), notes: str(c.notes, 1500), artworkNotes: str(c.artworkNotes, 1500), artwork: str(c.artwork, 10) || 'later', artworkLink: str(c.artworkLink, 500), speed: str(c.speed, 10) || 'standard',
  };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email)) throw new HttpError(400, 'Please enter a valid email address.');
  if (customer.artworkLink && !/^https:\/\//.test(customer.artworkLink)) throw new HttpError(400, 'Artwork links must start with https://');
  if (!['later','link','design','upload'].includes(customer.artwork)) throw new HttpError(400, 'Choose an artwork option.');
  const files:{side:string;id:string;name:string}[]=[];
  if(customer.artwork==='upload'){
    const uploads=b.artworkFiles;
    if(!uploads||typeof uploads!=='object'||Array.isArray(uploads))throw new HttpError(400,'Upload your front artwork before ordering.');
    const tokens=uploads as Record<string,unknown>;
    if(!tokens.front)throw new HttpError(400,'Upload your front artwork before ordering.');
    for(const side of ['front','back']){
      if(!tokens[side])continue;
      let file;
      try{file=await checkoutArtwork(tokens[side],db,env);}catch{throw new HttpError(503,'Artwork verification is temporarily unavailable.');}
      if(!file)throw new HttpError(400,'An artwork upload is invalid or expired. Please upload it again.');
      files.push({side,...file});
    }
  }
  const clientId = str(b.clientId, 80, true, 'request');
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(clientId)) throw new HttpError(400, 'Invalid checkout request. Please reload the page.');
  const requestHash = await sha(clientId);
  const requestDigest = await sha(JSON.stringify(b));
  if(Array.isArray(b.items)&&b.items.length>20&&(hasCotton(b.items)||hasPvc(b.items)||hasSamples(b.items)))throw new HttpError(400,'Please split this order into smaller carts.');
  const items = Array.isArray(b.items) ? b.items.slice(0, 20) : [];
  if (!items.length) throw new HttpError(400, 'Your cart is empty.');
  if (Array.isArray(b.items) && b.items.some(it=>it?.productQuoteToken !== undefined) && b.items.length !== 1) throw new HttpError(400,'Product quotes must be checked out separately.');
  await ensureSamplesEnabled(db,items);

  // Recompute every line from the catalog.
  const priced = await Promise.all(items.map(async (it: any) => {
    if (it?.productQuoteToken !== undefined) {
      if (it.pvcQuoteToken !== undefined) throw new HttpError(400,'Invalid product quote.');
      const record = await getProductQuote(db,it.productQuoteToken);
      if (!record || record.id !== it.id || JSON.stringify(record.sel) !== JSON.stringify(it.sel)) throw new HttpError(409,'This product quote is invalid, changed or expired. Please contact the studio.');
      const q=pricedProductQuote(record);
      return {id:record.id,sel:record.sel,name:q.name||q.product,q,quoteRef:(await sha(it.productQuoteToken)).slice(0,16)};
    }
    if (it && it.id === CONFIG_ID) {
      const cq = priceConfig(it.sel);
      if (!cq.ok) throw new HttpError(400, cq.errors[0]);
      const artworkLink = str(it.sel?.artworkLink, 500);
      if (artworkLink && !/^https:\/\//i.test(artworkLink)) throw new HttpError(400, 'Artwork links must start with https://');
      str(it.sel?.notes, 2000);
      return {id: CONFIG_ID, sel: it.sel, name: cq.name, q: cq};
    }
    if (!it || typeof it.id !== 'string' || !PRODUCTS[it.id]) throw new HttpError(400, 'A product in your cart is no longer available.');
    if (it.pvcQuoteToken !== undefined) {
      if (it.id !== 'bc-pvc') throw new HttpError(400, 'Invalid PVC quote.');
      const record = await getPvcQuote(db, it.pvcQuoteToken);
      if (!record || JSON.stringify(it.sel) !== JSON.stringify(record.sel)) throw new HttpError(409, 'This PVC quote is invalid, changed or expired. Please contact the studio.');
      return {id: it.id, sel: record.sel, name: PRODUCTS[it.id].name, q: pricedPvcQuote(record), quoteRef: (await sha(it.pvcQuoteToken)).slice(0, 16)};
    }
    const q = quote(catalog, it.id, it.sel || {});
    if (!q.ok) throw new HttpError(400, `${PRODUCTS[it.id].name}: ${q.errors[0]}`);
    return {id: it.id, sel: it.sel, name: PRODUCTS[it.id].name, q};
  }));
  const subtotal = Math.round(priced.reduce((s, p) => s + p.q.total, 0) * 100) / 100;
  if (priced.some(p => !Number.isFinite(p.q.total) || p.q.total < 0)) throw new HttpError(400, 'This order needs a price confirmation.');
  const quoted = priced.some(p => p.q.quoted.length);
  const threshold = await db.prepare("SELECT value FROM studio_settings WHERE key='free_shipping'").first<{value:string}>();
  const freeOver = threshold ? (threshold.value ? Number(threshold.value) : null) : (settings.shipping.freeOver as number | null);
  if (freeOver !== null && (!Number.isFinite(freeOver) || freeOver <= 0)) throw new HttpError(503, 'Shipping settings are unavailable. Please contact the studio.');
  const cotton=hasCotton(items),pvc=hasPvc(items),samples=hasSamples(items);
  const freeProductQuote = priced.length === 1 && !!priced[0].quoteRef;
  if (freeProductQuote && !settings.countries.some(c=>c.code===customer.country && c.code!=='OTHER')) throw new HttpError(422,'Shipping is unavailable for this destination.');
  let ship = freeProductQuote ? 0 : cotton||pvc||samples ? null : shippingFor(customer.country, customer.speed, subtotal, freeOver);
  let freight=null;
  if(ship===null){freight=await cartFreight(items,customer.country);ship=freight.usd;}
  const total = Math.round((subtotal + (ship || 0)) * 100) / 100;
  if ((freeProductQuote||cotton||pvc||samples) && (b.expectedTotal === undefined || b.expectedShipping === undefined)) throw new HttpError(409, 'Please review your shipping quote before ordering.');
  if (b.expectedTotal !== undefined && (typeof b.expectedTotal !== 'number' || !Number.isFinite(b.expectedTotal) || Math.round(b.expectedTotal*100)!==Math.round(total*100))) throw new HttpError(409, 'Shipping or pricing changed. Please reload checkout and review the total.');
  if (b.expectedShipping !== undefined && (b.expectedShipping !== null && (typeof b.expectedShipping !== 'number' || !Number.isFinite(b.expectedShipping)) || b.expectedShipping !== ship)) throw new HttpError(409, 'Shipping changed. Please reload checkout and review the delivery terms.');
  const mode = b.mode === 'pay' ? 'pay' : 'proof';
  const provider = b.provider === 'paypal' ? 'paypal' : 'stripe';
  if (mode === 'pay' && (!Number.isFinite(total) || total <= 0)) throw new HttpError(400, 'This order cannot be paid online.');

  // Idempotency: the same checkout submitted twice returns the same order.
  const v = await visitorId(request, db, url.protocol === 'https:');
  const cookieHeaders: Record<string, string> = v.cookie ? {'Set-Cookie': v.cookie} : {};
  const saved = await db.prepare('SELECT r.order_no,r.mode,r.provider,r.payment_url,r.request_digest,o.total,o.status,o.stripe_session FROM checkout_requests r JOIN shop_orders o ON o.order_no=r.order_no WHERE r.request_hash=?')
    .bind(requestHash).first<{stripe_session: string|null; order_no: string; mode: string; provider: string; payment_url: string | null; request_digest: string; total: number; status: string}>();
  if (saved) {
    if (saved.request_digest !== requestDigest)
      return json({error: `Order ${saved.order_no} is already saved. Please contact the studio before changing it.`}, 409, cookieHeaders);
    if (saved.mode === 'pay' && !saved.payment_url)
      return json({error: `Order ${saved.order_no} is saved, but payment could not be started. Please contact the studio before placing another order.`}, 409, cookieHeaders);
    return json({order: saved.order_no, total: saved.total, paypalOrderId: saved.status !== 'paid' && saved.stripe_session?.startsWith('pp:') ? saved.stripe_session.slice(3) : undefined, payUrl: saved.status === 'paid' ? undefined : saved.payment_url || undefined}, 200, cookieHeaders);
  }
  const existing = await db.prepare('SELECT id FROM chat_threads WHERE visitor_id=? AND request_key=?').bind(v.id, 'order:' + clientId).first<{id: string}>();
  if (existing) {
    const o = await db.prepare('SELECT order_no,total FROM shop_orders WHERE thread_id=?').bind(existing.id).first<{order_no: string; total: number}>();
    if (mode === 'pay') return json({error: `Order ${o?.order_no || ''} is already saved. Please contact the studio about payment.`}, 409, cookieHeaders);
    return json({order: o?.order_no, total: o?.total}, 200, cookieHeaders);
  }

  const orderNo = 'LQ-' + new Date().toISOString().slice(2, 10).replace(/-/g, '') + '-' + hex(crypto.getRandomValues(new Uint8Array(3)).buffer).toUpperCase();
  const summary = [
    `Order ${orderNo}`,
    ...priced.flatMap((p, i) => [`${i + 1}. ${p.name}: ${money(p.q.total)}${p.quoteRef ? ` (custom product quote ${p.quoteRef})` : ''}`, ...p.q.lines.map((l: any) => `   - ${l.label}${p.quoteRef ? '' : ': ' + (l.amount == null ? 'price at proof' : money(l.amount))}`)]),
    ...priced.filter(p => p.id === CONFIG_ID).flatMap(p => [p.sel?.tone ? `Paper colour: ${str(p.sel.tone, 80)}` : '', p.sel?.artworkLink ? `Artwork link: ${str(p.sel.artworkLink, 500)}` : '', p.sel?.notes ? `Project notes: ${str(p.sel.notes, 2000)}` : ''].filter(Boolean)),
    `Products: ${money(subtotal)}`,
    `Shipping (${freeProductQuote ? 'free delivery' : freight ? "Site estimate ¥"+freight.cny.toFixed(2)+" / "+freight.weight+" g"+(freight.markupPercent?" / "+freight.markupPercent+"% non-US markup":"") : customer.speed}): ${ship == null ? 'billed separately after proof' : money(ship)}`,
    `Total due now: ${money(total)}${quoted || ship == null ? ' (known items only; the rest is billed after proof)' : ''}`,
    '',
    `Ship to: ${customer.name}, ${customer.address}, ${customer.city} ${customer.postcode}, ${customer.country}${customer.phone ? ' · ' + customer.phone : ''}`,
    ...priced.filter(p => /^[a-f0-9]{24}$/.test(String(p.sel?.designId))).map(p => `Online design: ${url.origin}/api/shop/design/${p.sel.designId}/front.jpg · back.jpg`),
    `Artwork: ${customer.artwork === 'link' ? customer.artworkLink : customer.artwork === 'design' ? 'needs design help' : customer.artwork === 'upload' ? 'uploaded with order' : 'will send after ordering'}`,
    ...files.map(f=>`Artwork ${f.side}: ${f.name} · ${url.origin}/api/studio/admin/media/${f.id}`),
    ...(files.length&&customer.artworkNotes?[`Artwork notes: ${customer.artworkNotes}`]:[]),
  ].join('\n');
  const message = customer.notes || 'New order placed on the website.';
  const threadId = crypto.randomUUID(), now = Date.now();
  const account = env.CUSTOMER_ACCOUNTS_ENABLED === 'true' && env.CUSTOMER_EMAIL_FROM && env.RESEND_API_KEY ? await customerIdentity(request, db) : null;
  try { await db.batch([
    db.prepare("INSERT INTO chat_threads (id,visitor_id,name,email,subject,context,status,created_at,updated_at,request_key) VALUES (?,?,?,?,?,?,'open',?,?,?)")
      .bind(threadId, v.id, customer.name, customer.email, `Order ${orderNo} · ${money(total)}`, summary.slice(0, 12000), now, now, 'order:' + clientId),
    db.prepare("INSERT INTO chat_messages (thread_id,sender,body,created_at,client_id) VALUES (?,'visitor',?,?,?)").bind(threadId, message.slice(0, 2000), now, clientId),
    db.prepare("INSERT INTO shop_orders (order_no,thread_id,email,name,country,items,subtotal,shipping,total,status,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)")
      .bind(orderNo, threadId, customer.email, customer.name, customer.country, JSON.stringify(priced.map((p,i) => ({id: p.id, sel: p.sel, total: p.q.total,...(p.quoteRef?{[items[i].productQuoteToken?'productQuoteRef':'pvcQuoteRef']:p.quoteRef}:{}),...(i===0&&files.length?{checkoutArtwork:files,checkoutArtworkNotes:customer.artworkNotes}: {})}))), subtotal, ship, total, 'awaiting_proof', now, now),
    db.prepare('INSERT INTO checkout_requests (request_hash,order_no,request_digest,mode,provider) VALUES (?,?,?,?,?)').bind(requestHash, orderNo, requestDigest, mode, provider),
    ...(account ? [
      db.prepare('INSERT INTO customer_request_links(thread_id,customer_id,linked_at) VALUES(?,?,?)').bind(threadId, account.id, now),
      db.prepare('INSERT INTO customer_order_links(order_no,customer_id,linked_at) VALUES(?,?,?)').bind(orderNo, account.id, now),
    ] : []),
  ]); } catch (e) {
    const duplicate = await db.prepare('SELECT order_no FROM checkout_requests WHERE request_hash=?').bind(requestHash).first<{order_no: string}>();
    if (duplicate) return json({error: `Order ${duplicate.order_no} is already being processed. Please wait and retry.`}, 409, cookieHeaders);
    throw e;
  }
  const alert = notifyOwner(env, {kind: 'inquiry', name: customer.name, email: customer.email, subject: `New order ${orderNo} · ${money(total)}`, message, context: summary}).catch(() => undefined);
  if (ctx) ctx.waitUntil(alert); else await alert;

  // Pay now: the known amount is charged; anything still priced at proof is billed later.
  let payUrl: string | undefined, paypalOrderId: string | undefined;
  if (mode === 'pay' && total > 0) {
    const lines = priced.map(p => ({name: `${p.name}: ${p.q.lines[0]?.label || ''}`, amount: p.q.total}));
    if (ship) lines.push({name: `Shipping (${customer.speed})`, amount: ship});
    try {
    if (provider === 'paypal') env = await checkoutEnv(env);
    if (provider === 'paypal' && paypalConfigured(env, url.origin)) {
      const pp = await paypalCreate(env, url.origin, orderNo, total);
      if (pp) { paypalOrderId = pp.id; payUrl = pp.url; await db.batch([
        db.prepare("UPDATE shop_orders SET status='awaiting_payment', stripe_session=? WHERE order_no=?").bind('pp:' + pp.id, orderNo),
        db.prepare('UPDATE checkout_requests SET payment_url=? WHERE request_hash=?').bind(pp.url, requestHash),
      ]); }
    } else if (provider === 'stripe' && env.STRIPE_SECRET_KEY) {
      const s = await stripeSession(env, url.origin, orderNo, customer.email, lines);
      if (s?.url) { payUrl = s.url; await db.batch([
        db.prepare("UPDATE shop_orders SET status='awaiting_payment', stripe_session=? WHERE order_no=?").bind(s.id || '', orderNo),
        db.prepare('UPDATE checkout_requests SET payment_url=? WHERE request_hash=?').bind(s.url, requestHash),
      ]); }
    }
    } catch { console.error('Payment setup failed'); payUrl = undefined; }
    if (!payUrl) return json({error: `Order ${orderNo} is saved, but payment could not be started. Please contact the studio before placing another order.`}, 502, cookieHeaders);
  }
  return json({order: orderNo, total, payUrl, paypalOrderId}, 201, cookieHeaders);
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
export async function ppToken(env: ShopEnv) {
  const r = await fetch(ppBase(env) + '/v1/oauth2/token', {method: 'POST', body: 'grant_type=client_credentials', signal: AbortSignal.timeout(10000),
    headers: {Authorization: 'Basic ' + btoa(`${env.PAYPAL_CLIENT_ID}:${env.PAYPAL_CLIENT_SECRET}`), 'Content-Type': 'application/x-www-form-urlencoded'}});
  if (!r.ok) { console.error('PayPal auth failed', r.status); return null; }
  return (await r.json() as {access_token: string}).access_token;
}
export async function inspectPayPalOrder(env:ShopEnv,orderNo:string){
  const order=await env.DB!.prepare('SELECT stripe_session,paid_at FROM shop_orders WHERE order_no=?').bind(orderNo).first<{stripe_session:string|null;paid_at:number|null}>();
  if(!order)return json({error:'Website order not found.'},404);
  if(!order.stripe_session?.startsWith('pp:'))return json({status:'No linked PayPal order',recorded:!!order.paid_at});
  const configured=await checkoutEnv(env),token=await ppToken(configured);
  if(!token)return json({error:'PayPal authentication failed.'},502);
  const id=order.stripe_session.slice(3);
  const response=await fetch(ppBase(configured)+'/v2/checkout/orders/'+encodeURIComponent(id),{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(10000)});
  await logPayment(env.DB,orderNo,'Admin status lookup',response);
  if(!response.ok)return json({error:'PayPal status lookup returned HTTP '+response.status+'.'},502);
  const data=await response.json<PayPalOrder>();
  return json({status:data.status,recorded:!!order.paid_at,captures:data.purchase_units?.flatMap(unit=>unit.payments?.captures?.map(c=>c.status)||[])||[]});
}

async function paypalCreate(env: ShopEnv, origin: string, orderNo: string, total: number) {
  const t = await ppToken(env); if (!t) { await logPayment(env.DB,orderNo,'Merchant authentication failed'); return null; }
  const r = await fetch(ppBase(env) + '/v2/checkout/orders', {method: 'POST', signal: AbortSignal.timeout(10000),
    headers: {Authorization: 'Bearer ' + t, 'Content-Type': 'application/json', 'PayPal-Request-Id': 'lq-' + orderNo},
    body: JSON.stringify({intent: 'CAPTURE', purchase_units: [{reference_id: orderNo, custom_id: orderNo, invoice_id: orderNo, description: `Lacquera order ${orderNo}`, amount: {currency_code: 'USD', value: total.toFixed(2)}}],
      payment_source: {paypal: {experience_context: {brand_name: 'Lacquera', user_action: 'PAY_NOW', shipping_preference: 'NO_SHIPPING',
        return_url: `${origin}/api/shop/paypal-return?order=${encodeURIComponent(orderNo)}`, cancel_url: `${origin}/order/thanks/?order=${encodeURIComponent(orderNo)}&paid=0`}}}})});
  await logPayment(env.DB,orderNo,'Create order',r);
  if (!r.ok) { console.error('PayPal order failed', r.status); return null; }
  const d = await r.json() as {id: string; links?: {rel: string; href: string}[]};
  const href = d.links?.find(l => l.rel === 'payer-action' || l.rel === 'approve')?.href;
  if (!d.id || !href) return null;
  try {
    const link = new URL(href);
    if (link.protocol !== 'https:' || link.hostname !== (env.PAYPAL_ENV === 'sandbox' ? 'www.sandbox.paypal.com' : 'www.paypal.com')) return null;
  } catch { return null; }
  return {id: d.id, url: href};
}
async function markPaid(env: ShopEnv, ctx: ExecutionContext | undefined, orderNo: string, amount: number, via: string) {
  const o = await env.DB!.prepare('SELECT thread_id,name,email,total,paid_at FROM shop_orders WHERE order_no=?').bind(orderNo).first<{thread_id: string; name: string; email: string; total: number; paid_at: number | null}>();
  if (!o || o.paid_at) return;
  const now = Date.now();
  const results = await env.DB!.batch([
    env.DB!.prepare("UPDATE shop_orders SET status='paid', paid_at=?, paid_by=?, updated_at=? WHERE order_no=? AND paid_at IS NULL").bind(now, via, now, orderNo),
    env.DB!.prepare("INSERT OR IGNORE INTO chat_messages (thread_id,sender,body,created_at,client_id) SELECT ?,'studio',?,?,? WHERE EXISTS (SELECT 1 FROM shop_orders WHERE order_no=? AND paid_at=? AND paid_by=?)").bind(o.thread_id, `Payment received for ${orderNo}: ${money(amount)} via ${via}. We’ll send your proof shortly.`, now, 'paid-' + orderNo, orderNo, now, via),
    env.DB!.prepare("UPDATE chat_threads SET updated_at=? WHERE id=?").bind(now, o.thread_id),
  ]);
  if (!results[0].meta.changes) return;
  const a = notifyOwner(env, {kind: 'message', name: o.name, email: o.email, subject: `PAID ${orderNo}`, message: `${via} payment received: ${money(amount)}`}).catch(() => undefined);
  if (ctx) ctx.waitUntil(a); else await a;
}
type PayPalOrder = {id?: string; status?: string; intent?: string; purchase_units?: {reference_id?: string; custom_id?: string; amount?: {value?: string; currency_code?: string}; payments?: {captures?: {id?: string; status?: string; amount?: {value?: string; currency_code?: string}}[]}}[]};
type PayPalLocalOrder = {order_no: string; total: number; stripe_session: string | null; paid_at: number | null; paid_by: string | null};

async function reconcilePayPal(env: ShopEnv, ctx: ExecutionContext | undefined, o: PayPalLocalOrder, ppId: string, captureApproved: boolean, captureId?: string) {
  if (o.stripe_session !== 'pp:' + ppId) throw new Error('PayPal order binding mismatch');
  if (o.paid_at) {
    if (o.paid_by !== 'PayPal') throw new Error('Order already paid by another method');
    return;
  }
  if (!env.PAYPAL_CLIENT_ID || !env.PAYPAL_CLIENT_SECRET || !['sandbox', 'live'].includes(env.PAYPAL_ENV || '')) throw new Error('PayPal credentials not configured');
  const token = await ppToken(env);
  if (!token) throw new Error('PayPal authentication failed');
  const endpoint = `${ppBase(env)}/v2/checkout/orders/${encodeURIComponent(ppId)}`;
  const lookup = async () => {
    const r = await fetch(endpoint, {headers: {Authorization: 'Bearer ' + token}, signal: AbortSignal.timeout(10000)});
    await logPayment(env.DB,o.order_no,'Look up order',r);
    if (!r.ok) throw new Error('PayPal order lookup failed');
    return await r.json() as PayPalOrder;
  };
  const validOrder = (d: PayPalOrder) => {
    const unit = d.purchase_units?.[0];
    return d.id === ppId && d.intent === 'CAPTURE' && d.purchase_units?.length === 1 &&
      unit?.reference_id === o.order_no && unit.custom_id === o.order_no &&
      unit.amount?.currency_code === 'USD' && unit.amount.value === o.total.toFixed(2);
  };
  let d = await lookup();
  if (!validOrder(d)) throw new Error('PayPal order details did not match');
  if (d.status === 'APPROVED' && captureApproved) {
    try {
      const r = await fetch(endpoint + '/capture', {method: 'POST', signal: AbortSignal.timeout(15000),
        headers: {Authorization: 'Bearer ' + token, 'Content-Type': 'application/json', 'PayPal-Request-Id': 'cap-' + o.order_no, Prefer: 'return=representation'}, body: '{}'});
      await logPayment(env.DB,o.order_no,'Capture payment',r);
      d = r.ok ? await r.json() as PayPalOrder : await lookup();
    } catch {
      await logPayment(env.DB,o.order_no,'Capture request interrupted');
      console.error('PayPal capture request failed; checking order');
      d = await lookup();
    }
    if (!d.purchase_units || !d.intent) d = await lookup();
  }
  const captures = d.purchase_units?.[0]?.payments?.captures, cap = captures?.[0];
  if (!validOrder(d) || d.status !== 'COMPLETED' || captures?.length !== 1 || !cap?.id ||
      (captureId && cap.id !== captureId) || cap.status !== 'COMPLETED' ||
      cap.amount?.currency_code !== 'USD' || cap.amount.value !== o.total.toFixed(2)) throw new Error('PayPal capture not verified');
  await markPaid(env, ctx, o.order_no, o.total, 'PayPal');
  const saved = await env.DB!.prepare('SELECT paid_at,paid_by FROM shop_orders WHERE order_no=?').bind(o.order_no).first<{paid_at: number | null; paid_by: string | null}>();
  if (!saved?.paid_at || saved.paid_by !== 'PayPal') throw new Error('PayPal payment could not be recorded');
}

async function paypalReturn(request: Request, env: ShopEnv, ctx?: ExecutionContext) {
  const u = new URL(request.url), orderNo = u.searchParams.get('order') || '', ppId = u.searchParams.get('token') || '';
  const back = (paid: number) => Response.redirect(`${u.origin}/order/thanks/?order=${encodeURIComponent(orderNo)}&paid=${paid}`, 302);
  const o = await env.DB!.prepare('SELECT order_no,total,stripe_session,paid_at,paid_by FROM shop_orders WHERE order_no=?').bind(orderNo).first<PayPalLocalOrder>();
  if (!o || o.stripe_session !== 'pp:' + ppId) return back(0);
  await reconcilePayPal(env, ctx, o, ppId, true);
  return back(1);
}

async function paypalWebhook(request: Request, env: ShopEnv, ctx?: ExecutionContext) {
  if (!env.PAYPAL_WEBHOOK_ID || !env.PAYPAL_CLIENT_ID || !env.PAYPAL_CLIENT_SECRET || !['sandbox', 'live'].includes(env.PAYPAL_ENV || '')) throw new HttpError(503, 'PayPal webhook is not configured.');
  const headers: Record<string, string> = {};
  for (const [field, header] of Object.entries({auth_algo: 'paypal-auth-algo', cert_url: 'paypal-cert-url', transmission_id: 'paypal-transmission-id', transmission_sig: 'paypal-transmission-sig', transmission_time: 'paypal-transmission-time'})) {
    const value = request.headers.get(header);
    if (!value || value.length > 2048) throw new HttpError(400, 'Invalid PayPal webhook headers.');
    headers[field] = value;
  }
  if (Number(request.headers.get('content-length')) > 262144) throw new HttpError(413, 'Webhook is too large.');
  const reader = request.body?.getReader();
  if (!reader) throw new HttpError(400, 'Invalid PayPal webhook.');
  const chunks: Uint8Array[] = [];
  let length = 0;
  while (true) {
    const {value, done} = await reader.read();
    if (done) break;
    length += value.length;
    if (length > 262144) { await reader.cancel(); throw new HttpError(413, 'Webhook is too large.'); }
    chunks.push(value);
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
  let event: {id?: string; event_type?: string; resource?: {id?: string; supplementary_data?: {related_ids?: {order_id?: string}}}};
  try { event = JSON.parse(new TextDecoder().decode(bytes)); } catch { throw new HttpError(400, 'Invalid PayPal webhook.'); }
  if (!event || typeof event.id !== 'string' || !event.id || event.id.length > 128 || typeof event.event_type !== 'string') throw new HttpError(400, 'Invalid PayPal webhook.');
  const token = await ppToken(env);
  if (!token) throw new HttpError(503, 'PayPal verification unavailable.');
  const verification = await fetch(ppBase(env) + '/v1/notifications/verify-webhook-signature', {method: 'POST', signal: AbortSignal.timeout(10000),
    headers: {Authorization: 'Bearer ' + token, 'Content-Type': 'application/json'},
    body: JSON.stringify({...headers, webhook_id: env.PAYPAL_WEBHOOK_ID, webhook_event: event})});
  if (!verification.ok) throw new HttpError(503, 'PayPal verification unavailable.');
  if ((await verification.json() as {verification_status?: string}).verification_status !== 'SUCCESS') throw new HttpError(400, 'Invalid PayPal webhook signature.');
  const seen = await env.DB!.prepare('SELECT event_id FROM paypal_webhook_events WHERE event_id=?').bind(event.id).first();
  if (seen) return json({received: true});
  if (event.event_type === 'CHECKOUT.ORDER.APPROVED' || event.event_type === 'PAYMENT.CAPTURE.COMPLETED') {
    const approved = event.event_type === 'CHECKOUT.ORDER.APPROVED';
    const ppId = approved ? event.resource?.id : event.resource?.supplementary_data?.related_ids?.order_id;
    const captureId = approved ? undefined : event.resource?.id;
    if (typeof ppId !== 'string' || !/^[A-Za-z0-9-]{1,128}$/.test(ppId) ||
        (!approved && (typeof captureId !== 'string' || !/^[A-Za-z0-9-]{1,128}$/.test(captureId)))) throw new HttpError(400, 'Invalid PayPal event resource.');
    const o = await env.DB!.prepare('SELECT order_no,total,stripe_session,paid_at,paid_by FROM shop_orders WHERE stripe_session=?').bind('pp:' + ppId).first<PayPalLocalOrder>();
    if (!o) throw new HttpError(503, 'PayPal order not yet available for reconciliation.');
    await reconcilePayPal(env, ctx, o, ppId, approved, captureId);
  }
  await env.DB!.prepare('INSERT OR IGNORE INTO paypal_webhook_events (event_id,processed_at) VALUES (?,?)').bind(event.id, Date.now()).run();
  return json({received: true});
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
    if (request.method === 'GET' && path === '/api/shop/payments') {
      const paymentEnv = await checkoutEnv(env);
      const paypal = paypalConfigured(paymentEnv, new URL(request.url).origin);
      const stripe = !!env.STRIPE_SECRET_KEY;
      return json({stripe, paypal, paypalClientId: paypal ? paymentEnv.PAYPAL_CLIENT_ID : undefined, paypalSandbox: !paypal && !stripe});
    }
    if (request.method === 'GET' && path === '/api/shop/paypal-return') {
      try { return await paypalReturn(request, await checkoutEnv(env), ctx); }
      catch {
        console.error('PayPal return failed');
        const u = new URL(request.url);
        return Response.redirect(`${u.origin}/order/thanks/?order=${encodeURIComponent(u.searchParams.get('order') || '')}&paid=0`, 302);
      }
    }
    if (request.method !== 'POST') throw new HttpError(405, 'Method not allowed.');
    if (path === '/api/shop/design') return await saveDesign(request, env);
    if(path==='/api/shop/freight'){
      if(request.headers.get('origin')!==new URL(request.url).origin)throw new HttpError(403,'Invalid checkout origin.');
      await rate(env.DB,'freight:'+await sha(request.headers.get('cf-connecting-ip')||'local'),90,3600000);
      const b=await readJson(request);
      if(!Array.isArray(b.items))throw new HttpError(400,'Invalid cart.');
      await ensureSamplesEnabled(env.DB,b.items);
      return json({quote:await cartFreight(b.items,str(b.country,8))});
    }
    if (path === '/api/shop/order') return await createOrder(request, env, ctx);
    if (path === '/api/shop/paypal-capture') {
      if (request.headers.get('origin') !== new URL(request.url).origin) throw new HttpError(403, 'Invalid checkout origin.');
      const data = await readJson(request), order = str(data.order,64,true), id = str(data.paypalOrderId,64,true);
      const local = await env.DB.prepare('SELECT order_no,total,stripe_session,paid_at,paid_by FROM shop_orders WHERE order_no=? AND stripe_session=?').bind(order,'pp:'+id).first<PayPalLocalOrder>();
      if (!local) throw new HttpError(404,'Payment order not found.');
      await reconcilePayPal(await checkoutEnv(env),ctx,local,id,true);
      return json({paid:true,order});
    }
    if (path === '/api/shop/stripe-webhook') return await stripeWebhook(request, env, ctx);
    if (path === '/api/shop/paypal-webhook') {
      try { return await paypalWebhook(request, await checkoutEnv(env), ctx); }
      catch (e) {
        if (e instanceof HttpError) throw e;
        console.error('PayPal webhook reconciliation failed');
        return json({error: 'PayPal reconciliation unavailable; retry later.'}, 503);
      }
    }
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
