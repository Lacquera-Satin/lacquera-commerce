import {PRODUCTS, options, quote, canonicalSelection} from './pricing.mjs';
import {designQuantities} from '../../public/shop/design-quantities.mjs';

export const quoteProducts = {
  ...PRODUCTS,
  'card-config': {name: 'Custom Business Cards / Cotton Configurator', engine: 'config', path: '/configure/'},
};

export function productQuoteSelection(catalog, id, sel) {
  const product = PRODUCTS[id];
  if (!product || product.engine === 'sample') throw Error('Free sample kits use the existing sample request flow, not a paid quote.');
  if (!sel || typeof sel !== 'object' || Array.isArray(sel) || JSON.stringify(sel).length > 5000) throw Error('Choose a valid product configuration.');
  sel = canonicalSelection(id, sel);
  const o = options(catalog, id, sel);
  const includes = (values, value) => values?.includes(value);
  const has = (values, value) => values?.some(item => item.id === value);
  const rows = designQuantities(sel);
  let valid = rows ? rows.every(quantity => includes(o.quantities, quantity)) : includes(o.quantities, sel.qty);
  if (product.engine === 'bc') {
    valid &&= has(o.variants, sel.variant) && includes(o.surfaces, sel.surface) && includes(o.corners, sel.corners) &&
      o.sizes.some(size => size.id === sel.size && (!size.metal || size.metal === sel.metalSize));
  } else if (product.engine === 'card') {
    valid &&= has(o.variants, sel.variant) && has(o.sizes, sel.size) && includes(o.corners, sel.corners) &&
      includes(o.laminations, sel.lamination) && (o.papers.length ? has(o.papers, sel.paper) : sel.paper === null);
  } else if (product.engine === 'flyer') {
    valid &&= has(o.papers, sel.paper) && has(o.folds, sel.fold) && has(o.laminations, sel.lamination) &&
      (has(o.sizes, sel.size) || o.custom && sel.size === 'custom');
  } else if (product.engine === 'sticker') {
    valid &&= has(o.materials, sel.material) && includes(o.shapes, sel.shape) && includes(o.laminations, sel.lamination) &&
      includes(o.delivery, sel.delivery) && (has(o.sizes, sel.size) || o.custom && sel.size === 'custom');
  } else if (product.engine === 'sleeve') {
    valid &&= includes(o.variants, sel.option);
  }
  if (['bc', 'card'].includes(product.engine)) {
    if (!sel.finishes || typeof sel.finishes !== 'object' || Array.isArray(sel.finishes)) valid = false;
    for (const [id, finish] of Object.entries(sel.finishes || {})) {
      if (id === 'flood' && product.line === 'cotton') {
        valid &&= o.flood && [1, 2].includes(finish?.sides);
        continue;
      }
      const available = o.finishes.find(item => item.id === id);
      valid &&= !!available && available.state === 'yes' && !!finish && typeof finish === 'object' &&
        finish.on === true && [undefined, 1, 2].includes(finish.sides) &&
        (!available.oneSide || finish.sides !== 2);
      if (id === 'hotFoil' && product.line !== 'pvc') {
        valid &&= [1, 2, 3].includes(finish?.colours) &&
          (!finish.colourNames || Array.isArray(finish.colourNames) && finish.colourNames.length <= finish.colours &&
            finish.colourNames.every(colour => o.foilColours.includes(colour)));
      }
    }
  }
  if (!valid) throw Error('Choose a valid product configuration and quantity.');
  const result = quote(catalog, id, sel, {customQuote: true});
  if (!result.ok) throw Error(result.errors[0] || 'This configuration is not available.');
  const lines = result.lines.map(line=>({...line,label:line.label.replace(' (larger than 0.144 m², priced by the studio)','')}));
  if (product.engine === 'sleeve') lines.splice(0,lines.length,{label: `${sel.qty} × ${product.name} · ${sel.option}`,amount:null});
  return {...result, lines};
}
