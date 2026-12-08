import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {chromium} from 'playwright';
import {nodeTestBundle} from './node-test-bundle.mjs';

const bundled=await nodeTestBundle('server/studio.ts');
const {handleStudio}=await import('data:text/javascript;base64,'+Buffer.from(bundled.outputFiles[0].contents).toString('base64'));
const sql=new DatabaseSync(':memory:');
for(const name of ['0001_chat.sql','0042_shop_orders.sql','0043_order_payment.sql','0045_customer_accounts.sql','0050_admin_order_notes.sql','0051_studio_workflows.sql'])sql.exec(await readFile(`migrations/${name}`,'utf8'));
const DB={
  prepare(query){let args=[];return{bind(...values){args=values.map(v=>v instanceof ArrayBuffer?new Uint8Array(v):v);return this;},async first(column){const row=sql.prepare(query).get(...args);return column?row?.[column]??null:row||null;},async all(){return{results:sql.prepare(query).all(...args)};},async run(){return{meta:{changes:Number(sql.prepare(query).run(...args).changes)}};}};},
  async batch(statements){sql.exec('BEGIN');try{const rows=[];for(const s of statements)rows.push(await s.run());sql.exec('COMMIT');return rows;}catch(e){sql.exec('ROLLBACK');throw e;}},
};
const now=Date.parse('2026-12-08T16:30:00Z'),customerEmail='local@example.invalid';
sql.prepare("INSERT INTO chat_visitors VALUES('local-visitor',?,?)").run('a'.repeat(64),now);
for(let i=0;i<6;i++){
  const thread='local-thread-'+i;
  sql.prepare("INSERT INTO chat_threads(id,visitor_id,name,email,subject,context,status,created_at,updated_at,request_key) VALUES(?,'local-visitor',?,?,?,?, 'open',?,?,?)").run(thread,'Local test customer '+i,i?`local${i}@example.invalid`:customerEmail,'Order LQ-261208-TEST0'+i,'Ship to: Local test customer, Local street, GB',now,now,thread);
  sql.prepare("INSERT INTO shop_orders(order_no,thread_id,email,name,country,items,subtotal,shipping,total,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,'awaiting_proof',?,?)").run('LQ-261208-TEST0'+i,thread,i?`local${i}@example.invalid`:customerEmail,'Local test customer '+i,'GB',JSON.stringify([{id:'paper-stickers',sel:{qty:100,material:'Coated paper',shape:'round',size:'2 × 2 in'},total:20.23}]),20.23,13.39,33.62,now,now);
  sql.prepare("INSERT INTO chat_messages(thread_id,sender,body,created_at,client_id) VALUES(?,'visitor','Please keep the original customer message in English.',?,?)").run(thread,now,thread);
}
let role='admin',signedIn=true,setup=false;
const contentTypes={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml'};
const root=path.resolve('public');
const server=http.createServer(async(req,res)=>{
  try{
    const url=new URL(req.url,'http://127.0.0.1'),origin='http://127.0.0.1:'+server.address().port;
    if(url.pathname==='/api/studio/auth'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({admin:signedIn,signedIn,email:customerEmail,role,setupRequired:setup}));return;}
    if(['/api/studio/login','/api/studio/setup'].includes(url.pathname)){res.statusCode=401;res.setHeader('Content-Type','application/json');res.end(JSON.stringify({error:'The email or password is incorrect.'}));return;}
    if(url.pathname.startsWith('/api/studio/')){
      const chunks=[];for await(const chunk of req)chunks.push(chunk);
      const body=Buffer.concat(chunks);
      const response=await handleStudio(new Request(origin+req.url,{method:req.method,headers:req.headers,body:body.length?body:undefined}),{DB},signedIn?{email:customerEmail,role}:null);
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
  assert.equal(sql.prepare("SELECT count(*) n FROM chat_messages WHERE body='Private local note'").get().n,0);
  await page.locator('#panel-language').selectOption('zh-CN');await page.waitForSelector('.panel-reply');
  assert.equal(await page.locator('html').getAttribute('lang'),'zh-CN');assert.equal(await page.locator('h1').textContent(),'消息中心');
  assert.ok((await page.locator('.panel-message-list').textContent()).includes('Please keep the original customer message in English.'));
  await page.screenshot({path:path.join(output,'messages-zh.png'),fullPage:true});
  for(const [route,selector,file] of [['orders','.panel-summary','orders-zh.png'],['orders/LQ-261208-TEST00','.panel-status-cards','order-detail-zh.png'],['customers','.panel-customer-columns','customers-zh.png']]){
    await page.goto(origin+'/admin/#'+route);await page.waitForSelector(selector);if(route==='customers'){await page.locator('.panel-table tbody a').first().click();await page.waitForSelector('.panel-customer-title');}
    await page.screenshot({path:path.join(output,file),fullPage:true});
  }
  await page.goto(origin+'/admin/#messages/local-thread-0');await page.waitForSelector('.panel-reply');
  const attachment=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j8n8AAAAASUVORK5CYII=','base64');
  await page.locator('.panel-reply input[type=file]').setInputFiles({name:'local-shared.png',mimeType:'image/png',buffer:attachment});
  await page.locator('.panel-reply textarea').fill('Local shared attachment.');
  await page.locator('.panel-reply button[type=submit]').click();await page.waitForSelector('.panel-message.outgoing a[href*="/attachments/"]');
  const download=await page.request.get(await page.locator('.panel-message.outgoing a[href*="/attachments/"]').getAttribute('href'));
  assert.equal(download.status(),200);assert.deepEqual(await download.body(),attachment);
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
  for(const width of [390,768,1024]){
    await page.setViewportSize({width,height:900});
    for(const route of ['orders','orders/LQ-261208-TEST00','customers','messages/local-thread-0']){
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
  console.log('Mock signed-in four-screen, status confirmation, private note, EN/zh-CN, unchanged customer messages, legacy settings, readonly and login browser checks passed.');
  console.log('Screenshots:',output);
}finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));sql.close();}
