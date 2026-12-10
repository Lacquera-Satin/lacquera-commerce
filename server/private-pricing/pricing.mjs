// Lacquera pricing engine. Pure functions, no DOM: used by the product pages,
// the checkout page and the Worker (server/shop.ts) so the price a customer
// pays is always recomputed from catalog.json on the server.

import './cotton-pricing.js';
import {designQuantities, designSummary, designUnit} from '../../public/shop/design-quantities.mjs';

export const round2 = n => Math.round((n + Number.EPSILON) * 100) / 100;
const money = n => '$' + n.toFixed(2);
const legacyFoils = ['Black Gold', 'Blue Gold', 'Bright Gold', 'Bright Silver', 'Green Gold', 'Matte Gold',
  'Matte Silver', 'Red Gold', 'Rose Gold', 'Aged Gold', 'Muted Purple Gold', 'Laser Silver'];
export function canonicalSelection(id, selection) {
  const sel = structuredClone(selection);
  if (!sel || typeof sel !== 'object' || Array.isArray(sel)) return sel;
  const foil = name => legacyFoils.includes(name) ? String(legacyFoils.indexOf(name) + 1).padStart(2, '0') : name;
  const hot = sel.finishes?.hotFoil;
  if (hot?.colourNames) hot.colourNames = hot.colourNames.map(foil);
  if (hot?.pvcColours) hot.pvcColours = hot.pvcColours.map(colour => ({...colour, name: foil(colour.name)}));
  if (id === 'bc-cotton') {
    const colors = String(sel.variant).startsWith('w') ? ['White', 'Light Tan', 'Espresso', 'Black']
      : String(sel.variant).startsWith('m') ? ['Beige', 'Cream White', 'Earth Gray', 'Navy', 'Teal', 'Black']
      : ['White', 'Bright Red', 'Navy', 'Charcoal', 'Denim Blue', 'Black'];
    if (colors.includes(sel.surface)) sel.surface = String(colors.indexOf(sel.surface) + 1).padStart(2, '0');
  }
  return sel;
}

