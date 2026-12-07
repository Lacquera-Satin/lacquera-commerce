// All API and payment requests are intercepted; no real messages or orders are sent.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {quote,PRODUCTS,defaults} from '../public/shop/pricing.mjs';
import {quoteProducts,productQuoteSelection} from '../public/shop/product-quotes.mjs';
import catalog from '../public/shop/catalog.json' with {type:'json'};

const base=process.env.CONFIG_TEST_URL||'http://127.0.0.1:19246';
assert.match(base,/^http:\/\/127\.0\.0\.1:\d+$/);
const token='a'.repeat(64),threadId='chat-test-thread',secondId='chat-other-thread',messages=[];
const archives=new Map([[threadId,[]],[secondId,[]]]);
let offer, sentOrder, freightRequests=0;
const thread={id:threadId,name:'Test',email:'test@example.invalid',subject:'PVC inquiry',context:'',status:'open',updated_at:Date.now()};
const other={...thread,id:secondId,name:'Other',subject:'Other inquiry'};
const settings={online:false,available:false,socials:{},samplesEnabled:true,freeShipping:null};
const browser=await chromium.launch({channel:process.env.PLAYWRIGHT_CHANNEL||'chromium'});
try{
 const page=await browser.newPage({viewport:{width:1280,height:900}}),errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.route('**/*',route=>new URL(route.request().url()).origin===base?route.continue():route.abort());
 await page.route('**/api/**',async route=>{
   const url=new URL(route.request().url()),path=url.pathname,body=route.request().postDataJSON?.()||{};
   let data={};
   if(path==='/api/studio/auth')data={admin:true,email:'admin@example.invalid'};
   else if(path==='/api/studio/settings'||path==='/api/studio/admin/settings')data=settings;
   else if(path==='/api/studio/admin/threads')data={threads:[thread,other],totals:{unread:0,open:2,total:2}};
   else if(path==='/api/studio/admin/threads/'+threadId)data={thread,messages};
   else if(path==='/api/studio/admin/threads/'+secondId)data={thread:other,messages:[]};
   else if(path.match(/\/admin\/threads\/[^/]+\/product-quotes$/)){
     const id=path.split('/').at(-2);
     if(route.request().method()==='GET')data={quotes:archives.get(id),next:null};
     else{
       assert.equal(body.threadId,id);
       const q=body.id==='card-config'?{qty:Number(body.sel.quantity)*Number(body.sel.designs),lines:[{label:'Custom cotton cards',amount:0}]}:productQuoteSelection(catalog,body.id,body.sel);
       offer={id:body.id,sel:body.sel,expires:Date.now()+86400000,quote:{...q,ok:true,qty:q.qty,total:Number(body.amount),quoted:[],lines:[...q.lines.map(l=>({label:l.label,amount:0})),{label:'Custom product total',amount:Number(body.amount)}]}};
       const saved={...offer,token,threadId:id,name:PRODUCTS[body.id]?.name||'Custom business cards',cents:Math.round(Number(body.amount)*100),created:Date.now(),url:base+'/checkout/#product-quote='+token};
       archives.get(id).push(saved);data={url:saved.url,threadId:id,expires:offer.expires};
     }
   }
   else if(path==='/api/studio/threads')data={threads:[{...thread,unread:0}]};
   else if(path==='/api/studio/threads/'+threadId)data={thread,messages,...settings};
   else if(path==='/api/studio/admin/threads/'+threadId+'/messages'){messages.push({id:1,sender:'studio',body:body.message,created_at:Date.now()});data={ok:true};}
   else if(path==='/api/studio/admin/pvc-quote'){
     const q=quote(catalog,'bc-pvc',body.sel);
     offer={sel:body.sel,expires:Date.now()+86400000,quote:{...q,total:Number(body.amount),quoted:[],lines:[...q.lines.map(l=>({label:l.label,amount:0})),{label:'Custom PVC product price',amount:Number(body.amount)}]}};
     data={url:base+'/checkout/#pvc-quote='+token,expires:offer.expires};
   }else if(path==='/api/studio/pvc-quote')data=offer;
   else if(path==='/api/shop/payments')data={stripe:true,paypal:false};
   else if(path==='/api/shop/freight')data={quote:{usd:12,weight:400,cny:84}};
   else if(path==='/api/shop/order'){sentOrder=body;data={order:'LQ-TEST',total:135.45};}
   await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(data)});
 });
 await page.goto(base+'/admin/',{waitUntil:'domcontentloaded'});
 await page.locator('[data-view=inbox]').click();
 await page.locator('.thread-row').first().click();
 await page.locator('#reply-text').fill('Your quote:');
 await page.getByRole('button',{name:'Product quote',exact:true}).click();
 const productSelect=page.locator('dialog:has(iframe) select').first();
 assert.deepEqual(await productSelect.locator('option').evaluateAll(options=>options.map(o=>o.value)),Object.keys(quoteProducts));
 await productSelect.selectOption('sample-kit');
 await page.getByText('Free sample kits are not paid custom products.',{exact:false}).waitFor();
 await productSelect.selectOption('bc-pvc');
 const frame=page.frameLocator('iframe[title="Configure product quote"]');
 assert.match(await frame.locator('form').first().innerText(),/Free delivery/);
 await frame.locator('[name=variant][value=pvc076]').check();
 await frame.locator('[name=qty][value="200"]').check();
 await frame.locator('[name=amount]').fill('123.45');
 await frame.getByRole('button',{name:'Generate link'}).click();
 await page.waitForFunction(()=>document.querySelector('#reply-text').value.includes('/checkout/#product-quote='));
 const draft=await page.locator('#reply-text').inputValue();
 assert.match(draft,/Your quote:\n\nhttp:\/\/127\.0\.0\.1:\d+\/checkout\/#product-quote=/);
 assert.equal(offer.sel.variant,'pvc076');assert.equal(offer.sel.qty,200);
 const firstOffer=offer;
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('[data-view=inbox]').click();
 await page.locator('.thread-row').first().click();
 await page.getByText('Saved product quotes',{exact:true}).click();
 await page.locator('.saved-product-quote').waitFor();
 assert.equal(await page.locator('.saved-product-quote').count(),1);
 await page.getByRole('button',{name:'Insert in reply',exact:true}).click();
 await page.locator('#admin-reply button[type=submit]').click();
 await page.getByText('Reply sent.').waitFor();
 assert.equal(messages.length,1);
 await page.getByRole('button',{name:'Product quote',exact:true}).click();
 await page.locator('#back-to-inbox').evaluate(button=>button.click());
 await page.locator('.thread-row').nth(1).evaluate(button=>button.click());
 await page.locator('#reply-text').fill('Different customer');
 await page.evaluate(({base,token})=>window.postMessage({type:'product-quote-created',threadId:'chat-test-thread',url:base+'/checkout/#product-quote='+token},location.origin),{base,token});
 assert.equal(await page.locator('#reply-text').inputValue(),'Different customer');
 assert.equal(await page.locator('.saved-product-quote').count(),0);
 await page.setViewportSize({width:390,height:844});
 await page.getByRole('button',{name:'Product quote',exact:true}).click();
 await page.locator('dialog:has(iframe) select').first().selectOption('bc-pvc');
 await page.frameLocator('iframe[title="Configure product quote"]').locator('#lqx-config').waitFor();
 assert.ok(await page.evaluate(()=>document.querySelector('dialog:has(iframe)').getBoundingClientRect().right<=innerWidth));
 for(const [id,product] of Object.entries(PRODUCTS).filter(([,p])=>p.engine!=='sample')){
   await page.locator('dialog:has(iframe) select').first().selectOption(id);
   const root=page.frameLocator('iframe[title="Configure product quote"]').locator(`#lqx-config[data-product="${id}"]`);
   await root.locator('.lqx-field').first().waitFor();
   assert.equal(await root.evaluate(element=>element._quote?.ok),true,product.name);
 }
 await page.locator('dialog:has(iframe) select').first().selectOption('card-config');
 const configFrame=page.frameLocator('iframe[title="Configure product quote"]');
 await configFrame.locator('[name=amount]').waitFor();
 await configFrame.locator('#cfg-paper > summary').click();
 await configFrame.locator('#config-form [name=material]').selectOption('cotton');
 await configFrame.locator('#price-quantity').selectOption('100');
 await configFrame.locator('#config-form [name=designs]').fill('2');
 await configFrame.locator('[name=amount]').fill('222.22');
 await configFrame.getByRole('button',{name:'Generate link',exact:true}).click();
 await page.waitForFunction(()=>document.querySelector('#reply-text').value.includes('#product-quote='));
 assert.equal(offer.id,'card-config');assert.equal(offer.sel.quantity,'100');assert.equal(offer.sel.designs,'2');
 assert.equal(archives.get(secondId).length,1);assert.equal(messages.length,1);
 await page.getByRole('button',{name:'Product quote',exact:true}).click();
 await page.locator('dialog:has(iframe) > button').click();
 offer=firstOffer;
 messages.push({id:2,sender:'visitor',body:base+'/checkout/#product-quote='+token,created_at:Date.now()});
 messages.push({id:3,sender:'studio',body:'<img src=x> https://evil.invalid/checkout/#product-quote='+token,created_at:Date.now()});
 const customer=await browser.newPage();
 customer.on('pageerror',error=>errors.push(error.message));
 await customer.route('**/*',route=>new URL(route.request().url()).origin===base?route.continue():route.abort());
 await customer.route('**/api/**',async route=>{
   const path=new URL(route.request().url()).pathname;let data={};
   if(path==='/api/studio/threads')data={threads:[{...thread,unread:0}]};
   else if(path==='/api/studio/threads/'+threadId)data={thread,messages,...settings};
   else if(path==='/api/studio/settings')data=settings;
   else if(path==='/api/studio/product-quote'||path==='/api/studio/pvc-quote')data=offer;
   else if(path==='/api/shop/payments')data={stripe:true,paypal:false};
   else if(path==='/api/shop/freight'){freightRequests++;data={quote:{usd:12,weight:400,cny:84}};}
   else if(path==='/api/shop/order'){sentOrder=route.request().postDataJSON();data={order:'LQ-TEST',total:123.45};}
   await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(data)});
 });
 await customer.goto(base+'/',{waitUntil:'domcontentloaded'});
 const originalCart=[{id:'sample-kit',sel:{qty:1},key:'existing'}];
 await customer.evaluate(value=>localStorage.setItem('lqx-cart-v1',JSON.stringify(value)),originalCart);
 await customer.locator('.chat-launch').click();
 await customer.locator('.chat-thread').first().click();
 const link=customer.locator('.chat-bubble.is-studio a');
 await link.waitFor();assert.equal(await link.getAttribute('href'),base+'/checkout/#product-quote='+token);
 assert.equal(await customer.locator('.chat-bubble.is-visitor a,.chat-bubble img').count(),0);
 assert.equal(await customer.locator('.chat-bubble.is-studio a').count(),1);
 await link.click();
 await customer.locator('#lqx-checkout').waitFor({state:'visible'});
 await customer.locator('[data-ship]').getByText('$0.00').waitFor();
 assert.equal(await customer.locator('[data-due]').innerText(),'$123.45');
 assert.match(await customer.locator('#lqx-checkout').innerText(),/free delivery/i);
 assert.equal(freightRequests,0);
 await customer.locator('[name=country]').selectOption('OTHER');
 assert.match(await customer.locator('.lqx-checkout-prices').innerText(),/unavailable for this destination/i);
 assert.equal(await customer.locator('#lqx-co-submit').isDisabled(),true);
 assert.equal(freightRequests,0);
 await customer.locator('[name=country]').selectOption('US');
 assert.match(await customer.locator('#lqx-co-items').innerText(),/200.*items/s);
 await customer.setViewportSize({width:390,height:844});
 assert.ok(await customer.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 assert.deepEqual(await customer.evaluate(()=>JSON.parse(localStorage.getItem('lqx-cart-v1'))),originalCart);
 assert.equal(sentOrder,undefined);
 for(const [name,value] of Object.entries({email:'test@example.invalid',name:'Test',address:'Test',city:'Test'}))await customer.locator(`[name="${name}"]`).first().fill(value);
 await customer.locator('#lqx-co-submit').click();
 await customer.waitForURL('**/order/thanks/**');
 assert.equal(sentOrder.expectedTotal,123.45);assert.equal(sentOrder.expectedShipping,0);assert.equal(sentOrder.items[0].productQuoteToken,token);
 assert.deepEqual(await customer.evaluate(()=>JSON.parse(localStorage.getItem('lqx-cart-v1'))),originalCart);
 assert.deepEqual(errors,[]);
 await customer.goto(base+'/checkout/#pvc-quote='+token,{waitUntil:'domcontentloaded'});
 await customer.locator('#lqx-checkout').waitFor({state:'visible'});
 assert.equal(await customer.locator('[data-due]').innerText(),'$123.45');
 for(const id of ['card-fine','flyers','paper-stickers','card-sleeves','card-config']){
   const saved=archives.get(secondId)[0];
   const sel=id==='card-config'?saved.sel:defaults(catalog,id);
   const q=id==='card-config'?saved.quote:productQuoteSelection(catalog,id,sel);
   offer={id,sel,expires:Date.now()+86400000,quote:{...q,ok:true,quoted:[],total:222.22}};
   await customer.goto(base+'/checkout/?quote-test='+id+'#product-quote='+token,{waitUntil:'domcontentloaded'});
   await customer.locator('[data-due]').getByText('$222.22').waitFor();
   assert.equal(await customer.locator('[data-ship]').innerText(),'$0.00');
   assert.equal(await customer.locator('#lqx-co-items a').count(),0);
   assert.ok(await customer.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }
 offer=firstOffer;
 await customer.evaluate(token=>{location.hash='product-quote='+token;},'b'.repeat(64));
 await customer.locator('[data-due]').getByText('$123.45').waitFor();
 assert.equal(freightRequests,0);
 assert.deepEqual(errors,[]);
 await customer.close();
}finally{await browser.close();}
console.log('Admin draft, customer chat link, direct quote checkout and cart isolation verified with intercepted APIs.');
