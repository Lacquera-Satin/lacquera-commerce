import {publicOrder,parseItems,safePaymentUrl,basicSpecifications,canDispatchOrder} from './order-model.mjs';
import {paymentEmail,shipmentEmail} from './order-email.mjs';

const json=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store, private','Vary':'Cookie'}});
class OrderError extends Error{constructor(status,message){super(message);this.status=status;}}
const fail=(status,message)=>{throw new OrderError(status,message);};
const clean=(v,max,required=false)=>{if(typeof v!=='string'||v.trim().length>max||required&&!v.trim())fail(400,'Please check the required fields.');return v.trim();};
const initialized=new WeakMap();
async function schema(db){
 if(!initialized.has(db))initialized.set(db,db.prepare(`CREATE TABLE IF NOT EXISTS order_notification_events(
 event_key TEXT PRIMARY KEY,order_no TEXT NOT NULL,kind TEXT NOT NULL,payload TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'pending',provider_id TEXT,created_at INTEGER NOT NULL,
 first_attempt_at INTEGER,sent_at INTEGER,last_error TEXT NOT NULL DEFAULT '')`).run().catch(e=>{initialized.delete(db);throw e;}));
 await initialized.get(db);
}
export const ORDER_SELECT=`SELECT o.*,d.discount,d.code discount_code,t.context,w.stage,w.carrier,w.tracking,w.approved_at,
 coalesce(s.file_status,CASE WHEN EXISTS(SELECT 1 FROM json_each(CASE WHEN json_valid(o.items) THEN o.items ELSE '[]' END) item
 WHERE coalesce(json_extract(CASE WHEN json_valid(item.value) THEN item.value ELSE '{}' END,'$.sel.artworkLink'),'')!='' OR coalesce(json_extract(CASE WHEN json_valid(item.value) THEN item.value ELSE '{}' END,'$.sel.designId'),'')!='' OR coalesce(json_array_length(CASE WHEN json_valid(item.value) THEN item.value ELSE '{}' END,'$.checkoutArtwork'),0)>0) THEN 'partially_uploaded' ELSE 'pending_upload' END) file_status,
 coalesce(s.production_status,CASE w.stage WHEN 'production' THEN 'in_production' WHEN 'shipped' THEN 'production_completed' WHEN 'awaiting_customer' THEN 'awaiting_customer_confirmation' ELSE 'pending_proof' END) production_status,
 coalesce(s.shipping_status,CASE WHEN o.status='cancelled' THEN 'cancelled' WHEN w.stage='shipped' THEN 'shipped' ELSE 'pending_shipment' END) shipping_status,c.payment_url
 FROM shop_orders o LEFT JOIN shop_order_discounts d ON d.order_no=o.order_no JOIN chat_threads t ON t.id=o.thread_id LEFT JOIN studio_order_workflows w ON w.order_no=o.order_no
 LEFT JOIN admin_order_state s ON s.order_no=o.order_no LEFT JOIN checkout_requests c ON c.order_no=o.order_no`;

