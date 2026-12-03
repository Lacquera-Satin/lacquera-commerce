// Run only against the isolated configurator test worker.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {chromium} from 'playwright';
import {defaults} from '../public/shop/pricing.mjs';
import catalog from '../public/shop/catalog.json' with {type:'json'};

const base=process.env.CONFIG_TEST_URL || 'http://127.0.0.1:19246';
const post=(path,data,headers={})=>fetch(base+path,{method:'POST',headers:{Origin:base,'Content-Type':'application/json','x-test-ip':randomUUID(),...headers},body:JSON.stringify(data)});
const calc=async (grams,country='US')=>(await (await post('/test/site-freight',{grams,country})).json()).quote;
for(const [grams,weight,cny] of [
  [0.01,50,33.1],[99,100,41.1],[200,200,59.6],[340,350,85.05],
  [400,400,93.2],[449,450,111.8],[450,450,111.8],[700,700,152.1],
  [1000,1000,201],[2000,2000,364],[3000,3000,527],
]){
  assert.deepEqual(await calc(grams),{weight,cny});
}
assert.deepEqual(await calc(450,'CA'),{weight:450,cny:117.39});
for(const [grams,cny] of [[100,41.2],[200,57.2],[450,101.35],[700,152.8],[3000,527]]){
  const response=await post('/test/site-freight',{grams,country:'US',inclusiveUpperBounds:true});
  assert.deepEqual((await response.json()).quote,{weight:grams,cny},'Published non-cotton bands remain unchanged.');
}
for(const [grams,country] of [[0,'US'],[-1,'US'],[3000.01,'US'],[100,'OTHER'],[100,'ZZ'],[100,'']])
  assert.equal(await calc(grams,country),null);

