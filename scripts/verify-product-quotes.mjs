import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {DatabaseSync} from 'node:sqlite';
import {createHash,randomUUID} from 'node:crypto';
import {PRODUCTS,defaults,quote} from '../public/shop/pricing.mjs';
import {nodeTestBundle} from './node-test-bundle.mjs';

async function bundle(path){
  const result=await nodeTestBundle(path);
  return import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'));
}
const [{handleStudio},{handleShop}]=await Promise.all([bundle('server/studio.ts'),bundle('server/shop.ts')]);
const sql=new DatabaseSync(':memory:');
for(const name of ['0001_chat.sql','0042_shop_orders.sql','0043_order_payment.sql','0045_customer_accounts.sql','0048_checkout_requests.sql','0051_studio_workflows.sql'])sql.exec(await readFile(`migrations/${name}`,'utf8'));
const DB={
  prepare(query){let args=[];return {bind(...values){args=values;return this;},async first(column){const row=sql.prepare(query).get(...args);return column?row?.[column]??null:row||null;},async all(){return {results:sql.prepare(query).all(...args)};},async run(){return {meta:{changes:Number(sql.prepare(query).run(...args).changes)}};}};},
  async batch(statements){sql.exec('BEGIN');try{const results=[];for(const statement of statements)results.push(await statement.run());sql.exec('COMMIT');return results;}catch(error){sql.exec('ROLLBACK');throw error;}}
};
const env={DB},origin='https://test.invalid',admin={email:'admin@example.invalid'},threadId='quote-test-thread',otherThread='quote-other-thread';
sql.prepare('INSERT INTO chat_visitors(id,token_hash,created_at) VALUES(?,?,?)').run('test-visitor','a'.repeat(64),Date.now());
for(const id of [threadId,otherThread])sql.prepare("INSERT INTO chat_threads(id,visitor_id,name,email,subject,context,status,created_at,updated_at,request_key) VALUES(?,?,?,?,?,?,'open',?,?,?)").run(id,'test-visitor','Test','test@example.invalid','Product quote','',Date.now(),Date.now(),id);
const request=(path,data,requestOrigin=origin)=>new Request(origin+path,{method:data===undefined?'GET':'POST',headers:{origin:requestOrigin,'content-type':'application/json','cf-connecting-ip':randomUUID()},body:data===undefined?undefined:JSON.stringify(data)});
const studio=(path,data,user=admin,requestOrigin=origin)=>handleStudio(request('/api/studio/'+path,data,requestOrigin),env,user);
const shop=(path,data,shopEnv=env)=>handleShop(request('/api/shop/'+path,data),shopEnv);
const route='admin/threads/'+threadId+'/product-quotes',otherRoute='admin/threads/'+otherThread+'/product-quotes';
const catalog=JSON.parse(await readFile('public/shop/catalog.json','utf8')),sel=defaults(catalog,'bc-pvc');
const create=(id,selection=defaults(catalog,id),extra={})=>studio(route,{threadId,id,sel:selection,amount:'123.45',...extra});
assert.equal((await studio(route,undefined,null)).status,401);
assert.equal((await studio(route,{threadId,id:'bc-pvc',sel,amount:'1'},null)).status,401);
assert.equal((await studio(route,{threadId,id:'bc-pvc',sel,amount:'1'},admin,'https://evil.invalid')).status,403);
assert.equal((await studio('admin/threads/not-a-thread/product-quotes')).status,404);
assert.equal((await create('bc-pvc',sel,{threadId:otherThread})).status,409);
assert.equal((await create('sample-kit',{qty:1})).status,400);
assert.equal((await create('toString',{})).status,400);
assert.equal((await create('bc-pvc',{...sel,surface:'forged'})).status,400);
assert.equal((await create('bc-pvc',{...sel,qty:3})).status,400);
assert.equal((await create('card-fine',{...defaults(catalog,'card-fine'),paper:'forged'})).status,400);
assert.equal((await create('card-sleeves',{qty:100,option:'forged'})).status,400);
for(const amount of ['0','-1','1.001','NaN',1])assert.equal((await create('bc-pvc',sel,{amount})).status,400);
const offers=[];
for(const id of Object.keys(PRODUCTS).filter(id=>id!=='sample-kit')){
  const response=await create(id);assert.equal(response.status,201,id+': '+await response.clone().text());
  const {url}=await response.json(),token=new URLSearchParams(new URL(url).hash.slice(1)).get('product-quote');
  const loaded=await studio('product-quote',{token},null);
  assert.equal(loaded.status,200,id);assert.match(loaded.headers.get('cache-control'),/no-store/);
  const offer=await loaded.json();assert.equal(offer.id,id);assert.equal(offer.quote.total,123.45);assert.deepEqual(offer.sel,defaults(catalog,id));assert.equal(offer.quote.quoted.length,0);
  offers.push({...offer,token});
}
const cardSel={paper:'montericca530',surface:'Uncoated',tone:'cream-white',size:'standard',width:'90',height:'54',corners:'square',front:'1',back:'1',foil:'Warm gold',edge:'Navy blue',finishSide:'front',request:'cards',designs:'2',artwork:'Print-ready artwork',quantity:'100',finishes:['deboss']};
const stock=globalThis.LacqueraCatalog.papers.find(p=>p.gsm===530)||globalThis.LacqueraCatalog.papers[0];
cardSel.paper=stock.id;cardSel.surface=stock.surfaces[0];cardSel.tone=stock.tones[0].id;
assert.equal((await create('card-config',{...cardSel,size:'custom',width:'-1'})).status,400);
const specialResponse=await create('card-config',cardSel);assert.equal(specialResponse.status,201,await specialResponse.clone().text());
const specialToken=new URLSearchParams(new URL((await specialResponse.json()).url).hash.slice(1)).get('product-quote');
const special=await (await studio('product-quote',{token:specialToken},null)).json();
assert.equal(special.quote.qty,200);assert.equal(special.quote.total,123.45);offers.push({...special,token:specialToken});
const customSticker={...defaults(catalog,'paper-stickers'),qty:100,designs:3};
const stickerResponse=await create('paper-stickers',customSticker);assert.equal(stickerResponse.status,201);
let history=await (await studio(route)).json();
assert.equal(history.quotes.length,40);
assert.equal((await (await studio(otherRoute)).json()).quotes.length,0);
assert.ok(history.quotes.every(q=>q.threadId===threadId&&q.url.includes('#product-quote=')&&q.quote.total===123.45));
for(let i=0;i<12;i++)assert.equal((await create('bc-pvc')).status,201);
history=await (await studio(route)).json();
assert.equal(history.quotes.length,50);assert.ok(history.next);
const nextPage=await (await studio(route+'?after='+encodeURIComponent(history.next))).json();
assert.equal(nextPage.quotes.length,2);assert.equal(nextPage.next,null);
assert.equal(new Set([...history.quotes,...nextPage.quotes].map(q=>q.token)).size,52);
assert.equal((await studio(route+'?after='+otherThread)).status,400);
assert.equal(sql.prepare('SELECT count(*) n FROM chat_messages').get().n,0,'Creating a quote must not send a customer message');
const settings=await (await studio('settings')).json();
assert.ok(!JSON.stringify(settings).includes(offers[0].token));
for(const [id,selection] of [['bc-pvc',{...sel,qty:300,designs:2,designQuantities:[100,200]}],['card-config',{...cardSel,quantity:300,designs:2,designQuantities:[100,200]}]]){
  const response=await create(id,selection);assert.equal(response.status,201,await response.clone().text());
  const token=new URL((await response.json()).url).hash.split('=')[1],offer=await (await studio('product-quote',{token},null)).json();
  assert.equal(offer.quote.total,123.45);assert.deepEqual(offer.sel.designQuantities,[100,200]);
  offers.push({...offer,token});
}
const paymentRequest=randomUUID(),paymentData={threadId,id:'bc-pvc',sel,amount:'84.37',clientId:paymentRequest};
const paymentLink=await studio(route,paymentData);assert.equal(paymentLink.status,201);const paymentOffer=await paymentLink.json();
assert.deepEqual(await (await studio(route,paymentData)).json(),paymentOffer,'A retry must reuse the actual token and expiry');
assert.equal((await studio(route,{...paymentData,amount:'1.00'})).status,409);
assert.equal((await studio(route,{...paymentData,sel:{...sel,surface:'forged'}})).status,400);
assert.equal((await studio(route,paymentData,{...admin,role:'readonly'})).status,403);
assert.equal(sql.prepare("SELECT count(*) n FROM admin_audit WHERE action='payment_link_created' AND request_id=?").get('payment-link:'+threadId+':'+paymentRequest).n,1);
const paymentAudit=sql.prepare("SELECT operator,private_note FROM admin_audit WHERE action='payment_link_created'").get();
assert.equal(paymentAudit.operator,admin.email);assert.equal(JSON.parse(paymentAudit.private_note).cents,8437);assert.deepEqual(JSON.parse(paymentAudit.private_note).sel,sel);
const manualToken=new URL(paymentOffer.url).hash.split('=')[1],manualOffer=await (await studio('product-quote',{token:manualToken},null)).json();
assert.equal(manualOffer.quote.total,84.37);offers.push({...manualOffer,token:manualToken});
const paymentMessage={message:paymentOffer.url,clientId:randomUUID()},sendRoute='admin/threads/'+threadId+'/messages?channel=chat';
assert.equal((await studio(sendRoute,paymentMessage)).status,201);assert.equal((await studio(sendRoute,paymentMessage)).status,200);
assert.equal(sql.prepare("SELECT count(*) n FROM admin_audit WHERE action='payment_link_sent'").get().n,1);
assert.equal(sql.prepare('SELECT count(*) n FROM chat_messages WHERE body=?').get(paymentOffer.url).n,1);
const customer={email:'test@example.invalid',name:'Test',country:'US',address:'Test',city:'Test',postcode:'12345',artwork:'later'};
let fxRequests=0,paypalCreation;
const originalFetch=globalThis.fetch;
globalThis.fetch=async(url,init)=>{
  url=String(url);
  if(url.startsWith('https://api.frankfurter.dev/')){fxRequests++;return Response.json({rates:{CNY:7}});}
  if(url.endsWith('/v1/oauth2/token'))return Response.json({access_token:'mock-token'});
  if(url.endsWith('/v2/checkout/orders')){paypalCreation=JSON.parse(init.body);return Response.json({id:'MOCK-ORDER',links:[{rel:'payer-action',href:'https://www.sandbox.paypal.com/checkoutnow?token=MOCK-ORDER'}]});}
  throw Error('Unexpected request: '+url);
};
try{
  for(const offer of offers){
    const item={id:offer.id,sel:offer.sel,productQuoteToken:offer.token};
    const expected=offer.quote.total,body={customer,items:[item],clientId:randomUUID(),mode:'proof',expectedShipping:0,expectedTotal:expected};
    assert.equal((await shop('order',{...body,expectedShipping:1})).status,409);
    assert.equal((await shop('order',{...body,expectedTotal:1})).status,409);
    assert.equal((await shop('order',{...body,expectedShipping:undefined})).status,409);
    assert.equal((await shop('order',{...body,items:[{...item,id:item.id==='bc-pvc'?'bc-metal':'bc-pvc'}]})).status,409);
    assert.equal((await shop('order',{...body,items:[{...item,sel:{...item.sel,forged:true}}]})).status,409);
    assert.equal((await shop('order',{...body,items:[item,item]})).status,400);
    const response=await shop('order',body);assert.equal(response.status,201,offer.id+': '+await response.clone().text());
    const order=await response.json(),stored=sql.prepare('SELECT subtotal,shipping,total,items FROM shop_orders WHERE order_no=?').get(order.order);
    assert.equal(stored.shipping,0);assert.equal(stored.total,expected);assert.equal(stored.subtotal,expected);assert.ok(JSON.parse(stored.items)[0].productQuoteRef);
    if(offer.sel.designQuantities)assert.deepEqual(JSON.parse(stored.items)[0].sel.designQuantities,offer.sel.designQuantities);
    assert.equal((await shop('order',body)).status,200);
  }
  assert.equal(fxRequests,0,'Standalone quotes do not calculate freight');
  const offer=offers.at(-1),item={id:offer.id,sel:offer.sel,productQuoteToken:offer.token};
  const body={customer,items:[item],clientId:randomUUID(),mode:'proof',expectedShipping:0,expectedTotal:84.37};
  assert.equal((await shop('order',{...body,customer:{...customer,country:'OTHER'}})).status,422);
  assert.equal((await shop('order',{...body,items:[{...item,productQuoteToken:'b'.repeat(64)}]})).status,409);
  assert.equal((await shop('order',{...body,items:[item,{id:'bc-pvc',sel}]})).status,400);
  const payment=await shop('order',{...body,clientId:randomUUID(),mode:'pay',provider:'paypal'},{DB,PAYPAL_ENABLED:'true',PAYPAL_ENV:'sandbox',PAYPAL_RETURN_ORIGIN:origin,PAYPAL_CLIENT_ID:'mock',PAYPAL_CLIENT_SECRET:'mock'});
  assert.equal(payment.status,201,await payment.clone().text());
  assert.equal(paypalCreation.purchase_units[0].amount.value,'84.37');
  assert.equal(paypalCreation.purchase_units[0].amount.currency_code,'USD');
  const hash=createHash('sha256').update(offer.token).digest('hex'),key='product_quote:'+hash,record=JSON.parse(sql.prepare('SELECT value FROM studio_settings WHERE key=?').get(key).value);
  sql.prepare('UPDATE studio_settings SET value=? WHERE key=?').run(JSON.stringify({...record,expires:Date.now()-1}),key);
  assert.equal((await studio('product-quote',{token:offer.token},null)).status,404);
  assert.equal((await shop('order',{...body,clientId:randomUUID()})).status,409);
}finally{globalThis.fetch=originalFetch;sql.close();}
console.log('All 38 paid catalog products, special cotton configurator, thread archives, quote-only configurations, validation and PayPal mock totals passed.');