export async function customerOrders(request,env,user,action,deps={}){
 if(action!=='orders'&&!/^orders\/LQ-\d{6}-[A-F0-9]{6}\/artwork$/.test(action))return null;
 try{
  if(!user)fail(401,'Please sign in.');
  const db=env.DB,url=new URL(request.url);
  if(action==='orders'&&request.method==='GET'){
   const offset=Number(url.searchParams.get('offset')||0);
   if(!Number.isSafeInteger(offset)||offset<0||offset>100000)fail(400,'Invalid page.');
   const result=await db.prepare(ORDER_SELECT+' JOIN customer_order_links l ON l.order_no=o.order_no WHERE l.customer_id=? ORDER BY o.created_at DESC,o.order_no DESC LIMIT 101 OFFSET ?').bind(user.id,offset).all();
   return json({orders:result.results.slice(0,100).map(r=>publicOrder(r,deps.describe)),hasMore:result.results.length>100});
  }
  if(request.method!=='POST')fail(405,'Method not allowed.');
  if(request.headers.get('origin')!==url.origin)fail(403,'Please use the Lacquera website.');
  const orderNo=action.split('/')[1];
  const row=await db.prepare(ORDER_SELECT+' JOIN customer_order_links l ON l.order_no=o.order_no WHERE o.order_no=? AND l.customer_id=?').bind(orderNo,user.id).first();
  if(!row)fail(404,'Order not found.');
  if(row.status==='cancelled'||row.shipping_status==='cancelled'||['production','shipped'].includes(row.stage)||['in_production','production_completed'].includes(row.production_status))fail(409,'Artwork can no longer be changed. Contact the studio.');
  const data=await deps.readBody(request),file=await deps.resolveArtwork(data.token,db,env);
  if(!file)fail(400,'The upload expired. Please select your file again.');
  if(!['front','back'].includes(data.side))fail(400,'Choose the artwork side.');
  const items=parseItems(row.items),index=Number(data.itemIndex);
  if(!Number.isSafeInteger(index)||index<0||index>=items.length)fail(400,'Choose a product.');
  const item=items[index],files=Array.isArray(item.checkoutArtwork)?item.checkoutArtwork:[];
  if(files.some(f=>f.id===file.id))return json({ok:true});
  if(files.length>=16)fail(409,'This product already has 16 files. Contact the studio.');
  item.checkoutArtwork=[...files,{id:file.id,name:file.name,side:data.side}];
  const now=Date.now(),message=`Artwork uploaded for ${orderNo}: ${file.name} (${data.side}).`,uploadKey='customer-artwork:'+crypto.randomUUID();
  const results=await db.batch([
   db.prepare("UPDATE shop_orders SET items=?,updated_at=? WHERE order_no=? AND items=? AND status!='cancelled' AND NOT EXISTS(SELECT 1 FROM studio_order_workflows WHERE order_no=? AND stage IN ('production','shipped')) AND NOT EXISTS(SELECT 1 FROM admin_order_state WHERE order_no=? AND (shipping_status='cancelled' OR production_status IN ('in_production','production_completed')))").bind(JSON.stringify(items),now,orderNo,row.items,orderNo,orderNo),
   db.prepare("INSERT INTO chat_messages(thread_id,sender,body,created_at,client_id) SELECT ?,'visitor',?,?,? WHERE changes()>0").bind(row.thread_id,message,now,uploadKey),
   db.prepare("UPDATE studio_order_workflows SET stage='proofing',approved_at=NULL,proof_revision='',updated_at=? WHERE order_no=? AND stage NOT IN ('production','shipped') AND EXISTS(SELECT 1 FROM chat_messages WHERE thread_id=? AND client_id=?)").bind(now,orderNo,row.thread_id,uploadKey),
   db.prepare("UPDATE admin_order_state SET file_status='partially_uploaded',production_status='pending_proof',updated_by='customer',updated_at=? WHERE order_no=? AND EXISTS(SELECT 1 FROM chat_messages WHERE thread_id=? AND client_id=?)").bind(now,orderNo,row.thread_id,uploadKey),
   db.prepare("UPDATE chat_threads SET updated_at=?,status='open' WHERE id=? AND EXISTS(SELECT 1 FROM chat_messages WHERE thread_id=? AND client_id=?)").bind(now,row.thread_id,row.thread_id,uploadKey)
  ]);
  if(!results[0].meta.changes)fail(409,'The order changed. Refresh before uploading again.');
  return json({ok:true});
 }catch(e){if(e instanceof OrderError)return json({error:e.message},e.status);console.error('Customer order action failed');return json({error:'Unable to load or update the order. Please try again.'},500);}
}