// ---------------------------------------------------------------- product registry
// engine: bc | card | flyer | sticker | sleeve. For cards/flyers/stickers `preset` is the
// product name used in catalog[...].products.
export const PRODUCTS = {
  'sample-kit': {engine: 'sample', name: 'Free Sample Kit', short: 'Sample Kit', category: 'samples', path: '/sample-kit/'},
  'bc-laminated': {engine: 'bc', line: 'laminated', name: 'Laminated Paper Business Cards', short: 'Laminated Paper', category: 'business-cards', path: '/business-cards/laminated-paper/'},
  'bc-fine': {engine: 'bc', line: 'fine', name: 'Fine Paper Business Cards', short: 'Fine Paper', category: 'business-cards', path: '/business-cards/fine-paper/'},
  'bc-cotton': {engine: 'bc', line: 'cotton', name: 'Cotton Letterpress Business Cards', short: 'Cotton Letterpress', category: 'business-cards', path: '/business-cards/cotton-letterpress/'},
  'bc-pvc': {engine: 'bc', line: 'pvc', name: 'Plastic PVC Business Cards', short: 'Plastic PVC', category: 'business-cards', path: '/business-cards/pvc/'},
  'bc-metal': {engine: 'bc', line: 'metal', name: 'Metal Business Cards', short: 'Metal', category: 'business-cards', path: '/business-cards/metal/'},
  'card-laminated': {engine: 'card', preset: 'Laminated Paper', name: 'Laminated Cards & Postcards', short: 'Laminated Paper Cards', category: 'cards-and-postcards', path: '/cards-and-postcards/laminated-paper/'},
  'card-fine': {engine: 'card', preset: 'Fine Paper', name: 'Fine Paper Cards', short: 'Fine Paper Cards', category: 'cards-and-postcards', path: '/cards-and-postcards/fine-paper/'},
  'postcards': {engine: 'card', preset: 'Postcards', name: 'Postcards', short: 'Postcards', category: 'cards-and-postcards', path: '/cards-and-postcards/postcards/'},
  'invitations': {engine: 'card', preset: 'Invitations', name: 'Invitation Cards', short: 'Invitations', category: 'cards-and-postcards', path: '/cards-and-postcards/invitations/'},
  'thank-you-cards': {engine: 'card', preset: 'Thank-you Cards', name: 'Thank You Cards', short: 'Thank-you Cards', category: 'cards-and-postcards', path: '/cards-and-postcards/thank-you-cards/'},
  'flyers': {engine: 'flyer', preset: 'Flyers', name: 'Flyers', short: 'Flyers', category: 'flyers-and-brochures', path: '/flyers-and-brochures/flyers/'},
  'brochures': {engine: 'flyer', preset: 'Brochures', name: 'Brochures', short: 'Brochures', category: 'flyers-and-brochures', path: '/flyers-and-brochures/brochures/'},
  'tri-fold-brochures': {engine: 'flyer', preset: 'Tri-Fold Brochures', name: 'Tri-Fold Brochures', short: 'Tri-Fold Brochures', category: 'flyers-and-brochures', path: '/flyers-and-brochures/tri-fold-brochures/'},
  'bi-fold-brochures': {engine: 'flyer', preset: 'Bi-Fold Brochures', name: 'Bi-Fold Brochures', short: 'Bi-Fold Brochures', category: 'flyers-and-brochures', path: '/flyers-and-brochures/bi-fold-brochures/'},
  'menu-printing': {engine: 'flyer', preset: 'Menu Printing', name: 'Menu Printing', short: 'Menus', category: 'flyers-and-brochures', path: '/flyers-and-brochures/menu-printing/'},
  'wedding-programs': {engine: 'flyer', preset: 'Wedding Programs', name: 'Wedding Programs', short: 'Wedding Programs', category: 'flyers-and-brochures', path: '/flyers-and-brochures/wedding-programs/'},
  'rack-cards': {engine: 'flyer', preset: 'Rack Cards', name: 'Rack Cards', short: 'Rack Cards', category: 'flyers-and-brochures', path: '/flyers-and-brochures/rack-cards/'},
  'real-estate-flyers': {engine: 'flyer', preset: 'Real Estate Flyers', name: 'Real Estate Flyers', short: 'Real Estate Flyers', category: 'flyers-and-brochures', path: '/flyers-and-brochures/real-estate-flyers/'},
  'fine-paper-flyers': {engine: 'flyer', preset: 'Fine Paper Flyers', name: 'Fine Paper Flyers', short: 'Fine Paper Flyers', category: 'flyers-and-brochures', path: '/flyers-and-brochures/fine-paper-flyers/'},
  'paper-stickers': {engine: 'sticker', preset: 'Paper Stickers', name: 'Paper Stickers', short: 'Paper Stickers', category: 'stickers-and-labels', path: '/stickers-and-labels/paper/'},
  'fine-paper-stickers': {engine: 'sticker', preset: 'Fine Paper Stickers', name: 'Fine Paper Stickers', short: 'Fine Paper Stickers', category: 'stickers-and-labels', path: '/stickers-and-labels/fine-paper/'},
  'clear-waterproof-stickers': {engine: 'sticker', preset: 'Clear & Waterproof Stickers', name: 'Clear & Waterproof Stickers', short: 'Clear & Waterproof', category: 'stickers-and-labels', path: '/stickers-and-labels/clear-waterproof/'},
  'sticker-sheets': {engine: 'sticker', preset: 'Custom Sticker Sheets', name: 'Custom Sticker Sheets', short: 'Sticker Sheets', category: 'stickers-and-labels', path: '/stickers-and-labels/custom-sticker-sheets/'},
  'return-address-labels': {engine: 'sticker', preset: 'Return Address Labels', name: 'Return Address Labels', short: 'Return Address Labels', category: 'stickers-and-labels', path: '/stickers-and-labels/return-address-labels/'},
  'logo-stickers': {engine: 'sticker', preset: 'Logo Stickers', name: 'Logo Stickers', short: 'Logo Stickers', category: 'stickers-and-labels', path: '/stickers-and-labels/logo-stickers/'},
  'thank-you-stickers': {engine: 'sticker', preset: 'Thank You Stickers', name: 'Thank You Stickers', short: 'Thank You Stickers', category: 'stickers-and-labels', path: '/stickers-and-labels/thank-you-stickers/'},
  'circle-stickers': {engine: 'sticker', preset: 'Circle Stickers', name: 'Circle Stickers', short: 'Circle Stickers', category: 'stickers-and-labels', path: '/stickers-and-labels/circle-stickers/'},
  'clear-labels': {engine: 'sticker', preset: 'Clear Labels', name: 'Clear Labels', short: 'Clear Labels', category: 'stickers-and-labels', path: '/stickers-and-labels/clear-labels/'},
  'envelope-seals': {engine: 'sticker', preset: 'Envelope Seals', name: 'Envelope Seal Stickers', short: 'Envelope Seals', category: 'stickers-and-labels', path: '/stickers-and-labels/envelope-seals/'},
  'candle-wine-labels': {engine: 'sticker', preset: 'Candle & Wine Labels', name: 'Candle & Wine Labels', short: 'Candle & Wine Labels', category: 'stickers-and-labels', path: '/stickers-and-labels/candle-wine-labels/'},
  'waterproof-labels': {engine: 'sticker', preset: 'Waterproof Labels', name: 'Waterproof Labels', short: 'Waterproof Labels', category: 'stickers-and-labels', path: '/stickers-and-labels/waterproof-labels/'},
  'card-sleeves': {engine: 'sleeve', name: 'Card Sleeves', short: 'Card Sleeves', category: 'sleeves-envelopes-invitations', path: '/sleeves-envelopes-invitations/card-sleeves/'},
  'pocket-folders': {engine: 'sleeve', name: 'Pocket Folders', short: 'Pocket Folders', category: 'sleeves-envelopes-invitations', path: '/sleeves-envelopes-invitations/pocket-folders/'},
  'custom-envelopes': {engine: 'sleeve', name: 'Custom Envelopes', short: 'Custom Envelopes', category: 'sleeves-envelopes-invitations', path: '/sleeves-envelopes-invitations/custom-envelopes/'},
  'invitation-suites': {engine: 'sleeve', name: 'Invitation Suites', short: 'Invitation Suites', category: 'sleeves-envelopes-invitations', path: '/sleeves-envelopes-invitations/invitation-suites/'},
  'embossed-foil-sleeves': {engine: 'sleeve', name: 'Embossed & Foil Sleeves', short: 'Embossed & Foil Sleeves', category: 'sleeves-envelopes-invitations', path: '/sleeves-envelopes-invitations/embossed-foil-sleeves/'},
  'gift-card-sleeves': {engine: 'sleeve', name: 'Gift Card Sleeves', short: 'Gift Card Sleeves', category: 'sleeves-envelopes-invitations', path: '/sleeves-envelopes-invitations/gift-card-sleeves/'},
  'wedding-invitations': {engine: 'sleeve', name: 'Wedding Invitations & Save the Dates', short: 'Wedding Invitations & Save the Dates', category: 'sleeves-envelopes-invitations', path: '/sleeves-envelopes-invitations/wedding-invitations/'},
};

