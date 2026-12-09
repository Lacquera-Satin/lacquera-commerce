import catalog from './private-pricing/catalog.json';
// @ts-ignore shared browser module
import {quote, options} from './private-pricing/pricing.mjs';

type Selection = Record<string, unknown>;
type QuoteRecord = {sel: Selection; cents: number; expires: number};
const prefix = 'pvc_quote:';
const hex = (bytes: Uint8Array) => Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
const keyFor = async (token: string) => prefix + hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))));

export async function createPvcQuote(db: D1Database, sel: unknown, amount: unknown) {
  if (!sel || typeof sel !== 'object' || Array.isArray(sel) || JSON.stringify(sel).length > 5000) throw Error('Invalid PVC configuration.');
  if (typeof amount !== 'string' || !/^(?:0|[1-9]\d{0,6})(?:\.\d{1,2})?$/.test(amount)) throw Error('Enter a valid USD amount with at most two decimal places.');
  const cents = Math.round(Number(amount) * 100);
  if (!Number.isSafeInteger(cents) || cents <= 0) throw Error('Enter a positive USD amount.');
  const selection = sel as Selection;
  const result = quote(catalog, 'bc-pvc', selection);
  const available = options(catalog, 'bc-pvc', selection);
  if (!result.ok || selection.size !== 'any' || !available.surfaces.includes(selection.surface)) throw Error('Choose a valid PVC configuration.');
  const token = hex(crypto.getRandomValues(new Uint8Array(32)));
  const record: QuoteRecord = {sel: selection, cents, expires: Date.now() + 7 * 86400000};
  await db.prepare('INSERT INTO studio_settings(key,value) VALUES(?,?)').bind(await keyFor(token), JSON.stringify(record)).run();
  return {token, ...record};
}

export async function getPvcQuote(db: D1Database, token: unknown): Promise<QuoteRecord | null> {
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) return null;
  const row = await db.prepare('SELECT value FROM studio_settings WHERE key=?').bind(await keyFor(token)).first<{value: string}>();
  if (!row) return null;
  let record: QuoteRecord;
  try { record = JSON.parse(row.value); } catch { throw Error('Invalid stored PVC quote.'); }
  if (!record || !Number.isSafeInteger(record.cents) || record.cents <= 0 || !Number.isSafeInteger(record.expires) || !record.sel || typeof record.sel !== 'object') throw Error('Invalid stored PVC quote.');
  if (record.expires <= Date.now()) return null;
  return record;
}

export function pricedPvcQuote(record: QuoteRecord) {
  const result = quote(catalog, 'bc-pvc', record.sel);
  if (!result.ok) throw Error('PVC quote configuration is no longer available.');
  return {...result, total: record.cents / 100, unit: record.cents / 100 / result.qty, quoted: [],
    lines: [...result.lines.map((line: {label: string}) => ({label: line.label, amount: 0})), {label: 'Custom PVC product price', amount: record.cents / 100}]};
}
