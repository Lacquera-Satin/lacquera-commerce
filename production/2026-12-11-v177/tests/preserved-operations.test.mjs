import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
const operations=await import('../generated/order-operations.mjs').catch(()=>({}));
const no='LQ-261210-ABCDEF';
function database(){
 const raw=new DatabaseSync(':memory:');
 raw.exec(`CREATE TABLE shop_order_discounts(order_no TEXT PRIMARY KEY,customer_id TEXT,discount REAL,code TEXT);
 CREATE TABLE shop_orders(order_no TEXT PRIMARY KEY,thread_id TEXT,name TEXT,email TEXT,items TEXT,total REAL,subtotal REAL,shipping REAL,status TEXT,paid_at INTEGER,created_at INTEGER,updated_at INTEGER);
 CREATE TABLE chat_threads(id TEXT PRIMARY KEY,context TEXT,status TEXT,updated_at INTEGER);
 CREATE TABLE customer_order_links(customer_id TEXT,order_no TEXT);
 CREATE TABLE studio_order_workflows(order_no TEXT PRIMARY KEY,stage TEXT,carrier TEXT,tracking TEXT,updated_at INTEGER,approved_at INTEGER,proof TEXT,proof_revision TEXT);
 CREATE TABLE admin_order_state(order_no TEXT PRIMARY KEY,payment_status TEXT,file_status TEXT,production_status TEXT,shipping_status TEXT,updated_by TEXT,updated_at INTEGER);
 CREATE TABLE checkout_requests(order_no TEXT,payment_url TEXT);
 CREATE TABLE chat_messages(id INTEGER PRIMARY KEY AUTOINCREMENT,thread_id TEXT,sender TEXT,body TEXT,created_at INTEGER,client_id TEXT,UNIQUE(thread_id,client_id));
 CREATE TABLE admin_audit(id INTEGER PRIMARY KEY,order_no TEXT,thread_id TEXT,customer_email TEXT,operator TEXT,action TEXT,private_note TEXT,created_at INTEGER,request_id TEXT UNIQUE);`);
 raw.prepare('INSERT INTO shop_orders VALUES(?,?,?,?,?,?,?,?,?,?,?,?)').run(no,'thread-1','Avery','avery@example.test','[{"id":"paper-stickers","sel":{"qty":100,"material":"m1"},"total":20}]',30,20,10,'paid',1,1,1);
 raw.exec(`INSERT INTO chat_threads VALUES('thread-1','Ship to: Avery, 10 Oak St, GB\nInternal: never expose','open',1);INSERT INTO customer_order_links VALUES('customer-1','${no}');INSERT INTO studio_order_workflows(order_no,stage,carrier,tracking,updated_at,approved_at) VALUES('${no}','production','','',1,1);`);
 const db={raw,prepare(sql){let values=[];const st={bind(...v){values=v;return st},async first(){return raw.prepare(sql).get(...values)||null},async all(){return {results:raw.prepare(sql).all(...values)}},async run(){const r=raw.prepare(sql).run(...values);return {meta:{changes:Number(r.changes)}}}};return st},async batch(statements){raw.exec('BEGIN');try{const results=[];for(const st of statements)results.push(await st.run());raw.exec('COMMIT');return results}catch(e){raw.exec('ROLLBACK');throw e}}};return db;
}
function request(path,data){return new Request('https://lacqueras.com/api/studio/'+path,{method:data?'POST':'GET',headers:data?{'Content-Type':'application/json',Origin:'https://lacqueras.com'}:{},body:data?JSON.stringify(data):undefined});}
const actor={email:'admin@example.test',role:'admin'};
const deps={readBody:r=>r.json(),describe:i=>({name:'Paper Stickers',specifications:[{label:'Quantity',value:String(i.sel.qty)}]})};
test('customer list is scoped by account and never returns internal context or customer email',async()=>{
 assert.equal(typeof operations.customerOrders,'function');const db=database();
 const mine=await operations.customerOrders(request('orders'),{DB:db},{id:'customer-1'},'orders',deps);
 const text=await mine.text();assert.match(text,/Paper Stickers/);assert.doesNotMatch(text,/never expose|avery@example|thread-1/);
 const other=await operations.customerOrders(request('orders'),{DB:db},{id:'someone-else'},'orders',deps);assert.deepEqual((await other.json()).orders,[]);
});
test('shipment survives delivery failure and stable retry sends only once after success',async()=>{
 assert.equal(typeof operations.adminOrderActions,'function');const db=database();let attempts=0;
 const d={...deps,deliver:async()=>{attempts++;if(attempts===1)throw Error('provider unavailable');return {id:'accepted-1'}}};
 const path='admin/order-actions/'+no+'/ship',data={carrier:'DHL',tracking:'TRACK123',confirmed:true,clientId:'request-123456'};
 const first=await operations.adminOrderActions(request(path,data),{DB:db},actor,path,d);const failed=await first.json();
 assert.equal(failed.shipped,true);assert.equal(failed.emailSent,false);assert.equal(db.raw.prepare('SELECT stage FROM studio_order_workflows').get().stage,'shipped');
 const second=await operations.adminOrderActions(request(path,data),{DB:db},actor,path,d);assert.equal((await second.json()).emailSent,true);
 await operations.adminOrderActions(request(path,data),{DB:db},actor,path,d);assert.equal(attempts,2);
 assert.equal(db.raw.prepare('SELECT count(*) n FROM chat_messages').get().n,1);
});
test('cancelled orders and read-only admins cannot ship or send payment mail',async()=>{
 assert.equal(typeof operations.adminOrderActions,'function');const db=database();let sends=0;const d={...deps,deliver:async()=>{sends++;}};
 const path='admin/order-actions/'+no+'/ship',data={carrier:'UPS',tracking:'123',confirmed:true,clientId:'request-123456'};
 assert.equal((await operations.adminOrderActions(request(path,data),{DB:db},{...actor,role:'readonly'},path,d)).status,403);
 db.raw.exec("UPDATE shop_orders SET status='cancelled'");assert.equal((await operations.adminOrderActions(request(path,data),{DB:db},actor,path,d)).status,409);assert.equal(sends,0);
});
test('payment preview has no delivery side effects, send is idempotent and changed retry conflicts',async()=>{
 assert.equal(typeof operations.adminOrderActions,'function');const db=database();let sends=0;const d={...deps,deliver:async()=>{sends++;return {id:'mail-2'}}};
 const base='admin/order-actions/'+no+'/',data={kind:'balance',amount:'12.50',reason:'Foil adjustment',url:'https://www.paypal.com/invoice/p/#abc',confirmed:true,clientId:'request-123456'};
 const preview=await operations.adminOrderActions(request(base+'payment-preview',data),{DB:db},actor,base+'payment-preview',d);assert.match((await preview.json()).html,/12\.50/);assert.equal(sends,0);
 const send=()=>operations.adminOrderActions(request(base+'payment-send',data),{DB:db},actor,base+'payment-send',d);
 assert.equal((await (await send()).json()).emailSent,true);await send();assert.equal(sends,1);
 const changed=await operations.adminOrderActions(request(base+'payment-send',{...data,amount:'13.50'}),{DB:db},actor,base+'payment-send',d);assert.equal(changed.status,409);assert.equal(sends,1);
 assert.equal(db.raw.prepare('SELECT total FROM shop_orders').get().total,30);
});
test('artwork attachment validates ownership, token, item and production restrictions',async()=>{
 const db=database(),path='orders/'+no+'/artwork';let resolutions=0;
 const d={...deps,resolveArtwork:async token=>{resolutions++;return token==='valid-upload'?{id:'file-1',name:'front.pdf'}:null;}};
 const call=(user,data)=>operations.customerOrders(request(path,data),{DB:db},{id:user},path,d);
 assert.equal((await call('someone-else',{token:'valid-upload',side:'front',itemIndex:0})).status,404);assert.equal(resolutions,0);
 assert.equal((await call('customer-1',{token:'valid-upload',side:'front',itemIndex:0})).status,409);
 db.raw.exec("UPDATE studio_order_workflows SET stage='proofing'");
 assert.equal((await call('customer-1',{token:'expired',side:'front',itemIndex:0})).status,400);
 assert.equal((await call('customer-1',{token:'valid-upload',side:'front',itemIndex:10})).status,400);
 assert.equal((await call('customer-1',{token:'valid-upload',side:'front',itemIndex:0})).status,200);
 assert.equal(JSON.parse(db.raw.prepare('SELECT items FROM shop_orders').get().items)[0].checkoutArtwork[0].name,'front.pdf');
 assert.equal(db.raw.prepare('SELECT count(*) n FROM chat_messages').get().n,1);
 await call('customer-1',{token:'valid-upload',side:'front',itemIndex:0});assert.equal(db.raw.prepare('SELECT count(*) n FROM chat_messages').get().n,1);
});
test('new artwork invalidates the previously approved proof atomically',async()=>{
 const db=database(),path='orders/'+no+'/artwork';db.raw.exec("UPDATE studio_order_workflows SET stage='approved',proof_revision='old-proof'");
 const response=await operations.customerOrders(request(path,{token:'valid',side:'front',itemIndex:0}),{DB:db},{id:'customer-1'},path,{...deps,resolveArtwork:async()=>({id:'file-new',name:'revised.pdf'})});
 assert.equal(response.status,200);const workflow=db.raw.prepare('SELECT * FROM studio_order_workflows').get();assert.equal(workflow.stage,'proofing');assert.equal(workflow.approved_at,null);assert.equal(workflow.proof_revision,'');
});
test('payment retry cannot send an obsolete request after payment has been received',async()=>{
 const db=database();db.raw.exec('UPDATE shop_orders SET paid_at=NULL');let sends=0;
 const d={...deps,deliver:async()=>{sends++;throw Error('unconfirmed');}},base='admin/order-actions/'+no+'/',data={kind:'payment',amount:'30.00',reason:'Order payment',url:'https://www.paypal.com/invoice/p/#abc',confirmed:true,clientId:'request-123456'};
 const result=await operations.adminOrderActions(request(base+'payment-send',data),{DB:db},actor,base+'payment-send',d);const eventKey=(await result.json()).eventKey;
 db.raw.exec('UPDATE shop_orders SET paid_at=2');const retry=await operations.adminOrderActions(request(base+'email-retry',{eventKey}),{DB:db},actor,base+'email-retry',d);assert.equal(retry.status,409);assert.equal(sends,1);
});
test('shipment retry rejects saved email when carrier or tracking changed',async()=>{
 const db=database();let sends=0;const d={...deps,deliver:async()=>{sends++;throw Error('unconfirmed');}},base='admin/order-actions/'+no+'/';
 await operations.adminOrderActions(request(base+'ship',{carrier:'DHL',tracking:'OLD123',confirmed:true}),{DB:db},actor,base+'ship',d);
 db.raw.exec("UPDATE studio_order_workflows SET carrier='UPS',tracking='NEW456'");const retry=await operations.adminOrderActions(request(base+'email-retry',{eventKey:'shipment:'+no}),{DB:db},actor,base+'email-retry',d);assert.equal(retry.status,409);assert.equal(sends,1);
});
test('concurrent dispatch with different carriers conflicts rather than reporting wrong success',async()=>{
 const db=database(),batch=db.batch.bind(db);let queue=Promise.resolve();db.batch=statements=>{const p=queue.then(()=>batch(statements));queue=p.catch(()=>{});return p;};
 const path='admin/order-actions/'+no+'/ship',d={...deps,deliver:async()=>({id:'sent'})};
 const results=await Promise.all(['DHL','UPS'].map(carrier=>operations.adminOrderActions(request(path,{carrier,tracking:'SAME123',confirmed:true}),{DB:db},actor,path,d)));
 assert.deepEqual(results.map(r=>r.status).sort(),[200,409]);
});
test('legacy malformed item entries do not break the customer order list',async()=>{
 const db=database();db.raw.prepare('UPDATE shop_orders SET items=?').run('["legacy-entry",null]');
 const response=await operations.customerOrders(request('orders'),{DB:db},{id:'customer-1'},'orders',deps);assert.equal(response.status,200);
});
test('a losing artwork update cannot invalidate a newer approval through an older upload message',async()=>{
 const db=database(),path='orders/'+no+'/artwork',batch=db.batch.bind(db);
 db.raw.exec("UPDATE studio_order_workflows SET stage='approved',proof_revision='old'");
 db.raw.prepare('INSERT INTO chat_messages(thread_id,sender,body,created_at,client_id) VALUES(?,?,?,?,?)').run('thread-1','visitor','old file',1,'customer-artwork:'+no+':file-1');
 db.batch=async statements=>{db.raw.exec("UPDATE shop_orders SET items='[{\"id\":\"newer-selection\"}]';UPDATE studio_order_workflows SET stage='approved',approved_at=99,proof_revision='newer-proof';");return batch(statements);};
 const response=await operations.customerOrders(request(path,{token:'valid',side:'front',itemIndex:0}),{DB:db},{id:'customer-1'},path,{...deps,resolveArtwork:async()=>({id:'file-1',name:'old.pdf'})});
 assert.equal(response.status,409);const w=db.raw.prepare('SELECT * FROM studio_order_workflows').get();assert.equal(w.stage,'approved');assert.equal(w.approved_at,99);assert.equal(w.proof_revision,'newer-proof');
});
test('modern production-completed orders can dispatch without the legacy production stage',async()=>{
 const db=database();db.raw.exec("UPDATE studio_order_workflows SET stage='proofing',approved_at=NULL;INSERT INTO admin_order_state VALUES('"+no+"','paid','files_complete','production_completed','pending_shipment','admin',1)");
 const path='admin/order-actions/'+no+'/ship';let sent=0;
 const response=await operations.adminOrderActions(request(path,{carrier:'UPS',tracking:'COMPLETE123',confirmed:true}),{DB:db},actor,path,{...deps,deliver:async()=>{sent++;return {id:'mock-mail'}}});
 assert.equal(response.status,200);assert.equal((await response.json()).emailSent,true);assert.equal(sent,1);
 assert.equal(db.raw.prepare('SELECT shipping_status FROM admin_order_state').get().shipping_status,'shipped');
});
test('modern production-completed orders still require payment and complete artwork',async()=>{
 for(const [paid,file] of [[null,'files_complete'],[1,'pending_upload']]){const db=database();db.raw.prepare("UPDATE shop_orders SET paid_at=?").run(paid);db.raw.exec("UPDATE studio_order_workflows SET stage='proofing';INSERT INTO admin_order_state VALUES('"+no+"','paid','"+file+"','production_completed','pending_shipment','admin',1)");let sent=0;const path='admin/order-actions/'+no+'/ship';const response=await operations.adminOrderActions(request(path,{carrier:'UPS',tracking:'COMPLETE123',confirmed:true}),{DB:db},actor,path,{...deps,deliver:async()=>{sent++;}});assert.equal(response.status,409);assert.equal(sent,0);}
});