// Business-card product shape (no preset sheet in Excel: defined here).
const BC_DEFAULTS = {
  laminated: {variant: 'c320', size: 'std', qty: 100, surface: 'Matte', corners: 'square'},
  fine: {variant: 'a350', size: 'std', qty: 100, surface: 'Ice White Smooth', corners: 'square'},
  cotton: {variant: 'm360', size: 'std', qty: 100, surface: '02', corners: 'square', ink: {front: 1, back: 0}},
  pvc: {variant: 'pvc038', size: 'any', qty: 100, surface: 'Frosted', corners: 'rounded'},
  metal: {variant: 'm03', size: 'any', qty: 50, surface: 'Brushed', corners: 'rounded', finishes: {engrave: {on: true}}},
};
const SURFACES = {
  laminated: v => v === 'c300' ? ['Gloss', 'Matte'] : ['Matte', 'Gloss', 'Sparkle', 'Soft-touch'],
  fine: (v, c) => c.businessCards.fine.variants.find(x => x.id === v).surface.replace(/^纸：/, '').split('、').map(s => s.trim()),
  cotton: (v, c) => (c.businessCards.cotton.variants.find(x => x.id === v).colours ||
    (c.businessCards.cotton.variants.find(x => x.id === v).surface.split('颜色：')[1] || '').split('、').map(s => s.trim())),
  pvc: () => ['Frosted', 'Matte', 'Gloss'],
  metal: v => v === 'm03' ? ['Brushed', 'Frosted', 'Matte', 'Mirror'] : ['Frosted', 'Matte', 'Mirror'],
};
export function cleanLead(t) {
  const s = String(t || '').replace(/个工作日|工作日/g, '').replace(/\s+/g, ' ').trim();
  const m = s.match(/^([\d–-]+)\s*[，,]?\s*(?:加工艺\s*([\d–-]+))?/);
  if (!m) return s;
  return m[1].replace('-', '–') + ' days' + (m[2] ? ` (${m[2].replace('-', '–')} with finishes)` : '');
}
export const BC_SIZES = {
  std: '3.5 × 2 in (US standard)', sq: '2.56 × 2.56 in (square)',
  pvc: '85.5 × 54 mm (credit-card size)', metal: ['89 × 51 mm', '85 × 54 mm', '80 × 50 mm'],
};

export function defaults(catalog, id) {
  const p = PRODUCTS[id];
  if (p.engine === 'sample') return {qty: 1};
  if (p.engine === 'sleeve') return {qty: 100, option: 'Custom size'};
  if (p.engine === 'bc') {
    const d = structuredClone(BC_DEFAULTS[p.line]);
    d.finishes = d.finishes || {}; d.ink = d.ink || {front: 0, back: 0}; d.designs = 1;
    if (p.line === 'metal') d.metalSize = BC_SIZES.metal[0];
    return d;
  }
  const pr = preset(catalog, p);
  const D = k => pr[k] && pr[k].default;
  if (p.engine === 'card') return {variant: D('variants'), paper: D('papers'), lamination: D('laminations'), size: D('sizes'), corners: D('corners'), qty: D('quantities'), finishes: {}};
  if (p.engine === 'flyer') return {paper: D('papers'), lamination: D('laminations'), fold: D('folds'), size: D('sizes'), qty: D('quantities'), custom: {w: 215.9, h: 279.4}};
  const d = {material: D('materials'), shape: D('shapes'), size: D('sizes'), qty: D('quantities'), lamination: D('laminations'), delivery: D('delivery'), designs: 1, custom: {w: 50, h: 50}};
  return d;
}

export function preset(catalog, p) {
  const book = {card: catalog.cards, flyer: catalog.flyers, sticker: catalog.stickers}[p.engine];
  return book.products.find(x => x.name === p.preset);
}

// ---------------------------------------------------------------- options (what the UI may show)
export function options(catalog, id, sel) {
  const p = PRODUCTS[id];
  if (p.engine === 'sample') return {quantities: [1]};
  if (p.engine === 'sleeve') return sleeveOptions(catalog, p, sel);
  if (p.engine === 'bc') return bcOptions(catalog, p, sel);
  if (p.engine === 'card') return cardOptions(catalog, p, sel);
  if (p.engine === 'flyer') return flyerOptions(catalog, p, sel);
  return stickerOptions(catalog, p, sel);
}

function bcOptions(c, p, sel) {
  const line = c.businessCards[p.line];
  const v = line.variants.find(x => x.id === sel.variant) || line.variants[0];
  const finishes = Object.entries(line.availability)
    .filter(([f]) => !['spot', 'rounded', 'backPrint'].includes(f) && !(p.line === 'cotton' && f === 'flood'))
    .map(([f, a]) => ({id: f, ...c.finishText[f], state: a[v.id]?.state || 'no',
      oneSide: p.line === 'pvc' && f === 'laserNumber' || !!a[v.id]?.oneSide,
      doubles: p.line === 'pvc' && ['printNumber', 'hotFoil'].includes(f) || /×\s*2|x2/i.test(a._bothSides || ''), reason: reasonFor(a._note, v)}));
  const sizes = p.line === 'pvc' ? [{id: 'any', name: BC_SIZES.pvc}] : p.line === 'metal' ? BC_SIZES.metal.map(m => ({id: 'any', name: m, metal: m})) :
    [{id: 'std', name: BC_SIZES.std}, {id: 'sq', name: BC_SIZES.sq}];
  return {
    variants: line.variants.map(x => ({id: x.id, name: variantName(p.line, x), note: x.note, lead: cleanLead(x.leadTime)})),
    surfaces: SURFACES[p.line](v.id, c), sizes, quantities: v.quantities,
    corners: ['pvc', 'metal'].includes(p.line) ? ['rounded'] : ['square', 'rounded'],
    finishes, foilColours: c.businessCards.foilColours,
    ink: p.line === 'cotton', flood: p.line === 'cotton' && line.availability.flood?.[v.id]?.state === 'yes',
  };
}

