import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import cp from 'node:child_process';
import {nodeTestBundle} from './node-test-bundle.mjs';
import * as privatePricing from '../server/private-pricing/pricing.mjs';
import * as publicPricing from '../public/shop/pricing.mjs';
import {productQuoteSelection} from '../server/private-pricing/product-quotes.mjs';

const report=JSON.parse(fs.readFileSync(process.env.CLEANUP_REPORT,'utf8'));
const read=p=>fs.readFileSync(p,'utf8');
const catalog=JSON.parse(read('server/private-pricing/catalog.json'));
const ui=JSON.parse(read('public/shop/catalog.json'));
async function bundle(p) {
 const result=await nodeTestBundle(p);
 return import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'));
}
const [{default:worker},{handlePublicPricing},{pricedProductQuote}]=await Promise.all([
 bundle('server/worker.ts'),bundle('server/public-pricing.ts'),bundle('server/product-quote.ts')
]);
const env={ASSETS:{fetch:async()=>new Response('<h1>Homepage</h1>',{headers:{'Content-Type':'text/html'}})}};
const urls=[...report.removedAssets,...report.removedPages,...report.removedPublicMetadata].map(p=>'/'+p.replace(/^public\//,'').replace(/index\.html$/,''));
for(const url of urls) {
 const response=await worker.fetch(new Request('https://test.invalid'+url),env,{});
 assert.equal(response.status,404,url);
 assert.equal(await response.text(),'Not found.');
}
for(const url of ['/library/thumbs/%66orest-gold-edge.jpg','/en-gb/stickers-and-labels/coffee-bag-labels','/sticker-artwork/missing.webp?cache=1']) {
 assert.equal((await worker.fetch(new Request('https://test.invalid'+url),env,{})).status,404,url);
}
for(const url of ['/','/library/quiet-relief.jpg','/images/selected-work/white-textured-card.jpg','/stickers-and-labels/paper/']) {
 assert.equal((await worker.fetch(new Request('https://test.invalid'+url),env,{})).status,200,url);
}
const originalBlob=JSON.parse(cp.execFileSync('gh',['api','repos/Lacquera-Satin/lacquera-commerce/contents/public/shop/catalog.json?ref=f2f58ca3d53d7a9e41d1d3cf853ecaab132592bc'],{encoding:'utf8',maxBuffer:8*1024*1024}));
const original=JSON.parse(Buffer.from(originalBlob.content,'base64').toString());
let moneyCases=0,products=0;
for(const id of Object.keys(privatePricing.PRODUCTS)) {
 const s=privatePricing.defaults(catalog,id),o=privatePricing.options(catalog,id,s);
 assert.deepEqual(publicPricing.defaults(ui,id),s,id+' defaults');
 assert.deepEqual(publicPricing.options(ui,id,s).quantities,o.quantities,id+' quantities');
 if(id!=='sample-kit') {
  assert.doesNotThrow(()=>productQuoteSelection(catalog,id,s),id+' default validation');
  assert.equal(pricedProductQuote({id,sel:s,cents:8437,threadId:'test',created:1,expires:2}).total,84.37,id+' manual amount');
  products++;
 }
 for(const qty of o.quantities||[s.qty]) {
  const sel={...s,qty};
  const before=privatePricing.quote(original,id,sel),after=privatePricing.quote(catalog,id,sel);
  assert.equal(after.total,before.total,id+' @ '+qty);
  assert.equal(after.ok,before.ok,id+' specification '+qty);
  moneyCases++;
 }
}
assert.equal(products,38);
for(const [id,selection] of [
 ['bc-cotton',{...privatePricing.defaults(catalog,'bc-cotton'),surface:'Cream White'}],
 ['bc-laminated',{...privatePricing.defaults(catalog,'bc-laminated'),finishes:{hotFoil:{on:true,sides:1,colours:1,colourNames:['Bright Gold']}}}],
]) {
 assert.doesNotThrow(()=>productQuoteSelection(catalog,id,selection),id+' legacy paid selection');
 assert.equal(pricedProductQuote({id,sel:selection,cents:8437,threadId:'test',created:1,expires:2}).total,84.37,id+' legacy manual amount');
}
let configCases=0;
for(const id of ['w300','m360','w450','m530','s700']) {
 const stock=globalThis.LacqueraCatalog.papers.find(p=>p.id===id);
 const sel={paper:id,surface:stock.surfaces[0],tone:stock.tones[0].id,size:'standard',corners:'square',
  front:'1',back:'0',foil:'Warm gold',edge:'09 blue',finishSide:'front',request:'cards',designs:'2',
  artwork:'Print-ready artwork',quantity:'100',finishes:[]};
 assert.equal(pricedProductQuote({id:'card-config',sel,cents:8437,threadId:'test',created:1,expires:2}).total,84.37);
 for(const back of ['0','1']) {
  const selection={...sel,back};
  const expected=globalThis.LacqueraPricing.calculate(selection);
  const response=await handlePublicPricing(new Request('https://test.invalid/api/shop/config-price',{method:'POST',body:JSON.stringify({sel:selection})}));
  const result=await response.json();
  assert.equal(result.total,expected.subtotal,id+' known subtotal');
  assert.equal(result.qty,200,id+' total card quantity');
  configCases++;
 }
}
const nativeFetch=globalThis.fetch;
globalThis.fetch=(url,init)=>handlePublicPricing(new Request('https://test.invalid'+url,init));
try {
 for(const id of Object.keys(publicPricing.PRODUCTS)) {
  const s=publicPricing.defaults(ui,id);
  await publicPricing.prepare(ui,id,s);
  assert.equal(publicPricing.quote(ui,id,s).total,privatePricing.quote(catalog,id,s).total,id+' public transport');
 }
} finally {globalThis.fetch=nativeFetch;}
const publicFiles=[];
const walk=p=>{for(const entry of fs.readdirSync(p,{withFileTypes:true})){const f=path.join(p,entry.name);if(entry.isDirectory()){if(f!=='public\\admin')walk(f);}else if(/\.(html|json|js|mjs|txt|xml|css|md)$/.test(f))publicFiles.push(f);}};
walk('public');
const badAssets=/\/sticker-artwork\/|\/library\/(?:thumbs\/)?(?:forest-gold-edge|navy-silver-line|oval-type-study|pink-oval|silver-on-charcoal|warm-metallic-stack|white-on-white)(?:[./-]|$)|bc-laminated-example-0[1-4]|\/brands\/(?:aia|aws|bosch|bucherer|chowbus|fendi|wd-40|yamaha)(?:[./-]|$)/;
const badRoutes=new RegExp('/(?:[a-z]{2}(?:-[a-z]{2})?/)?stickers-and-labels/(?:'+report.slugs.join('|')+')(?:/|["?#])');
const badMetadata=/Wilde|Montericca|Sumi|Black Gold|Muted Purple Gold|Laser Silver|Generated from data\/price-books|Metal details come from our current store|We are confirming whether this price includes the NFC chip|母规则|拼版|覆膜|个工作日/;
const normalizeProse=text=>text.replace(/[\u2018\u2019]/g,"'").replace(/[\u201c\u201d]/g,'"');
for(const p of publicFiles){
 const text=read(p);assert.ok(!badAssets.test(text),p+' removed asset reference');
 assert.ok(!badRoutes.test(text),p+' retired route reference');
 assert.ok(!badMetadata.test(text),p+' internal metadata or disputed names');
 assert.ok(!/<h[234]\b[^>]*>(?:By shape|Product labels|Premium papers)<\/h[234]>/.test(text),p+' copied sticker grouping');
 const decoded=text.replace(/&#(?:x([0-9a-f]+)|(\d+));/gi,(_,hex,dec)=>String.fromCodePoint(parseInt(hex||dec,hex?16:10)))
  .replace(/&(?:amp|quot|apos|nbsp|lsquo|rsquo|ldquo|rdquo);/g,e=>({'&amp;':'&','&quot;':'"','&apos;':"'",'&nbsp;':' ','&lsquo;':"'",'&rsquo;':"'",'&ldquo;':'"','&rdquo;':'"'})[e]);
 for(const prose of report.exactProse)assert.ok(!normalizeProse(decoded).includes(normalizeProse(prose)),p+' copied prose');
 assert.ok(!decoded.includes('A pearlescent paper with a soft shimmer'),p+' copied option description');
}
const result={asset404s:report.removedAssets.length,page404s:report.removedPages.length,metadataFile404s:report.removedPublicMetadata.length,defaultPaidProducts:products,unchangedMonetaryCases:moneyCases,configuratorCases:configCases,legacyPaidSelections:2,publicFilesScanned:publicFiles.length,manualAmount:84.37,verification:'Worker routing tested with a deliberately returning-homepage ASSETS fallback; production deployment intentionally not performed.'};
fs.writeFileSync(process.env.CLEANUP_TEST_REPORT,JSON.stringify(result,null,2));
console.log(JSON.stringify(result));
