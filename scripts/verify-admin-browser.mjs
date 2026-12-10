import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright';
import {nodeTestBundle} from './node-test-bundle.mjs';

const bundled=await nodeTestBundle('server/studio.ts');
const {handleStudio}=await import('data:text/javascript;base64,'+Buffer.from(bundled.outputFiles[0].contents).toString('base64'));
const pricingBundle=await nodeTestBundle('server/public-pricing.ts'),shopBundle=await nodeTestBundle('server/shop.ts');
const {handlePublicPricing}=await import('data:text/javascript;base64,'+Buffer.from(pricingBundle.outputFiles[0].contents).toString('base64'));
const {handleShop,paperMass,siteFreightCny}=await import('data:text/javascript;base64,'+Buffer.from(shopBundle.outputFiles[0].contents).toString('base64'));
const xlsxBundle=await nodeTestBundle('server/admin-xlsx.ts');
const {spreadsheet}=await import('data:text/javascript;base64,'+Buffer.from(xlsxBundle.outputFiles[0].contents).toString('base64'));
const sql=new DatabaseSync(':memory:');
for(const name of ['0001_chat.sql','0042_shop_orders.sql','0043_order_payment.sql','0045_customer_accounts.sql','0048_checkout_requests.sql','0050_admin_order_notes.sql','0051_studio_workflows.sql'])sql.exec(await readFile(`migrations/${name}`,'utf8'));
const DB={
  prepare(query){let args=[];return{bind(...values){args=values.map(v=>v instanceof ArrayBuffer?new Uint8Array(v):v);return this;},async first(column){const row=sql.prepare(query).get(...args);return column?row?.[column]??null:row||null;},async all(){return{results:sql.prepare(query).all(...args)};},async run(){return{meta:{changes:Number(sql.prepare(query).run(...args).changes)}};}};},
  async batch(statements){sql.exec('BEGIN');try{const rows=[];for(const s of statements)rows.push(await s.run());sql.exec('COMMIT');return rows;}catch(e){sql.exec('ROLLBACK');throw e;}},
};
const now=Date.parse('2026-12-08T16:30:00Z'),customerEmail='local@example.invalid';
const visitorToken='a'.repeat(64);
sql.prepare("INSERT INTO chat_visitors VALUES('local-visitor',?,?)").run(createHash('sha256').update(visitorToken).digest('hex'),now);
for(let i=0;i<6;i++){
  const thread='local-thread-'+i;
  sql.prepare("INSERT INTO chat_threads(id,visitor_id,name,email,subject,context,status,created_at,updated_at,request_key) VALUES(?,'local-visitor',?,?,?,?, 'open',?,?,?)").run(thread,'Local test customer '+i,i?`local${i}@example.invalid`:customerEmail,'Order LQ-261208-TEST0'+i,'Ship to: Local test customer, Local street, GB',now,now,thread);
  sql.prepare("INSERT INTO shop_orders(order_no,thread_id,email,name,country,items,subtotal,shipping,total,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,'awaiting_proof',?,?)").run('LQ-261208-TEST0'+i,thread,i?`local${i}@example.invalid`:customerEmail,'Local test customer '+i,'GB',JSON.stringify([{id:'paper-stickers',sel:{qty:100,material:'Coated paper',shape:'round',size:'2 × 2 in'},total:20.23}]),20.23,13.39,33.62,now,now);
  sql.prepare("INSERT INTO chat_messages(thread_id,sender,body,created_at,client_id) VALUES(?,'visitor','Please keep the original customer message in English.',?,?)").run(thread,now,thread);
}
sql.prepare("INSERT INTO chat_visitors VALUES('email-inbox','email-inbox',?)").run(now);
sql.prepare("INSERT INTO chat_threads(id,visitor_id,name,email,subject,status,created_at,updated_at,request_key) VALUES('channel-mail-fixture','email-inbox','Email customer','email@example.invalid','Local inbound mail','open',?,?,'channel-mail-fixture')").run(now,now);
sql.prepare("INSERT INTO chat_messages(thread_id,sender,body,created_at,client_id) VALUES('channel-mail-fixture','visitor','Local inbound email body.',?,'local-email-message')").run(now);
sql.prepare("INSERT INTO chat_messages(thread_id,sender,body,created_at,client_id) VALUES('channel-mail-fixture','studio','Historical email\\n\\nSent images: historical.png',?,'historical-email-image')").run(now+1);
sql.prepare("INSERT INTO chat_visitors VALUES('unverified-source','unverified',?)").run(now);
sql.prepare("INSERT INTO chat_threads(id,visitor_id,name,email,subject,status,created_at,updated_at,request_key) VALUES('mail-unknown-fixture','unverified-source','Unknown source','','Unclassified record','open',?,?,'mail-unknown-fixture')").run(now,now);
let role='admin',signedIn=true,setup=false,mailFailure=false,mailRequests=0,paypalAmount;
let mailDiagnosticFailure=false,mailFieldFailure=false;
const mailPayloads=[];
const originalFetch=globalThis.fetch;
globalThis.fetch=async(url,init)=>{
  if(String(url)==='https://api.frankfurter.dev/v1/latest?base=USD&symbols=CNY')return Response.json({rates:{CNY:7}});
  if(String(url).endsWith('/v1/oauth2/token'))return Response.json({access_token:'local-paypal'});
  if(String(url).endsWith('/v2/checkout/orders')){paypalAmount=JSON.parse(init.body).purchase_units[0].amount.value;return Response.json({id:'LOCAL-PAYMENT',links:[{rel:'payer-action',href:'https://www.sandbox.paypal.com/checkoutnow?token=LOCAL-PAYMENT'}]});}
  assert.equal(String(url),'https://api.resend.com/emails');mailRequests++;const body=JSON.parse(init.body);mailPayloads.push({key:init.headers['Idempotency-Key'],body});if(!body.text&&!body.html)return Response.json({name:'validation_error',message:'Missing `html` or `text` field.'},{status:422});if(mailFieldFailure)return Response.json({name:'validation_error',message:'Invalid `to` field: private-provider-address@example.invalid'},{status:422});if(mailDiagnosticFailure)return Response.json({name:'daily_quota_exceeded',message:'Private provider text must not be exposed'},{status:429});return mailFailure?new Response('rejected',{status:503}):Response.json({id:'local-mail-only'});
};
const contentTypes={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml'};
const root=path.resolve('public');
const server=http.createServer(async(req,res)=>{
  try{
    const url=new URL(req.url,'http://127.0.0.1'),origin='http://127.0.0.1:'+server.address().port;
    if(url.pathname==='/api/studio/auth'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({admin:signedIn,signedIn,email:customerEmail,role,setupRequired:setup}));return;}
    if(['/api/studio/login','/api/studio/setup'].includes(url.pathname)){res.statusCode=401;res.setHeader('Content-Type','application/json');res.end(JSON.stringify({error:'The email or password is incorrect.'}));return;}
    if(url.pathname.startsWith('/api/shop/')){
      const chunks=[];for await(const chunk of req)chunks.push(chunk);const body=Buffer.concat(chunks);
      const request=new Request(origin+req.url,{method:req.method,headers:req.headers,body:body.length?body:undefined});
      const paymentOrigin='https://studio.example.invalid';
      const shopRequest=new Request(paymentOrigin+req.url,{method:req.method,headers:{...req.headers,origin:paymentOrigin},body:body.length?body:undefined});
      const response=await handlePublicPricing(request)||await handleShop(shopRequest,{DB,PAYPAL_ENABLED:'true',PAYPAL_ENV:'sandbox',PAYPAL_RETURN_ORIGIN:paymentOrigin,PAYPAL_CLIENT_ID:'local-only',PAYPAL_CLIENT_SECRET:'local-only'});
      res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));return;
    }
    if(url.pathname.startsWith('/api/studio/')){
      const chunks=[];for await(const chunk of req)chunks.push(chunk);
      const body=Buffer.concat(chunks);
      const response=await handleStudio(new Request(origin+req.url,{method:req.method,headers:req.headers,body:body.length?body:undefined}),{DB,RESEND_API_KEY:'fake-local-only'},signedIn?{email:customerEmail,role}:null);
      res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));return;
    }
    let name=decodeURIComponent(url.pathname);if(name.endsWith('/'))name+='index.html';
    const file=path.resolve(root,'.'+name);
    if(!file.startsWith(root+path.sep)){res.statusCode=403;res.end();return;}
    const bytes=await readFile(file);res.setHeader('Content-Type',contentTypes[path.extname(file)]||'application/octet-stream');res.end(bytes);
  }catch(e){if(e.code==='ENOENT'){res.statusCode=404;res.end('Not found');}else{console.error(e);res.statusCode=500;res.end('Local fixture failed');}}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+server.address().port;