export function variantName(line, v) {
  const t = String(v.thickness).replace(/\s+/g, ' ');
  if (line === 'cotton') {
    const paper = (String(v.surface).match(/纸：([^；;]+)/) || [])[1] || v.label;
    const pt = (t.match(/≈\s*([\d.]+)\s*pt/) || [])[1];
    return paper.replace('(placeholder)', '').replace(/\s+/g, ' ').replace(/(\d+)g\b/, '$1 gsm').trim() + (pt ? ` · ${pt}pt` : '');
  }
  if (line === 'pvc') return t.split('≈').pop().trim() + ' (' + t.split('≈')[0].trim() + ')';
  if (line === 'metal') return t.replace(/\s*≈.*/, '').replace(/(\d)mm/, '$1 mm').trim() + ' metal';
  const pt = ((t.match(/≈\s*([\d.]+)\s*pt/) || [])[1] || '') + 'pt';
  const gsm = (t.match(/(\d+)\s*gsm/) || [])[1];
  return `${pt} · ${gsm} gsm` + (v.method === '拼版' ? ' · value' : '');
}

function reasonFor(note, v) {
  if (!note) return '';
  const key = String(v.label).split(' ')[0];
  const line = String(note).split('\n').find(l => l.includes(key)) || '';
  return (line.split('：')[1] || line.split(':')[1] || '').trim();
}

function cardOptions(c, p, sel) {
  const pr = preset(c, p);
  const vs = c.cards.variants.filter(v => pr.variants.allow.includes(v.id));
  const v = vs.find(x => x.id === sel.variant) || vs[0];
  const thick = (v.label.match(/(\d+pt)/) || [])[1];
  const papers = c.cards.papers.filter(pp => pr.papers.allow.includes(pp.id) && pp.thickness.includes(thick));
  const lams = pr.laminations.allow.filter(l => (c.cards.laminationVariants[l] || []).includes(v.id));
  const finishes = pr.finishes.allow.map(f => {
    const a = c.cards.availability[f] || {};
    return {id: f, ...c.finishText[f], state: a[v.id]?.state || 'no', doubles: /×\s*2/.test(a._bothSides || ''), reason: f === 'paintedEdges' ? 'Painted edges on cards are being confirmed with the factory.' : reasonFor(a._note, v)};
  });
  return {
    variants: vs.map(x => ({id: x.id, name: x.label.replace(/^(Laminated|Fine) Paper /, '') + ' · ' + (String(x.thickness).match(/(\d+)\s*gsm/) || [])[1] + ' gsm', note: x.note, lead: cleanLead(x.leadTime)})),
    papers, laminations: lams, sizes: c.cards.sizes.filter(s => pr.sizes.allow.includes(s.id)),
    quantities: pr.quantities.allow.filter(q => v.quantities.includes(q)), corners: pr.corners.allow, finishes, foilColours: c.businessCards.foilColours,
  };
}

function flyerOptions(c, p, sel) {
  const f = c.flyers, pr = preset(c, p);
  const papers = f.papers.filter(pp => pr.papers.allow.includes(pp.id) && pp.foldIds.some(x => pr.folds.allow.includes(x)));
  const paper = papers.find(x => x.id === sel.paper) || papers[0];
  return {
    papers, folds: f.folds.filter(x => pr.folds.allow.includes(x.id) && paper.foldIds.includes(x.id)),
    laminations: f.laminations.filter(x => pr.laminations.allow.includes(x.id) && paper.lamIds.includes(x.id)),
    sizes: f.sizes.filter(s => pr.sizes.allow.includes(s.id)), custom: pr.sizes.allow.includes('custom'),
    quantities: pr.quantities.allow,
  };
}

function stickerOptions(c, p, sel) {
  const s = c.stickers, pr = preset(c, p);
  const mats = s.materials.filter(m => pr.materials.allow.includes(m.id));
  const mat = mats.find(m => m.id === sel.material) || mats[0];
  const shapes = pr.shapes.allow;
  const sizes = s.sizes.filter(z => pr.sizes.allow.includes(z.id) && (sel.shape !== 'circle' || z.w === z.h) && (z.sheet ? sel.shape === 'custom' : true));
  return {
    materials: mats, shapes, sizes, custom: pr.sizes.allow.includes('custom'), quantities: pr.quantities.allow,
    laminations: pr.laminations.allow.filter(l => l === 'none' || (mat.laminate && ['gloss', 'matte'].includes(l))), delivery: pr.delivery.allow, warning: mat.warning,
  };
}

function sleeveOptions(c, p) {
  const product = c.sleeves.products.find(x => x.name === p.name);
  return {variants: product?.options || [], quantities: [50, 100, 200, 500, 1000], priceNote: product?.priceNote || 'Priced at proof / 校样时报价.'};
}

