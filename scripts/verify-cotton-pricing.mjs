import assert from 'node:assert/strict';
import {defaults, quote} from '../public/shop/pricing.mjs';
import catalog from '../public/shop/catalog.json' with {type:'json'};

globalThis.window = globalThis;
await import('../public/catalog.js');
await import('../public/retail-prices.js');
await import('../public/pricing.js');

const shopDefault = defaults(catalog, 'bc-cotton');
const configDefault = {
  paper:'montericca360', size:'standard', tone:'cream', surface:'Natural',
  quantity:50, designs:1, corners:'square', front:'1', back:'0',
  finishSide:'front', foil:'Warm gold', edge:'Black', request:'cards',
  artwork:'Print-ready artwork', finishes:[],
};
const config = s => globalThis.LacqueraPricing.calculate({...configDefault, ...s});
const shop = s => quote(catalog, 'bc-cotton', {...shopDefault, ...s});
const stocks = [
  ['wilde300', 'w300', 0.5542], ['montericca360', 'm360', 0.5542],
  ['wilde450', 'w450', 0.5542], ['montericca530', 'm530', 0.6333333333],
  ['sumi700', 's700', 0.6333333333],
];
for (const [paper, variant, unit] of stocks) {
  const expected = Math.round((unit + 0.3166666667) * 50 * 1.12 * 100) / 100;
  const a = config({paper}), b = shop({variant, qty:50});
  assert.equal(a.complete, true, paper);
  assert.equal(b.ok, true, variant);
  assert.equal(a.subtotal, expected, paper);
  assert.equal(b.total, expected, variant);
}
for (const qty of [50,100,200,500,1000,2000,5000]) {
  const a=config({quantity:qty, size:'square'}), b=shop({qty, size:'sq'});
  assert.equal(a.complete, true, `config ${qty}`);
  assert.equal(a.subtotal, b.total, `size/tier ${qty}`);
}
assert.equal(config({quantity:3000}).complete, false);
assert.equal(shop({qty:3000}).ok, false);
assert.equal(config({size:'custom'}).complete, false);
assert.equal(shop({size:'custom'}).ok, false);
assert.equal(config({front:'1',back:'1'}).complete, false);
assert.equal(shop({ink:{front:1,back:1}}).quoted.length, 1);
assert.equal(config({front:'0',back:'0'}).subtotal, 31.04);
assert.equal(config({quantity:50, designs:2}).subtotal, 97.54);
assert.equal(config({quantity:50, finishes:['foil']}).subtotal,
  shop({qty:50, finishes:{hotFoil:{on:true,sides:1,colours:1}}}).total);
assert.equal(config({paper:'wilde300',finishSide:'both',finishes:['emboss']}).complete, false);

const stickers=defaults(catalog,'paper-stickers');
const inch=quote(catalog,'paper-stickers',{...stickers,qty:50,size:'custom',custom:{w:25.4,h:25.4}});
assert.equal(inch.total,4.34);
assert.equal(quote(catalog,'paper-stickers',{...stickers,lamination:'gloss'}).total, quote(catalog,'paper-stickers',stickers).total);
assert.equal(quote(catalog,'paper-stickers',{...stickers,lamination:'sparkle'}).ok,false);
assert.equal(quote(catalog,'paper-stickers',{...stickers,shape:'invalid'}).ok,false);
console.log('Cotton and sticker workbook pricing checks passed');