async function digest(s){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(n=>n.toString(16).padStart(2,'0')).join('');}
async function defaultDeliver(env,event,deps){
 if(!env.RESEND_API_KEY)throw Error('Email sending is not configured.');
 const p=JSON.parse(event.payload),mail=event.kind==='shipment'?shipmentEmail(p):paymentEmail(p),id='mail-'+(await digest(event.event_key)).slice(0,32),tag='[LQ-'+id.slice(5)+']';
 const subject=mail.subject+' '+tag;
 const response=await fetch('https://api.resend.com/emails',{method:'POST',signal:AbortSignal.timeout(15000),headers:{'Content-Type':'application/json',Authorization:'Bearer '+env.RESEND_API_KEY,'Idempotency-Key':'order-'+await digest(event.event_key)},body:JSON.stringify({from:'Lacquera <info@lacqueras.com>',reply_to:'info@lacqueras.com',to:[p.email],subject,text:mail.text,html:mail.html})});
 if(!response.ok)throw Error('The email provider did not accept this notification.');
 const accepted=await response.json();
 // Preserve reply threading in the existing email inbox. A failed local save is retried with the same provider key.
 if(deps.saveInbox)await deps.saveInbox(env.DB,id,p.email,subject,mail.text,'order-email:'+event.event_key,false);
 return {id:accepted.id||''};
}
async function deliverEvent(env,event,deps){
 if(event.status==='sent')return {emailSent:true};
 const current=await env.DB.prepare(ORDER_SELECT+' WHERE o.order_no=?').bind(event.order_no).first(),payload=JSON.parse(event.payload);
 if(!current||current.status==='cancelled'||current.shipping_status==='cancelled')fail(409,'This notification is obsolete because the order was cancelled.');
 if(event.kind==='payment'&&(current.paid_at||Math.round(Number(current.total)*100)!==Math.round(payload.amount*100)))fail(409,'This payment request is obsolete. The order has already been paid or its total changed.');
 if(event.kind==='shipment'&&(current.stage!=='shipped'||current.carrier!==payload.carrier||current.tracking!==payload.tracking))fail(409,'Shipping details changed. Do not send the old notification; confirm the corrected shipment with the customer in a new email.');
 const now=Date.now();
 if(event.first_attempt_at&&now-event.first_attempt_at>23*3600000)return {emailSent:false,error:'This notification needs a provider delivery check before another send. Contact the administrator.'};
 await env.DB.prepare('UPDATE order_notification_events SET first_attempt_at=coalesce(first_attempt_at,?) WHERE event_key=?').bind(now,event.event_key).run();
 try{
  const result=await (deps.deliver?deps.deliver(event):defaultDeliver(env,event,deps));
  await env.DB.prepare("UPDATE order_notification_events SET status='sent',sent_at=?,provider_id=?,last_error='' WHERE event_key=?").bind(Date.now(),result?.id||'',event.event_key).run();
  return {emailSent:true};
 }catch{
  await env.DB.prepare("UPDATE order_notification_events SET last_error='Delivery not confirmed. Retry this unchanged notification.' WHERE event_key=?").bind(event.event_key).run();
  return {emailSent:false,error:'Delivery not confirmed. The order is saved. Retry this unchanged notification.'};
 }
}