// ---------------------------------------------------------------- quote
export function quote(catalog, id, sel, context = {}) {
  sel = canonicalSelection(id, sel);
  const p = PRODUCTS[id];
  if (!p) return {ok: false, errors: ['Unknown product.']};
  if (sel?.designQuantities !== undefined) {
    try {
      const rows = designQuantities(sel), available = options(catalog, id, sel).quantities;
      if (p.engine === 'sample' || rows.some(quantity => !available.includes(quantity))) throw Error('Choose an available quantity for each design.');
      const {designQuantities: ignored, ...single} = sel;
      if (p.engine !== 'sticker') {
        const parts = rows.map(qty => quote(catalog, id, {...single, qty, designs: 1}, context));
        const invalid = parts.find(part => !part.ok);
        if (invalid) return invalid;
        const total = round2(parts.reduce((sum, part) => sum + part.total, 0));
        const lines = parts.flatMap((part, index) => [{label:designSummary([rows[index]],'en',designUnit(id)).replace('Design 1:', `Design ${index + 1}:`),amount:0}, ...part.lines]);
        return {...parts[0], total, qty: sel.qty, unit: total / sel.qty, lines,
          warnings: [...new Set(parts.flatMap(part => part.warnings || []))],
          quoted: lines.filter(line => line.amount == null).map(line => line.label)};
      }
      const result = quote(catalog, id, {...single, qty: rows[0], designs: 1}, {...context, designTotal: p.engine === 'sticker' ? sel.qty : undefined});
      if (!result.ok) return result;
      return {...result, qty: sel.qty, unit: result.total / sel.qty,
        lines: [{label: designSummary(rows,'en',designUnit(id)), amount: 0}, ...result.lines]};
    } catch (error) {
      return {ok:false, errors:[error.message], warnings:[], lines:[], total:0, qty:0, quoted:[]};
    }
  }
  if (p.engine === 'sample') {
    const qty = Number(sel?.qty);
    if (!Number.isSafeInteger(qty) || qty < 1 || qty > 20) return {ok: false, errors: ['Choose between 1 and 20 sample kits.'], lines: [], total: 0, quoted: []};
    return {ok: true, errors: [], warnings: [], lines: [{label: `${qty} × Free Sample Kit`, amount: 0}], total: 0, quoted: [], unit: 0, qty, product: p.name};
  }
  try {
    const r = {bc: quoteBC, card: quoteCard, flyer: quoteFlyer, sticker: quoteSticker, sleeve: quoteSleeve}[p.engine](catalog, p, sel || {}, context);
    r.total = round2(r.lines.reduce((s, l) => s + (l.amount || 0), 0));
    r.quoted = r.lines.filter(l => l.amount == null).map(l => l.label);
    r.ok = !r.errors.length;
    r.unit = r.qty ? r.total / r.qty : 0;
    r.product = p.name;
    return r;
  } catch (e) {
    return {ok: false, errors: ['This combination is not available. Please choose another option.'], lines: [], total: 0, quoted: []};
  }
}

function tableLookup(t, qty) { const v = t?.[String(qty)]; return v == null ? null : Number(v); }

export function pvcShippingWeight(sel) {
  const gsm = {pvc038: 450, pvc076: 1000, pvc084: 1260}[sel.variant];
  const qty = Number(sel.qty);
  if (!gsm || sel.size !== 'any' || !Number.isInteger(qty) || qty < 1) return null;
  return 85.5 * 54 / 1000000 * gsm * qty + 350;
}

