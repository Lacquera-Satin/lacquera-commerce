import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
const context=vm.createContext({window:{},Intl});
vm.runInContext(await readFile(new URL('../public/retail-prices.js',import.meta.url),'utf8'),context);
vm.runInContext(await readFile(new URL('../public/catalog.js',import.meta.url),'utf8'),context);
vm.runInContext(await readFile(new URL('../public/pricing.js',import.meta.url),'utf8'),context);
const calculate=context.window.LacqueraPricing.calculate;
const paper=Object.entries(context.window.LacqueraPrices.variants).find(([,v])=>v.confirmed&&v.family==='laminated');
const format=Object.keys(paper[1].tables)[0],quantity=Object.keys(paper[1].tables[format])[0];
const base={paper:paper[0],size:format,quantity,designs:'1',request:'cards',finishes:[],corners:'square',surface:'matte',finishSide:'front',artwork:'Print-ready artwork'};
const help='Designed online (free)';
test('online design adds no fee to the print price',()=>{
 const ready=calculate(base),assisted=calculate({...base,artwork:help});assert.equal(assisted.subtotal,ready.subtotal);assert.equal(assisted.complete,ready.complete);assert.deepEqual(assisted.pending,ready.pending);
});
test('online design stays free when print design count changes',()=>{
 const ready=calculate({...base,designs:'3'}),assisted=calculate({...base,designs:'3',artwork:help});assert.equal(assisted.subtotal,ready.subtotal);assert.deepEqual(assisted.pending,ready.pending);
});
test('studio design work still requires a quotation',()=>{
 const result=calculate({...base,request:'design',artwork:help});assert.equal(result.complete,false);assert.ok(result.pending.some(x=>x.includes('price and scope pending confirmation')));
});
test('legacy design assistance does not silently charge an unconfirmed fee',()=>{
 const ready=calculate(base),result=calculate({...base,artwork:'Business card design assistance — $49.99'});assert.equal(result.subtotal,ready.subtotal);assert.equal(result.complete,false);assert.ok(result.pending.some(x=>x.includes('additional design scope')));
});
test('sample requests never include a design assistance fee',()=>{
 const result=calculate({...base,request:'samples',artwork:help});assert.equal(result.lines.length,0);assert.ok(result.pending.some(x=>/shipping/i.test(x)));
});
