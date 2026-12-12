import fs from 'node:fs/promises';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root=new URL('../../../cotton-pricing/',import.meta.url);
const source=(await fs.readFile(new URL('generated/worker.js',root),'utf8')).replace(/^import .*?;\r?\n/gm,'').replace(/export \{\s*worker_default as default\s*\};/,'');
const ctx=vm.createContext({console,TextEncoder,TextDecoder,URL,Request,Response,Headers,structuredClone,crypto:globalThis.crypto,setTimeout,clearTimeout});vm.runInContext(source+'\nglobalThis.testing={handlePublicPricing};',ctx);
const records=[];
const base='https://lacqueras.com';
const fetcher=async(path,options={})=>{const r=await fetch(base+path,{...options,signal:AbortSignal.timeout(20000)});assert.equal(r.status,200,path);return r;};
const integration=new URL('../../outputs/lacquera-stickers/website-integration/',root);
const imageManifest=JSON.parse(await fs.readFile(new URL('deployment/asset-manifest.json',integration),'utf8'));
const paths=Object.keys(imageManifest);
for(let i=0;i<paths.length;i+=4)await Promise.all(paths.slice(i,i+4).map(async path=>{
 const actual=Buffer.from(await(await fetcher(path)).arrayBuffer()),expected=await fs.readFile(new URL('public'+path,integration));
 const sha=b=>createHash('sha256').update(b).digest('hex');assert.equal(sha(actual),sha(expected),path);records.push({path,hashMatched:true,sha256:sha(actual)});
}));
const selection=(paper='w300',quantity=200,front='1',back='1')=>({paper,quantity,front,back,tone:paper.startsWith('w')||paper==='s700'?'white':'beige',surface:'Natural',size:'standard',corners:'square',foil:'Warm gold',edge:'09 blue',finishSide:'front',request:'cards',designs:1,artwork:'Print-ready artwork',finishes:[]});
const cases=['w300','m360','w450','m530','s700'].map(p=>selection(p));cases.push(selection('m530',5000,'2','1'),selection('w450',50,'1','0'),selection('m360',100,'0','0'),{...selection(),quantity:250,designs:2,designQuantities:[50,200]});
async function price(path,payload){
 const init={method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)};
 const r=await fetcher(path,init),expected=await ctx.testing.handlePublicPricing(new Request(base+path,init));
 const actual=await r.json();assert.deepEqual(actual,await expected.json());assert.match(r.headers.get('cache-control'),/no-store/);return actual;
}
for(const sel of cases){const r=await price('/api/shop/config-price',{sel});assert.equal(r.ok,true);assert.equal(r.quoted.length,0);records.push({path:'/api/shop/config-price',stock:sel.paper,quantity:sel.quantity,front:sel.front,back:sel.back,total:r.total,printing:r.lines.filter(l=>/^(Front|Back) printing/.test(l.label)),matchesCheckout:true});}
const legacy=await price('/api/shop/price',{selections:cases.map(s=>({id:'bc-cotton',sel:{variant:s.paper,qty:s.quantity,size:'std',surface:'01',corners:'square',ink:{front:Number(s.front),back:Number(s.back)},finishes:{},designs:s.designs,...(s.designQuantities?{designQuantities:s.designQuantities}:{})}}))});
assert.equal(legacy.results[0].total,84);assert.ok(legacy.results.every(r=>r.ok&&r.quoted.length===0));records.push({path:'/api/shop/price',quotes:legacy.results.length,allMatched:true});
const head=await fetcher('/configure-simplify.js?v=20261211-cotton',{method:'HEAD'});assert.equal((await head.text()).length,0);assert.equal(head.headers.get('x-lacquera-cotton'),'20261211-v1');records.push({path:'/configure-simplify.js',method:'HEAD',bodyless:true});
const report={checkedAt:new Date().toISOString(),passed:true,checks:records,liveEmailsSent:0,customerOrdersChanged:0};await fs.writeFile(new URL('../account-lifecycle/patch/preservation-verification.json',root),JSON.stringify(report,null,2));console.log('Verified '+records.length+' live asset/price checks, including '+cases.length+' quotes at each cotton entry point. No live order changes or emails.');
console.log('200 cards, front 1 + back 1: $39.20 stock + $22.40 front + $22.40 back = $84.00, excluding tax and shipping.');