function quoteBC(c, p, sel) {
  const line = c.businessCards[p.line];
  const v = line.variants.find(x => x.id === sel.variant);
  const errors = [], warnings = [], lines = [];
  if (!v) return {errors: ['Choose a card thickness.'], lines, warnings};
  const qty = Number(sel.qty);
  if (!v.quantities.includes(qty)) errors.push(`${variantName(p.line, v)} is sold in quantities of ${v.quantities.join(', ')}.`);
  if (p.line === 'cotton' && !['std', 'sq'].includes(sel.size || 'std')) errors.push('Choose a supported card size.');
  const size = ['pvc', 'metal', 'cotton'].includes(p.line) ? 'any' : (sel.size || 'std');
  const cotton = globalThis.LacqueraCottonPricing;
  const cottonBase = p.line === 'cotton' ? cotton.base(v.id, qty) : null;
  const base = p.line === 'cotton' ? (cottonBase == null ? null : cottonBase * qty * cotton.markup) : tableLookup(line.base[v.id]?.[size] || line.base[v.id]?.any, qty);
  const sizeLabel = p.line === 'pvc' ? BC_SIZES.pvc : p.line === 'metal' ? (sel.metalSize || BC_SIZES.metal[0]) : BC_SIZES[sel.size || 'std'];
  lines.push({label: `${qty} × ${variantName(p.line, v)}${sel.surface ? ', ' + sel.surface : ''}, ${sizeLabel}`, amount: p.line === 'pvc' && v.id === 'pvc084' ? null : base});
  const find = f => line.finishPrices.filter(x => x.finish === f && x.variants.includes(v.id))
    .sort((a, b) => (b.size === size) - (a.size === size))[0];
  const cottonFinish = {hotFoil: 'foil', dieCut: 'diecut', laserCut: 'laser', paintedEdges: 'edge'};
  const priceOf = (f, mult = 1) => {
    if (p.line === 'cotton') {
      const unit = cotton.finish(cottonFinish[f] || f, qty);
      return unit == null ? null : unit * qty * mult * cotton.markup;
    }
    const e = find(f), t = e && tableLookup(e.totals, qty);
    return t == null ? null : round2(t * mult);
  };
  // letterpress ink colours
  if (p.line === 'cotton') {
    const front = Number(sel.ink?.front ?? 0), back = Number(sel.ink?.back ?? 0);
    if (![front, back].every(n => Number.isInteger(n) && n >= 0 && n <= 3)) errors.push('Letterpress allows up to 3 ink colours per side.');
    else if (front + back > 0) lines.push({label: `Letterpress ink: ${front} colour${front === 1 ? '' : 's'} front` + (back ? `, ${back} back` : ''), amount: front && back ? null : priceOf('spot', front + back)});
    const flood = sel.finishes?.flood;
    if (flood?.sides) {
      if (line.availability.flood?.[v.id]?.state !== 'yes') errors.push('This finish is not available on this stock.');
      else lines.push({label: `Full-bleed flood colour, ${flood.sides === 2 ? 'both sides' : 'one side'}`, amount: priceOf('flood', flood.sides)});
    }
  }
  if (sel.corners === 'rounded' && !['pvc', 'metal'].includes(p.line)) lines.push({label: 'Rounded corners', amount: priceOf('rounded')});
  for (const [f, o] of Object.entries(sel.finishes || {})) {
    if (!o || (!o.on && !o.sides) || f === 'flood') continue;
    const a = line.availability[f]?.[v.id];
    const txt = c.finishText[f] || {name: f};
    if (!a || a.state === 'no') { errors.push(`${txt.name} isn't available on ${variantName(p.line, v)}. ${reasonFor(line.availability[f]?._note, v)}`.trim()); continue; }
    const sides = o.sides === 2 ? 2 : 1;
    if (sides === 2 && (a.oneSide || p.line === 'pvc' && f === 'laserNumber')) { errors.push(`${txt.name} can only go on one side of this card.`); continue; }
    const doubles = p.line === 'pvc' && ['printNumber', 'hotFoil'].includes(f) || /×\s*2|x2/i.test(line.availability[f]?._bothSides || '');
    let mult = doubles ? sides : 1;
    let label = txt.name;
    if (p.line === 'pvc' && f === 'hotFoil') {
      const colours = o.pvcColours;
      if (!Array.isArray(colours) || !colours.length || colours.some(x => !c.businessCards.foilColours.includes(x.name) || ![1, 2].includes(x.sides)) || new Set(colours.map(x => x.name)).size !== colours.length) {
        errors.push('Choose at least one valid foil colour and its sides.'); continue;
      }
      for (const colour of colours) lines.push({label: `${label} · ${colour.name}, ${colour.sides === 2 ? 'both sides' : 'one side'}`, amount: v.id === 'pvc084' ? null : priceOf(f, colour.sides)});
      continue;
    }
    if (f === 'hotFoil') { const n = Math.max(1, +o.colours || 1); mult *= n; label += ` · ${n} colour${n > 1 ? 's' : ''}`; if (o.colourNames?.length) label += ` (${o.colourNames.join(', ')})`; }
    if (p.line === 'pvc' && ['laserNumber', 'printNumber'].includes(f)) label += sides === 2 ? ', both sides' : o.side === 'back' ? ', back' : ', front';
    else if (doubles || o.sides) label += sides === 2 ? ', both sides' : ', one side';
    const uncertainPVC = p.line === 'pvc' && (f === 'nfc' || v.id === 'pvc084' && ['laserNumber', 'printNumber'].includes(f));
    lines.push({label, amount: a.state === 'tbc' || uncertainPVC ? null : priceOf(f, mult)});
  }
  if (p.line === 'laminated' && sel.surface === 'Gloss' && sel.finishes?.flatUV?.on) errors.push('Flat UV doesn’t show on gloss film. Choose matte for UV.');
  if (sel.corners === 'rounded' && sel.finishes?.dieCut?.on) errors.push('A die-cut shape sets the whole outline, so corners stay square.');
  if (p.line === 'metal' && !Object.values(sel.finishes || {}).some(o => o && (o.on || o.sides))) warnings.push('Metal cards are decorated by engraving, etching or colour print. Choose at least one.');
  if (v.method === '拼版') warnings.push('Printed on shared sheets with other orders, which keeps the price low. Colour can vary slightly between batches.');
  const lightCotton = ['w300', 'w450'].includes(v.id) ? ['01', '02'] : ['m360', 'm530'].includes(v.id) ? ['01', '02'] : ['01'];
  if (p.line === 'cotton' && sel.finishes?.laserCut?.on && (lightCotton.includes(sel.surface) || /White|Cream|Beige|Tan/.test(sel.surface || '')) && parseInt(v.thickness) > 350) warnings.push('On light paper over 350 gsm, laser-cut edges can scorch slightly. Dark papers cut cleanly.');
  const hasFinish = lines.length > 1;
  return {lines, errors, warnings, qty, lead: leadFor(v.leadTime, hasFinish),
    ...(p.line === 'pvc' ? {shippingWeightGrams: pvcShippingWeight(sel)} : {})};
}

function leadFor(text, finishing) {
  const t = String(text || '').replace(/\s+/g, ' ');
  const m = t.match(/^([\d–-]+)(?:.*?加工艺\s*([\d–-]+))?/);
  if (!m) return t;
  return (finishing && m[2] ? m[2] : m[1]).replace('-', '–') + ' business days';
}

function tierRate(tiers, area, key) {
  for (const t of tiers) if (area <= t.max + 1e-12) return t.rate[key];
  return tiers[tiers.length - 1].rate[key];
}

