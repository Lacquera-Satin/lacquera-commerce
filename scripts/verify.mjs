import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import http from 'node:http';
const base = process.argv[2] || 'http://127.0.0.1:8788';
assert.equal(new URL(base).hostname, '127.0.0.1', 'Integration tests must use the disposable local database.');
const password = 'Local-test-only!Lacquera-2026';
const email = 'wanggan1028@gmail.com';
const activation = process.env.LOCAL_TEST_ACTIVATION ||
  JSON.parse(await readFile(new URL('../private/local-test.json', import.meta.url))).activation;
let checks = 0;
function ok(label) { checks++; console.log('PASS ' + label); }
for (const hostname of ['lacqueras.com','www.lacqueras.com']) {
  const r=await new Promise((resolve,reject)=>{
    http.get(base+'/admin/login/?check=1',{headers:{Host:hostname}},response=>{
      response.resume();resolve({status:response.statusCode,location:response.headers.location});
    }).on('error',reject);
  });
  assert.equal(r.status,308,'Public HTTP must redirect before serving a login form');
  assert.equal(new URL(r.location).protocol,'https:');
  assert.equal(new URL(r.location).pathname,'/admin/login/');
  assert.equal(new URL(r.location).search,'?check=1');
  ok('HTTPS enforced for '+hostname);
}
async function req(path, {method='GET', body, cookie='', headers={}}={}) {
  const r = await fetch(base+path, {method, redirect:'manual', headers:{Origin:base, ...(body?{'Content-Type':'application/json'}:{}), ...(cookie?{Cookie:cookie}:{}), ...headers}, body:body?JSON.stringify(body):undefined});
  const raw = await r.text();
  let data; try {data=JSON.parse(raw);} catch {data=raw;}
  return {status:r.status, data, headers:r.headers, cookie:r.headers.get('set-cookie')?.split(';')[0] || ''};
}
for (const path of ['/', '/configure/', '/samples/', '/admin/login/', '/icons/crane-blue.svg']) {
  assert.equal((await req(path)).status,200,path); ok('Page/asset '+path);
}
assert.equal((await req('/not-a-real-page/')).status,404); ok('Unknown page returns 404');
const forged=await req('/api/studio/admin/threads',{headers:{'oai-authenticated-email':email,'oai-authenticated-user-email':email,'oai-authenticated-user-id':'fake'}});
assert.equal(forged.status,401); ok('Forged platform headers cannot open inbox');
assert.equal((await req('/api/studio/session',{method:'POST',body:{},headers:{Origin:'https://untrusted.invalid'}})).status,403); ok('Cross-site submissions rejected');
const state=await req('/api/studio/auth');
let admin;
if(state.data.setupRequired) {
  assert.equal((await req('/api/studio/setup',{method:'POST',body:{email,password,activation:'0'.repeat(64)}})).status,403); ok('Invalid activation rejected');
  admin=await req('/api/studio/setup',{method:'POST',body:{email,password,activation}});
  assert.equal(admin.status,200,JSON.stringify(admin.data)); ok('One-time local administrator setup');
  assert.equal((await req('/api/studio/setup',{method:'POST',body:{email,password,activation}})).status,409); ok('Administrator cannot be overwritten');
} else {
  admin=await req('/api/studio/login',{method:'POST',body:{email,password}}); assert.equal(admin.status,200);
}
assert.match(admin.headers.get('set-cookie'),/HttpOnly/); assert.match(admin.headers.get('set-cookie'),/SameSite=Strict/); ok('Admin cookie protections');
const a=await req('/api/studio/session',{method:'POST',body:{}}), b=await req('/api/studio/session',{method:'POST',body:{}});
assert.equal(a.status,200); assert.equal(b.status,200); assert.notEqual(a.cookie,b.cookie); ok('Separate visitor sessions');
const inquiry={name:'Local verification',email:'local-test@example.com',subject:'Migration test',message:'Cotton card inquiry',context:'300gsm, 100 cards, local verification only',clientId:randomUUID()};
const created=await req('/api/studio/threads',{method:'POST',body:inquiry,cookie:a.cookie});
assert.equal(created.status,201); const id=created.data.id;
const repeat=await req('/api/studio/threads',{method:'POST',body:inquiry,cookie:a.cookie});
assert.equal(repeat.data.id,id); ok('Inquiry saved exactly once on retry');
const listA=await req('/api/studio/threads',{cookie:a.cookie});
assert.equal(listA.data.threads.find(t=>t.id===id)?.last_message,inquiry.message);
const listB=await req('/api/studio/threads',{cookie:b.cookie});
assert(!listB.data.threads.some(t=>t.id===id)); ok('Conversation summaries remain visitor-isolated');
assert.equal((await req('/api/studio/threads/'+id,{cookie:b.cookie})).status,404); ok('Other visitor cannot read inquiry');
const inbox=await req('/api/studio/admin/threads',{cookie:admin.cookie});
assert.equal(inbox.status,200); assert(inbox.data.threads.some(t=>t.id===id)); ok('Inquiry appears in administrator inbox');
assert.equal((await req('/api/studio/admin/threads/'+id+'/messages',{method:'POST',cookie:admin.cookie,body:{message:'Local studio reply',clientId:randomUUID()}})).status,201);
const conversation=await req('/api/studio/threads/'+id,{cookie:a.cookie});
assert(conversation.data.messages.some(m=>m.sender==='studio'&&m.body==='Local studio reply')); ok('Administrator reply reaches correct visitor');
assert.equal((await req('/api/studio/admin/settings',{method:'POST',cookie:admin.cookie,body:{instagram:'https://untrusted.invalid/'}})).status,400); ok('Unsafe social link rejected');
assert.equal((await req('/api/studio/logout',{method:'POST',cookie:admin.cookie,body:{}})).status,200);
assert.equal((await req('/api/studio/admin/threads',{cookie:admin.cookie})).status,401); ok('Logout revokes saved session');
assert.equal((await req('/api/studio/login',{method:'POST',body:{email,password:'incorrect'}})).status,401); ok('Wrong password rejected');
assert.equal((await req('/api/studio/login',{method:'POST',body:{email,password}})).status,200); ok('Administrator can sign in again');
console.log(`${checks} checks passed; only disposable local records were created.`);
