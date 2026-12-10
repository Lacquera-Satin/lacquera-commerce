// Isolated in-memory database and mocked mail provider: never sends real email.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {DatabaseSync} from 'node:sqlite';
import {randomUUID} from 'node:crypto';
import {nodeTestBundle} from './node-test-bundle.mjs';

const bundled=await nodeTestBundle('server/studio.ts');
const {handleStudio}=await import('data:text/javascript;base64,'+Buffer.from(bundled.outputFiles[0].contents).toString('base64'));
const sql=new DatabaseSync(':memory:');
let failRecord=false,failLookup=false;
for(const name of ['0001_chat.sql','0042_shop_orders.sql','0043_order_payment.sql'])sql.exec(await readFile('migrations/'+name,'utf8'));
const DB={
 prepare(query){let args=[];return {bind(...values){args=values.map(value=>value instanceof ArrayBuffer?new Uint8Array(value):value);return this;},async first(column){if(failLookup&&query.startsWith('SELECT * FROM chat_threads WHERE id=')){failLookup=false;throw Error('Private route database detail');}const row=sql.prepare(query).get(...args);return column?row?.[column]??null:row||null;},async all(){return {results:sql.prepare(query).all(...args)};},async run(){if(failRecord&&query.startsWith('INSERT INTO artwork_files')){failRecord=false;throw Error('Private database failure detail must not leave the server');}return {meta:{changes:Number(sql.prepare(query).run(...args).changes)}};}};},
 async batch(statements){sql.exec('BEGIN');try{const results=[];for(const statement of statements)results.push(await statement.run());sql.exec('COMMIT');return results;}catch(error){sql.exec('ROLLBACK');throw error;}}
};
const sent=[],accepted=new Map();let fail=false,providerFailure=null,networkFailure=false;
globalThis.fetch=async (url,options)=>{
 assert.equal(String(url),'https://api.resend.com/emails');
 const key=options.headers['Idempotency-Key'],body=JSON.parse(options.body);
 assert.ok(key&&key.length<=256);assert.equal(typeof body.from,'string');assert.ok(body.to.length&&body.subject);
 assert.equal(typeof body.text,'string');
 for(const file of body.attachments||[]){assert.ok(file.filename&&file.content);assert.equal(typeof file.content,'string');assert.equal(Buffer.from(file.content,'base64').toString('base64'),file.content);assert.equal(typeof file.content_type,'string');}
 sent.push({key,body});
 if(!body.text&&!body.html)return Response.json({name:'validation_error',message:'Missing `html` or `text` field.'},{status:422});
 if(networkFailure){networkFailure=false;throw Error('Private provider connection detail');}
 if(providerFailure){const response=providerFailure;providerFailure=null;return Response.json(response.body,{status:response.status});}
 if(fail){fail=false;return new Response('unavailable',{status:503});}
 if(accepted.has(key))assert.deepEqual(body,accepted.get(key));
 else accepted.set(key,body);
 return Response.json({id:'local-only'});
};
const origin='https://studio.example.invalid',admin={email:'admin@example.invalid'},env={DB,RESEND_API_KEY:'fake'};
async function post(path,data,{user=admin,source=origin}={}){
 const req=new Request(origin+'/api/studio/'+path,{method:'POST',headers:{origin:source,'content-type':'application/json','cf-connecting-ip':randomUUID()},body:JSON.stringify(data)});
 const response=await handleStudio(req,env,user);
 return {status:response.status,body:await response.json()};
}
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR8sAAAAASUVORK5CYII=','base64');
const jpeg=Buffer.from([255,216,255,217]);
const images=[{filename:'客户.png',content:png.toString('base64')},{filename:'back.jpg',content:jpeg.toString('base64')}];
const mail={to:'test@example.invalid',subject:'Proof',message:'Please review.',clientId:randomUUID(),attachments:images};
assert.equal((await post('admin/compose-email',mail,{user:null})).status,401);
assert.equal((await post('admin/compose-email',mail,{source:'https://evil.invalid'})).status,403);
assert.equal(sent.length,0);
const first=await post('admin/compose-email',mail);
assert.equal(first.status,200);
assert.deepEqual(sent[0].body.attachments.map(x=>Buffer.from(x.content,'base64')), [png,jpeg]);
assert.deepEqual(sent[0].body.attachments.map(x=>x.content_type),['image/png','image/jpeg']);
assert.match(sql.prepare('SELECT body FROM chat_messages WHERE thread_id=?').get(first.body.id).body,/客户\.png, back\.jpg/);
assert.equal(sql.prepare('SELECT count(*) n FROM artwork_files').get().n,2);
const originalPath=sql.prepare('SELECT body FROM chat_messages WHERE thread_id=?').get(first.body.id).body.match(/\/api\/studio\/admin\/media\/[a-f0-9-]{36}/)[0];
const original=await handleStudio(new Request(origin+originalPath),env,admin);
assert.equal(original.status,200);assert.deepEqual(Buffer.from(await original.arrayBuffer()),png);
assert.equal((await handleStudio(new Request(origin+originalPath),env,null)).status,401);
assert.equal((await post('admin/compose-email',mail)).status,200);
assert.equal(sent.length,1);
assert.equal((await post('admin/compose-email',{...mail,attachments:[images[0]]})).status,409);
const reply={message:'Another proof',clientId:randomUUID(),attachments:[images[1]]};
const imageOnly={message:'',clientId:randomUUID(),attachments:[images[0]]};
assert.equal((await post(`admin/threads/${first.body.id}/messages?channel=email`,imageOnly)).status,200);
assert.equal(sent.at(-1).body.text,'');
assert.equal(sent.at(-1).body.html,'<div></div>');
assert.deepEqual(Buffer.from(sent.at(-1).body.attachments[0].content,'base64'),png);
assert.equal((await post(`admin/threads/${first.body.id}/messages?channel=email`,imageOnly)).status,200);
assert.equal((await post(`admin/threads/${first.body.id}/messages?channel=email`,{message:'',clientId:randomUUID()})).status,400);
fail=true;
const filesBeforeFailure=sql.prepare('SELECT count(*) n FROM artwork_files').get().n;
assert.equal((await post(`admin/threads/${first.body.id}/messages`,reply)).status,502);
assert.equal(sql.prepare('SELECT count(*) n FROM artwork_files').get().n,filesBeforeFailure);
assert.equal((await post(`admin/threads/${first.body.id}/messages`,reply)).status,200);
assert.equal(sent.at(-1).key,sent.at(-2).key);
assert.deepEqual(sent.at(-1).body.attachments[0].content,jpeg.toString('base64'));
assert.equal((await post(`admin/threads/${first.body.id}/messages`,reply)).status,200);
assert.equal(sql.prepare('SELECT count(*) n FROM chat_messages WHERE thread_id=?').get(first.body.id).n,3);
assert.equal(sql.prepare('SELECT count(*) n FROM artwork_files').get().n,filesBeforeFailure+1);
for(const bad of [
 [{filename:'../x.png',content:png.toString('base64')}],
 [{filename:'x.png',content:'invalid!'}],
 [{filename:'x.png',content:Buffer.concat([png,Buffer.alloc(8*1024*1024)]).toString('base64')}]
])assert.equal((await post('admin/compose-email',{...mail,clientId:randomUUID(),attachments:bad})).status,400);
const arbitrary=['document.txt','script.html','archive.zip','NO_EXTENSION'].map(filename=>({filename,content:Buffer.from('Local arbitrary file '+filename).toString('base64')}));
const arbitraryReply={message:'',clientId:randomUUID(),attachments:arbitrary};
assert.equal((await post(`admin/threads/${first.body.id}/messages?channel=email`,arbitraryReply)).status,200);
assert.deepEqual(sent.at(-1).body.attachments.map(file=>file.content_type),arbitrary.map(()=>'application/octet-stream'));
assert.deepEqual(sent.at(-1).body.attachments.map(file=>file.filename),arbitrary.map(file=>file.filename));
assert.equal((await post(`admin/threads/${first.body.id}/messages?channel=email`,arbitraryReply)).status,200);
const makeImage=size=>Buffer.concat([png,Buffer.alloc(size-png.length)]);
const large=makeImage(3*1024*1024);
const largeMail={...mail,clientId:randomUUID(),attachments:[{filename:'large.png',content:large.toString('base64')}]};
assert.equal((await post('admin/compose-email',largeMail)).status,200);
assert.deepEqual(Buffer.from(sent.at(-1).body.attachments[0].content,'base64'),large);
const boundary=[makeImage(2*1024*1024+1),makeImage(3*1024*1024+1),makeImage(3*1024*1024-2)];
const boundaryImages=boundary.map((bytes,i)=>({filename:`boundary${i}.png`,content:bytes.toString('base64')}));
const boundaryMail={...mail,clientId:randomUUID(),attachments:boundaryImages};
assert.equal((await post('admin/compose-email',boundaryMail)).status,200);
assert.deepEqual(sent.at(-1).body.attachments.map(x=>Buffer.from(x.content,'base64')),boundary);
const boundaryReply={message:'Review images',clientId:randomUUID(),attachments:boundaryImages};
assert.equal((await post(`admin/threads/${first.body.id}/messages`,boundaryReply)).status,200);
assert.equal((await post(`admin/threads/${first.body.id}/messages`,boundaryReply)).status,200);
assert.deepEqual(sent.at(-1).body.attachments.map(x=>Buffer.from(x.content,'base64')),boundary);
const over=boundaryImages.map(x=>({...x}));over[2].content=makeImage(3*1024*1024-1).toString('base64');
assert.equal((await post(`admin/threads/${first.body.id}/messages`,{...boundaryReply,clientId:randomUUID(),attachments:over})).status,400);
const text=await post('admin/compose-email',{...mail,clientId:randomUUID(),attachments:[]});
assert.equal(text.status,200);assert.equal(sent.at(-1).body.attachments,undefined);
assert.equal(sent.at(-1).body.html,undefined);assert.equal(sent.at(-1).body.text,mail.message);
for(const [status,name,message,code] of [
 [429,'daily_quota_exceeded','Daily quota reached','EMAIL_PROVIDER_QUOTA'],
 [429,'rate_limit_exceeded','Too many requests','EMAIL_PROVIDER_RATE_LIMIT'],
 [401,'validation_error','API key is invalid','EMAIL_PROVIDER_AUTH'],
 [403,'validation_error','The sender domain is not verified','EMAIL_PROVIDER_DOMAIN'],
 [422,'invalid_attachment','Attachment must have content','EMAIL_PROVIDER_ATTACHMENT'],
 [422,'validation_error','Unsupported attachment file extension','EMAIL_PROVIDER_ATTACHMENT'],
 [422,'validation_error','Missing `html` or `text` field.','EMAIL_PROVIDER_BODY'],
 [422,'validation_error','Invalid `to` field: private-customer@example.invalid','EMAIL_PROVIDER_VALIDATION'],
 [409,'invalid_idempotent_request','Payload was changed','EMAIL_PROVIDER_RETRY_CONFLICT'],
 [503,'service_unavailable','Private customer data and secret must not be echoed','EMAIL_PROVIDER_REJECTED'],
]){
 const draft={...mail,clientId:randomUUID()},before=sql.prepare('SELECT count(*) n FROM chat_messages').get().n;
 providerFailure={status,body:{name,message}};
 const result=await post('admin/compose-email',draft);
 assert.equal(result.status,502);assert.equal(result.body.code,code);assert.equal(result.body.providerStatus,status);assert.equal(result.body.providerCode,name);
 assert.equal(result.body.accepted,false);assert.equal(result.body.requestId,draft.clientId);
 assert.equal(sql.prepare('SELECT count(*) n FROM chat_messages').get().n,before);
 assert.ok(!JSON.stringify(result.body).includes('secret'));assert.ok(!JSON.stringify(result.body).includes('Private customer'));
 assert.ok(!JSON.stringify(result.body).includes('private-customer@example.invalid'));
 if(code==='EMAIL_PROVIDER_BODY')assert.deepEqual(result.body.providerFields,['html','text']);
 if(message.includes('`to`'))assert.deepEqual(result.body.providerFields,['to']);
}
const recordDraft={...mail,clientId:randomUUID(),attachments:[images[0]]};
failRecord=true;const recordFailure=await post('admin/compose-email',recordDraft);
assert.equal(recordFailure.status,502);assert.equal(recordFailure.body.code,'EMAIL_RECORD_SAVE_FAILED');assert.equal(recordFailure.body.accepted,true);
assert.ok(!JSON.stringify(recordFailure.body).includes('Private database'));
assert.equal((await post('admin/compose-email',recordDraft)).status,200);
assert.equal(sent.at(-1).key,sent.at(-2).key);assert.deepEqual(sent.at(-1).body,sent.at(-2).body);
networkFailure=true;const disconnected=await post('admin/compose-email',{...mail,clientId:randomUUID()});
assert.equal(disconnected.body.code,'EMAIL_PROVIDER_CONNECTION');assert.ok(!JSON.stringify(disconnected.body).includes('Private provider'));
assert.equal(disconnected.body.accepted,null);
failLookup=true;const routeFailure=await post('admin/threads/'+first.body.id+'/messages?channel=email',{clientId:randomUUID(),message:'Local reply'});
assert.equal(routeFailure.status,500);assert.equal(routeFailure.body.code,'EMAIL_REQUEST_FAILED');assert.ok(!JSON.stringify(routeFailure.body).includes('Private route'));
console.log('Email image validation, provider bytes, authentication and idempotent retries verified.');