function quoteCard(c, p, sel) {
  const k = c.cards, pr = preset(c, p);
  const errors = [], warnings = [], lines = [];
  const v = k.variants.find(x => x.id === sel.variant && pr.variants.allow.includes(x.id));
  const size = k.sizes.find(s => s.id === sel.size && pr.sizes.allow.includes(s.id));
  const qty = Number(sel.qty);
  if (!v || !size) return {errors: ['Choose a thickness and size.'], lines, warnings};
  if (!v.quantities.includes(qty) || !pr.quantities.allow.includes(qty)) errors.push(`${v.label} is sold in quantities of ${v.quantities.filter(q => pr.quantities.allow.includes(q)).join(', ')}.`);
  const paper = k.papers.find(x => x.id === sel.paper);
  const lam = sel.lamination;
  if (lam && !(k.laminationVariants[lam] || []).includes(v.id)) errors.push('This lamination isn’t available on this thickness.');
  const base = tableLookup(k.base[v.id]?.[size.id], qty);
  const lamName = {none: '', gloss: 'gloss', matte: 'matte', sparkle: 'sparkle', softTouch: 'soft-touch'}[lam] || '';
  lines.push({label: `${qty} × ${v.label}${paper ? ', ' + paper.name : ''}${lamName ? ', ' + lamName + ' lamination' : ''}, ${size.label}`, amount: base});
  const ff = k.finishFormula, area = size.area;
  const formula = (group) => round2(area * qty * tierRate(ff.tiers, area, group) * (ff.coef[group][String(qty)] || 0));
  if (sel.corners === 'rounded') lines.push({label: 'Rounded corners', amount: formula('uvRound'), est: true});
  const group = {hotFoil: 'foil', coldFoil: 'foil', raisedUV: 'foil', flatUV: 'uvRound', dieCut: 'dieCut'};
  for (const [f, o] of Object.entries(sel.finishes || {})) {
    if (!o || (!o.on && !o.sides)) continue;
    const a = k.availability[f]?.[v.id];
    const txt = c.finishText[f];
    if (!pr.finishes.allow.includes(f) || !a || a.state !== 'yes') { errors.push(`${txt.name} isn’t available on ${v.label}.`); continue; }
    if (!group[f]) { lines.push({label: txt.name, amount: null}); continue; }
    const sides = o.sides === 2 ? 2 : 1, doubles = /×\s*2/.test(k.availability[f]._bothSides || '');
    let mult = doubles ? sides : 1, label = txt.name;
    if (f === 'hotFoil') { const n = Math.max(1, +o.colours || 1); mult *= n; label += ` · ${n} colour${n > 1 ? 's' : ''}`; if (o.colourNames?.length) label += ` (${o.colourNames.join(', ')})`; }
    if (doubles) label += sides === 2 ? ', both sides' : ', one side';
    lines.push({label, amount: round2(formula(group[f]) * mult), est: ['flatUV', 'dieCut'].includes(f)});
  }
  if (lam === 'gloss' && sel.finishes?.flatUV?.on) errors.push('Flat UV doesn’t show on gloss film. Choose matte for UV.');
  if (sel.corners === 'rounded' && sel.finishes?.dieCut?.on) errors.push('A die-cut shape sets the whole outline, so corners stay square.');
  if (v.method === '拼版') warnings.push('Printed on shared sheets with other orders, which keeps the price low. Colour can vary slightly between batches.');
  return {lines, errors, warnings, qty, lead: leadFor(v.leadTime, lines.length > 1)};
}

function flyerArea(f, sel, pr) {
  if (sel.size === 'custom') {
    const w = +sel.custom?.w, h = +sel.custom?.h;
    return {w, h, area: (w * h) / 1e6, label: `${w} × ${h} mm (custom)`};
  }
  const s = f.sizes.find(x => x.id === sel.size && pr.sizes.allow.includes(x.id));
  return s && {w: s.w, h: s.h, area: s.area, label: s.label};
}

function quoteFlyer(c, p, sel) {
  const f = c.flyers, pr = preset(c, p);
  const errors = [], warnings = [], lines = [];
  const paper = f.papers.find(x => x.id === sel.paper && pr.papers.allow.includes(x.id));
  const fold = f.folds.find(x => x.id === sel.fold && pr.folds.allow.includes(x.id));
  const qty = Number(sel.qty);
  const sz = flyerArea(f, sel, pr);
  if (!paper || !fold || !sz) return {errors: ['Choose a paper, fold and size.'], lines, warnings};
  if (!paper.foldIds.includes(fold.id)) errors.push(`${fold.name} is only made on 157 gsm and 200 gsm coated paper.`);
  if (!paper.lamIds.includes(sel.lamination)) errors.push(paper.coated ? 'Coated paper takes one finish: matte, gloss, gloss varnish or soft-touch.' : `${paper.name} isn’t laminated or varnished.`);
  if (!pr.quantities.allow.includes(qty)) errors.push(`Choose ${pr.quantities.allow.join(', ')} pieces.`);
  if (sel.size === 'custom') {
    if (!(sz.w >= f.custom.min && sz.h >= f.custom.min && sz.w <= f.custom.max && sz.h <= f.custom.max)) errors.push(`Custom sizes run from ${f.custom.min} to ${f.custom.max} mm on each side.`);
  }
  const ti = f.tiers.findIndex(t => sz.area <= t + 1e-12);
  const lam = f.laminations.find(x => x.id === sel.lamination);
  const desc = `${qty} × ${p.engine === 'flyer' && fold.id === 'none' ? 'flyers' : 'brochures, ' + fold.name.toLowerCase()}, ${paper.name}${lam && lam.id !== 'none' ? ', ' + lam.name.toLowerCase() : ''}, ${sz.label}`;
  if (ti < 0) { lines.push({label: desc + ' (larger than 0.144 m², priced by the studio)', amount: null}); return {lines, errors, warnings, qty, lead: '3–5 business days'}; }
  const paperCost = round2(sz.area * qty * f.rates[paper.id][ti] * f.paperCoef[String(qty)]);
  lines.push({label: desc, amount: paperCost});
  if (fold.id !== 'none') lines.push({label: `Folding (${fold.name.toLowerCase()})`, amount: round2(sz.area * qty * f.rates.fold[ti] * f.foldCoef[String(qty)])});
  if (fold.id !== 'none' && paper.gsm >= 240) warnings.push('Heavier paper (240 gsm and up) is scored before folding so the fold doesn’t crack.');
  if (sel.lamination === 'softTouch' && fold.panels > 2) warnings.push('Soft-touch lamination can show light cracking along folds of brochures with more than two panels.');
  return {lines, errors, warnings, qty, lead: '3–5 business days'};
}

