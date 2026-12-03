import {quote} from '../public/shop/pricing.mjs';

const coefficients = {'50': 12, '100': 7, '200': 4.5, '500': 4, '1000': 3.8, '2000': 3.6, '3000': 3.4, '4000': 3.2, '5000': 3};
const quantities = Object.keys(coefficients).map(Number);
const catalog = {stickers: {
  coef: coefficients,
  bands: {paper: {rate: 10}},
  materials: [{id: 'paper', name: 'Paper', band: 'paper', laminate: true}],
  sizes: [{id: 'square', label: '2 in', w: 50.8, h: 50.8}],
  custom: {minW: 18, minH: 18, maxW: 430, maxH: 301},
  products: [{name: 'Paper Stickers', materials: {allow: ['paper']}, shapes: {allow: ['circle', 'square']}, laminations: {allow: ['none', 'gloss', 'matte', 'sparkle']}, sizes: {allow: ['square', 'custom']}, quantities: {allow: quantities}}],
}};
const selection = {material: 'paper', shape: 'circle', size: 'square', qty: 100, designs: 1, lamination: 'none'};
const check = (condition, message) => { if (!condition) throw new Error(message); };
for (const qty of quantities) {
  const result = quote(catalog, 'paper-stickers', {...selection, qty});
  const expected = Math.round(50.8 * 50.8 / 1e6 * qty * 10 * coefficients[qty] * 1.12 * 100) / 100;
  check(result.ok && result.total === expected, `Tier ${qty}: ${result.total} != ${expected}`);
}
const multiple = quote(catalog, 'paper-stickers', {...selection, qty: 50, designs: 4});
check(multiple.ok && multiple.total === 26.01, 'Four designs must use the 200-piece tier.');
for (const [qty, designs] of [[200, 2], [2000, 3], [50, 0], [50, 51], [50, 1.5]]) {
  const result = quote(catalog, 'paper-stickers', {...selection, qty, designs});
  check(!result.ok && result.lines.length === 0, `Unexpected quote for ${qty} × ${designs}.`);
}
const laminated = quote(catalog, 'paper-stickers', {...selection, lamination: 'gloss'});
check(laminated.ok && laminated.total === 20.23 && laminated.quoted.length === 0, 'Gloss lamination must be free on coated paper.');
check(!quote(catalog, 'paper-stickers', {...selection, lamination: 'sparkle'}).ok, 'Sparkle lamination must not be sold.');
const outOfBounds = quote(catalog, 'paper-stickers', {...selection, shape: 'square', size: 'custom', custom: {w: 431, h: 301}});
check(!outOfBounds.ok, 'Out-of-range dimensions must not be orderable.');
const minimum = quote(catalog, 'paper-stickers', {...selection, shape: 'square', size: 'custom', custom: {w: 18, h: 18}, qty: 50});
check(minimum.ok && minimum.total === 2.18, 'Minimum dimensions must use the marked-up workbook price.');