const browser=await chromium.launch({channel:'chromium'});
try{
  const page=await browser.newPage();
  await page.goto(base+'/configure/?material=cotton',{waitUntil:'networkidle'});
  const sel=await page.evaluate(()=>window.LacqueraPricing.snapshot(document.querySelector('#config-form')));
  const item={id:'card-config',sel}, items=[item];
  const freight=(lines=items,country='US',postcode='10001')=>post('/api/shop/freight',{items:lines,country,postcode});
  const response=await freight();
  assert.equal(response.status,200,await response.clone().text());
  const estimate=(await response.json()).quote;
  const paper=await page.evaluate(id=>window.LacqueraCatalog.papers.find(p=>p.id===id),sel.paper);
  const grams=300+88.9*50.8*paper.weight*Number(sel.quantity)*Number(sel.designs)/1e6;
  const expected=await calc(grams);
  assert.equal(estimate.source,'site');
  assert.equal(estimate.weight,expected.weight);
  assert.equal(estimate.usd,Math.ceil(expected.cny/7*100)/100);
  const ca=(await (await freight(items,'CA')).json()).quote;
  assert.equal(ca.usd,Math.ceil((await calc(grams,'CA')).cny/7*100)/100);
  assert.equal((await freight(items,'ZZ')).status,422);
  assert.equal((await freight(items,'OTHER')).status,422);
  assert.equal((await freight(items,'US','')).status,200,'Internal rates do not require a postcode before checkout.');
  assert.equal((await freight([{...item,sel:{...sel,designs:0}}])).status,422);
  assert.equal((await freight([{...item,sel:{...sel,size:'custom',width:-90,height:-50}}])).status,422);
  assert.equal((await freight([{...item,sel:{...sel,quantity:1000000}}])).status,422);
  const sticker={id:'logo-stickers',sel:defaults(catalog,'logo-stickers')};
  const stickerMass=(await (await post('/test/paper-mass',sticker)).json()).mass;
  const stickerQuote=(await (await freight([sticker])).json()).quote;
  const stickerTariff=(await (await post('/test/site-freight',{grams:300+stickerMass,country:'US',inclusiveUpperBounds:true})).json()).quote;
  assert.equal(stickerQuote.source,'site','Non-cotton carts retain the live store tariff, never 4PX.');
  assert.equal(stickerQuote.weight,stickerTariff.weight);
  assert.equal(stickerQuote.usd,Math.ceil(stickerTariff.cny/7*100)/100);
  const mixed=(await (await freight([item,sticker])).json()).quote;
  assert.equal(mixed.weight,(await calc(grams+stickerMass)).weight);

  const customer={email:'test@example.invalid',name:'Test',country:'US',address:'Test',city:'Test',postcode:'10001'};
  const order=(extra={})=>post('/api/shop/order',{clientId:randomUUID(),customer,items,expectedShipping:estimate.usd,...extra},{'x-test-stripe':'true'});
  await post('/test/confirm-cotton',{paper:sel.paper,confirmed:false});
  assert.equal((await order({mode:'pay',expectedTotal:100+estimate.usd})).status,400);

  // Only the local fixture marks a synthetic cotton price as confirmed.
  await post('/test/confirm-cotton',{paper:sel.paper,size:sel.size,quantity:String(sel.quantity),confirmed:true});
  assert.equal((await order({mode:'pay',expectedTotal:100+estimate.usd+1})).status,409);
  const paid=await order({mode:'pay',expectedTotal:100+estimate.usd});
  assert.equal(paid.status,201,await paid.clone().text());
  const result=await paid.json();
  assert.equal(result.total,Math.round((100+estimate.usd)*100)/100);
  assert.equal(Number(new URL(result.payUrl).searchParams.get('cents')),Math.round(result.total*100));
  const paypal=await post('/api/shop/order',{clientId:randomUUID(),customer,items,mode:'pay',provider:'paypal',expectedShipping:estimate.usd,expectedTotal:result.total},{'x-test-paypal':'true'});
  assert.equal(paypal.status,201,await paypal.clone().text());
  const paypalResult=await paypal.json();
  assert.equal(paypalResult.total,result.total);
  assert.equal(Number(new URL(paypalResult.payUrl).searchParams.get('amount')),result.total);
  const search=await fetch(base+'/api/studio/admin/order-search?q='+result.order,{headers:{'x-test-admin':'true'}});
  const saved=(await search.json()).orders[0];
  const thread=await fetch(base+'/api/studio/admin/threads/'+saved.thread_id,{headers:{'x-test-admin':'true'}});
  assert.match((await thread.json()).thread.context,new RegExp(`Shipping \\(Site estimate.*\\): \\$${estimate.usd.toFixed(2).replace('.', '\\.')}`));

  const prices=await (await fetch(base+'/retail-prices.js')).text();
  await page.route('**/retail-prices.js',route=>route.fulfill({contentType:'application/javascript',body:prices+`;window.LacqueraPrices.variants[${JSON.stringify(sel.paper)}].confirmed=true;window.LacqueraPrices.variants[${JSON.stringify(sel.paper)}].tables[${JSON.stringify(sel.size)}]={[${JSON.stringify(String(sel.quantity))}]:100};`}));
  await page.evaluate(item=>localStorage.setItem('lqx-cart-v1',JSON.stringify([{...item,key:'test',name:'Cotton card'}])),item);
  await page.setExtraHTTPHeaders({'x-test-stripe':'true','x-test-ip':randomUUID()});
  await page.goto(base+'/checkout/',{waitUntil:'networkidle'});
  await page.locator('#email').fill('browser@example.invalid');
  await page.locator('#name').fill('Browser Test');
  await page.locator('#address').fill('Test Street');
  await page.locator('#city').fill('Test City');
  await page.getByText('Site shipping estimate',{exact:false}).waitFor();
  await page.locator('#postcode').fill('10001');
  assert.equal(await page.locator('[data-ship]').innerText(),`$${estimate.usd.toFixed(2)}`);
  assert.equal(await page.locator('[data-due]').innerText(),`$${result.total.toFixed(2)}`);
  let resolveOrder;
  const browserOrder=new Promise(resolve=>{resolveOrder=resolve;});
  await page.route('**/api/shop/order',async route=>{
    const response=await route.fetch();
    resolveOrder(await response.json());
    await route.fulfill({response});
  });
  await page.locator('#lqx-co-submit').click();
  const browserResult=await browserOrder;
  assert.equal(browserResult.total,result.total);
  assert.equal(Number(new URL(browserResult.payUrl).searchParams.get('cents')),Math.round(result.total*100));
}finally{await browser.close();}
console.log('Cotton shipping checks passed');
