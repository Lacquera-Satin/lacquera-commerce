import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {database,account} from './database.mjs';
const worker=fs.readFileSync(new URL('../generated/worker.js',import.meta.url),'utf8');
const handler=worker.slice(worker.indexOf("if(path==='admin/account-mail'&&request.method==='GET')"));
const match=handler.match(/const rows=await db\.prepare\(("[^\n]+?")\)\.all\(\);return json4\(\{events:rows.results\}\);/);
assert.ok(match,'Exercise the exact deployed administrator mail query');
const query=JSON.parse(match[1]);
test('administrator mail list handles an empty outbox using the exact generated SQL',async()=>{
 const db=database();assert.deepEqual((await db.prepare(query).all()).results,[]);
});
test('administrator mail list merges unsent welcome intents and saved mail events, newest first, without duplicates',async()=>{
 const db=database();account(db,{id:'customer-1'});account(db,{id:'customer-2',email:'blair@example.test'});
 db.raw.prepare('INSERT INTO customer_welcome_intents(customer_id,return_to,created_at) VALUES(?,?,?)').run('customer-1','/products/',10);
 db.raw.prepare('INSERT INTO customer_welcome_intents(customer_id,return_to,created_at) VALUES(?,?,?)').run('customer-2','/products/',30);
 db.raw.prepare("INSERT INTO customer_lifecycle_outbox(event_key,customer_id,kind,payload_cipher,status,attempts,created_at) VALUES(?,?,?,?,?,?,?)").run('welcome:customer-1','customer-1','welcome','encrypted-synthetic','sent',1,20);
 const rows=(await db.prepare(query).all()).results;
 assert.equal(rows.length,2);assert.equal(rows[0].event_key,'welcome:customer-2');assert.equal(rows[0].last_error,'preparing_welcome');assert.equal(rows[1].status,'sent');
});