const output=process.env.ADMIN_SCREENSHOTS||path.resolve('..','..','session-state','a1da340c-8fcb-430a-9b1c-3563955d2c32','files','admin-screenshots');
await mkdir(output,{recursive:true});
let browser;
try{
  browser=await chromium.launch({channel:'msedge',headless:true});
  const page=await browser.newPage({viewport:{width:1440,height:1000},timezoneId:'Asia/Shanghai'});
  await page.clock.setFixedTime(new Date(now));
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route('https://**/*',route=>route.abort());
  await page.goto(origin+'/admin/');await page.waitForSelector('.panel-summary');
  assert.equal(await page.locator('h1').textContent(),'Orders');
  assert.equal(await page.locator('.panel-sidebar').evaluate(node=>node.getBoundingClientRect().width),220);
  assert.equal(await page.locator('.panel-main').evaluate(node=>node.getBoundingClientRect().x),220);
  const filterRows=await page.locator('.panel-order-filters select').evaluateAll(nodes=>nodes.map(node=>Math.round(node.getBoundingClientRect().top)));
  assert.equal(new Set(filterRows).size,1);assert.ok(await page.locator('.panel-summary button').first().evaluate(node=>node.getBoundingClientRect().height)<=108);
  const todayResponse=page.waitForResponse(response=>response.url().includes('/admin/panel/orders?')&&response.url().includes('from=2026-12-09'));
  await page.getByRole('button',{name:'Today',exact:true}).click();assert.equal((await (await todayResponse).json()).summary.total,6);
  const allDatesResponse=page.waitForResponse(response=>response.url().includes('/admin/panel/orders?')&&!response.url().includes('from='));
  await page.getByRole('button',{name:'All dates',exact:true}).click();await allDatesResponse;await page.waitForSelector('#panel-content[aria-busy=false]');
  await page.screenshot({path:path.join(output,'orders-en.png'),fullPage:true});
  await page.goto(origin+'/admin/#orders/LQ-261208-TEST00');await page.waitForSelector('.panel-status-cards');
  assert.equal(await page.locator('.panel-status-cards .panel-card').count(),5);
  assert.ok((await page.locator('.panel-item').first().textContent()).includes('Material: Coated paper'));assert.ok(!(await page.locator('.panel-item').first().textContent()).includes('{"qty"'));
  await page.locator('.panel-status-cards select').first().selectOption('confirmed');await page.waitForSelector('dialog[open]');
  await page.locator('dialog textarea').fill('Local-only audit note');await page.locator('dialog button[type=submit]').click();
  await page.waitForFunction(()=>!document.querySelector('dialog[open]'));await page.waitForSelector('.panel-timeline .panel-log');
  assert.ok((await page.locator('.panel-timeline').textContent()).includes('Local-only audit note'));
  await page.screenshot({path:path.join(output,'order-detail-en.png'),fullPage:true});
  await page.goto(origin+'/admin/#customers');await page.waitForSelector('.panel-customer-columns');
  await page.locator('.panel-table tbody a').first().click();await page.waitForSelector('.panel-customer-title');
  await page.locator('.panel-customer-card select').selectOption('in_follow_up');
  await page.waitForFunction(()=>[...document.querySelectorAll('.panel-customer-card>.panel-chip')].some(node=>node.textContent==='In follow-up'));
  await page.screenshot({path:path.join(output,'customers-en.png'),fullPage:true});
  await page.goto(origin+'/admin/#messages/local-thread-0');await page.waitForSelector('.panel-reply');
  assert.ok((await page.locator('.panel-message-list').textContent()).includes('Please keep the original customer message in English.'));
  await page.locator('.panel-reply textarea').fill('Private local note');await page.getByRole('button',{name:'Save as private note',exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('.panel-message.private')?.textContent.includes('Private local note'));
  await page.screenshot({path:path.join(output,'messages-en.png'),fullPage:true});
  assert.equal(await page.locator('h1').textContent(),'Website chats');
  assert.equal(await page.locator('.panel-thread').count(),6);assert.ok(!(await page.locator('.panel-thread-list').textContent()).includes('Local inbound mail'));
  await page.screenshot({path:path.join(output,'chats-en.png'),fullPage:true});
  await page.getByRole('button',{name:'Send payment link',exact:true}).click();
  await page.locator('.panel-payment-dialog>select').selectOption('bc-pvc');
  const quoteFrame=page.frameLocator('.panel-quote-frame'),quoteForm=quoteFrame.locator('form:has(input[name=amount])');
  await quoteFrame.getByText('Thickness',{exact:true}).waitFor();await quoteForm.locator('button[type=submit]').waitFor();await quoteForm.locator('input[name=amount]').fill('84.37');
  await quoteForm.locator('button[type=submit]').click();await page.waitForSelector('.panel-payment-result a');
  assert.ok((await page.locator('.panel-payment-result').textContent()).includes('84.37'));
  await page.screenshot({path:path.join(output,'payment-link-en.png'),fullPage:true});
  await page.locator('.panel-payment-dialog>.panel-actions button.primary').click();await page.waitForSelector('.panel-message.outgoing a[href*="product-quote="]');
  const quoteURL=await page.locator('.panel-message.outgoing a[href*="product-quote="]').last().getAttribute('href');
  assert.ok(sql.prepare('SELECT body FROM chat_messages WHERE thread_id=? AND body=?').get('local-thread-0',quoteURL));
  assert.equal(sql.prepare("SELECT count(*) n FROM admin_audit WHERE action='payment_link_sent' AND thread_id='local-thread-0'").get().n,1);
  const quoteToken=new URL(quoteURL).hash.split('=')[1],offerResponse=await page.request.post(origin+'/api/studio/product-quote',{headers:{origin},data:{token:quoteToken}});
  assert.equal(offerResponse.status(),200);const savedOffer=await offerResponse.json();
  const checkout=await page.request.post(origin+'/api/shop/order',{headers:{origin},data:{customer:{email:'local-pay@example.invalid',name:'Local payment customer',country:'US',address:'Local street',city:'Local city',postcode:'12345',artwork:'later'},items:[{id:savedOffer.id,sel:savedOffer.sel,productQuoteToken:quoteToken}],clientId:crypto.randomUUID(),mode:'pay',provider:'paypal',expectedShipping:0,expectedTotal:84.37}});
  assert.equal(checkout.status(),201,await checkout.text());assert.equal(paypalAmount,'84.37');
  assert.equal(mailRequests,0);
  await page.goto(origin+'/admin/#emails/channel-mail-fixture');await page.waitForSelector('.panel-reply');
  assert.equal(await page.locator('h1').textContent(),'Email inbox');assert.equal(await page.locator('.panel-thread').count(),1);
  assert.ok((await page.locator('.panel-email-status').textContent()).includes('Inbound email received'));
  assert.ok(!(await page.locator('.panel-email-status').textContent()).includes('not connected'));
  await page.screenshot({path:path.join(output,'emails-en.png'),fullPage:true});
  await page.locator('.panel-reply textarea').fill('Local email-only response.');
  mailFailure=true;await page.locator('.panel-reply button[type=submit]').click();await page.waitForFunction(()=>document.querySelector('#panel-status').textContent.includes('not accepted'));
  assert.equal(await page.locator('.panel-reply textarea').inputValue(),'Local email-only response.');
  mailFailure=false;await page.locator('.panel-reply button[type=submit]').click();await page.waitForFunction(()=>[...document.querySelectorAll('.panel-message.outgoing')].some(node=>node.textContent.includes('Local email-only response.')));
  assert.equal(mailRequests,2);
  await page.goto(origin+'/admin/#chats/local-thread-0');await page.waitForSelector('.panel-reply');
  await page.locator('.panel-thread-search input').fill('customer 5');await page.waitForFunction(()=>document.querySelectorAll('.panel-thread').length===1);
  await page.goto(origin+'/admin/#emails/channel-mail-fixture');await page.waitForSelector('.panel-reply');assert.equal(await page.locator('.panel-thread-search input').inputValue(),'');
  await page.goto(origin+'/admin/#chats/local-thread-0');await page.waitForSelector('.panel-reply');assert.equal(await page.locator('.panel-thread-search input').inputValue(),'customer 5');
  const chatTotal=(await (await page.request.get(origin+'/api/studio/admin/threads?channel=chat&status=all')).json()).totals.total;
  await page.locator('.panel-thread-search input').fill('');await page.waitForFunction(count=>document.querySelectorAll('.panel-thread').length===count,chatTotal);
  await page.goto(origin+'/admin/#messages/mail-unknown-fixture');await page.waitForFunction(()=>document.querySelector('h1')?.textContent==='Unclassified conversations');
  assert.equal(await page.locator('.panel-reply').count(),0);assert.ok((await page.locator('#panel-content').textContent()).includes('Unclassified record'));
  await page.goto(origin+'/admin/#chats/local-thread-0');await page.waitForSelector('.panel-reply');
  assert.equal(sql.prepare("SELECT count(*) n FROM chat_messages WHERE body='Private local note'").get().n,0);
  await page.locator('#panel-language').selectOption('zh-CN');await page.waitForSelector('.panel-reply');
  assert.equal(await page.locator('html').getAttribute('lang'),'zh-CN');assert.equal(await page.locator('h1').textContent(),'网站聊天');
  assert.ok((await page.locator('.panel-message-list').textContent()).includes('Please keep the original customer message in English.'));
  await page.screenshot({path:path.join(output,'messages-zh.png'),fullPage:true});
  await page.screenshot({path:path.join(output,'chats-zh.png'),fullPage:true});
  await page.getByRole('button',{name:'发送付款链接',exact:true}).click();await page.locator('.panel-payment-dialog>select').selectOption('bc-pvc');
  await quoteFrame.locator('form:has(input[name=amount]) input[name=amount]').fill('92.50');
  await quoteFrame.locator('form:has(input[name=amount]) button[type=submit]').click();await page.waitForSelector('.panel-payment-result a');
  const controlText=await quoteFrame.locator('#lqx-config').textContent();
  assert.ok(controlText.includes('厚度'),controlText);assert.ok(controlText.includes('磨砂'),controlText);
  assert.equal(await quoteFrame.locator('form:has(input[name=amount]) button[type=submit]').evaluate(button=>getComputedStyle(button).backgroundColor),'rgb(18, 33, 63)');
  await page.screenshot({path:path.join(output,'payment-link-zh.png'),fullPage:true});await page.locator('.panel-payment-dialog>.panel-actions button').first().click();
  await page.goto(origin+'/admin/#emails/channel-mail-fixture');await page.waitForSelector('.panel-email-status');await page.waitForSelector('.panel-reply');
  assert.equal(await page.locator('h1').textContent(),'邮件收件箱');await page.screenshot({path:path.join(output,'emails-zh.png'),fullPage:true});
  await page.setViewportSize({width:390,height:900});await page.goto(origin+'/admin/#chats/local-thread-0');await page.waitForSelector('.panel-reply');
  await page.getByRole('button',{name:'发送付款链接',exact:true}).click();await page.locator('.panel-payment-dialog>select').selectOption('bc-pvc');
  await quoteFrame.locator('form:has(input[name=amount]) input[name=amount]').fill('12.34');
  await quoteFrame.locator('form:has(input[name=amount]) button[type=submit]').click();await page.waitForSelector('.panel-payment-result a');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
  await page.screenshot({path:path.join(output,'payment-link-mobile.png'),fullPage:true});await page.locator('.panel-payment-dialog>.panel-actions button').first().click();
  await page.setViewportSize({width:1440,height:1000});
  for(const [route,selector,file] of [['orders','.panel-summary','orders-zh.png'],['orders/LQ-261208-TEST00','.panel-status-cards','order-detail-zh.png'],['customers','.panel-customer-columns','customers-zh.png']]){
    await page.goto(origin+'/admin/#'+route);await page.waitForSelector(selector);if(route==='customers'){await page.locator('.panel-table tbody a').first().click();await page.waitForSelector('.panel-customer-title');}
    await page.screenshot({path:path.join(output,file),fullPage:true});
  }
  await page.goto(origin+'/admin/#messages/local-thread-0');await page.waitForSelector('.panel-reply');
  const attachment=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j8n8AAAAASUVORK5CYII=','base64');
  const chooserPromise=page.waitForEvent('filechooser');
  await page.locator('.panel-reply .panel-file-label').click();
  await (await chooserPromise).setFiles({name:'image-only.png',mimeType:'image/png',buffer:attachment});
  assert.equal(await page.locator('.panel-reply .panel-file-name span').textContent(),'image-only.png');
  await page.locator('.panel-reply button[type=submit]').click();
  await page.waitForSelector('.panel-message.outgoing a[href*="/attachments/"]',{timeout:5000});
  assert.equal(sql.prepare("SELECT count(*) n FROM chat_messages WHERE thread_id='local-thread-0' AND sender='studio' AND body LIKE '%/attachments/%'").get().n,1);
  const sharedURL=await page.locator('.panel-message.outgoing a[href*="/attachments/"]').last().getAttribute('href');
  const customerDownload=await handleStudio(new Request(sharedURL,{headers:{cookie:'lacquera_visitor='+visitorToken}}),{DB},null);
  assert.equal(customerDownload.status,200);assert.deepEqual(Buffer.from(await customerDownload.arrayBuffer()),attachment);
  const anonymousDownload=await handleStudio(new Request(sharedURL),{DB},null);assert.equal(anonymousDownload.status,401);
  const wrongThread=await handleStudio(new Request(sharedURL.replace('local-thread-0','local-thread-1'),{headers:{cookie:'lacquera_visitor='+visitorToken}}),{DB},null);assert.equal(wrongThread.status,404);
  const legacyURL=origin+'/api/studio/admin/media/'+sharedURL.split('/').at(-1);
  sql.prepare("INSERT INTO chat_messages(thread_id,sender,body,created_at,client_id) VALUES('local-thread-0','studio',?,?,'legacy-image-record')").run(legacyURL,now+1);
  await page.reload();await page.waitForSelector('.panel-reply');
  await page.locator('.panel-message.outgoing a[href="'+legacyURL+'?preview"]').waitFor({timeout:5000});
  await page.goto(origin+'/admin/#emails/channel-mail-fixture');await page.waitForSelector('.panel-reply');
  const emailChooser=page.waitForEvent('filechooser');
  await page.locator('.panel-reply .panel-file-label').click();
  await (await emailChooser).setFiles({name:'email-image-only.png',mimeType:'image/png',buffer:attachment});
  await page.locator('.panel-reply button[type=submit]').click();
  await page.waitForFunction(()=>[...document.querySelectorAll('.panel-message.outgoing')].some(node=>node.textContent.includes('email-image-only.png')),{},{timeout:5000});
  assert.equal(mailPayloads.at(-1).body.text,'');assert.deepEqual(Buffer.from(mailPayloads.at(-1).body.attachments[0].content,'base64'),attachment);
  await page.reload();await page.waitForSelector('.panel-reply');
  const emailImage=page.locator('.panel-message.outgoing').filter({hasText:'email-image-only.png'});
  await emailImage.locator('a[href*="/admin/media/"]').first().waitFor({timeout:5000});
  assert.ok((await emailImage.locator('time').textContent()).includes('Lacquera'));
  const emailDownload=await page.request.get(await emailImage.locator('a[href*="/admin/media/"]').last().getAttribute('href'));
  assert.equal(emailDownload.status(),200);assert.deepEqual(await emailDownload.body(),attachment);
  const historical=page.locator('.panel-message.outgoing').filter({hasText:'historical.png'});
  assert.equal(await historical.locator('a').count(),0);
  assert.equal(await historical.locator('.panel-note-help').textContent(),'无法预览');
  await page.locator('.panel-reply input[type=file]').setInputFiles({name:'email-with-text.png',mimeType:'image/png',buffer:attachment});
  await page.locator('.panel-reply textarea').fill('Image with email text.');
  mailFailure=true;
  const failedMail=page.waitForResponse(response=>response.url().includes('/channel-mail-fixture/messages?channel=email')&&response.status()===502);
  await page.locator('.panel-reply button[type=submit]').click();await failedMail;
  await page.waitForFunction(()=>!document.querySelector('.panel-reply button[type=submit]').disabled);
  assert.equal(await page.locator('.panel-reply .panel-file-name span').textContent(),'email-with-text.png');
  assert.equal(sql.prepare("SELECT count(*) n FROM chat_messages WHERE body LIKE 'Image with email text.%'").get().n,0);
  mailFailure=false;await page.locator('.panel-reply button[type=submit]').click();
  await page.waitForFunction(()=>[...document.querySelectorAll('.panel-message.outgoing')].some(node=>node.textContent.includes('email-with-text.png')));
  assert.equal(mailPayloads.at(-1).key,mailPayloads.at(-2).key);
  assert.deepEqual(mailPayloads.at(-1).body,mailPayloads.at(-2).body);
  assert.equal(sql.prepare("SELECT count(*) n FROM chat_messages WHERE thread_id='channel-mail-fixture' AND body LIKE 'Image with email text.%'").get().n,1);
  await page.goto(origin+'/admin/#chats/local-thread-1');await page.waitForSelector('.panel-reply');
  await page.goto(origin+'/admin/#emails/channel-mail-fixture');await page.waitForSelector('.panel-reply');
  await page.reload();await page.waitForSelector('.panel-reply');
  for(const filename of ['email-image-only.png','email-with-text.png']){
    const record=page.locator('.panel-message.outgoing').filter({hasText:filename});
    assert.equal(await record.count(),1);assert.ok((await record.locator('time').textContent()).includes('Lacquera'));
    assert.equal(await record.locator('a[href*="/admin/media/"]').count(),2);
    const original=await page.request.get(await record.locator('a[href*="/admin/media/"]').last().getAttribute('href'));
    assert.equal(original.status(),200);assert.deepEqual(await original.body(),attachment);
  }
  await page.screenshot({path:path.join(output,'email-image-attachment.png'),fullPage:true});
  await page.goto(origin+'/admin/#chats/local-thread-0');await page.waitForSelector('.panel-reply');
  await page.locator('.panel-reply input[type=file]').setInputFiles({name:'local-shared.png',mimeType:'image/png',buffer:attachment});
  await page.locator('.panel-reply textarea').fill('Local shared attachment.');
  const sharedBefore=sql.prepare('SELECT count(*) n FROM admin_shared_files').get().n;
  const messageURL=origin+'/api/studio/admin/threads/local-thread-0/messages?channel=chat';
  await page.route(messageURL,async route=>{await route.fetch();await route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({error:'Local simulated lost response.'})});},{times:1});
  const failedChat=page.waitForResponse(response=>response.url()===messageURL&&response.status()===503);
  await page.locator('.panel-reply button[type=submit]').click();await failedChat;
  await page.waitForFunction(()=>!document.querySelector('.panel-reply button[type=submit]').disabled);
  await page.locator('.panel-reply button[type=submit]').click();
  await page.waitForFunction(()=>[...document.querySelectorAll('.panel-message.outgoing')].some(node=>node.textContent.includes('Local shared attachment.')));
  assert.equal(sql.prepare('SELECT count(*) n FROM admin_shared_files').get().n,sharedBefore+1);
  assert.equal(sql.prepare("SELECT count(*) n FROM chat_messages WHERE thread_id='local-thread-0' AND body LIKE 'Local shared attachment.%'").get().n,1);
  const download=await page.request.get(await page.locator('.panel-message.outgoing a[href*="/attachments/"]').last().getAttribute('href'));
  assert.equal(download.status(),200);assert.deepEqual(await download.body(),attachment);
  await page.goto(origin+'/admin/#emails/channel-mail-fixture');await page.waitForSelector('.panel-reply');
  await page.goto(origin+'/admin/#chats/local-thread-0');await page.waitForSelector('.panel-reply');
  await page.reload();await page.waitForSelector('.panel-reply');
  assert.equal(await page.locator('.panel-message.outgoing').filter({hasText:'Local shared attachment.'}).count(),1);
  await page.locator('.panel-message.outgoing a[href="'+legacyURL+'?preview"]').waitFor();
  const persistedChat=page.locator('.panel-message.outgoing').filter({hasText:'Local shared attachment.'});
  assert.ok((await persistedChat.locator('time').textContent()).includes('Lacquera'));
  const persistedOriginal=await page.request.get(await persistedChat.locator('a').last().getAttribute('href'));
  assert.equal(persistedOriginal.status(),200);assert.deepEqual(await persistedOriginal.body(),attachment);
  await page.screenshot({path:path.join(output,'chat-image-attachment.png'),fullPage:true});
  const workbook=Buffer.from(spreadsheet(['Item','Quantity'],[['Local workbook',12]]));
  const workbookMime='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  for(const [channel,thread,text] of [['chat','local-thread-0',''],['email','channel-mail-fixture','Workbook attached.'],['chat','local-thread-0','Workbook with chat text.'],['email','channel-mail-fixture','']]){
    const filename=channel+'-'+(text?'text':'only')+'-records.xlsx';
    await page.goto(origin+'/admin/#'+(channel==='chat'?'chats':'emails')+'/'+thread);await page.waitForSelector('.panel-reply');
    assert.equal(await page.locator('.panel-reply input[type=file]').getAttribute('accept'),null);
    const chooseWorkbook=page.waitForEvent('filechooser');await page.locator('.panel-reply .panel-file-label').click();
    await (await chooseWorkbook).setFiles({name:filename,mimeType:workbookMime,buffer:workbook});
    await page.locator('.panel-reply textarea').fill(text);
    if(channel==='email'){
      mailFailure=true;const failure=page.waitForResponse(response=>response.url().includes('/'+thread+'/messages?channel=email')&&response.status()===502);
      await page.locator('.panel-reply button[type=submit]').click();await failure;
      await page.waitForFunction(()=>!document.querySelector('.panel-reply button[type=submit]').disabled);
      assert.equal(sql.prepare("SELECT count(*) n FROM chat_messages WHERE thread_id=? AND body LIKE ?").get(thread,'%'+filename+'%').n,0);
      mailFailure=false;
    }
    await page.locator('.panel-reply button[type=submit]').click();
    const record=page.locator('.panel-message.outgoing').filter({hasText:filename});
    await record.locator('a').waitFor();assert.equal(await record.locator('a[href*="preview"]').count(),0);
    await page.reload();await page.waitForSelector('.panel-reply');assert.equal(await record.count(),1);
    const original=await page.request.get(await record.locator('a').getAttribute('href'));
    assert.equal(original.status(),200);assert.deepEqual(await original.body(),workbook);
    assert.equal(original.headers()['content-type'],workbookMime);
    assert.ok(original.headers()['content-disposition'].includes(filename));
    if(channel==='chat'){
      const url=await record.locator('a').getAttribute('href');
      const customer=await handleStudio(new Request(url,{headers:{cookie:'lacquera_visitor='+visitorToken}}),{DB},null);
      assert.equal(customer.status,200);assert.deepEqual(Buffer.from(await customer.arrayBuffer()),workbook);
      assert.equal(customer.headers.get('content-type'),workbookMime);
    }
    if(channel==='email'){assert.equal(mailPayloads.at(-1).body.attachments[0].content_type,workbookMime);assert.equal(mailPayloads.at(-1).key,mailPayloads.at(-2).key);}
    await page.screenshot({path:path.join(output,channel+'-xlsx-attachment.png'),fullPage:true});
  }
  const mixedFiles=[
    {name:'mixed.png',mimeType:'image/png',buffer:attachment},
    {name:'mixed.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.7\nLocal PDF fixture')},
    {name:'mixed.xlsx',mimeType:workbookMime,buffer:workbook},
    {name:'remove-me.txt',mimeType:'text/plain',buffer:Buffer.from('Remove this selected file')},
    {name:'active.html',mimeType:'text/html',buffer:Buffer.from('<script>throw new Error("must not execute")</script>')},
    {name:'NO_EXTENSION',mimeType:'application/octet-stream',buffer:Buffer.from('No extension original bytes')},
  ];
  for(const [channel,thread] of [['chat','local-thread-0'],['email','channel-mail-fixture']]){
    await page.goto(origin+'/admin/#'+(channel==='chat'?'chats':'emails')+'/'+thread);await page.waitForSelector('.panel-reply');
    assert.equal(await page.locator('.panel-reply input[type=file]').evaluate(input=>input.multiple),true);
    const chooseMany=page.waitForEvent('filechooser');await page.locator('.panel-reply .panel-file-label').click();
    await (await chooseMany).setFiles(mixedFiles);
    await page.locator('h1').click();
    await page.waitForTimeout(6200);
    assert.equal(await page.locator('.panel-reply .panel-file-name>div').count(),6);
    await page.locator('.panel-reply .panel-file-name>div').filter({hasText:'remove-me.txt'}).getByRole('button').click();
    assert.equal(await page.locator('.panel-reply input[type=file]').evaluate(input=>input.files.length),5);
    const sharedCount=sql.prepare('SELECT count(*) n FROM admin_shared_files').get().n;
    const endpoint=origin+'/api/studio/admin/threads/'+thread+'/messages?channel='+channel;
    if(channel==='chat')await page.route(endpoint,async route=>{await new Promise(resolve=>setTimeout(resolve,6200));await route.fetch();await route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({error:'Local multi-file lost response.'})});},{times:1});
    else mailFailure=true;
    const failed=page.waitForResponse(response=>response.url()===endpoint&&response.status()===(channel==='chat'?503:502));
    await page.locator('.panel-reply button[type=submit]').click();await page.locator('h1').click();await failed;
    await page.waitForFunction(()=>!document.querySelector('.panel-reply button[type=submit]').disabled);
    assert.equal(await page.locator('.panel-reply input[type=file]').evaluate(input=>input.files.length),5);
    mailFailure=false;await page.locator('.panel-reply button[type=submit]').click();
    const record=page.locator('.panel-message.outgoing').filter({hasText:'NO_EXTENSION'});
    await record.locator('a').first().waitFor();
    await page.goto(origin+'/admin/#'+(channel==='chat'?'emails/channel-mail-fixture':'chats/local-thread-1'));await page.waitForSelector('.panel-reply');
    await page.goto(origin+'/admin/#'+(channel==='chat'?'chats':'emails')+'/'+thread);await page.waitForSelector('.panel-reply');
    await page.reload();await page.waitForSelector('.panel-reply');
    assert.equal(await record.count(),1);assert.ok(!(await record.textContent()).includes('remove-me.txt'));
    for(const file of mixedFiles.filter(file=>file.name!=='remove-me.txt')){
      const link=record.locator('a').filter({hasText:file.name}).last();
      const download=await page.request.get(await link.getAttribute('href'));
      assert.equal(download.status(),200);assert.deepEqual(await download.body(),file.buffer);
      assert.ok(download.headers()['content-disposition'].startsWith('attachment;'));
      assert.ok(download.headers()['content-disposition'].includes(file.name));
      assert.equal(download.headers()['x-content-type-options'],'nosniff');
      if(['active.html','NO_EXTENSION'].includes(file.name)){
        assert.equal(download.headers()['content-type'],'application/octet-stream');
        const preview=await page.request.get((await link.getAttribute('href'))+'?preview');assert.equal(preview.status(),415);
        if(channel==='chat'){
          const customer=await handleStudio(new Request(await link.getAttribute('href'),{headers:{cookie:'lacquera_visitor='+visitorToken}}),{DB},null);
          assert.equal(customer.status,200);assert.deepEqual(Buffer.from(await customer.arrayBuffer()),file.buffer);
          assert.equal(customer.headers.get('content-type'),'application/octet-stream');
        }
      }
    }
    assert.equal(await record.locator('a[href*="preview"]').count(),2);
    assert.equal(sql.prepare("SELECT count(*) n FROM chat_messages WHERE thread_id=? AND body LIKE '%NO_EXTENSION%'").get(thread).n,1);
    if(channel==='chat')assert.equal(sql.prepare('SELECT count(*) n FROM admin_shared_files').get().n,sharedCount+5);
    else{assert.equal(mailPayloads.at(-1).body.attachments.length,5);assert.deepEqual(mailPayloads.at(-1).body,mailPayloads.at(-2).body);}
    await page.screenshot({path:path.join(output,channel+'-multiple-attachments.png'),fullPage:true});
  }
  await page.goto(origin+'/admin/#emails/channel-mail-fixture');await page.waitForSelector('.panel-reply');
  await page.locator('.panel-reply textarea').fill('Local diagnostic retry.');
  mailDiagnosticFailure=true;
  await page.locator('.panel-reply button[type=submit]').click();
  await page.waitForFunction(()=>document.querySelector('#panel-status').textContent.includes('EMAIL_PROVIDER_QUOTA'));
  const diagnostic=await page.locator('#panel-status').textContent();
  assert.ok(diagnostic.includes('额度已用完'));assert.ok(diagnostic.includes('HTTP 502'));assert.ok(diagnostic.includes('Resend 429'));
  assert.ok(!diagnostic.includes('Private provider'));assert.ok(!diagnostic.includes('操作未完成'));
  assert.equal(sql.prepare("SELECT count(*) n FROM chat_messages WHERE body='Local diagnostic retry.'").get().n,0);
  await page.screenshot({path:path.join(output,'email-send-diagnostic-zh.png'),fullPage:true});
  mailDiagnosticFailure=false;await page.locator('.panel-reply button[type=submit]').click();
  await page.waitForFunction(()=>[...document.querySelectorAll('.panel-message.outgoing')].some(node=>node.textContent.includes('Local diagnostic retry.')));
  await page.locator('.panel-reply textarea').fill('Local field diagnostic.');
  mailFieldFailure=true;await page.locator('.panel-reply button[type=submit]').click();
  await page.waitForFunction(()=>document.querySelector('#panel-status').textContent.includes('fields=to'));
  const fieldDiagnostic=await page.locator('#panel-status').textContent();
  assert.ok(fieldDiagnostic.includes('EMAIL_PROVIDER_VALIDATION'));assert.ok(fieldDiagnostic.includes('Resend 422'));assert.ok(!fieldDiagnostic.includes('private-provider-address'));
  await page.screenshot({path:path.join(output,'email-send-field-diagnostic-zh.png'),fullPage:true});
  mailFieldFailure=false;await page.locator('.panel-reply button[type=submit]').click();
  await page.waitForFunction(()=>[...document.querySelectorAll('.panel-message.outgoing')].some(node=>node.textContent.includes('Local field diagnostic.')));
  for(const withText of [false,true]){
    await page.goto(origin+'/admin/#emails');await page.waitForSelector('.panel-heading');
    await page.getByRole('button',{name:'新邮件',exact:true}).click();
    const compose=page.locator('dialog[open]'),subject=withText?'Compose with body':'Compose attachments only';
    await compose.locator('[name=to]').fill('compose@example.invalid');
    await compose.locator('[name=subject]').fill(subject);
    const picker=compose.locator('input[type=file]');
    assert.equal(await picker.evaluate(input=>input.multiple),true);assert.equal(await picker.getAttribute('accept'),null);
    if(!withText){
      const before=mailPayloads.length;await compose.locator('button[type=submit]').click();
      assert.equal(await compose.locator('textarea').evaluate(input=>input.validity.valueMissing),true);assert.equal(mailPayloads.length,before);
      const oversized=[{name:'large-one.bin',mimeType:'application/octet-stream',buffer:Buffer.alloc(4*1024*1024)},{name:'large-two.bin',mimeType:'application/octet-stream',buffer:Buffer.alloc(4*1024*1024+1)}];
      const largeChooser=page.waitForEvent('filechooser');await compose.locator('.panel-file-label').click();await (await largeChooser).setFiles(oversized);
      await compose.locator('button[type=submit]').click();
      await page.waitForFunction(()=>document.querySelector('dialog [role=status]').textContent.includes('8 MB'));
      assert.equal(mailPayloads.length,before);assert.equal(await picker.evaluate(input=>input.files.length),2);
    }
    const chooseCompose=page.waitForEvent('filechooser');await compose.locator('.panel-file-label').click();await (await chooseCompose).setFiles(mixedFiles);
    await compose.locator('.panel-file-name>div').filter({hasText:'remove-me.txt'}).getByRole('button').click();
    assert.equal(await compose.locator('[role=status]').textContent(),'');
    assert.equal(await picker.evaluate(input=>input.files.length),5);
    assert.equal(await compose.locator('textarea').getAttribute('required'),null);
    if(withText)await compose.locator('textarea').fill('Keep the administrator message exactly as entered.');
    await page.screenshot({path:path.join(output,withText?'new-email-attachments-text-zh.png':'new-email-attachments-only-zh.png'),fullPage:true});
    const endpoint=origin+'/api/studio/admin/compose-email',payloadsBefore=mailPayloads.length;
    if(withText)await page.route(endpoint,async route=>{await route.fetch();await route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({error:'Local lost compose response.'})});},{times:1});
    else mailFailure=true;
    const failed=page.waitForResponse(response=>response.url()===endpoint&&response.status()===(withText?503:502));
    await compose.locator('button[type=submit]').click();await failed;
    await page.waitForFunction(()=>document.querySelector('dialog[open] button[type=submit]')?.disabled===false);
    assert.equal(await picker.evaluate(input=>input.files.length),5);assert.equal(await compose.locator('[name=subject]').inputValue(),subject);
    assert.equal(sql.prepare('SELECT count(*) n FROM chat_messages m JOIN chat_threads t ON t.id=m.thread_id WHERE t.subject=?').get(subject).n,withText?1:0);
    const sentDraft=mailPayloads.at(-1),firstKey=sentDraft.key;
    assert.equal(sentDraft.body.attachments.length,5);assert.equal(sentDraft.body.text,withText?'Keep the administrator message exactly as entered.':'');
    assert.equal(sentDraft.body.html,withText?undefined:'<div></div>');
    mailFailure=false;await compose.locator('button[type=submit]').click();
    await page.waitForFunction(()=>!document.querySelector('dialog[open]')&&location.hash.startsWith('#emails/mail-'));
    await page.waitForSelector('.panel-message.outgoing a');
    const thread=decodeURIComponent(await page.evaluate(()=>location.hash.split('/')[1]));
    assert.equal(mailPayloads.length,payloadsBefore+(withText?1:2));
    assert.equal(mailPayloads.at(-1).key,firstKey);assert.deepEqual(mailPayloads.at(-1).body,sentDraft.body);
    await page.goto(origin+'/admin/#chats/local-thread-0');await page.waitForSelector('.panel-reply');
    await page.goto(origin+'/admin/#emails/'+thread);await page.waitForSelector('.panel-reply');await page.reload();await page.waitForSelector('.panel-reply');
    const record=page.locator('.panel-message.outgoing').filter({hasText:'NO_EXTENSION'});assert.equal(await record.count(),1);
    assert.ok(!(await record.textContent()).includes('remove-me.txt'));assert.ok(await record.locator('time').textContent());
    for(const file of mixedFiles.filter(file=>file.name!=='remove-me.txt')){
      const address=await record.locator('a').filter({hasText:file.name}).last().getAttribute('href');
      const original=await page.request.get(address);assert.equal(original.status(),200);assert.deepEqual(await original.body(),file.buffer);
      assert.ok(original.headers()['content-disposition'].startsWith('attachment;'));assert.equal(original.headers()['x-content-type-options'],'nosniff');
      assert.equal((await handleStudio(new Request(new URL(address,origin)),{DB},null)).status,401);
    }
    assert.equal(sql.prepare('SELECT count(*) n FROM chat_messages WHERE thread_id=?').get(thread).n,1);
    await page.screenshot({path:path.join(output,withText?'new-email-sent-text-zh.png':'new-email-sent-only-zh.png'),fullPage:true});
  }
  await page.selectOption('#panel-language','en');await page.waitForSelector('.panel-heading');
  await page.getByRole('button',{name:'New email',exact:true}).click();
  assert.equal(await page.locator('dialog .panel-file-label').textContent(),'Attach file');
  await page.screenshot({path:path.join(output,'new-email-attachments-en.png'),fullPage:true});
  await page.locator('dialog').getByRole('button',{name:'Cancel',exact:true}).click();
  await page.selectOption('#panel-language','zh-CN');await page.waitForSelector('.panel-heading');
  await page.goto(origin+'/admin/legacy.html?embedded=1#shipping');await page.waitForSelector('[data-panel=shipping] .shipping-card');
  assert.ok((await page.locator('[data-panel=shipping]').textContent()).includes('物流设置'));
  const quick=await page.locator('#quick-reply option').evaluateAll(nodes=>nodes.map(n=>({label:n.textContent,value:n.value})));
  const acknowledgement=quick.find(option=>option.value.startsWith('Thank you for contacting Lacquera.'));
  assert.ok(acknowledgement.label.includes('英文'));assert.ok(acknowledgement.value.startsWith('Thank you for contacting Lacquera.'));
  await page.goto(origin+'/admin/legacy.html?embedded=1#payments');await page.waitForSelector('#paypal-form');assert.ok((await page.locator('#paypal-form').textContent()).includes('正式环境'));
  role='readonly';sql.exec('DELETE FROM chat_rate_limits');
  await page.goto(origin+'/admin/#orders/LQ-261208-TEST00');await page.waitForSelector('.panel-status-cards');
  assert.equal(await page.locator('.panel-status-cards select').count(),0);assert.equal(await page.locator('.panel-note-form').count(),0);
  assert.equal(await page.locator('.panel-heading button').first().isDisabled(),true);
  await page.goto(origin+'/admin/#emails');await page.waitForSelector('.panel-heading');
  assert.equal(await page.getByRole('button',{name:'新邮件',exact:true}).isDisabled(),true);
  for(const width of [390,768,1024]){
    await page.setViewportSize({width,height:900});
    for(const route of ['orders','orders/LQ-261208-TEST00','customers','chats/local-thread-0','emails/channel-mail-fixture']){
      await page.goto(origin+'/admin/#'+route);await page.locator('.panel-heading').waitFor();
      await page.waitForSelector('#panel-content[aria-busy=false]');
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),`${route} overflows at ${width}px`);
    }
  }
  await page.goto('about:blank');
  signedIn=false;setup=true;
  await page.goto(origin+'/admin/login/');await page.waitForFunction(()=>!document.querySelector('#login-submit').disabled);
  assert.equal(await page.locator('#login-heading').textContent(),'启用管理后台。');
  await page.locator('#activation').fill('a'.repeat(64));await page.locator('#password').fill('local-test-password-123');await page.locator('#confirm').fill('mismatch');
  await page.locator('#login-submit').click();assert.equal(await page.locator('#login-status').textContent(),'两次输入的密码不一致。');
  await page.locator('#confirm').fill('local-test-password-123');await page.locator('#login-submit').click();await page.waitForFunction(()=>document.querySelector('#login-status').textContent.includes('邮箱或密码不正确'));
  assert.equal(await page.locator('#login-submit').isEnabled(),true);
  await page.screenshot({path:path.join(output,'login-zh.png'),fullPage:true});
  assert.deepEqual(errors,[]);
  if(process.env.VERIFY_DESIGN_QUANTITIES){
    signedIn=true;setup=false;role='admin';sql.exec('DELETE FROM chat_rate_limits');
    const {verifyDesignBrowser}=await import('./verify-design-browser.mjs');
    await verifyDesignBrowser({browser,origin,sql,output,paymentAmount:()=>paypalAmount});
  }
  if(process.env.VERIFY_SAMPLE_CHECKOUT){
    signedIn=true;setup=false;role='admin';sql.exec('DELETE FROM chat_rate_limits');
    const {verifySamplePayment}=await import('./verify-sample-payment.mjs');
    await verifySamplePayment({browser,origin,sql,output,paymentAmount:()=>paypalAmount,paperMass,siteFreightCny});
  }
  console.log('Mock signed-in four-screen, status confirmation, private note, EN/zh-CN, unchanged customer messages, legacy settings, readonly and login browser checks passed.');
  console.log('Screenshots:',output);
}finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));sql.close();globalThis.fetch=originalFetch;}
