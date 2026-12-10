import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {readFile,readdir,writeFile,mkdir} from 'node:fs/promises';
import path from 'node:path';
import {build} from 'esbuild';
import {PRODUCTS,defaults,quote,options} from '../server/private-pricing/pricing.mjs';
import {productQuoteSelection} from '../server/private-pricing/product-quotes.mjs';
import {designSelection,designQuantities} from '../public/shop/design-quantities.mjs';
import {nodeTestBundle} from './node-test-bundle.mjs';

const catalog=JSON.parse(await readFile('server/private-pricing/catalog.json','utf8'));
const baseline=['747e017af68f853e6c24b0fa9da1786a96c21574','6d2335e3b43a89a2671fd5537b82891e268fbc52']
  .find(sha=>spawnSync('git',['cat-file','-e',sha+'^{commit}'],{stdio:'ignore'}).status===0);
assert.ok(baseline,'Fetch the production baseline 747e017af68f853e6c24b0fa9da1786a96c21574 before comparing original prices.');
async function oldModule(file){
  const contents=execFileSync('git',['show',baseline+':'+file],{encoding:'utf8'});
  const bundled=await build({stdin:{contents,resolveDir:path.dirname(path.resolve(file)),loader:file.endsWith('.ts')?'ts':'js'},bundle:true,format:'esm',platform:'node',write:false});
  return import('data:text/javascript;base64,'+Buffer.from(bundled.outputFiles[0].contents).toString('base64'));
}
const old=await oldModule('server/private-pricing/pricing.mjs');
const configBundle=await nodeTestBundle('server/config-price.ts'),shopBundle=await nodeTestBundle('server/shop.ts');
const {priceConfig}=await import('data:text/javascript;base64,'+Buffer.from(configBundle.outputFiles[0].contents).toString('base64'));
const {paperMass}=await import('data:text/javascript;base64,'+Buffer.from(shopBundle.outputFiles[0].contents).toString('base64'));
const unchanged=[],known=[],independent=[];
for(const [id,product] of Object.entries(PRODUCTS)){
  const sel=defaults(catalog,id),current=quote(catalog,id,sel),prior=old.quote(catalog,id,old.defaults(catalog,id));
  assert.deepEqual(current,prior,id+' default pricing changed');unchanged.push(id);
  if(product.engine==='sample'){
    assert.equal(quote(catalog,id,designSelection(sel,[1,1])).ok,false);continue;
  }
  const single=quote(catalog,id,designSelection(sel,[sel.qty]));
  assert.equal(single.ok,current.ok,id);assert.equal(single.total,current.total,id);
  const tiers=options(catalog,id,sel).quantities,rows=[tiers[0],tiers[1]||tiers[0]],split=designSelection(sel,rows);
  const custom=productQuoteSelection(catalog,id,split);
  assert.equal(custom.qty,rows[0]+rows[1],id+' manual quote quantity');
  if(product.engine==='sticker'){
    const equal=quote(catalog,id,designSelection(sel,[sel.qty,sel.qty])),legacy=quote(catalog,id,{...sel,designs:2});
    assert.equal(equal.ok,legacy.ok,id);assert.equal(equal.total,legacy.total,id);
    const unequal=quote(catalog,id,designSelection(sel,[1000,2000]));
    assert.equal(unequal.ok,true,id+JSON.stringify(unequal.errors));assert.equal(unequal.qty,3000,id);
    assert.ok(unequal.lines[0].label.includes('Design 2: 2000'));
    assert.equal(quote(catalog,id,designSelection(sel,[100,200])).ok,false,id+' invented a new aggregate coefficient');
    known.push(id);
  }else{
    for (const quantities of [[sel.qty,sel.qty],[sel.qty,sel.qty,sel.qty],rows]) {
      const combined=quote(catalog,id,designSelection(sel,quantities));
      const parts=quantities.map(qty=>old.quote(catalog,id,{...sel,qty,designs:1}));
      assert.equal(combined.ok,parts.every(part=>part.ok),id);
      assert.equal(combined.total,Math.round(parts.reduce((sum,part)=>sum+part.total,0)*100)/100,id+' must sum independent original row prices');
      assert.equal(combined.qty,quantities.reduce((sum,qty)=>sum+qty,0),id);
      assert.deepEqual(combined.quoted,parts.flatMap(part=>part.quoted),id+' priced-at-proof behavior changed');
    }
    independent.push(id);
  }
  for(const forged of [
    {...split,qty:split.qty+1},{...split,designs:1},{...split,designQuantities:[]},
    {...split,designQuantities:[0,split.qty]},{...split,designQuantities:[-1,split.qty+1]},
    {...split,designQuantities:[1.5,split.qty-1.5]},
    designSelection(sel,[1]),designSelection(sel,Array(51).fill(tiers[0])),
  ])assert.equal(quote(catalog,id,forged).ok,false,id+' accepted invalid split');
}
const oldConfig=await oldModule('server/config-price.ts');
const selection={paper:'c320',surface:'Matte',tone:'white',size:'standard',width:'90',height:'54',corners:'square',front:'full',back:'full',foil:'Warm gold',edge:'Black',finishSide:'front',request:'cards',designs:'1',artwork:'Print-ready artwork',quantity:'100',finishes:[]};
const paper=globalThis.LacqueraCatalog.papers.find(paper=>paper.id==='c320');
selection.surface=paper.surfaces[0];selection.tone=paper.tones[0].id;
assert.deepEqual(priceConfig(selection),oldConfig.priceConfig(selection));
const quantities=[100,200],configured=designSelection(selection,quantities,'quantity');
const parts=quantities.map(quantity=>priceConfig({...selection,quantity,designs:1}));
assert.ok(parts.every(part=>part.ok),JSON.stringify(parts));
const combined=priceConfig(configured);assert.equal(combined.ok,true,JSON.stringify(combined));
assert.equal(combined.total,Math.round(parts.reduce((sum,part)=>sum+part.total,0)*100)/100);assert.equal(combined.qty,300);
assert.equal(paperMass({id:'card-config',sel:configured}),paperMass({id:'card-config',sel:{...selection,quantity:300,designs:1}}));
assert.equal(priceConfig({...configured,quantity:301}).ok,false);
assert.equal(priceConfig(designSelection(selection,[1,200],'quantity')).ok,false);
assert.throws(()=>designQuantities({...configured,designQuantities:'bad'},'quantity'));