export async function adminOrderActions(request,env,actor,path,deps={}){
 const match=path.match(/^admin\/order-actions\/(LQ-\d{6}-[A-F0-9]{6})\/(details|ship|payment-preview|payment-send|email-retry)$/);
 if(!match)return null;
 try{
  if(!actor)fail(401,'Administrator access is required.');
  const db=env.DB,url=new URL(request.url),[,orderNo,action]=match;
  if(request.method!=='GET'&&actor.role==='readonly')fail(403,'This account has read-only access.');
  if(request.method==='POST'&&request.headers.get('origin')!==url.origin)fail(403,'Please use the Lacquera website.');
  await schema(db);
  const row=await db.prepare(ORDER_SELECT+' WHERE o.order_no=?').bind(orderNo).first();
  if(!row)fail(404,'Order not found.');
  const order=publicOrder(row,deps.describe);
  if(action==='details'&&request.method==='GET'){
   const events=await db.prepare('SELECT event_key,kind,status,created_at,sent_at,last_error FROM order_notification_events WHERE order_no=? ORDER BY created_at DESC LIMIT 20').bind(orderNo).all();
   return json({order:{...order,name:row.name,email:row.email},notifications:events.results});
  }
  if(request.method!=='POST')fail(405,'Method not allowed.');
  if(order.customer_status==='cancelled')fail(409,'This order is cancelled.');
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.email))fail(409,'The order does not have a valid customer email.');
  const data=await deps.readBody(request);
  if(action==='email-retry'){
   const key=clean(data.eventKey,200,true),event=await db.prepare('SELECT * FROM order_notification_events WHERE event_key=? AND order_no=?').bind(key,orderNo).first();
   if(!event)fail(404,'Notification not found.');
   return json({ok:true,...await deliverEvent(env,event,deps)});
  }
  if(action==='ship'){
   if(data.confirmed!==true)fail(400,'Confirm the shipment before saving.');
   const carrier=clean(data.carrier,100,true),tracking=clean(data.tracking,150,true);
   if(/[\x00-\x1f\x7f]/.test(carrier+tracking))fail(400,'Check the carrier and tracking number.');
   const eventKey='shipment:'+orderNo,existing=await db.prepare('SELECT * FROM order_notification_events WHERE event_key=?').bind(eventKey).first();
   if(existing){const p=JSON.parse(existing.payload);if(p.carrier!==carrier||p.tracking!==tracking)fail(409,'Shipment details changed. Retry the saved notification from its delivery status.');return json({ok:true,shipped:true,...await deliverEvent(env,existing,deps)});}
   if(!canDispatchOrder(row))fail(409,'Dispatch requires recorded payment and a production-ready order. Completed production also requires complete artwork.');
   const now=Date.now(),payload=JSON.stringify({...order,name:row.name,email:row.email,carrier,tracking}),message=`Your order ${orderNo} has shipped. Carrier: ${carrier}. Tracking: ${tracking}.`;
   const result=await db.batch([
    db.prepare("INSERT INTO studio_order_workflows(order_no,stage,carrier,tracking,updated_at) SELECT o.order_no,'shipped',?,?,? FROM shop_orders o LEFT JOIN admin_order_state s ON s.order_no=o.order_no WHERE o.order_no=? AND o.paid_at IS NOT NULL AND o.status!='cancelled' AND coalesce(s.shipping_status,'pending_shipment') NOT IN ('shipped','delivered','cancelled') AND ((s.production_status='production_completed' AND s.file_status='files_complete') OR (coalesce(s.production_status,'in_production')='in_production' AND EXISTS(SELECT 1 FROM studio_order_workflows w WHERE w.order_no=o.order_no AND w.stage='production'))) ON CONFLICT(order_no) DO UPDATE SET stage='shipped',carrier=excluded.carrier,tracking=excluded.tracking,updated_at=excluded.updated_at WHERE studio_order_workflows.stage!='shipped'").bind(carrier,tracking,now,orderNo),
    db.prepare("INSERT OR IGNORE INTO order_notification_events(event_key,order_no,kind,payload,created_at) SELECT ?,?,'shipment',?,? WHERE changes()>0").bind(eventKey,orderNo,payload,now),
    db.prepare("INSERT OR IGNORE INTO chat_messages(thread_id,sender,body,created_at,client_id) SELECT ?,'studio',?,?,? WHERE EXISTS(SELECT 1 FROM order_notification_events WHERE event_key=?)").bind(row.thread_id,message,now,eventKey,eventKey),
    db.prepare("UPDATE admin_order_state SET shipping_status='shipped',production_status='production_completed',updated_by=?,updated_at=? WHERE order_no=? AND EXISTS(SELECT 1 FROM order_notification_events WHERE event_key=?)").bind(actor.email,now,orderNo,eventKey),
    db.prepare("INSERT OR IGNORE INTO admin_audit(order_no,thread_id,customer_email,operator,action,private_note,created_at,request_id) SELECT ?,?,?,?,'shipment_confirmed',?,?,? WHERE EXISTS(SELECT 1 FROM order_notification_events WHERE event_key=?)").bind(orderNo,row.thread_id,row.email,actor.email,carrier+' '+tracking,now,eventKey,eventKey)
   ]);
   const event=await db.prepare('SELECT * FROM order_notification_events WHERE event_key=?').bind(eventKey).first();
   if(!event)fail(409,'The order changed. Refresh before shipping.');
   const persisted=JSON.parse(event.payload);
   if(!result[0].meta.changes&&(persisted.tracking!==tracking||persisted.carrier!==carrier))fail(409,'The shipment changed. Refresh the order.');
   return json({ok:true,shipped:true,...await deliverEvent(env,event,deps)});
  }
  const kind=data.kind==='balance'?'balance':data.kind==='payment'?'payment':fail(400,'Choose payment or balance.');
  const amountText=clean(data.amount,20,true);
  if(!/^(?:0|[1-9]\d{0,6})(?:\.\d{1,2})?$/.test(amountText)||Number(amountText)<=0)fail(400,'Enter a valid USD amount.');
  const amount=Number(amountText),reason=clean(data.reason,2000,true),link=safePaymentUrl(clean(data.url,1500,true));
  if(!link)fail(400,'Use an HTTPS PayPal, Stripe or Lacquera checkout link.');
  if(kind==='payment'&&(row.paid_at||Math.round(amount*100)!==Math.round(Number(row.total)*100)))fail(409,'The order total or payment status changed. Use a balance request for additional charges.');
  const payload=JSON.stringify({order_no:orderNo,name:row.name,email:row.email,total:row.total,subtotal:row.subtotal,discount:row.discount||0,shipping:row.shipping,amount,reason,url:link,kind});
  const mail=paymentEmail(JSON.parse(payload));
  if(action==='payment-preview')return json({...mail,to:row.email});
  if(data.confirmed!==true)fail(400,'Preview and confirm this payment request before sending.');
  const clientId=clean(data.clientId,80,true);
  if(!/^[a-zA-Z0-9-]{8,80}$/.test(clientId))fail(400,'Invalid request identifier.');
  const eventKey='payment:'+orderNo+':'+clientId,now=Date.now();
  await db.batch([
   db.prepare("INSERT OR IGNORE INTO order_notification_events(event_key,order_no,kind,payload,created_at) SELECT ?,?,?,?,? WHERE EXISTS(SELECT 1 FROM shop_orders WHERE order_no=? AND status!='cancelled' AND total=? AND paid_at IS ?)").bind(eventKey,orderNo,kind,payload,now,orderNo,row.total,row.paid_at),
   db.prepare("INSERT OR IGNORE INTO admin_audit(order_no,thread_id,customer_email,operator,action,private_note,created_at,request_id) SELECT ?,?,?,?,'payment_email_requested',?,?,? WHERE EXISTS(SELECT 1 FROM order_notification_events WHERE event_key=?)").bind(orderNo,row.thread_id,row.email,actor.email,reason,now,eventKey,eventKey)
  ]);
  const event=await db.prepare('SELECT * FROM order_notification_events WHERE event_key=?').bind(eventKey).first();
  if(!event)fail(409,'The order changed. Refresh before sending.');
  if(event.payload!==payload)fail(409,'This send identifier was already used for another request. Preview the new request.');
  const result=await deliverEvent(env,event,deps);
  return json({ok:true,eventKey,...result});
 }catch(e){if(e instanceof OrderError)return json({error:e.message},e.status);console.error('Admin order action failed');return json({error:'Unable to complete this order action. Refresh before retrying.'},500);}
}
