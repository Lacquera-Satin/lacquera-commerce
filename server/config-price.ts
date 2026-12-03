import './win-shim';
// @ts-ignore browser data/pricing scripts, evaluated once for their side effects
import '../public/catalog.js';
// @ts-ignore
import '../public/retail-prices.js';
// @ts-ignore
import '../public/cotton-pricing.js';
// @ts-ignore
import '../public/pricing.js';

export const CONFIG_ID = 'card-config';
type Line = {label: string; amount: number | null};
const KEYS = ['paper', 'size', 'width', 'height', 'tone', 'surface', 'corners', 'front', 'back', 'foil', 'edge', 'finishSide', 'request', 'designs', 'artwork', 'quantity', 'finishes'];

// Recomputes a /configure/ selection on the server so the browser can never set its own price.
export function priceConfig(sel: any) {
  const w = globalThis as any;
  const s: Record<string, unknown> = {};
  for (const k of KEYS) if (sel && sel[k] !== undefined) s[k] = sel[k];
  s.finishes = Array.isArray(s.finishes) ? (s.finishes as unknown[]).map(String) : [];
  for (const k of KEYS) if (k !== 'finishes' && typeof s[k] !== 'string' && typeof s[k] !== 'number') s[k] = '';
  if (s.request === 'samples') return {ok: false, errors: ['Sample kits are free; no payment is needed.'], lines: [] as Line[], total: 0, quoted: [] as string[], name: 'Custom business cards'};
  const paper = w.LacqueraCatalog.papers.find((p: {id: string}) => p.id === s.paper);
  if (paper && !s.tone) return {ok: false, errors: ['This older cart item needs a paper colour. Remove it and configure it again.'], lines: [] as Line[], total: 0, quoted: [] as string[], name: 'Custom business cards'};
  const family = paper && w.LacqueraCatalog.families.find((f: {id: string}) => f.id === paper.family);
  const finish = s.finishes as string[];
  const integer = (v: unknown, min: number, max: number) => Number.isSafeInteger(Number(v)) && Number(v) >= min && Number(v) <= max;
  const print = family?.mode === 'spot' ? ['0','1','2','3'] : family?.mode === 'metal' ? ['0','full','screen'] : ['0','full'];
  const invalid = !paper || !paper.surfaces.includes(s.surface) || !paper.tones.some((t: {id: string}) => t.id === s.tone) ||
    !['standard','square','custom'].includes(String(s.size)) || !['square','rounded'].includes(String(s.corners)) ||
    (['pvc','metal'].includes(paper?.family) && s.corners !== 'rounded') ||
    (paper?.family === 'pvc' && (s.size !== 'standard' || s.front !== 'full' || s.back !== 'full')) ||
    !print.includes(String(s.front)) || !print.includes(String(s.back)) ||
    !['front','back','both'].includes(String(s.finishSide)) ||
    !['Warm gold','Silver','Rose gold','Matte gold','Other / to discuss'].includes(String(s.foil)) ||
    !['Navy blue','Black','Red','Gold tone','Custom colour'].includes(String(s.edge)) ||
    !['cards','design'].includes(String(s.request)) || !['Print-ready artwork','Designed online (free)','I am exploring materials first'].includes(String(s.artwork)) ||
    !integer(s.quantity, 1, 1000000) || !integer(s.designs, 1, 1000) ||
    finish.length > 12 || new Set(finish).size !== finish.length || finish.some(id => !paper?.finishes.includes(id));
  if (invalid) return {ok: false, errors: ['Please check your card configuration.'], lines: [] as Line[], total: 0, quoted: [] as string[], name: 'Custom business cards'};
  const r = w.LacqueraPricing.calculate(s) as {lines: {label: string; amount: number}[]; pending: string[]; subtotal: number; complete: boolean};
  const lines: Line[] = [...r.lines, ...r.pending.map(p => ({label: p, amount: null}))];
  if (!r.complete || !r.lines.length || !(r.subtotal > 0)) return {ok: false, errors: ['This selection needs a quotation first.'], lines, total: 0, quoted: r.pending, name: 'Custom business cards'};
  return {ok: true, errors: [] as string[], lines, total: r.subtotal, quoted: r.pending, name: 'Custom business cards'};
}