const pages=[],configurationEntries=[];
async function inventory(directory){
 for(const entry of await readdir(directory,{withFileTypes:true})){
  const file=path.join(directory,entry.name);if(entry.isDirectory())await inventory(file);
  else if(entry.name.endsWith('.html')){
   const html=await readFile(file,'utf8');
   if(/\bid=["']config-form["']/.test(html))configurationEntries.push(file.replace(/^public[\\/]/,'').replaceAll('\\','/'));
   for(const tag of html.matchAll(/<[^>]*\bid=["']lqx-config["'][^>]*>/g)){
    const id=tag[0].match(/\bdata-product=["']([^"']+)/)?.[1];if(!id&&file===path.join('public','admin','quote-configure.html'))continue;assert.ok(PRODUCTS[id],file);
    pages.push({path:file.replace(/^public[\\/]/,'').replaceAll('\\','/'),id,engine:PRODUCTS[id].engine});
   }
  }
 }
}
await inventory('public');
const report={baseline,unchangedDefaultProducts:unchanged,sharedShopEntries:pages,configurationEntries,knownPricing:{aggregateSticker:known,independentProducts:independent,perDesignConfigurator:'/configure/'},
 authorizedRule:'New non-sticker shop designs are priced independently at each original single-design quantity tier, then summed. Equal quantities scale by design count. Existing proof-priced products remain proof-priced; no new discounts or automatic prices invented.',
 model:'Optional designQuantities:number[]; qty (or configure quantity) is the sum, designs is the row count. Missing arrays retain legacy qty-per-design semantics. Each row uses existing allowed tiers; no new minima or discounts.'};
const out=process.env.DESIGN_REPORT;if(out){await mkdir(path.dirname(out),{recursive:true});await writeFile(out,JSON.stringify(report,null,2));}
console.log(JSON.stringify({unchangedDefaults:unchanged.length,shopEntries:pages.length,knownStickerProducts:known.length,independentProducts:independent.length,configTotal:combined.total,report:out},null,2));
