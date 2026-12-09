import fs from 'node:fs';
import {PRODUCTS, defaults, options} from '../server/private-pricing/pricing.mjs';

const catalog = JSON.parse(fs.readFileSync(new URL('../server/private-pricing/catalog.json', import.meta.url), 'utf8'));
const retained = new Set(['/stickers-and-labels/paper/', '/stickers-and-labels/fine-paper/',
  '/stickers-and-labels/clear-waterproof/', '/stickers-and-labels/candle-wine-labels/']);
const products = structuredClone(PRODUCTS);
for (const product of Object.values(products)) {
  if (product.engine === 'sticker' && !retained.has(product.path)) product.path = '/stickers-and-labels/';
}
function publicOption(value) {
  if (Array.isArray(value)) return value.map(publicOption);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value)
    .filter(([key, entry]) => !['note', 'reason', 'warning', 'priceNote', 'source', 'sourceFile', 'sourcePath', 'factory', 'markup'].includes(key)
      && !(key === 'description' && typeof entry === 'string' && entry.startsWith('A pearlescent paper with a soft shimmer')))
    .map(([key, entry]) => [key, publicOption(entry)]));
  if (typeof value === 'string' && /[\u3400-\u9fff]|price-books|\.xlsx|Metal details come from|We are confirming whether/.test(value)) return '';
  return value;
}
const data = {currency: 'USD', businessCards: {foilColours: catalog.businessCards.foilColours}, defaults: {}, optionSets: {}};
const key = s => JSON.stringify([s.variant ?? null, s.paper ?? null, s.material ?? null, s.shape ?? null]);
for (const id of Object.keys(products)) {
  const base = defaults(catalog, id), queue = [base], seen = new Set();
  data.defaults[id] = base;
  const sets = data.optionSets[id] = {};
  while (queue.length) {
    const selection = queue.shift(), k = key(selection);
    if (seen.has(k)) continue;
    seen.add(k);
    const available = options(catalog, id, selection);
    sets[k] = publicOption(available);
    for (const [field, property] of Object.entries({variants: 'variant', papers: 'paper', materials: 'material', shapes: 'shape'})) {
      for (const choice of available[field] || []) queue.push({...selection, [property]: typeof choice === 'string' ? choice : choice.id});
    }
    if (seen.size > 5000) throw Error('Unexpected option expansion for ' + id);
  }
}
fs.writeFileSync(new URL('../public/shop/catalog.json', import.meta.url), JSON.stringify(data));
const modulePath = new URL('../public/shop/pricing.mjs', import.meta.url);
const module = fs.readFileSync(modulePath, 'utf8');
fs.writeFileSync(modulePath, module.replace(/^export const PRODUCTS = .*;$/m, 'export const PRODUCTS = ' + JSON.stringify(products) + ';'));
console.log('Published option metadata for ' + Object.keys(products).length + ' retained products; no pricing tables.');
