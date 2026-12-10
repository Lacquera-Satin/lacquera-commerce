import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';
import {Miniflare} from 'miniflare';
const bundle=await build({stdin:{contents:`import {handleStudio} from './server/studio';export default {fetch(request,env){return handleStudio(request,env,{email:'local-admin@example.invalid'});}}`,resolveDir:process.cwd()},bundle:true,format:'esm',platform:'browser',external:['cloudflare:sockets','node:*'],write:false});
const runtime=new Miniflare({modules:true,script:bundle.outputFiles[0].text,compatibilityDate:'2026-05-22',compatibilityFlags:['nodejs_compat'],d1Databases:['DB'],bindings:{RESEND_API_KEY:'local-only'},outboundService:()=>Response.json({id:'local-provider-only'})});
try{
 const db=await runtime.getD1Database('DB');
 for(const name of ['0001_chat.sql','0042_shop_orders.sql','0043_order_payment.sql','0045_customer_accounts.sql','0048_checkout_requests.sql','0050_admin_order_notes.sql','0051_studio_workflows.sql']){
  const text=await readFile('migrations/'+name,'utf8');
  for(const sql of text.replace(/--[^\n]*/g,'').replace(/CREATE TRIGGER[\s\S]*?END;/gi,'').split(';').map(s=>s.trim()).filter(Boolean))await db.prepare(sql).run();
 }
 await db.prepare("INSERT INTO chat_visitors VALUES('worker-visitor',?,1)").bind('a'.repeat(64)).run();
 await db.prepare("INSERT INTO chat_threads(id,visitor_id,name,email,subject,status,created_at,updated_at,request_key) VALUES('worker-chat','worker-visitor','Local','local@example.invalid','Worker chat','open',1,1,'worker-chat')").run();
 await db.prepare("INSERT INTO chat_visitors VALUES('email-inbox','email-inbox',1)").run();
 await db.prepare("INSERT INTO chat_threads(id,visitor_id,name,email,subject,status,created_at,updated_at,request_key) VALUES('worker-email','email-inbox','Local','local@example.invalid','Worker mail','open',1,1,'worker-email')").run();
 const origin='https://studio.example.invalid',shared=[];
 for(const size of [512*1024,4*1024*1024]){
  const bytes=Buffer.alloc(size,65);
  const response=await runtime.dispatchFetch(origin+'/api/studio/admin/panel/threads/worker-chat/file?name=large-'+size+'.bin',{method:'POST',headers:{origin,'Content-Type':'application/octet-stream'},body:bytes});
  const text=await response.text();console.log('Worker chat upload',size,response.status,text.slice(0,200));assert.equal(response.status,201);
  const file=JSON.parse(text);shared.push('large-'+size+'.bin\n'+origin+file.url);
  const download=await runtime.dispatchFetch(origin+file.url);
  assert.equal(download.status,200);assert.deepEqual(Buffer.from(await download.arrayBuffer()),bytes);
 }
 const send=await runtime.dispatchFetch(origin+'/api/studio/admin/threads/worker-chat/messages?channel=chat',{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify({message:shared.join('\n'),clientId:crypto.randomUUID()})});
 assert.equal(send.status,201);await send.text();
 const history=await runtime.dispatchFetch(origin+'/api/studio/admin/threads/worker-chat?channel=chat');
 const messages=await history.json();assert.equal(messages.messages.length,1);assert.equal(messages.messages[0].body,shared.join('\n'));
 for(const size of [1024*1024,8*1024*1024]){
  const response=await runtime.dispatchFetch(origin+'/api/studio/admin/threads/worker-email/messages?channel=email',{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify({message:'',clientId:crypto.randomUUID(),attachments:[{filename:'large-'+size+'.bin',content:Buffer.alloc(size,66).toString('base64')}]})});
  const text=await response.text();console.log('Worker email attachment',size,response.status,text.slice(0,200));assert.equal(response.status,200);
 }
}finally{void runtime.dispose();}
