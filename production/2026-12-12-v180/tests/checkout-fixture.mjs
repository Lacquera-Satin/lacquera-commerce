import {database,account,request}from "./database.mjs";import {startSession}from "../src/customer-auth.mjs";import {runtime}from "./runtime.mjs";
export const rt=runtime(),sel={material:'m1',qty:200,shape:'circle',size:'s1_5in',lamination:'none',delivery:'single',designs:1,custom:{w:38.1,h:38.1}},item={id:'logo-stickers',sel};
export async function setup(){const db=database(),a=account(db);db.raw.exec(`ALTER TABLE shop_orders ADD COLUMN thread_id TEXT;ALTER TABLE shop_orders ADD COLUMN name TEXT;ALTER TABLE shop_orders ADD COLUMN country TEXT;ALTER TABLE shop_orders ADD COLUMN items TEXT;ALTER TABLE shop_orders ADD COLUMN stripe_session TEXT;ALTER TABLE shop_orders ADD COLUMN paid_by TEXT;
 CREATE TABLE admin_order_state(order_no TEXT PRIMARY KEY,shipping_status TEXT);
 CREATE TABLE chat_rate_limits(key TEXT PRIMARY KEY,count INTEGER,reset_at INTEGER);
 CREATE TABLE chat_visitors(id TEXT PRIMARY KEY,token_hash TEXT,created_at INTEGER);
 CREATE TABLE chat_threads(id TEXT PRIMARY KEY,visitor_id TEXT,name TEXT,email TEXT,subject TEXT,context TEXT,status TEXT,created_at INTEGER,updated_at INTEGER,request_key TEXT,UNIQUE(visitor_id,request_key));
 CREATE TABLE chat_messages(thread_id TEXT,sender TEXT,body TEXT,created_at INTEGER,client_id TEXT);
 CREATE TABLE checkout_requests(request_hash TEXT PRIMARY KEY,order_no TEXT,request_digest TEXT,mode TEXT,provider TEXT,payment_url TEXT);
 CREATE TABLE customer_request_links(thread_id TEXT PRIMARY KEY,customer_id TEXT,linked_at INTEGER);`);
 const session=await startSession(request('session'),db,a),cookie=session.headers.get('set-cookie').split(';')[0],env={DB:db,CUSTOMER_ACCOUNTS_ENABLED:'true',CUSTOMER_EMAIL_FROM:'test@example.test',RESEND_API_KEY:'test-not-live',STRIPE_SECRET_KEY:'test-not-live'};
 const call=(path,body)=>rt.handleShop(new Request('https://lacqueras.com/api/shop/'+path,{method:'POST',headers:{Origin:'https://lacqueras.com','Content-Type':'application/json',Cookie:cookie},body:JSON.stringify(body)}),env);
 const body={clientId:crypto.randomUUID(),mode:'pay',provider:'stripe',items:[item],customer:{name:'Avery Example',email:a.email,country:'US',address:'100 Test Lane',city:'Test City',postcode:'00000',artwork:'later',speed:'standard'}};return {db,call,body};}
