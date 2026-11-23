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
const help='Business card design assistance — $49.99';
// Charging by card count or multiplying the service by print designs breaks these assertions.
test('design help adds exactly USD49.99 once',()=>{
 const ready=calculate(base),assisted=calculate({...base,artwork:help});assert.equal(Math.round((assisted.subtotal-ready.subtotal)*100),4999);assert.equal(assisted.lines.filter(x=>x.label.includes('Design assistance')).length,1);
});
test('design service stays49.99 when print design count changes',()=>{
 const ready=calculate({...base,designs:'3'}),assisted=calculate({...base,designs:'3',artwork:help});assert.equal(Math.round((assisted.subtotal-ready.subtotal)*100),4999);assert.ok(assisted.pending.some(x=>x.includes('Additional layouts')));
});
test('sample requests never include a design assistance fee',()=>{
 const result=calculate({...base,request:'samples',artwork:help});assert.equal(result.lines.length,0);assert.ok(result.pending.some(x=>/shipping/i.test(x)));
});
