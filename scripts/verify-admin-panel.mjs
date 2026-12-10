import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {nodeTestBundle} from './node-test-bundle.mjs';

const bundle=await nodeTestBundle('server/studio.ts');
const {handleStudio}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
const sql=new DatabaseSync(':memory:');
for(const name of ['0001_chat.sql','0042_shop_orders.sql','0043_order_payment.sql','0045_customer_accounts.sql'])sql.exec(await readFile(`migrations/${name}`,'utf8'));
const batchSizes=[];
const DB={
  prepare(query){let args=[];return{bind(...values){args=values.map(value=>value instanceof ArrayBuffer?Buffer.from(value):value);return this;},async first(column){const row=sql.prepare(query).get(...args);return column?row?.[column]??null:row||null;},async all(){return{results:sql.prepare(query).all(...args)};},async run(){return{meta:{changes:Number(sql.prepare(query).run(...args).changes)}};}};},
  async batch(statements){batchSizes.push(statements.length);sql.exec('BEGIN');try{const rows=[];for(const s of statements)rows.push(await s.run());sql.exec('COMMIT');return rows;}catch(e){sql.exec('ROLLBACK');throw e;}},
};
const origin='https://studio.example.invalid',admin={email:'admin@example.invalid'},readonly={...admin,role:'readonly'},token='d'.repeat(64);
const dependencies=()=>Number(sql.prepare("SELECT count(*) n FROM sqlite_master WHERE type='table' AND name IN ('admin_order_notes','studio_request_workflows','studio_order_workflows')").get().n);
assert.equal(dependencies(),0);
assert.equal((await request('admin/panel/orders',undefined,{user:null})).status,401);assert.equal(dependencies(),0);
const bootstrap=await request('admin/panel/orders');assert.equal(bootstrap.status,200);assert.equal(bootstrap.body.summary.total,0);assert.equal(dependencies(),3);
sql.prepare('INSERT INTO chat_visitors(id,token_hash,created_at) VALUES(?,?,?)').run('visitor',createHash('sha256').update(token).digest('hex'),1);
sql.prepare("INSERT INTO chat_threads(id,visitor_id,name,email,subject,context,status,created_at,updated_at,request_key) VALUES('order-thread','visitor','Customer','customer@example.invalid','Order','Real customer brief','open',1,1,'order-thread')").run();
const now=Date.now();
for(let i=0;i<73;i++)sql.prepare("INSERT INTO shop_orders(order_no,thread_id,email,name,country,items,subtotal,total,status,created_at,updated_at) VALUES(?,'order-thread','customer@example.invalid','Customer','GB','[]',?,?, 'awaiting_payment',?,?)").run('LQ-TEST-'+i,i+1,i+1,now,now);
async function request(path,data,{user=admin,cookie='',headers={},raw=false}={}){
  const response=await handleStudio(new Request(origin+'/api/studio/'+path,{method:data===undefined?'GET':'POST',headers:{...(data===undefined?{}:{origin,'content-type':'application/json'}),...(cookie?{cookie}:{}),...headers},body:data===undefined?undefined:JSON.stringify(data)}),{DB},user);
  return{status:response.status,body:raw?await response.arrayBuffer():await response.json(),headers:response.headers};
}
const initial=await request('admin/panel/orders');
assert.equal(initial.status,200);assert.equal(initial.body.orders.length,50);assert.equal(initial.body.summary.total,73);assert.equal(initial.body.summary.received,0);
assert.equal((await request('admin/panel/orders?offset=50')).body.orders.length,23);
assert.equal((await request('admin/panel/orders?q=LQ-TEST-72')).body.orders[0].order_no,'LQ-TEST-72');
assert.equal((await request('admin/panel/orders?sort=amount_asc')).body.orders[0].total,1);
assert.equal((await request('admin/panel/orders?payment_status=paid')).body.summary.total,0);
sql.prepare("UPDATE shop_orders SET created_at=? WHERE order_no='LQ-TEST-72'").run(Date.parse('2026-12-08T16:30:00Z'));
assert.equal((await request('admin/panel/orders?q=LQ-TEST-72&from=2026-12-09&to=2026-12-09')).body.summary.total,0);
assert.equal((await request('admin/panel/orders?q=LQ-TEST-72&from=2026-12-09&to=2026-12-09&from_offset=-480&to_offset=-480')).body.summary.total,1);
assert.equal((await request('admin/panel/orders?from=2026-12-09&from_offset=900')).status,400);
for(const path of ['orders?payment_status=unknown','orders?from=2026-02-30','orders?from=2026-12-08&to=2026-12-01','orders?offset=-1','orders?sort=invalid'])assert.equal((await request('admin/panel/'+path)).status,400);
assert.equal((await request('admin/panel/orders/LQ-TEST-0/status',{field:'quotation_status',value:'confirmed',previous:'quoted'})).status,400);
assert.equal((await request('admin/panel/orders/LQ-TEST-0/status',{field:'quotation_status',value:'unknown',previous:'quoted',confirmed:true})).status,400);
assert.equal((await request('admin/panel/orders/LQ-TEST-0/status',{field:'quotation_status',value:'confirmed',previous:'stale',confirmed:true})).status,409);
assert.equal((await request('admin/panel/orders/LQ-TEST-0/status',{field:'quotation_status',value:'confirmed',previous:'quoted',confirmed:true,note:'Internal pricing decision'})).status,200);
assert.equal((await request('admin/panel/orders/LQ-TEST-0/status',{field:'payment_status',value:'paid',previous:'pending_payment',confirmed:true})).status,400);
assert.equal((await request('admin/panel/orders/LQ-TEST-0/status',{field:'payment_status',value:'paid',previous:'pending_payment',confirmed:true,independentlyVerified:true})).status,200);
assert.equal((await request('admin/panel/orders/LQ-TEST-0/status',{field:'payment_status',value:'pending_payment',previous:'paid',confirmed:true})).status,409);
assert.equal((await request('admin/panel/orders/LQ-TEST-0/status',{field:'file_status',value:'files_complete',previous:'pending_upload',confirmed:true})).status,200);
assert.equal((await request('admin/panel/orders/LQ-TEST-0/status',{field:'production_status',value:'in_production',previous:'pending_proof',confirmed:true})).status,409);
assert.equal((await request('admin/panel/orders/LQ-TEST-0/status',{field:'shipping_status',value:'shipped',previous:'pending_shipment',confirmed:true})).status,200);
const detail=(await request('admin/panel/orders/LQ-TEST-0')).body;
assert.equal(detail.order.quotation_status,'confirmed');assert.equal(detail.order.payment_status,'paid');assert.equal(detail.order.file_status,'files_complete');assert.equal(detail.order.shipping_status,'shipped');
assert.ok(detail.logs.some(log=>log.private_note==='Internal pricing decision'));assert.equal(sql.prepare("SELECT paid_at FROM shop_orders WHERE order_no='LQ-TEST-0'").get().paid_at>0,true);
assert.equal((await request('admin/panel/orders/LQ-TEST-1/note',{note:'Private-only customer material'})).status,200);
const customer=await request('threads/order-thread',undefined,{user:null,cookie:'lacquera_visitor='+token});
assert.equal(customer.status,200);assert.ok(!JSON.stringify(customer.body).includes('Private-only'));assert.ok(!JSON.stringify(customer.body).includes('Internal pricing decision'));assert.equal(customer.body.logs,undefined);
assert.throws(()=>sql.prepare('UPDATE admin_audit SET private_note=?').run('altered'),/append-only/);
assert.throws(()=>sql.prepare('DELETE FROM admin_audit').run(),/append-only/);
assert.equal((await request('admin/panel/orders/LQ-TEST-0',undefined,{user:readonly})).status,200);
for(const [path,data] of [
  ['admin/panel/orders/LQ-TEST-1/note',{note:'Forbidden'}],['admin/panel/customer',{email:'customer@example.invalid',follow_up:'contacted'}],
  ['admin/order-note/LQ-TEST-1',{note:'Forbidden'}],['admin/threads/order-thread/messages',{message:'Forbidden',clientId:'readonly-test'}],
  ['admin/settings',{available:true}],['admin/panel/orders/export',{}],
])assert.equal((await request(path,data,{user:readonly})).status,403,path);
assert.equal((await request('admin/panel/customer',{email:'customer@example.invalid',follow_up:'in_follow_up',company:'Customer company'})).status,200);
assert.equal((await request('admin/panel/customer',{email:'customer@example.invalid',action:'note',note:'Private contact note'})).status,200);
const customerRecord=(await request('admin/panel/customer?email=customer%40example.invalid')).body;
assert.equal(customerRecord.customer.follow_up,'in_follow_up');assert.equal(customerRecord.orders.length,50);assert.ok(customerRecord.notes.some(n=>n.private_note==='Private contact note'));
assert.equal((await request('admin/panel/customers?follow_up=in_follow_up')).body.total,1);
assert.equal((await request('admin/panel/customers?source=bad')).status,400);
assert.equal((await request('admin/panel/threads/order-thread/note',{note:'Private message note'})).status,200);
assert.ok((await request('admin/panel/threads/order-thread')).body.notes.some(n=>n.private_note==='Private message note'));
assert.ok(!JSON.stringify((await request('threads/order-thread',undefined,{user:null,cookie:'lacquera_visitor='+token})).body).includes('Private message note'));
assert.equal((await request('admin/panel/orders/LQ-TEST-1/amount',{amount:'7.25',previous:2,confirmed:true,note:'Adjusted before payment'})).status,200);
assert.equal((await request('admin/panel/orders/LQ-TEST-1/amount',{amount:'9.00',previous:2,confirmed:true})).status,409);
assert.equal((await request('admin/panel/orders/LQ-TEST-0/amount',{amount:'9.00',previous:1,confirmed:true})).status,409);
const fresh=await request('admin/panel/new-order',{name:'Manual buyer',email:'manual@example.invalid',subject:'Manual order',message:'Actual supplied specifications',amount:'12.50',country:'CA'});
assert.equal(fresh.status,201);assert.match(fresh.body.orderNo,/^LQ-\d{6}-[A-F0-9]{6}$/);
assert.equal((await request('admin/panel/orders/'+fresh.body.orderNo)).body.order.total,12.5);
sql.prepare("INSERT INTO chat_threads(id,visitor_id,name,email,subject,context,status,created_at,updated_at,request_key) VALUES('quote-inquiry','visitor','Lead','lead@example.invalid','Business card quotation','Brief','open',1,1,'quote-inquiry')").run();
assert.equal((await request('admin/panel/orders?quotation_status=pending_quotation')).body.summary.total,1);
assert.equal((await request('admin/panel/orders?quotation_status=pending_quotation')).body.orders[0].record_type,'inquiry');
function entries(arrayBuffer){
  const bytes=Buffer.from(arrayBuffer),files=new Map();let offset=0;
  while(bytes.readUInt32LE(offset)===0x04034b50){const size=bytes.readUInt32LE(offset+18),nameLength=bytes.readUInt16LE(offset+26),extraLength=bytes.readUInt16LE(offset+28),start=offset+30+nameLength+extraLength;files.set(bytes.toString('utf8',offset+30,offset+30+nameLength),bytes.toString('utf8',start,start+size));offset=start+size;}
  return files;
}
const exported=await request('admin/panel/orders/export?sort=amount_asc&offset=50&country=GB',{}, {raw:true});
assert.equal(batchSizes.at(-1),2);
assert.equal(sql.prepare("SELECT count(DISTINCT order_no) n FROM admin_audit WHERE action='order_exported'").get().n,74);
assert.equal(exported.status,200);assert.match(exported.headers.get('content-type'),/spreadsheetml/);
const workbook=entries(exported.body);assert.ok(workbook.has('[Content_Types].xml'));assert.ok(workbook.has('xl/workbook.xml'));
const sheet=workbook.get('xl/worksheets/sheet1.xml');
assert.equal((sheet.match(/<row /g)||[]).length,76);assert.ok(sheet.includes('LQ-TEST-72'));assert.ok(sheet.includes('LQ-TEST-0'));assert.ok(!sheet.includes('Private-only'));
const filtered=entries((await request('admin/panel/orders/export?payment_status=paid&lang=zh-CN',{}, {raw:true})).body).get('xl/worksheets/sheet1.xml');
assert.equal((filtered.match(/<row /g)||[]).length,2);assert.ok(filtered.includes('客户邮箱'));
assert.ok(filtered.includes('已付款'));assert.ok(!filtered.includes('pending_payment'));assert.ok(!filtered.includes('files_complete'));
const englishFiltered=entries((await request('admin/panel/orders/export?payment_status=paid',{}, {raw:true})).body).get('xl/worksheets/sheet1.xml');
assert.ok(englishFiltered.includes('Files complete'));assert.ok(!englishFiltered.includes('files_complete'));
const localDateExport=entries((await request('admin/panel/orders/export?q=LQ-TEST-72&from=2026-12-09&to=2026-12-09&from_offset=-480&to_offset=-480&time_zone=Asia%2FShanghai&lang=zh-CN',{}, {raw:true})).body).get('xl/worksheets/sheet1.xml');
assert.equal((localDateExport.match(/<row /g)||[]).length,2);assert.ok(localDateExport.includes('2026/12/9'));
assert.equal((await request('admin/panel/orders/export?time_zone=invalid',{})).status,400);
const contactExport=entries((await request('admin/panel/customers/export?follow_up=in_follow_up&lang=zh-CN',{}, {raw:true})).body).get('xl/worksheets/sheet1.xml');
assert.equal((contactExport.match(/<row /g)||[]).length,2);assert.ok(contactExport.includes('跟进状态'));assert.ok(contactExport.includes('跟进中'));assert.ok(!contactExport.includes('in_follow_up'));
const logs=(await request('admin/panel/orders/LQ-TEST-0')).body.logs;assert.ok(logs.some(l=>l.action==='order_exported'));
assert.equal((await request('admin/panel/orders/LQ-TEST-1/note',{note:'Bad',attachments:[{url:'https://evil.invalid','name':'X'}]})).status,400);
const image=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j8n8AAAAASUVORK5CYII=','base64');
async function upload(path,bytes=image,user=admin){
  return handleStudio(new Request(origin+'/api/studio/'+path,{method:'POST',headers:{origin,'content-type':'image/png'},body:bytes}),{DB},user);
}
const privateUpload=await upload('admin/panel/files?name=local.png');assert.equal(privateUpload.status,201);
const privateFile=await privateUpload.json(),privateId=privateFile.url.split('/').at(-1);
assert.equal((await request('admin/panel/files/'+privateId,undefined,{user:null})).status,401);
const privateRead=await request('admin/panel/files/'+privateId,undefined,{raw:true});assert.equal(privateRead.status,200);assert.deepEqual(Buffer.from(privateRead.body),image);
assert.equal((await request('threads/order-thread/attachments/'+privateId,undefined,{user:null,cookie:'lacquera_visitor='+token})).status,404);
const sharedUpload=await upload('admin/panel/threads/order-thread/file?name=shared.png');assert.equal(sharedUpload.status,201);
const sharedFile=await sharedUpload.json(),sharedPath=sharedFile.url.replace('/api/studio/','');
for(const user of [admin,readonly,null]){
  const sharedRead=await request(sharedPath,undefined,{user,raw:true,cookie:user?'':'lacquera_visitor='+token});
  assert.equal(sharedRead.status,200);assert.deepEqual(Buffer.from(sharedRead.body),image);
}
const otherToken='e'.repeat(64);sql.prepare('INSERT INTO chat_visitors(id,token_hash,created_at) VALUES(?,?,?)').run('other-visitor',createHash('sha256').update(otherToken).digest('hex'),1);
assert.equal((await request(sharedPath,undefined,{user:null,cookie:'lacquera_visitor='+otherToken})).status,404);
const genericUpload=await upload('admin/panel/files?name=invalid.png',Buffer.from('not an image'));
assert.equal(genericUpload.status,201);
const genericFile=await genericUpload.json(),genericPath=genericFile.url.replace('/api/studio/','');
const genericRead=await request(genericPath,undefined,{raw:true});
assert.equal(genericRead.status,200);assert.equal(genericRead.headers.get('Content-Type'),'application/octet-stream');
assert.equal((await request(genericPath+'?preview',undefined,{raw:true})).status,415);
assert.equal((await upload('admin/panel/files?name=too-large.png',Buffer.alloc(4*1024*1024+1))).status,413);
assert.equal((await upload('admin/panel/files?name=forbidden.png',image,readonly)).status,403);
console.log('Admin statuses, append-only audit, privacy, readonly, filters, customers, manual orders and all-filter XLSX checks passed.');
sql.close();
