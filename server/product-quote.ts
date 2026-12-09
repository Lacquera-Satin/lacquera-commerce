import catalog from './private-pricing/catalog.json';
// @ts-ignore shared storefront configuration validation
import {productQuoteSelection, quoteProducts} from './private-pricing/product-quotes.mjs';
import {CONFIG_ID, priceConfig} from './config-price';

type Selection = Record<string, unknown>;
type ProductQuote = {id: string; threadId: string; sel: Selection; cents: number; created: number; expires: number};
export class ProductQuoteError extends Error {constructor(message:string,public status=400){super(message);}}
const hex = (bytes: Uint8Array) => Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
const tokenHash = async (token: string) => hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))));
const prefix = 'product_quote:';
const archivePrefix = (threadId: string) => 'product_quote_thread:'+threadId+':';

function configuration(id: unknown, sel: unknown) {
  if (typeof id !== 'string' || !Object.hasOwn(quoteProducts, id) || !sel || typeof sel !== 'object' || Array.isArray(sel) || JSON.stringify(sel).length > 5000) throw new ProductQuoteError('Choose a valid product configuration.');
  if (id === CONFIG_ID) {
    const result = priceConfig(sel, true);
    if (!result.ok) throw new ProductQuoteError(result.errors[0]);
    return result;
  }
  try { return productQuoteSelection(catalog, id, sel); }
  catch (error) { throw new ProductQuoteError(error instanceof Error ? error.message : 'Invalid product configuration.'); }
}

export async function createProductQuote(db: D1Database, threadId: string, id: unknown, sel: unknown, amount: unknown, clientId?:unknown) {
  configuration(id, sel);
  if (typeof amount !== 'string' || !/^(?:0|[1-9]\d{0,6})(?:\.\d{1,2})?$/.test(amount)) throw new ProductQuoteError('Enter a valid USD amount with at most two decimal places.');
  const cents = Math.round(Number(amount) * 100);
  if (!Number.isSafeInteger(cents) || cents <= 0) throw new ProductQuoteError('Enter a positive USD amount.');
  const token = hex(crypto.getRandomValues(new Uint8Array(32))), hash = await tokenHash(token), created = Date.now();
  const record: ProductQuote = {id: id as string, threadId, sel: sel as Selection, cents, created, expires: created + 7 * 86400000};
  if(clientId!==undefined){
    if(typeof clientId!=='string'||!/^[a-f0-9-]{36}$/.test(clientId))throw new ProductQuoteError('Invalid payment link request.');
    const canonical=(value:unknown):unknown=>Array.isArray(value)?value.map(canonical):value&&typeof value==='object'
      ?Object.fromEntries(Object.entries(value).sort(([a],[b])=>a.localeCompare(b)).map(([key,v])=>[key,canonical(v)])):value;
    const fingerprint=await tokenHash(JSON.stringify(canonical({id,sel,cents}))),requestKey='product_quote_request:'+threadId+':'+clientId;
    const saved={...record,token,fingerprint};
    await db.batch([
      db.prepare('INSERT OR IGNORE INTO studio_settings(key,value) VALUES(?,?)').bind(requestKey,JSON.stringify(saved)),
      db.prepare("INSERT INTO studio_settings(key,value) SELECT ?,? WHERE json_extract((SELECT value FROM studio_settings WHERE key=?),'$.token')=?").bind(prefix+hash,JSON.stringify(record),requestKey,token),
      db.prepare("INSERT INTO studio_settings(key,value) SELECT ?,? WHERE json_extract((SELECT value FROM studio_settings WHERE key=?),'$.token')=?").bind(archivePrefix(threadId)+created+':'+hash,JSON.stringify({...record,token,name:quoteProducts[record.id].name,quote:pricedProductQuote(record)}),requestKey,token),
    ]);
    const stored=await db.prepare('SELECT value FROM studio_settings WHERE key=?').bind(requestKey).first<{value:string}>();
    if(!stored)throw Error('Payment link request was not persisted.');
    const result=JSON.parse(stored.value) as typeof saved;
    if(result.fingerprint!==fingerprint)throw new ProductQuoteError('This payment link request was already used for different specifications or amount.',409);
    if(result.expires<=Date.now())throw new ProductQuoteError('This payment link has expired. Create a new link.',409);
    return result;
  }
  await db.batch([
    db.prepare('INSERT INTO studio_settings(key,value) VALUES(?,?)').bind(prefix+hash, JSON.stringify(record)),
    db.prepare('INSERT INTO studio_settings(key,value) VALUES(?,?)').bind(archivePrefix(threadId)+created+':'+hash, JSON.stringify({...record, token, name: quoteProducts[record.id].name, quote: pricedProductQuote(record)})),
  ]);
  return {...record, token};
}

export async function getProductQuote(db: D1Database, token: unknown): Promise<ProductQuote | null> {
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) return null;
  const row = await db.prepare('SELECT value FROM studio_settings WHERE key=?').bind(prefix+await tokenHash(token)).first<{value: string}>();
  if (!row) return null;
  const record: ProductQuote = JSON.parse(row.value);
  if (!record || !Number.isSafeInteger(record.cents) || record.cents <= 0 || !Number.isSafeInteger(record.expires) || !Number.isSafeInteger(record.created) || typeof record.threadId !== 'string') throw Error('Invalid stored product quote.');
  if (record.expires <= Date.now()) return null;
  if (!await db.prepare('SELECT id FROM chat_threads WHERE id=?').bind(record.threadId).first()) return null;
  return record;
}

export function pricedProductQuote(record: ProductQuote) {
  const result = configuration(record.id, record.sel);
  return {...result, name: quoteProducts[record.id].name, ok: true, total: record.cents / 100, qty: result.qty, unit: record.cents / 100 / result.qty, quoted: [],
    lines: [...result.lines.map((line: {label: string}) => ({label: line.label, amount: 0})), {label: 'Custom product total · free delivery', amount: record.cents / 100}]};
}

export async function productQuoteHistory(db: D1Database, threadId: string, after = '') {
  const start = archivePrefix(threadId);
  if (after && !/^\d{13}:[a-f0-9]{64}$/.test(after)) throw new ProductQuoteError('Invalid quotation history page.');
  const rows = await db.prepare('SELECT key,value FROM studio_settings WHERE key>? AND key<? ORDER BY key DESC LIMIT 51')
    .bind(start, start+(after||'~')).all<{key: string; value: string}>();
  return {quotes: rows.results.slice(0,50).map(row => {
    const record = JSON.parse(row.value) as ProductQuote & {token: string};
    if (record.threadId !== threadId) throw Error('Quotation archive thread mismatch.');
    return record;
  }), next: rows.results.length > 50 ? rows.results[49].key.slice(start.length) : null};
}
