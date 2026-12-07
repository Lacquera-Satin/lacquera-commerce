import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {DatabaseSync} from 'node:sqlite';
import {createHash, randomUUID} from 'node:crypto';
import {defaults, quote} from '../public/shop/pricing.mjs';
import {nodeTestBundle} from './node-test-bundle.mjs';

async function bundle(path) {
  const result = await nodeTestBundle(path);
  return import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'));
}
const [{handleStudio},{handleShop}] = await Promise.all([bundle('server/studio.ts'),bundle('server/shop.ts')]);
const sql = new DatabaseSync(':memory:');
for (const name of ['0001_chat.sql','0042_shop_orders.sql','0043_order_payment.sql','0045_customer_accounts.sql','0048_checkout_requests.sql','0051_studio_workflows.sql']) sql.exec(await readFile(`migrations/${name}`,'utf8'));
const DB={
  prepare(query){let args=[];return {bind(...values){args=values;return this;},async first(){return sql.prepare(query).get(...args)||null;},async all(){return {results:sql.prepare(query).all(...args)};},async run(){return {meta:{changes:Number(sql.prepare(query).run(...args).changes)}};}};},
  async batch(statements){sql.exec('BEGIN');try{const results=[];for(const statement of statements)results.push(await statement.run());sql.exec('COMMIT');return results;}catch(error){sql.exec('ROLLBACK');throw error;}}
};
const env={DB}, origin='https://test.invalid', admin={email:'admin@example.invalid'};
const catalog=JSON.parse(await readFile('public/shop/catalog.json','utf8')),sel=defaults(catalog,'bc-pvc');
const request=(path,data,requestOrigin=origin)=>new Request(origin+path,{method:'POST',headers:{origin:requestOrigin,'content-type':'application/json'},body:JSON.stringify(data)});
const studio=(path,data,user=admin,requestOrigin=origin)=>handleStudio(request('/api/studio/'+path,data,requestOrigin),env,user);
const shop=(path,data)=>handleShop(request('/api/shop/'+path,data),env);
assert.equal((await studio('admin/pvc-quote',{sel,amount:'12.34'},null)).status,401);
assert.equal((await studio('admin/pvc-quote',{sel,amount:'12.34'},admin,'https://evil.invalid')).status,403);
for(const amount of ['0','-2','1.001','NaN'])assert.equal((await studio('admin/pvc-quote',{sel,amount})).status,400);
assert.equal((await studio('admin/pvc-quote',{sel:{...sel,qty:3},amount:'12'})).status,400);
const created=await studio('admin/pvc-quote',{sel,amount:'123.45'});
assert.equal(created.status,201);
const {url}=await created.json(),token=new URLSearchParams(new URL(url).hash.slice(1)).get('pvc-quote');
assert.equal(new URL(url).pathname,'/checkout/');
assert.match(token,/^[a-f0-9]{64}$/);
const key='pvc_quote:'+createHash('sha256').update(token).digest('hex');
assert.ok(sql.prepare('SELECT value FROM studio_settings WHERE key=?').get(key));
assert.ok(!JSON.stringify(sql.prepare('SELECT key,value FROM studio_settings').all()).includes(token));
const offer=await studio('pvc-quote',{token},null);
assert.match(offer.headers.get('cache-control'),/no-store/);
const offerData=await offer.json();
assert.equal(offerData.quote.total,123.45);
assert.deepEqual(offerData.sel,sel);
assert.equal((await studio('pvc-quote',{token:token.slice(0,63)+'z'},null)).status,404);
const originalFetch=globalThis.fetch;
let paypalCreation,fxRequests=0;
globalThis.fetch=async(url,init)=>{
 url=String(url);
 if(url.startsWith('https://api.frankfurter.dev/')){fxRequests++;return Response.json({rates:{CNY:7}});}
 if(url==='https://api-m.sandbox.paypal.com/v1/oauth2/token')return Response.json({access_token:'mock'});
 if(url==='https://api-m.sandbox.paypal.com/v2/checkout/orders'){
   paypalCreation=JSON.parse(init.body);
   return Response.json({id:'PAYPAL-ORDER',links:[{rel:'payer-action',href:'https://www.sandbox.paypal.com/checkoutnow?token=PAYPAL-ORDER'}]});
 }
 throw Error('Unexpected network request: '+url);
};
try{
 const item={id:'bc-pvc',sel,pvcQuoteToken:token};
 const freight=(await (await shop('freight',{items:[item],country:'US'})).json()).quote.usd;
 const body={customer:{email:'test@example.invalid',name:'Test',country:'US',address:'Test',city:'Test',postcode:'12345',artwork:'later'},items:[item],clientId:randomUUID(),mode:'proof',expectedShipping:0,expectedTotal:123.45};
 const initialFxRequests=fxRequests;
 assert.equal((await shop('order',{...body,expectedTotal:1})).status,409);
 assert.equal((await shop('order',{...body,expectedShipping:freight})).status,409);
 assert.equal((await shop('order',{...body,items:[{...item,sel:{...sel,qty:200}}]})).status,409);
 assert.equal((await shop('order',{...body,items:[{...item,id:'bc-laminated'}]})).status,400);
 assert.equal((await shop('order',{...body,items:[{...item,pvcQuoteToken:'a'.repeat(64)}]})).status,409);
 assert.equal((await shop('order',{...body,customer:{...body.customer,country:'OTHER'}})).status,422);
 const response=await shop('order',body);assert.equal(response.status,201);
 const order=await response.json();assert.equal(order.total,body.expectedTotal);
 const saved=sql.prepare('SELECT items,subtotal,total FROM shop_orders WHERE order_no=?').get(order.order);
 assert.equal(saved.subtotal,123.45);assert.equal(saved.total,body.expectedTotal);
 assert.ok(JSON.parse(saved.items)[0].pvcQuoteRef);
 assert.match(sql.prepare('SELECT context FROM chat_threads WHERE id=(SELECT thread_id FROM shop_orders WHERE order_no=?)').get(order.order).context,/Shipping \(free delivery\): \$0\.00/);
 assert.equal((await shop('order',body)).status,200);
 assert.equal(fxRequests,initialFxRequests,'A standalone quote must not calculate freight');
 const standard=quote(catalog,'bc-pvc',sel).total;
 const ordinary={...body,clientId:randomUUID(),items:[{id:'bc-pvc',sel}],expectedShipping:freight,expectedTotal:Math.round((standard+freight)*100)/100};
 assert.equal((await shop('order',ordinary)).status,201);
 const laminated={id:'bc-laminated',sel:defaults(catalog,'bc-laminated')};
 for(const mixedItems of [[item,{id:'bc-pvc',sel}],[item,laminated],[item,item]]){
   const mixedFreight=(await (await shop('freight',{items:mixedItems,country:'US'})).json()).quote.usd;
   assert.ok(mixedFreight>0);
   const mixedSubtotal=123.45+(mixedItems[1].pvcQuoteToken ? 123.45 : quote(catalog,mixedItems[1].id,mixedItems[1].sel).total);
   const mixed={...body,clientId:randomUUID(),items:mixedItems,expectedTotal:Math.round((mixedSubtotal+mixedFreight)*100)/100};
   assert.equal((await shop('order',mixed)).status,409);
   const mixedResponse=await shop('order',{...mixed,expectedShipping:mixedFreight});
   assert.equal(mixedResponse.status,201);
   assert.equal((await mixedResponse.json()).total,mixed.expectedTotal);
 }
 const paypalEnv={...env,PAYPAL_ENABLED:'true',PAYPAL_ENV:'sandbox',PAYPAL_RETURN_ORIGIN:origin,PAYPAL_CLIENT_ID:'mock-client',PAYPAL_CLIENT_SECRET:'mock-secret'};
 const paypalBody={...body,clientId:randomUUID(),mode:'pay',provider:'paypal'};
 const paid=await handleShop(request('/api/shop/order',paypalBody),paypalEnv);
 assert.equal(paid.status,201,await paid.clone().text());
 const paidOrder=await paid.json();
 assert.equal(paypalCreation.purchase_units[0].amount.value,paidOrder.total.toFixed(2));
 assert.equal(paypalCreation.purchase_units[0].amount.currency_code,'USD');
 assert.equal(paypalCreation.purchase_units[0].amount.value,'123.45');
 assert.equal(paidOrder.total,body.expectedTotal);
 const record=JSON.parse(sql.prepare('SELECT value FROM studio_settings WHERE key=?').get(key).value);
 record.expires=Date.now()-1;sql.prepare('UPDATE studio_settings SET value=? WHERE key=?').run(JSON.stringify(record),key);
 assert.equal((await studio('pvc-quote',{token},null)).status,404);
 assert.equal((await shop('order',{...body,clientId:randomUUID()})).status,409);
}finally{globalThis.fetch=originalFetch;}
console.log('PVC quote authorization, expiry, locked pricing, checkout and ordinary PVC checks passed.');
