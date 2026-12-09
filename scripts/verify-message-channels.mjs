import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {DatabaseSync} from 'node:sqlite';
import {randomUUID} from 'node:crypto';
import {nodeTestBundle} from './node-test-bundle.mjs';

async function load(file){const result=await nodeTestBundle(file);return import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'));}
const [{handleStudio},{receiveEmail}]=await Promise.all([load('server/studio.ts'),load('server/inbox-email.ts')]);
const sql=new DatabaseSync(':memory:');
for(const name of ['0001_chat.sql','0042_shop_orders.sql','0043_order_payment.sql'])sql.exec(await readFile('migrations/'+name,'utf8'));
const DB={
  prepare(query){let args=[];return{bind(...values){args=values;return this;},async first(column){const row=sql.prepare(query).get(...args);return column?row?.[column]??null:row||null;},async all(){return{results:sql.prepare(query).all(...args)};},async run(){return{meta:{changes:Number(sql.prepare(query).run(...args).changes)}};}};},
  async batch(statements){sql.exec('BEGIN');try{const rows=[];for(const statement of statements)rows.push(await statement.run());sql.exec('COMMIT');return rows;}catch(error){sql.exec('ROLLBACK');throw error;}},
};
const origin='https://studio.example.invalid',actor={email:'admin@example.invalid'},env={DB,RESEND_API_KEY:'local-test-only'};
async function request(path,data,options={}){
  const response=await handleStudio(new Request(origin+'/api/studio/'+path,{method:data===undefined?'GET':'POST',headers:{origin:options.origin||origin,'content-type':'application/json','cf-connecting-ip':randomUUID()},body:data===undefined?undefined:JSON.stringify(data)}),options.env||env,options.user===undefined?actor:options.user);
  return {status:response.status,data:await response.json()};
}
for(const [id,hash] of [['site','a'.repeat(64)],['unverified','old-unverified-source']])sql.prepare('INSERT INTO chat_visitors VALUES(?,?,1)').run(id,hash);
const insert=(id,visitor,subject,time)=>{sql.prepare("INSERT INTO chat_threads(id,visitor_id,name,email,subject,status,created_at,updated_at,request_key) VALUES(?,?,?,'local@example.invalid',?,'open',?,?,?)").run(id,visitor,'Local',subject,time,time,id);sql.prepare("INSERT INTO chat_messages(thread_id,sender,body,created_at,client_id) VALUES(?,'visitor','Local test body',?,?)").run(id,time,id);};
for(let i=0;i<53;i++)insert('chat-'+i,'site','Website request '+i,100+i);
insert('mail-looking-but-unknown','unverified','Unknown source',200);
insert('mail-looking-but-website','site','Website despite prefix',201);
const raw='From: Local <local@example.invalid>\r\nTo: info@lacqueras.com\r\nSubject: Local inbound\r\nMessage-ID: <local-inbound@example.invalid>\r\nContent-Type: text/plain; charset=utf-8\r\n\r\nLocal inbound body.';
let rejected=false;
await receiveEmail({to:'info@lacqueras.com',from:'local@example.invalid',rawSize:raw.length,raw:new Response(raw).body,setReject(){rejected=true;}},env);
assert.equal(rejected,false);
const mailId=sql.prepare("SELECT id FROM chat_threads WHERE visitor_id='email-inbox'").get().id;
assert.equal((await request('admin/email-status',undefined,{user:null})).status,401);
const emailState=(await request('admin/email-status')).data;
assert.equal(emailState.outboundConfigured,true);assert.ok(emailState.evidence.last_received);assert.equal(emailState.evidence.last_sent,null);assert.equal(emailState.mailboxHistorySync,false);
assert.ok(!JSON.stringify(emailState).includes(env.RESEND_API_KEY));assert.ok(!JSON.stringify(emailState).includes('Local inbound body'));
const chats=(await request('admin/threads?channel=chat&status=all')).data,emails=(await request('admin/threads?channel=email')).data,unknown=(await request('admin/threads?channel=unknown')).data;
assert.equal(chats.threads.length,50);assert.equal(chats.totals.total,54);assert.equal(chats.totals.unread,54);assert.ok(chats.threads.every(thread=>thread.channel==='chat'));
assert.equal(emails.threads.length,1);assert.equal(emails.threads[0].id,mailId);assert.equal(emails.totals.unread,1);
assert.equal(unknown.threads[0].id,'mail-looking-but-unknown');assert.equal(unknown.threads[0].channel,'unknown');
const last=chats.threads.at(-1),next=(await request(`admin/threads?channel=chat&status=all&before=${last.updated_at}&beforeId=${last.id}`)).data;
assert.equal(next.threads.length,4);assert.ok(next.threads.every(thread=>thread.channel==='chat'));
assert.equal((await request('admin/threads?channel=email&q=Website')).data.totals.total,0);
assert.equal((await request('admin/threads?channel=chat&q=Website')).data.totals.total,54);
assert.equal((await request('admin/threads?channel=forged')).status,400);
assert.equal((await request('admin/threads/'+mailId+'?channel=chat')).status,409);
assert.equal((await request('admin/threads/mail-looking-but-unknown/messages',{message:'Must not send',clientId:randomUUID()})).status,409);
const webReply={message:'Website-only reply',clientId:randomUUID()};
assert.equal((await request('admin/threads/chat-1/messages?channel=email',webReply)).status,409);
const originalFetch=globalThis.fetch;let sends=0,fail=false;
globalThis.fetch=async(url,init)=>{assert.equal(String(url),'https://api.resend.com/emails');sends++;assert.equal(JSON.parse(init.body).to[0],'local@example.invalid');return fail?new Response('rejected',{status:503}):Response.json({id:'local-only'});};
try{
  assert.equal((await request('admin/threads/chat-1/messages?channel=chat',webReply)).status,201);assert.equal(sends,0);
  const message={message:'Email-only reply',clientId:randomUUID()};
  const route='admin/threads/'+mailId+'/messages?channel=email';
  assert.equal((await request(route,message,{env:{DB}})).status,503);assert.equal(sends,0);assert.equal(sql.prepare("SELECT count(*) n FROM chat_messages WHERE sender='studio' AND thread_id=?").get(mailId).n,0);
  fail=true;assert.equal((await request(route,message)).status,502);assert.equal(sql.prepare("SELECT count(*) n FROM chat_messages WHERE sender='studio' AND thread_id=?").get(mailId).n,0);
  fail=false;assert.equal((await request(route,message)).status,200);assert.equal((await request(route,message)).status,200);assert.equal(sends,2);
  assert.equal((await request(route,{...message,message:'Different retry'})).status,409);
  assert.equal((await request(route,{...message,clientId:randomUUID()},{user:{...actor,role:'readonly'}})).status,403);
  assert.equal((await request(route,{...message,clientId:randomUUID()},{origin:'https://other.invalid'})).status,403);
  const status=(await request('admin/email-status')).data;assert.ok(status.evidence.last_sent);
  const maxId=sql.prepare('SELECT max(id) id FROM chat_messages WHERE thread_id=?').get(mailId).id;
  assert.equal((await request('admin/threads/'+mailId+'/read?channel=email',{id:maxId})).status,200);
  assert.equal((await request('admin/threads?channel=email&unread=1')).data.threads.length,0);
  assert.equal((await request('admin/threads?channel=chat&unread=1')).data.totals.unread,54);
}finally{globalThis.fetch=originalFetch;sql.close();}
console.log('Verified observed Email Routing, truthful Resend status, isolated channel search/paging/unread, unknown sources, reply routing and failed/idempotent sends.');
