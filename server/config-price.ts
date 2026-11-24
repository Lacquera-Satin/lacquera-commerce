import './win-shim';
// @ts-ignore browser data/pricing scripts, evaluated once for their side effects
import '../public/catalog.js';
// @ts-ignore
import '../public/retail-prices.js';
// @ts-ignore
import '../public/pricing.js';

export const CONFIG_ID = 'card-config';
type Line = {label: string; amount: number | null};
const KEYS = ['paper', 'size', 'surface', 'corners', 'front', 'back', 'foil', 'edge', 'finishSide', 'request', 'designs', 'artwork', 'quantity', 'finishes'];

// Recomputes a /configure/ selection on the server so the browser can never set its own price.
export function priceConfig(sel: any) {
  const w = globalThis as any;
  const s: Record<string, unknown> = {};
  for (const k of KEYS) if (sel && sel[k] !== undefined) s[k] = sel[k];
  s.finishes = Array.isArray(s.finishes) ? (s.finishes as unknown[]).slice(0, 12).map(String) : [];
  for (const k of KEYS) if (k !== 'finishes' && typeof s[k] !== 'string' && typeof s[k] !== 'number') s[k] = '';
  if (s.request === 'samples') return {ok: false, errors: ['Sample kits are free; no payment is needed.'], lines: [] as Line[], total: 0, quoted: [] as string[], name: 'Custom business cards'};
  const r = w.LacqueraPricing.calculate(s) as {lines: {label: string; amount: number}[]; pending: string[]; subtotal: number};
  const lines: Line[] = [...r.lines, ...r.pending.map(p => ({label: p, amount: null}))];
  if (!r.lines.length || !(r.subtotal > 0)) return {ok: false, errors: ['This selection needs a quotation first.'], lines, total: 0, quoted: r.pending, name: 'Custom business cards'};
  return {ok: true, errors: [] as string[], lines, total: r.subtotal, quoted: r.pending, name: 'Custom business cards'};
}
