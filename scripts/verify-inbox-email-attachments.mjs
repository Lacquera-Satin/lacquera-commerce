// Isolated in-memory database and mocked mail provider: never sends real email.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {DatabaseSync} from 'node:sqlite';
import {randomUUID} from 'node:crypto';
import {nodeTestBundle} from './node-test-bundle.mjs';

const bundled=await nodeTestBundle('server/studio.ts');
const {handleStudio}=await import('data:text/javascript;base64,'+Buffer.from(bundled.outputFiles[0].contents).toString('base64'));
const sql=new DatabaseSync(':memory:');
for(const name of ['0001_chat.sql','0042_shop_orders.sql','0043_order_payment.sql'])sql.exec(await readFile('migrations/'+name,'utf8'));
const DB={
 prepare(query){let args=[];return {bind(...values){args=values.map(value=>value instanceof ArrayBuffer?new Uint8Array(value):value);return this;},async first(column){const row=sql.prepare(query).get(...args);return column?row?.[column]??null:row||null;},async all(){return {results:sql.prepare(query).all(...args)};},async run(){return {meta:{changes:Number(sql.prepare(query).run(...args).changes)}};}};},
 async batch(statements){sql.exec('BEGIN');try{const results=[];for(const statement of statements)results.push(await statement.run());sql.exec('COMMIT');return results;}catch(error){sql.exec('ROLLBACK');throw error;}}
};
const sent=[],accepted=new Map();let fail=false;
globalThis.fetch=async (url,options)=>{
 assert.equal(String(url),'https://api.resend.com/emails');
 const key=options.headers['Idempotency-Key'],body=JSON.parse(options.body);
 sent.push({key,body});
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
console.log('Email image validation, provider bytes, authentication and idempotent retries verified.');