function quoteSticker(c, p, sel, context) {
  const s = c.stickers, pr = preset(c, p);
  const errors = [], warnings = [], lines = [];
  const mat = s.materials.find(m => m.id === sel.material && pr.materials.allow.includes(m.id));
  if (!mat) return {errors: ['Choose a material.'], lines, warnings};
  const qty = Number(sel.qty), designs = sel.designs == null ? 1 : Number(sel.designs);
  if (!pr.quantities.allow.includes(qty)) errors.push(`Choose ${pr.quantities.allow.join(', ')} per design.`);
  if (!Number.isSafeInteger(designs) || designs < 1 || designs > 50) errors.push('Choose between 1 and 50 designs.');
  if (!pr.shapes.allow.includes(sel.shape)) errors.push('Choose an available sticker shape.');
  if (sel.size === 'custom' && !pr.sizes.allow.includes('custom')) errors.push('Custom dimensions are not available for this product.');
  if (errors.length) return {errors, warnings, lines};
  let w, h, label, sheet = false;
  if (sel.size === 'custom') {
    w = +sel.custom?.w; h = sel.shape === 'circle' ? w : +sel.custom?.h; label = sel.shape === 'circle' ? `${w} mm diameter` : `${w} × ${h} mm`;
    const C = s.custom;
    if (!(Math.min(w, h) >= C.minW && Math.max(w, h) <= C.maxW && Math.min(w, h) <= C.maxH)) errors.push(`Custom stickers run from ${C.minW} × ${C.minH} mm up to ${C.maxW} × ${C.maxH} mm.`);
  } else {
    const z = s.sizes.find(x => x.id === sel.size && pr.sizes.allow.includes(x.id));
    if (!z) return {errors: ['Choose a size.'], lines, warnings};
    w = z.w; h = z.h; label = z.label; sheet = z.sheet;
    if (sel.shape === 'circle' && w !== h) errors.push('Circles need a square size.');
    if (sheet && sel.shape !== 'custom') errors.push('Sticker sheets require a custom shape.');
  }

  const area = (w * h) / 1e6, total = context.designTotal ?? qty * designs;
  if (s.coef[String(total)] == null && !context.customQuote) {
    errors.push('This total quantity needs a custom quotation. Please contact us.');
    return {errors, warnings, lines, qty: total};
  }
  const rate = s.bands[mat.band].rate;
  const shape = {square: 'square corners', rounded: 'rounded corners', circle: 'circle', custom: 'custom shape'}[sel.shape] || '';
  lines.push({label: `${context.designTotal ?? qty}${designs > 1 ? ' × ' + designs + ' designs' : ''} ${sheet ? 'sticker sheets' : 'stickers'}, ${mat.name}, ${shape}, ${label}`, amount: s.coef[String(total)] == null ? null : round2(area * total * rate * s.coef[String(total)] * 1.12)});
  if (sel.lamination && sel.lamination !== 'none') {
    if (!mat.laminate || !pr.laminations.allow.includes(sel.lamination) || !['gloss', 'matte'].includes(sel.lamination)) errors.push('Only gloss or matte lamination on coated paper is available.');
    else lines.push({label: {gloss: 'Gloss', matte: 'Matte'}[sel.lamination] + ' lamination', amount: 0});
  }
  if (mat.warning) warnings.push(mat.warning);
  warnings.push('Stickers are laser cut, so light materials can show a faint warm edge.');
  return {lines, errors, warnings, qty: total, lead: '3–4 business days'};
}

function quoteSleeve(c, p, sel) {
  const product = c.sleeves.products.find(x => x.name === p.name);
  const qty = Number(sel.qty) || 100;
  const errors = product ? [] : ['This product is not available.'];
  return {
    lines: product ? [{label: `${qty} × ${product.name} — priced at proof / 校样时报价`, amount: null}] : [],
    errors, warnings: [], qty, lead: 'To confirm with proof'
  };
}

// ---------------------------------------------------------------- helpers for pages
export function fromPrice(catalog, id) {
  const q = quote(catalog, id, defaults(catalog, id));
  return q;
}

export function minPrice(catalog, id) {
  // lowest priced valid configuration across the base table (used for "from $X")
  const p = PRODUCTS[id];
  const d = defaults(catalog, id);
  if (p.engine === 'sample') return {total: 0, qty: 1, sel: d};
  const o = options(catalog, id, d);
  if (p.engine === 'sleeve') return {total: null, qty: d.qty, sel: d};
  let best = null;
  const tryQ = s => { const q = quote(catalog, id, s); if (q.ok && !q.quoted.length && (best == null || q.total < best.total)) best = {total: q.total, qty: q.qty, sel: s}; };
  if (p.engine === 'bc') {
    for (const v of catalog.businessCards[p.line].variants) for (const qn of v.quantities.slice(0, 1)) for (const sz of (['pvc', 'metal'].includes(p.line) ? ['any'] : ['std'])) tryQ({...d, variant: v.id, qty: qn, size: sz, finishes: p.line === 'metal' ? d.finishes : {}, ink: p.line === 'cotton' ? {front: 1, back: 0} : d.ink, corners: ['pvc', 'metal'].includes(p.line) ? 'rounded' : 'square'});
  } else if (p.engine === 'card') {
    for (const v of o.variants) for (const s of o.sizes) { const vv = catalog.cards.variants.find(x => x.id === v.id); const lam = catalog.cards.products.find(x => x.name === p.preset).laminations.allow.find(l => catalog.cards.laminationVariants[l].includes(v.id)); tryQ({...d, variant: v.id, size: s.id, qty: vv.quantities[0], lamination: lam, corners: 'square', finishes: {}}); }
  } else if (p.engine === 'flyer') {
    for (const pp of o.papers) for (const s of o.sizes) tryQ({...d, paper: pp.id, size: s.id, qty: o.quantities[0], lamination: pp.lamIds.includes(d.lamination) ? d.lamination : pp.lamIds[0], fold: pp.foldIds.includes(d.fold) ? d.fold : (o.folds[0] || {}).id});
  } else if (p.engine === 'sticker') {
    for (const s of o.sizes) tryQ({...d, size: s.id, qty: o.quantities[0]});
  }
  return best;
}

export {money};
