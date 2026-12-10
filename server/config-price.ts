import './win-shim';
// @ts-ignore browser data/pricing scripts, evaluated once for their side effects
import './private-pricing/config-catalog.js';
// @ts-ignore
import './private-pricing/config-retail-prices.js';
// @ts-ignore
import './private-pricing/cotton-pricing.js';
// @ts-ignore
import './private-pricing/config-pricing.js';
// @ts-ignore shared storefront quantity representation
import {designQuantities, designSummary} from '../public/shop/design-quantities.mjs';

export const CONFIG_ID = 'card-config';
type Line = {label: string; amount: number | null};
type ConfigPrice = {ok:boolean; errors:string[]; lines:Line[]; total:number; quoted:string[]; name:string; qty?:number};
const KEYS = ['paper', 'size', 'width', 'height', 'tone', 'surface', 'corners', 'front', 'back', 'foil', 'edge', 'finishSide', 'request', 'designs', 'artwork', 'quantity', 'finishes'];

// Recomputes a /configure/ selection on the server so the browser can never set its own price.
export function priceConfig(sel: any, customQuote = false):ConfigPrice {
  if (sel?.designQuantities !== undefined) {
    try {
      const rows = designQuantities(sel, 'quantity') as number[];
      const {designQuantities: ignored, ...single} = sel;
      const parts = rows.map(quantity => priceConfig({...single, quantity, designs: 1}, customQuote));
      const invalid = parts.find(part => !part.ok);
      if (invalid) return invalid;
      const total = Math.round(parts.reduce((sum, part) => sum + part.total, 0) * 100) / 100;
      return {ok:true, errors:[] as string[], total, qty: Number(sel.quantity), quoted:[] as string[], name:'Custom business cards',
        lines: parts.flatMap((part, index) => [{label:designSummary([rows[index]],'en','cards').replace('Design 1:', `Design ${index + 1}:`),amount:0}, ...part.lines])};
    } catch (error) {
      return {ok:false, errors:[error instanceof Error ? error.message : 'Invalid design quantities.'], total:0, qty:0, quoted:[] as string[], lines:[] as Line[], name:'Custom business cards'};
    }
  }
  const w = globalThis as any;
  const s: Record<string, unknown> = {};
  for (const k of KEYS) if (sel && sel[k] !== undefined) s[k] = sel[k];
  s.finishes = Array.isArray(s.finishes) ? (s.finishes as unknown[]).map(String) : [];
  for (const k of KEYS) if (k !== 'finishes' && typeof s[k] !== 'string' && typeof s[k] !== 'number') s[k] = '';
  const stockAliases: Record<string, string> = {wilde300:'w300', wilde450:'w450', montericca360:'m360', montericca530:'m530', sumi700:'s700'};
  s.paper = stockAliases[String(s.paper)] || s.paper;
  if (s.foil === 'Rose gold') s.foil = '09';
  if (s.foil === 'Matte gold') s.foil = '06';
  if (s.edge === 'Navy blue') s.edge = '09 blue';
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
    !['Warm gold','Silver','09','06','Other / to discuss'].includes(String(s.foil)) ||
    !['09 blue','Black','Red','Gold tone','Custom colour'].includes(String(s.edge)) ||
    !['cards','design'].includes(String(s.request)) || !['Print-ready artwork','Designed online (free)','I am exploring materials first'].includes(String(s.artwork)) ||
    !integer(s.quantity, 1, 1000000) || !integer(s.designs, 1, 1000) ||
    finish.length > 12 || new Set(finish).size !== finish.length || finish.some(id => !paper?.finishes.includes(id));
  const dimensionsInvalid = customQuote && s.size === 'custom' && ![s.width,s.height].every(n => Number.isFinite(Number(n)) && Number(n) >= 18 && Number(n) <= 300);
  if (invalid || dimensionsInvalid) return {ok: false, errors: ['Please check your card configuration.'], lines: [] as Line[], total: 0, quoted: [] as string[], name: 'Custom business cards'};
  const r = w.LacqueraPricing.calculate(s) as {lines: {label: string; amount: number}[]; pending: string[]; subtotal: number; complete: boolean};
  const lines: Line[] = [...r.lines, ...r.pending.map(p => ({label: p, amount: null}))];
  if (customQuote) {
    const tone = paper.tones.find((t: {id: string; name: string}) => t.id === s.tone);
    const configuration: Line[] = [
      {label: `${s.quantity} cards × ${s.designs} designs = ${Number(s.quantity) * Number(s.designs)} cards · ${paper.name} · ${tone.name} · ${s.surface} · ${s.size === 'custom' ? s.width+' × '+s.height+' mm' : s.size} · ${s.corners} corners`, amount: null},
      {label: `Printing: front ${s.front}, back ${s.back} · finishes: ${finish.join(', ') || 'none'} · placement: ${s.finishSide} · foil: ${s.foil} · edge: ${s.edge}`, amount: null},
      {label: `Request: ${s.request} · artwork: ${s.artwork} · all selected configuration included in the custom total; production details reviewed with proof`, amount: null},
    ];
    return {ok: true, errors: [] as string[], lines: configuration, total: r.subtotal, qty: Number(s.quantity) * Number(s.designs), quoted: [] as string[], name: 'Custom business cards'};
  }
  if (!r.complete || !r.lines.length || !(r.subtotal > 0)) return {ok: false, errors: ['This selection needs a quotation first.'], lines, total: 0, quoted: r.pending, name: 'Custom business cards'};
  return {ok: true, errors: [] as string[], lines, total: r.subtotal, quoted: r.pending, name: 'Custom business cards'};
}
