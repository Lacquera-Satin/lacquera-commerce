// All fixtures and writes stay in an in-memory SQLite database.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {DatabaseSync} from 'node:sqlite';
import {createHash, randomUUID} from 'node:crypto';
import {build} from 'esbuild';

const bundled=await build({entryPoints:['server/studio.ts'],bundle:true,platform:'node',format:'esm',write:false});
const {handleStudio}=await import('data:text/javascript;base64,'+Buffer.from(bundled.outputFiles[0].contents).toString('base64'));
const sql=new DatabaseSync(':memory:');
for(const name of ['0001_chat.sql','0042_shop_orders.sql','0043_order_payment.sql','0045_customer_accounts.sql','0050_admin_order_notes.sql','0051_studio_workflows.sql'])sql.exec(await readFile(`migrations/${name}`,'utf8'));
const DB={
 prepare(query){let args=[];return {bind(...values){args=values;return this;},async first(){return sql.prepare(query).get(...args)||null;},async all(){return {results:sql.prepare(query).all(...args)};},async run(){return {meta:{changes:Number(sql.prepare(query).run(...args).changes)}};}};},
 async batch(statements){sql.exec('BEGIN');try{const results=[];for(const statement of statements)results.push(await statement.run());sql.exec('COMMIT');return results;}catch(error){sql.exec('ROLLBACK');throw error;}}
};
const token='b'.repeat(64),other='c'.repeat(64),hash=value=>createHash('sha256').update(value).digest('hex');
sql.prepare('INSERT INTO chat_visitors(id,token_hash,created_at) VALUES(?,?,?)').run('visitor',hash(token),1);
sql.prepare('INSERT INTO chat_visitors(id,token_hash,created_at) VALUES(?,?,?)').run('other',hash(other),1);
for(const [id,subject] of [['quote-thread','Business card quotation'],['sample-thread','Free Sample Kit request'],['order-thread','Order'],['manual-thread','A new project']]){
 sql.prepare("INSERT INTO chat_threads(id,visitor_id,name,email,subject,context,status,created_at,updated_at,request_key) VALUES(?,'visitor','Test','test@example.invalid',?,'Test brief','open',?,?,?)").run(id,subject,Date.now(),Date.now(),id);
}
sql.prepare("INSERT INTO shop_orders(order_no,thread_id,email,name,items,subtotal,total,status,created_at,updated_at) VALUES('LQ-TEST','order-thread','test@example.invalid','Test','[]',25,25,'awaiting_proof',?,?)").run(Date.now(),Date.now());
const origin='https://studio.example.invalid',env={DB},admin={email:'admin@example.invalid'};
async function request(path,data,{user=admin,cookie='',requestOrigin=origin}={}){
 const req=new Request(origin+'/api/studio/'+path,{method:data===undefined?'GET':'POST',headers:{...(cookie?{cookie}:{}),...(data===undefined?{}:{origin:requestOrigin,'content-type':'application/json'})},body:data===undefined?undefined:JSON.stringify(data)});
 const response=await handleStudio(req,env,user);return {status:response.status,body:await response.json()};
}
assert.equal((await request('admin/workflows/overview',undefined,{user:null})).status,401);
assert.equal((await request('admin/workflows/quote/quote-thread',{amount:'12'},{requestOrigin:'https://other.invalid'})).status,403);
assert.equal((await request('admin/workflows/quote/quote-thread',{amount:'-1'})).status,400);
assert.equal((await request('admin/workflows/classify/manual-thread',{kind:'quote'})).status,200);
assert.equal((await request('admin/workflows/classify/manual-thread',{kind:'sample'})).status,409);
assert.equal((await request('admin/workflows/classify/order-thread',{kind:'quote'})).status,404);
assert.ok((await request('admin/workflows/requests?kind=quote')).body.requests.some(r=>r.id==='manual-thread'));
const quoteId=randomUUID();
assert.equal((await request('admin/workflows/quote/quote-thread',{amount:'12.50',clientId:quoteId})).status,200);
assert.equal((await request('admin/workflows/quote/quote-thread',{amount:'12.50',clientId:quoteId})).status,200);
assert.equal((await request('admin/workflows/quote/quote-thread',{amount:'13.00',clientId:quoteId})).status,409);
assert.equal(sql.prepare("SELECT count(*) n FROM chat_messages WHERE thread_id='quote-thread'").get().n,1);
assert.match(sql.prepare("SELECT body FROM chat_messages WHERE thread_id='quote-thread'").get().body,/USD 12\.50/);
assert.equal((await request('admin/workflows/sample/sample-thread/address',{address:'Local address'})).status,200);
assert.equal((await request('admin/workflows/sample/sample-thread',{address:'Local address',carrier:'Test',tracking:''})).status,400);
assert.equal((await request('admin/workflows/sample/sample-thread',{address:'Local address',carrier:'Test',tracking:'ABC'})).status,200);
assert.equal((await request('admin/workflows/sample/sample-thread',{address:'Local address',carrier:'Test',tracking:'ABC'})).status,409);
assert.equal((await request('admin/workflows/order/LQ-TEST/production',{})).status,409);
assert.equal((await request('admin/workflows/order/LQ-TEST/proof',{proof:'http://example.invalid'})).status,400);
assert.equal((await request('admin/workflows/order/LQ-TEST/proof',{proof:'https://example.invalid/first'})).status,200);
let guest=await request('threads/order-thread',undefined,{user:null,cookie:`lacquera_visitor=${token}`});
const stale=guest.body.proof.proof_revision;
assert.equal((await request('admin/workflows/order/LQ-TEST/proof',{proof:'https://example.invalid/second'})).status,200);
guest=await request('threads/order-thread',undefined,{user:null,cookie:`lacquera_visitor=${token}`});
const revision=guest.body.proof.proof_revision;
assert.equal((await request('threads/order-thread/proof-approve',{revision},{user:null,cookie:`lacquera_visitor=${other}`})).status,404);
assert.equal((await request('threads/order-thread/proof-approve',{revision:stale},{user:null,cookie:`lacquera_visitor=${token}`})).status,409);
assert.equal((await request('threads/order-thread/proof-approve',{revision},{user:null,cookie:`lacquera_visitor=${token}`})).status,200);
assert.equal((await request('admin/workflows/order/LQ-TEST/production',{})).status,409);
sql.prepare("UPDATE shop_orders SET paid_at=1,paid_by='local-test' WHERE order_no='LQ-TEST'").run();
assert.equal((await request('admin/workflows/order/LQ-TEST/production',{})).status,200);
assert.equal((await request('admin/workflows/order/LQ-TEST/ship',{carrier:'Test',tracking:'ABC'})).status,200);
assert.equal((await request('admin/workflows/order/LQ-TEST/proof',{proof:'https://example.invalid/third'})).status,409);
assert.equal((await request('admin/order-note/LQ-TEST',{note:'Private note'})).status,200);
assert.equal((await request('admin/order-search?q=LQ-TEST')).body.orders[0].note,'Private note');
assert.equal((await request('admin/settings',{contactEmail:'not-an-email'})).status,400);
assert.equal((await request('admin/settings',{contactEmail:'studio@example.invalid',samplesEnabled:false,freeShipping:'100',announcement:'Hello',quickReply:'Thanks'})).status,200);
const settings=(await request('settings',undefined,{user:null})).body;
assert.equal(settings.samplesEnabled,false);assert.equal(settings.freeShipping,100);assert.equal(settings.contactEmail,'studio@example.invalid');
const disabled=await request('threads',{name:'Test',subject:'Free Sample Kit request',message:'Please send',clientId:randomUUID()},{user:null,cookie:`lacquera_visitor=${token}`});
assert.equal(disabled.status,403);
const stats=(await request('admin/workflows/insights')).body;
assert.equal(stats.counts.samples,1);assert.equal(stats.counts.shipped,1);assert.equal(stats.weeks.length,12);
assert.equal((await request('admin/workflows/customers')).body.customers[0].type,'guest');
sql.prepare("INSERT INTO customer_accounts(id,email,password_hash,password_salt,password_iterations,name,created_at,updated_at) VALUES('account','test@example.invalid','hash','salt',1,'Registered',1,1)").run();
sql.prepare("INSERT INTO customer_order_links(order_no,customer_id,linked_at) VALUES('LQ-TEST','account',1)").run();
sql.prepare("INSERT INTO shop_orders(order_no,thread_id,email,name,items,subtotal,total,status,created_at,updated_at) VALUES('LQ-GUEST','order-thread','test@example.invalid','Guest','[]',10,10,'awaiting_proof',1,1)").run();
const customers=(await request('admin/workflows/customers')).body.customers;
assert.equal(customers.length,2);
assert.equal(customers.find(c=>c.type==='account').orders,1);
assert.equal(customers.find(c=>c.type==='guest').orders,1);
assert.equal((await request('admin/workflows/customer-orders?type=account&id=account')).body.orders[0].order_no,'LQ-TEST');
assert.equal((await request('admin/workflows/customer-orders?type=guest&id=test%40example.invalid')).body.orders[0].order_no,'LQ-GUEST');
for(let i=0;i<105;i++){
 const id='pagination-'+String(i).padStart(3,'0');
 sql.prepare("INSERT INTO chat_threads(id,visitor_id,name,email,subject,context,status,created_at,updated_at,request_key) VALUES(?,'visitor','Paging','page@example.invalid','Business card quotation','','open',1,1,?)").run(id,id);
 sql.prepare("INSERT INTO shop_orders(order_no,thread_id,email,name,items,subtotal,total,status,created_at,updated_at) VALUES(?,'order-thread','page@example.invalid','Paging','[]',1,1,'awaiting_proof',1,1)").run('LQ-PAGE-'+i);
}
const first=(await request('admin/workflows/requests?kind=quote&state=pending')).body;
const next=(await request('admin/workflows/requests?kind=quote&state=pending&offset=100')).body;
assert.equal(first.requests.length,100);assert.equal(first.hasMore,true);assert.ok(next.requests.length>0);
assert.equal(new Set([...first.requests,...next.requests].map(r=>r.id)).size,first.requests.length+next.requests.length);
const firstOrders=(await request('admin/order-search?q=Paging')).body,nextOrders=(await request('admin/order-search?q=Paging&offset=100')).body;
assert.equal(firstOrders.orders.length,100);assert.equal(firstOrders.hasMore,true);assert.equal(nextOrders.orders.length,5);
const firstTasks=(await request('admin/workflows/overview?kind=quotes')).body,nextTasks=(await request('admin/workflows/overview?kind=quotes&offset=100')).body;
assert.equal(firstTasks.tasks.length,100);assert.equal(firstTasks.hasMore,true);assert.ok(nextTasks.tasks.length>0);
const firstCustomerOrders=(await request('admin/workflows/customer-orders?type=guest&id=page%40example.invalid')).body;
const nextCustomerOrders=(await request('admin/workflows/customer-orders?type=guest&id=page%40example.invalid&offset=100')).body;
assert.equal(firstCustomerOrders.orders.length,100);assert.equal(firstCustomerOrders.hasMore,true);assert.equal(nextCustomerOrders.orders.length,5);
for(let i=0;i<105;i++)sql.prepare("INSERT INTO customer_accounts(id,email,password_hash,password_salt,password_iterations,created_at,updated_at) VALUES(?,?, 'hash','salt',1,1,1)").run('paging-account-'+i,`paging-${i}@example.invalid`);
const firstCustomers=(await request('admin/workflows/customers')).body,nextCustomers=(await request('admin/workflows/customers?offset=100')).body;
assert.equal(firstCustomers.customers.length,100);assert.equal(firstCustomers.hasMore,true);assert.ok(nextCustomers.customers.length>0);
assert.equal(new Set([...firstCustomers.customers,...nextCustomers.customers].map(c=>c.type+':'+c.id)).size,firstCustomers.customers.length+nextCustomers.customers.length);
console.log('Studio workflow, authorization, approval, settings and reporting checks passed.');
