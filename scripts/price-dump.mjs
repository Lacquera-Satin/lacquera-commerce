// Prints every price table the static pages need, computed by the same engine
// the Worker uses (server/private-pricing/pricing.mjs). Called by build-shop.py.
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const P = await import(path.join(root, 'server/private-pricing/pricing.mjs'));
const c = JSON.parse(readFileSync(path.join(root, 'server/private-pricing/catalog.json'), 'utf8'));
const out = {};
const t = (id, s) => { const q = P.quote(c, id, s); return q.ok && !q.quoted.length ? q.total : null; };

for (const [id, p] of Object.entries(P.PRODUCTS)) {
  const d = P.defaults(c, id), o = P.options(c, id, d), q = P.quote(c, id, d), min = P.minPrice(c, id);
  const r = {id, ...p, defaults: d, default: {total: q.total, qty: q.qty, lines: q.lines, lead: q.lead, warnings: q.warnings}, min, tables: []};
  if (p.engine === 'sleeve') {
    r.options = o.variants || [];
    r.priceNote = o.priceNote;
    r.tables.push({title: 'Custom specification', note: 'Priced at proof / 校样时报价.', cols: ['Specification'], rows: [['All quantities and finishes', null]]});
  }
  if (p.engine === 'bc') {
    const line = c.businessCards[p.line];
    r.variants = line.variants.map(v => ({id: v.id, name: P.variantName(p.line, v), thickness: v.thickness, method: v.method, minimum: v.minimum, quantities: v.quantities, lead: P.cleanLead(v.leadTime), note: v.note, surfaces: P.options(c, id, {...d, variant: v.id}).surfaces}));
    const sizes = ['pvc', 'metal', 'cotton'].includes(p.line) ? ['any'] : ['std', 'sq'];
    for (const sz of sizes) {
      const qs = [...new Set(line.variants.flatMap(v => v.quantities))].sort((a, b) => a - b);
      r.tables.push({title: sz === 'sq' ? 'Square 2.56 × 2.56 in' : sz === 'std' ? 'Standard 3.5 × 2 in' : (p.line === 'pvc' ? '85.5 × 54 mm' : p.line === 'metal' ? 'Any of the three metal sizes' : 'Standard 3.5 × 2 in or square'),
        note: p.line === 'cotton' ? 'Includes one letterpress ink colour on the front.' : p.line === 'metal' ? 'Includes laser engraving.' : (p.line === 'laminated' ? 'Lamination included. Full colour both sides.' : p.line === 'fine' ? 'Full colour both sides.' : 'Full colour, rounded corners.'),
        cols: r.variants.map(v => v.name), rows: qs.map(qn => [qn, ...line.variants.map(v => v.quantities.includes(qn) ? t(id, {...d, variant: v.id, size: p.line === 'cotton' ? 'std' : sz, qty: qn, surface: P.options(c, id, {...d, variant: v.id}).surfaces[0], finishes: p.line === 'metal' ? d.finishes : {}, corners: ['pvc', 'metal'].includes(p.line) ? 'rounded' : 'square'}) : null)])});
    }
    const fv = line.variants.find(v => v.id === d.variant);
    r.finishes = Object.entries(line.availability).filter(([f]) => f !== 'backPrint').map(([f, a]) => ({id: f, name: c.finishText[f]?.name || f, text: c.finishText[f]?.text || '', on: line.variants.filter(v => a[v.id]?.state === 'yes').map(v => P.variantName(p.line, v))}));
    const fqs = fv.quantities.slice(0, 5);
    const corner0 = ['pvc', 'metal'].includes(p.line) ? 'rounded' : 'square';
    const frows = r.finishes.filter(f => !['spot', 'flood'].includes(f.id)).map(f => {
      const vals = fqs.map(qn => {
        const base = t(id, {...d, qty: qn, finishes: {}, corners: corner0});
        const w = f.id === 'rounded' ? t(id, {...d, qty: qn, corners: 'rounded', finishes: {}}) : t(id, {...d, qty: qn, corners: corner0, finishes: {[f.id]: {on: true, sides: 1, colours: 1}}});
        return w != null && base != null ? Math.round((w - base) * 100) / 100 : null;
      });
      return [f.name, ...vals];
    }).filter(r2 => r2.slice(1).some(v => v != null && v > 0));
    if (p.line === 'cotton') {
      frows.unshift(['Each extra ink colour', ...fqs.map(qn => { const a = t(id, {...d, qty: qn, ink: {front: 1, back: 0}}), b = t(id, {...d, qty: qn, ink: {front: 2, back: 0}}); return a != null && b != null ? Math.round((b - a) * 100) / 100 : null; })]);
    }
    r.finishTable = {title: `Add-on prices on ${P.variantName(p.line, fv)}`, cols: fqs, rows: frows};
  }
  if (p.engine === 'card') {
    const pr = P.preset(c, p);
    r.sizes = o.sizes; r.variants = o.variants; r.papers = c.cards.papers.filter(pp => pr.papers.allow.includes(pp.id)); r.laminations = pr.laminations.allow; r.finishes = o.finishes;
    const qs = pr.quantities.allow;
    r.tables.push({title: `${o.variants.find(v => v.id === d.variant).name}, by size`, note: 'Full colour both sides' + (d.lamination !== 'none' ? ', lamination included.' : '.'),
      cols: o.sizes.map(s => s.label), rows: qs.map(qn => [qn, ...o.sizes.map(s => t(id, {...d, size: s.id, qty: qn}))])});
    const lamFor = v => pr.laminations.allow.find(l => c.cards.laminationVariants[l].includes(v)) ;
    r.tables.push({title: `Every thickness, ${o.sizes.find(s => s.id === d.size).label}`, note: 'Prices per order, not per card.',
      cols: o.variants.map(v => v.name), rows: qs.map(qn => [qn, ...o.variants.map(v => t(id, {...d, variant: v.id, qty: qn, lamination: d.lamination === 'none' ? 'none' : lamFor(v.id) === 'gloss' && d.lamination ? d.lamination : lamFor(v.id), paper: (c.cards.papers.find(pp => pp.thickness.includes((c.cards.variants.find(x => x.id === v.id).label.match(/(\d+pt)/) || [])[1]) && pr.papers.allow.includes(pp.id)) || {}).id}))])});
  }
  if (p.engine === 'flyer') {
    const pr = P.preset(c, p);
    r.papers = o.papers; r.folds = o.folds; r.sizes = o.sizes; r.custom = o.custom; r.laminations = c.flyers.laminations.filter(l => pr.laminations.allow.includes(l.id));
    r.tables.push({title: `${c.flyers.papers.find(x => x.id === d.paper).name}, ${c.flyers.folds.find(f => f.id === d.fold).name.toLowerCase()}`, note: 'Full colour both sides. Finish included.',
      cols: o.sizes.map(s => s.label), rows: pr.quantities.allow.map(qn => [qn, ...o.sizes.map(s => t(id, {...d, size: s.id, qty: qn}))])});
    r.tables.push({title: `Every paper, ${o.sizes.find(s => s.id === d.size)?.label || ''}`, note: 'Prices per order.',
      cols: o.papers.map(pp => pp.name), rows: pr.quantities.allow.map(qn => [qn, ...o.papers.map(pp => t(id, {...d, paper: pp.id, qty: qn, lamination: pp.lamIds.includes(d.lamination) ? d.lamination : pp.lamIds[0], fold: pp.foldIds.includes(d.fold) ? d.fold : 'none'}))])});
  }
  if (p.engine === 'sticker') {
    const pr = P.preset(c, p);
    r.materials = c.stickers.materials.filter(m => pr.materials.allow.includes(m.id)); r.sizes = c.stickers.sizes.filter(s => pr.sizes.allow.includes(s.id)); r.custom = pr.sizes.allow.includes('custom'); r.shapes = pr.shapes.allow;
    const mat = c.stickers.materials.find(m => m.id === d.material);
    const sizes = r.sizes.filter(s => d.shape !== 'circle' || s.w === s.h || s.sheet).slice(0, 8);
    r.tables.push({title: `${mat.name}, one design`, note: 'Full colour, cut to shape. Same price for every shape.',
      cols: sizes.map(s => s.label), rows: pr.quantities.allow.map(qn => [qn, ...sizes.map(s => t(id, {...d, size: s.id, qty: qn, shape: s.sheet ? 'custom' : (s.w === s.h ? d.shape : (d.shape === 'circle' ? 'square' : d.shape))}))])});
    const bands = [...new Set(r.materials.map(m => m.band))];
    if (bands.length > 1) r.tables.push({title: 'By material price band', note: '', cols: bands.map(b => c.stickers.bands[b].name), rows: pr.quantities.allow.map(qn => [qn, ...bands.map(b => t(id, {...d, qty: qn, material: r.materials.find(m => m.band === b).id}))])});
  }
  out[id] = r;
}
process.stdout.write(JSON.stringify(out, (key, value) =>
  typeof value === 'string' && /Metal details come from our current store|We are confirming whether this price includes|Generated from data\/price-books|母规则|拼版|覆膜|个工作日/.test(value) ? '' : value));
