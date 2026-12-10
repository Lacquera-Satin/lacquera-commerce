import {inspectPayPalOrder} from './shop';
import {uploadArtwork,mediaLibrary,artworkTransfer,uploadCheckoutArtwork,checkoutArtwork} from './artwork';
import {sendInboxEmail,inboxStatus} from './inbox-email';
import {channelSQL,messageChannel} from './message-channel';
import {smtpSettings} from './smtp';
import {fourPxBinding,saveFourPx,estimateFreight,fourPxEvents,NoFourPxTracking} from './four-px';
import {paymentLog} from './payment-log';
import {paymentSettings,sandboxTest} from './payment-settings';
import {notifyOwner,type Alert,type NotifyEnv} from './notify';
import {customerIdentity} from './customer-account';
import {handleStudioWorkflows} from './studio-workflows';
import {handleAdminPanel, initializePanel} from './admin-panel';
import {createPvcQuote, getPvcQuote, pricedPvcQuote} from './pvc-quote';
import {createProductQuote, getProductQuote, pricedProductQuote, productQuoteHistory, ProductQuoteError} from './product-quote';
import shopSettings from '../public/shop/settings.json';
type Env=NotifyEnv&{DB?:D1Database;ADMIN_EMAIL?:string;CUSTOMER_ACCOUNTS_ENABLED?:string;CUSTOMER_EMAIL_FROM?:string;PAYMENT_SETTINGS_KEY?:string};
// Alert the owner's phone without delaying or breaking the customer's request.
async function alertOwner(env:Env,ctx:ExecutionContext|undefined,alert:Alert){const job=notifyOwner(env,alert).catch(()=>undefined);if(ctx)ctx.waitUntil(job);else await job;}
type Visitor={id:string};
type Thread={id:string;visitor_id:string;name:string;email:string;subject:string;context:string;status:string;created_at:number;updated_at:number;admin_seen_id:number;visitor_seen_id:number};
class ApiError extends Error { constructor(public status:number,message:string){super(message);} }
const json=(data:unknown,status=200,extra:Record<string,string>={})=>Response.json(data,{status,headers:{'Cache-Control':'no-store, private','X-Content-Type-Options':'nosniff','Vary':'Cookie',...extra}});
const hash=async(s:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))).map(n=>n.toString(16).padStart(2,'0')).join('');
const str=(v:unknown,max:number,required=false)=>{if(typeof v!=='string')v='';const s=(v as string).trim();if(s.length>max||required&&!s)throw new ApiError(400,`Please check the required fields and text length.`);return s;};
const ident=(v:unknown)=>{const s=str(v,80,true);if(!/^[\w-]{8,80}$/.test(s))throw new ApiError(400,'Invalid request identifier.');return s;};
const email=(v:unknown)=>{const s=str(v,160);if(s&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s))throw new ApiError(400,'Please enter a valid email address.');return s;};
const defaults={instagram:'https://www.instagram.com/lacquera_01/',x:'https://x.com/Satin_wg',xiaohongshu:'https://www.xiaohongshu.com/user/profile/60742a6100000000010026f2',facebook:'https://www.facebook.com/share/19Z6e3REoR/?mibextid=wwXIfr',telegram:'https://t.me/Satinoo1',xiaohongshuAccount:'49277060469',facebookAccount:'19283294757'};
async function body(request:Request,maxSize=24000){if(!request.headers.get('content-type')?.includes('application/json'))throw new ApiError(415,'Please send JSON.');const reader=request.body?.getReader();if(!reader)throw new ApiError(400,'Missing request.');let size=0;const chunks:Uint8Array[]=[];while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>maxSize){await reader.cancel();throw new ApiError(413,'This message or its attachments are too large.');}chunks.push(value);}const bytes=new Uint8Array(size);let pos=0;for(const c of chunks){bytes.set(c,pos);pos+=c.length;}try{const data=JSON.parse(new TextDecoder().decode(bytes));if(!data||typeof data!=='object'||Array.isArray(data))throw Error();return data as Record<string,unknown>;}catch{throw new ApiError(400,'Invalid request.');}}
async function rate(db:D1Database,key:string,max:number,window:number){const now=Date.now();const r=await db.prepare('INSERT INTO chat_rate_limits (key,count,reset_at) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN reset_at <= ? THEN 1 ELSE count+1 END, reset_at=CASE WHEN reset_at <= ? THEN excluded.reset_at ELSE reset_at END RETURNING count').bind(key,now+window,now,now).first<{count:number}>();if((r?.count||0)>max)throw new ApiError(429,'Please wait a moment before trying again.');}
async function visitor(request:Request,db:D1Database):Promise<Visitor|null>{const cookies=request.headers.get('cookie')||'';const token=cookies.split(';').map(s=>s.trim()).find(s=>s.startsWith('lacquera_visitor='))?.slice(17);if(!token||!/^[a-f0-9]{64}$/.test(token))return null;return db.prepare('SELECT id FROM chat_visitors WHERE token_hash=?').bind(await hash(token)).first<Visitor>();}
async function requireVisitor(request:Request,db:D1Database){const v=await visitor(request,db);if(!v)throw new ApiError(401,'Open the chat again to start a secure conversation.');return v;}

async function thread(db:D1Database,id:string,v?:Visitor){const t=await db.prepare('SELECT * FROM chat_threads WHERE id=?'+(v?' AND visitor_id=?':'')).bind(...(v?[id,v.id]:[id])).first<Thread>();if(!t)throw new ApiError(404,'Conversation not found.');return t;}
async function publicSettings(db:D1Database){const rows=await db.prepare("SELECT key,value FROM studio_settings WHERE key IN ('available','last_online','social_instagram','social_x','social_xiaohongshu','social_facebook','social_telegram','away_message','contact_email','announcement','samples_enabled','free_shipping')").all<{key:string;value:string}>();const values=Object.fromEntries(rows.results.map(r=>[r.key,r.value]));return {online:values.available==='true'&&Number(values.last_online)>Date.now()-65000,available:values.available==='true',socials:{...defaults,...safeSocials(values)},awayMessage:values.away_message||'Leave a message. We will reply here; add your email if you would like us to contact you there.',contactEmail:values.contact_email||'lacqueras@gmail.com',announcement:values.announcement||'',samplesEnabled:values.samples_enabled!=='false',freeShipping:values.free_shipping===undefined?shopSettings.shipping.freeOver:(values.free_shipping?Number(values.free_shipping):null)};}
function safeSocials(values:Record<string,string>){const out:Record<string,string>={};for(const key of ['instagram','x','xiaohongshu','facebook','telegram']){const value=values['social_'+key];if(value&&validSocial(key,value))out[key]=value;}return out;}
function validSocial(key:string,value:string){try{const u=new URL(value);const domains:Record<string,string[]>= {instagram:['instagram.com','www.instagram.com'],x:['x.com','www.x.com','twitter.com','www.twitter.com'],xiaohongshu:['xiaohongshu.com','www.xiaohongshu.com','xhslink.com'],facebook:['facebook.com','www.facebook.com','m.facebook.com','fb.me'],telegram:['t.me','www.t.me','telegram.me','www.telegram.me']};return u.protocol==='https:'&&!u.username&&!u.password&&domains[key]?.includes(u.hostname);}catch{return false;}}
export async function handleStudio(request:Request,env:Env,user:{email:string;role?:'admin'|'readonly'}|null=null,ctx?:ExecutionContext){try{
 const db=env.DB;if(!db)throw new ApiError(503,'The studio inbox is temporarily unavailable. Please use email or WhatsApp.');
 const url=new URL(request.url),path=url.pathname.replace(/^\/api\/studio\/?/,'').replace(/\/$/,'');
 if(!['GET','POST'].includes(request.method))throw new ApiError(405,'Method not allowed.');
 if(request.method==='POST'){
   const origin=request.headers.get('origin');if(origin!==url.origin)throw new ApiError(403,'Please send your message from the Lacquera website.');
   const ip=request.headers.get('cf-connecting-ip')||'local';await rate(db,'ip:'+await hash(ip),120,60000);
 }
 const transfer=path.match(/^artwork-transfer(?:\/([0-9a-f-]{36}))?$/);
 if(transfer&&request.method==='POST'){
   if(!transfer[1])await rate(db,'artwork:'+await hash(request.headers.get('cf-connecting-ip')||'local'),8,3600000);
   return await artworkTransfer(request,db,transfer[1]||'');
 }
 if(path==='artwork' && request.method==='POST'){
   await rate(db,'artwork:'+await hash(request.headers.get('cf-connecting-ip')||'local'),8,3600000);
   return await uploadArtwork(request,db);
 }
 if(path==='checkout-artwork' && request.method==='POST'){
   await rate(db,'artwork:'+await hash(request.headers.get('cf-connecting-ip')||'local'),8,3600000);
   return await uploadCheckoutArtwork(request,db,env);
 }
 if(path==='settings'&&request.method==='GET')return json(await publicSettings(db));
 if(path==='pvc-quote'&&request.method==='POST'){
   const data=await body(request),record=await getPvcQuote(db,data.token);
   if(!record)throw new ApiError(404,'This PVC quote is invalid or has expired. Please contact the studio.');
   return json({sel:record.sel,expires:record.expires,quote:pricedPvcQuote(record)});
 }
 if(path==='product-quote'&&request.method==='POST'){
   const data=await body(request),record=await getProductQuote(db,data.token);
   if(!record)throw new ApiError(404,'This product quote is invalid or has expired. Please contact the studio.');
   return json({id:record.id,sel:record.sel,expires:record.expires,quote:pricedProductQuote(record)});
 }
 
 // ===== PUBLIC PRODUCT API (no auth required) =====
 if(path.match(/^products(?:\/([^\/]+))?$/)){
   const [,productId]=path.match(/^products(?:\/([^\/]+))?$/)||[];
   if(!productId){
     // List all products
     const rows=await db.prepare('SELECT id,name,category,subcategory,description,min_order FROM products WHERE active=1 ORDER BY category,name').all();
     return json({products:rows.results},200,{'Cache-Control':'public, max-age=3600'});
   }else{
     // Get product with sizes
     const product=await db.prepare('SELECT id,name,category,subcategory,description,min_order FROM products WHERE id=?').bind(productId).first();
     if(!product)throw new ApiError(404,'Product not found.');
     const sizes=await db.prepare('SELECT id,size_mm,size_inch,base_price_usd FROM product_sizes WHERE product_id=? ORDER BY base_price_usd DESC').bind(productId).all();
     return json({product,sizes:sizes.results});
   }
 }
 if(path==='papers'&&request.method==='GET'){
   const rows=await db.prepare('SELECT id,name,gsm,material_type,surface_finish,price_markup_percent FROM papers ORDER BY material_type,name').all();
   return json({papers:rows.results});
 }
 if(path==='finishes'&&request.method==='GET'){
   const rows=await db.prepare('SELECT id,name,category,price_markup_percent,production_days FROM finishes ORDER BY category,name').all();
   return json({finishes:rows.results});
 }
 
 if(path.startsWith('admin/')&&!user)throw new ApiError(401,'Administrator access is required.');
 if(path.startsWith('admin/')&&user){
   if(user.role==='readonly'&&request.method!=='GET')throw new ApiError(403,'This account has read-only access.');
   await initializePanel(db);
   if(path.startsWith('admin/panel/'))return handleAdminPanel(request,db,path,user);
 }
 const quoteThread=path.match(/^admin\/threads\/([\w-]+)\/product-quotes$/);
 if(quoteThread){
   const t=await thread(db,ident(quoteThread[1]));
   try {
     if(request.method==='GET'){
       const history=await productQuoteHistory(db,t.id,url.searchParams.get('after')||'');
       return json({...history,quotes:history.quotes.map(record=>({...record,url:url.origin+'/checkout/#product-quote='+record.token}))});
     }
     const data=await body(request);
     if(data.threadId!==t.id)throw new ApiError(409,'This conversation changed. Reopen the product quote.');
     const record=await createProductQuote(db,t.id,data.id,data.sel,data.amount,data.clientId);
     if(data.clientId!==undefined)await db.prepare(`INSERT OR IGNORE INTO admin_audit(thread_id,customer_email,operator,action,private_note,attachments,created_at,request_id)
       VALUES(?,?,?,'payment_link_created',?,?,?,?)`).bind(t.id,t.email.toLowerCase(),user!.email,
         JSON.stringify({product:record.id,sel:record.sel,cents:record.cents}),
         JSON.stringify([{url:'/checkout/#product-quote='+record.token,name:'Payment link'}]),record.created,'payment-link:'+t.id+':'+data.clientId).run();
     return json({url:url.origin+'/checkout/#product-quote='+record.token,threadId:t.id,expires:record.expires,cents:record.cents},201);
   } catch(error) {if(error instanceof ProductQuoteError)throw new ApiError(error.status,error.message);throw error;}
 }
 if(path==='admin/pvc-quote'&&request.method==='POST'){
   const data=await body(request);
   let record;
   try { record=await createPvcQuote(db,data.sel,data.amount); }
   catch(error){if(error instanceof Error && /^(Invalid PVC|Enter a|Choose a)/.test(error.message))throw new ApiError(400,error.message);throw error;}
   return json({url:url.origin+'/checkout/#pvc-quote='+record.token,expires:record.expires},201);
 }
 if(request.method==='GET' && /^admin\/media(?:\/[a-f0-9-]{36})?$/.test(path))return await mediaLibrary(db,path.split('/')[2]||'',url.searchParams.has('preview'));
 if(path.startsWith('admin/workflows'))return (await handleStudioWorkflows(request,db,path))!;
 if(path==='session'&&request.method==='POST'){
   const v=await visitor(request,db);if(v)return json({ready:true});
   await rate(db,'sessions:'+await hash(request.headers.get('cf-connecting-ip')||'local'),20,3600000);
   const token=Array.from(crypto.getRandomValues(new Uint8Array(32))).map(n=>n.toString(16).padStart(2,'0')).join('');
   await db.prepare('INSERT INTO chat_visitors (id,token_hash,created_at) VALUES (?,?,?)').bind(crypto.randomUUID(),await hash(token),Date.now()).run();
   const secure=url.protocol==='https:'?'; Secure':'';
   return json({ready:true},200,{'Set-Cookie':`lacquera_visitor=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=2592000${secure}`});
 }
 if(path==='threads'&&request.method==='GET'){
   const v=await visitor(request,db);if(!v)return json({threads:[]});
   const rows=await db.prepare("SELECT t.id,t.name,t.subject,t.status,t.updated_at,(SELECT body FROM chat_messages m WHERE m.thread_id=t.id ORDER BY m.id DESC LIMIT 1) last_message,(SELECT count(*) FROM chat_messages m WHERE m.thread_id=t.id AND m.sender='studio' AND m.id>t.visitor_seen_id) unread FROM chat_threads t WHERE visitor_id=? ORDER BY updated_at DESC LIMIT 30").bind(v.id).all();return json({threads:rows.results});
 }
 const sharedFile=path.match(/^threads\/([\w-]+)\/attachments\/([a-f0-9-]{36})$/);
 if(sharedFile&&request.method==='GET'){
   await thread(db,sharedFile[1],user ? undefined : await requireVisitor(request,db));
   await initializePanel(db);
   const linked=await db.prepare('SELECT file_id FROM admin_shared_files WHERE thread_id=? AND file_id=?').bind(sharedFile[1],sharedFile[2]).first();
   if(!linked)throw new ApiError(404,'File not found.');
   return mediaLibrary(db,sharedFile[2],url.searchParams.has('preview'));
 }
 if(path==='threads'&&request.method==='POST'){
   const v=await requireVisitor(request,db),b=await body(request),name=str(b.name,100,true),address=email(b.email),subject=str(b.subject,120)||'A new project',context=str(b.context,12000),message=str(b.message,2000,true),clientId=ident(b.clientId);
   const existing=await db.prepare('SELECT id FROM chat_threads WHERE visitor_id=? AND request_key=?').bind(v.id,clientId).first<{id:string}>();if(existing)return json({id:existing.id});
   if(['Free Sample Kit request','Material sample request'].includes(subject)&&!(await publicSettings(db)).samplesEnabled)throw new ApiError(403,'Sample requests are currently unavailable. Please contact the studio.');
   await rate(db,'threads:'+v.id,10,86400000);const id=crypto.randomUUID(),now=Date.now();
   const customer=env.CUSTOMER_ACCOUNTS_ENABLED==='true'&&env.CUSTOMER_EMAIL_FROM&&env.RESEND_API_KEY?await customerIdentity(request,db):null;
   await db.batch([db.prepare('INSERT INTO chat_threads (id,visitor_id,name,email,subject,context,status,created_at,updated_at,request_key) VALUES (?,?,?,?,?,?,\'open\',?,?,?)').bind(id,v.id,name,address,subject,context,now,now,clientId),db.prepare('INSERT INTO chat_messages (thread_id,sender,body,created_at,client_id) VALUES (?,\'visitor\',?,?,?)').bind(id,message,now,clientId),...(customer?[db.prepare('INSERT INTO customer_request_links(thread_id,customer_id,linked_at) VALUES(?,?,?)').bind(id,customer.id,now)]:[])]);
   await alertOwner(env,ctx,{kind:'inquiry',name,email:address,subject,message,context});
   return json({id},201);
 }
 const guestMatch=path.match(/^threads\/([\w-]+)(?:\/(messages|read|proof-approve))?$/);
 if(guestMatch){const v=await requireVisitor(request,db),t=await thread(db,guestMatch[1],v);const action=guestMatch[2];
   if(request.method==='GET'&&!action){const rows=await db.prepare('SELECT id,sender,body,created_at FROM chat_messages WHERE thread_id=? ORDER BY id LIMIT 500').bind(t.id).all();const proof=await db.prepare("SELECT o.order_no,w.proof,w.proof_revision FROM shop_orders o JOIN studio_order_workflows w ON w.order_no=o.order_no WHERE o.thread_id=? AND o.status!='cancelled' AND w.stage='awaiting_customer'").bind(t.id).first();return json({thread:{id:t.id,name:t.name,email:t.email,subject:t.subject,context:t.context,status:t.status},messages:rows.results,proof,...await publicSettings(db)});}
   if(request.method==='POST'&&action==='proof-approve'){
     const b=await body(request),revision=ident(b.revision),now=Date.now(),key=crypto.randomUUID();
     const count=await db.prepare('SELECT count(*) n FROM chat_messages WHERE thread_id=?').bind(t.id).first<{n:number}>();
     if((count?.n||0)>=500)throw new ApiError(409,'This conversation is full; please contact the studio.');
     const results=await db.batch([
       db.prepare("UPDATE studio_order_workflows SET stage='approved',approved_at=?,updated_at=? WHERE proof_revision=? AND stage='awaiting_customer' AND order_no IN (SELECT order_no FROM shop_orders WHERE thread_id=? AND status!='cancelled')").bind(now,now,revision,t.id),
       db.prepare("INSERT INTO chat_messages(thread_id,sender,body,created_at,client_id) SELECT ?,'visitor','I approve the current proof for production.',?,? WHERE changes()>0").bind(t.id,now,key),
       db.prepare("UPDATE chat_threads SET status='open',updated_at=? WHERE id=? AND EXISTS (SELECT 1 FROM chat_messages WHERE thread_id=? AND client_id=?)").bind(now,t.id,t.id,key)
     ]);
     if(!results[0].meta.changes||!results[1].meta.changes)throw new ApiError(409,'This proof has changed or was already approved. Please refresh the conversation.');
     return json({ok:true});
   }
   if(request.method==='POST'&&action==='read'){const b=await body(request),id=Number(b.id);if(!Number.isSafeInteger(id)||id<0)throw new ApiError(400,'Invalid message.');await db.prepare('UPDATE chat_threads SET visitor_seen_id=max(visitor_seen_id,?) WHERE id=?').bind(id,t.id).run();return json({ok:true});}
   if(request.method==='POST'&&action==='messages')return await addMessage(request,db,t,'visitor',env,ctx);
 }
 if(path==='admin/threads'&&request.method==='GET'){
   const q=(url.searchParams.get('q')||'').slice(0,100),status=url.searchParams.get('status')||'open',before=Number(url.searchParams.get('before')||Number.MAX_SAFE_INTEGER),beforeId=url.searchParams.get('beforeId')||'~';
   const unreadOnly=url.searchParams.get('unread')==='1';
   const channel=url.searchParams.get('channel')||'all';
   if(!['all','chat','email','unknown'].includes(channel)||!['open','closed','all'].includes(status)||!Number.isSafeInteger(before)||before<0)throw new ApiError(400,'Invalid conversation filter.');
   const source=`WITH records AS (SELECT t.*,${channelSQL()} channel FROM chat_threads t)`;
   const rows=await db.prepare(source+" SELECT t.*,(SELECT body FROM chat_messages m WHERE m.thread_id=t.id ORDER BY m.id DESC LIMIT 1) last_message,(SELECT count(*) FROM chat_messages m WHERE m.thread_id=t.id AND m.sender='visitor' AND m.id>t.admin_seen_id) unread FROM records t WHERE (?='all' OR channel=?) AND (?='all' OR status=?) AND (?='' OR instr(lower(name||' '||email||' '||subject),lower(?))>0) AND (?=0 OR EXISTS (SELECT 1 FROM chat_messages m WHERE m.thread_id=t.id AND m.sender='visitor' AND m.id>t.admin_seen_id)) AND (updated_at<? OR (updated_at=? AND id<?)) ORDER BY updated_at DESC,id DESC LIMIT 50").bind(channel,channel,status,status,q,q,unreadOnly?1:0,before,before,beforeId).all();
   const totals=await db.prepare(source+` SELECT count(*) total,coalesce(sum(CASE WHEN status='open' THEN 1 ELSE 0 END),0) open,
     coalesce(sum((SELECT count(*) FROM chat_messages m WHERE m.thread_id=t.id AND m.sender='visitor' AND m.id>t.admin_seen_id)),0) unread
     FROM records t WHERE (?='all' OR channel=?) AND (?='' OR instr(lower(name||' '||email||' '||subject),lower(?))>0)`).bind(channel,channel,q,q).first();
   const channels=await db.prepare(source+` SELECT channel,count(*) total,coalesce(sum((SELECT count(*) FROM chat_messages m WHERE m.thread_id=t.id AND m.sender='visitor' AND m.id>t.admin_seen_id)),0) unread FROM records t GROUP BY channel`).all();
   return json({threads:rows.results,totals,channels:channels.results});
 }
 if(path==='admin/email-status'&&request.method==='GET')return inboxStatus(env);
 if(path==='admin/compose-email' && request.method==='POST')return sendInboxEmail(env,await body(request,11250000));
 const adminMatch=path.match(/^admin\/threads\/([\w-]+)(?:\/(messages|read|status))?$/);
 if(adminMatch){const t=await thread(db,adminMatch[1]),action=adminMatch[2];
   const channel=await messageChannel(db,t.id),expected=url.searchParams.get('channel');
   if(expected&&expected!==channel)throw new ApiError(409,'This conversation belongs to a different channel.');
   if(request.method==='GET'&&!action){const rows=await db.prepare('SELECT id,sender,body,created_at FROM chat_messages WHERE thread_id=? ORDER BY id LIMIT 500').bind(t.id).all();return json({thread:{...t,channel},messages:rows.results});}
   if(request.method==='POST'&&action==='messages'){
     if(channel!=='chat'&&channel!=='email')throw new ApiError(409,'The conversation channel is unknown. Sending is disabled.');
     const data=await body(request.clone(),channel==='email'?11250000:16000);
     const response=channel==='email'?await sendInboxEmail(env,data,t):await addMessage(request,db,t,'studio');
     if(response.ok&&typeof data.message==='string'){
       const match=data.message.trim().match(/^https?:\/\/[^/\s]+\/checkout\/#product-quote=([a-f0-9]{64})$/);
       if(match&&new URL(data.message.trim()).origin===url.origin){
         const quote=await getProductQuote(db,match[1]);
         if(quote?.threadId===t.id)await db.prepare(`INSERT OR IGNORE INTO admin_audit(thread_id,customer_email,operator,action,attachments,created_at,request_id)
           VALUES(?,?,?,'payment_link_sent',?,?,?)`).bind(t.id,t.email.toLowerCase(),user!.email,
             JSON.stringify([{url:'/checkout/#product-quote='+match[1],name:'Payment link'}]),Date.now(),'payment-link-sent:'+t.id+':'+data.clientId).run();
       }
     }
     return response;
   }
   if(request.method==='POST'&&action==='read'){const b=await body(request),id=Number(b.id);if(!Number.isSafeInteger(id)||id<0)throw new ApiError(400,'Invalid message.');await db.prepare('UPDATE chat_threads SET admin_seen_id=max(admin_seen_id,?) WHERE id=?').bind(id,t.id).run();return json({ok:true});}
   if(request.method==='POST'&&action==='status'){const b=await body(request);if(!['open','closed'].includes(String(b.status)))throw new ApiError(400,'Invalid status.');await db.prepare('UPDATE chat_threads SET status=?,updated_at=? WHERE id=?').bind(b.status,Date.now(),t.id).run();return json({ok:true});}
 }
 if(path==='sandbox-receipts' || path==='admin/sandbox-receipts'){
   await db.prepare('CREATE TABLE IF NOT EXISTS sandbox_receipts (id TEXT PRIMARY KEY, capture TEXT UNIQUE, amount TEXT NOT NULL, items TEXT NOT NULL, created INTEGER NOT NULL, verified INTEGER NOT NULL DEFAULT 0)').run();
   if(path==='admin/sandbox-receipts' && request.method==='GET'){
     // Recovered from the merchant sandbox capture API. The old checkout retained no cart.
     await db.prepare("INSERT OR IGNORE INTO sandbox_receipts VALUES(?,?,?,?,?,1)").bind('SB-7NE149812K0287142','7NE149812K0287142','109.74','',1796108355000).run();
     const rows=await db.prepare('SELECT capture,amount,items,created,verified FROM sandbox_receipts WHERE capture IS NOT NULL ORDER BY created DESC LIMIT 100').all();
     return json({orders:rows.results});
   }
   if(path==='sandbox-receipts' && request.method==='POST'){
     const data=await body(request);
     if(data.action==='start'){
       const amount=String(data.amount);
       if(!/^\d{1,8}\.\d{2}$/.test(amount)||Number(amount)<=0)throw new ApiError(400,'Invalid test amount.');
       const id=crypto.randomUUID();
       const artwork=Array.isArray(data.artwork)?data.artwork.filter(a=>a && typeof a.link==='string' && /^https:\/\/lacqueras\.com\/api\/studio\/admin\/media\/[a-f0-9-]{36}$/.test(a.link)).map(a=>({link:a.link,name:String(a.name||'Uploaded artwork').slice(0,200)})):[];
       if(data.artworkFiles){
         if(typeof data.artworkFiles!=='object'||Array.isArray(data.artworkFiles))throw new ApiError(400,'Invalid artwork uploads.');
         const tokens=data.artworkFiles as Record<string,unknown>;
         if(!tokens.front)throw new ApiError(400,'Upload your front artwork before ordering.');
         for(const side of ['front','back']){
           if(!tokens[side])continue;
           let file;
           try{file=await checkoutArtwork(tokens[side],db,env);}catch{throw new ApiError(503,'Artwork verification is temporarily unavailable.');}
           if(!file)throw new ApiError(400,'An artwork upload is invalid or expired. Please upload it again.');
           artwork.push({link:url.origin+'/api/studio/admin/media/'+file.id,name:(side==='front'?'Front: ':'Back: ')+file.name});
         }
       }
       const notes=str(data.artworkNotes,1500),summary=str(data.items,2000)+(notes?' · Artwork notes: '+notes:'');
       const receiptItems=artwork.length?JSON.stringify({summary,artwork}):summary;
       await db.prepare('INSERT INTO sandbox_receipts(id,amount,items,created) VALUES(?,?,?,?)').bind(id,amount,receiptItems,Date.now()).run();
       return json({id});
     }
     const capture=String(data.capture),id=String(data.id);
     if(!/^[A-Z0-9]{17}$/.test(capture)||!/^[-0-9a-f]{36}$/.test(id))throw new ApiError(400,'Invalid test receipt.');
     const result=await db.prepare('UPDATE sandbox_receipts SET capture=? WHERE id=? AND (capture IS NULL OR capture=?)').bind(capture,id,capture).run();
     if(!result.meta.changes)throw new ApiError(409,'Unknown test checkout.');
     return json({ok:true});
   }
 }
 if(path==='admin/paypal-sandbox' && request.method==='POST')return await sandboxTest(request,await body(request));
 if(path==='admin/smtp')return smtpSettings(env,request.method==='POST'?await body(request):undefined);
 if(path==='admin/freight-estimate'&&request.method==='POST'){
   const data=await body(request),country=String(data.country||'').trim().toUpperCase(),weight=Number(data.weight);
   if(!/^[A-Z]{2}$/.test(country)||!Number.isInteger(weight)||weight<=0||weight>=1000000)throw new ApiError(400,'Enter a two-letter country code and packed weight in grams.');
   const parcel:Record<string,unknown>={country_code:country,weight:String(weight),cargocode:'P',recipient_post_code:str(data.postcode,32)};
   const dimensions=['length','width','height'];
   if(dimensions.some(k=>data[k]))for(const k of dimensions){
     const value=Number(data[k]);if(!(value>0&&value<1000))throw new ApiError(400,'Enter all three parcel dimensions in centimetres.');
     parcel[k]=value.toFixed(2);
   }
   let rates;try{rates=await estimateFreight(env,parcel);}catch{throw new ApiError(502,'4PX could not quote this parcel. Check the address and freight API permissions.');}
   if(!rates)throw new ApiError(409,'Save your 4PX credentials first.');
   return json({rates});
 }
 if(path==='admin/shipping-test' && request.method==='POST'){
   const tracking=String((await body(request)).tracking||'').trim();
   if(!tracking||tracking.length>50||/^DEMO-/i.test(tracking))throw new ApiError(400,'Enter a real 4PX tracking number (up to 50 characters).');
   let events;
   try{events=await fourPxEvents(env,tracking);}
   catch(e){if(e instanceof NoFourPxTracking)throw new ApiError(404,'4PX returned no tracking history for this number (AT014002). Try a shipment with a known carrier scan.');throw new ApiError(502,'Lookup unsuccessful. Check the tracking number, saved credentials and tracking API permission, then try again.');}
   if(!events)throw new ApiError(409,'Save 4PX credentials before testing.');
   return json({scans:events.length});
 }
 if(path==='admin/shipping-settings'){
   if(request.method==='POST'){
     const data=await body(request);
     if(typeof data.enabled!=='boolean')throw new ApiError(400,'Choose a tracking setting.');
     const statements=[db.prepare("INSERT OR REPLACE INTO studio_settings(key,value) VALUES('4px_tracking',?)").bind(String(data.enabled))];
     const appKey=String(data.appKey||'').trim(),secret=String(data.secret||'').trim();
     const current=await fourPxBinding(env);
     if(secret){
       if(!appKey||appKey.length>256||secret.length>512)throw new ApiError(400,'Enter your 4PX app key and secret.');
       statements.push(await saveFourPx(env,appKey,secret));
     }else if(appKey!==(current?.appKey||''))throw new ApiError(400,'Enter the secret for this app key.');
     await db.batch(statements);
   }
   const row=await db.prepare("SELECT value FROM studio_settings WHERE key='4px_tracking'").first<{value:string}>();
   const saved=await fourPxBinding(env);return json({enabled:row?.value!=='false',appKey:saved?.appKey||'',configured:!!saved});
 }
 const inspectOrder=path.match(/^admin\/payment-status\/(LQ-[0-9]{6}-[0-9A-F]{6})$/);
 if(inspectOrder&&request.method==='GET')return inspectPayPalOrder(env,inspectOrder[1]);
 if(path==='admin/payment-log' && request.method==='GET')return json({events:await paymentLog(db)});
 if(path==='admin/payment-settings')return await paymentSettings(request,env,request.method==='POST'?await body(request):undefined);
 if(path==='admin/presence'&&request.method==='POST'){const b=await body(request);const online=b.available===true;await db.batch([db.prepare("INSERT INTO studio_settings(key,value) VALUES('available',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(String(online)),db.prepare("INSERT INTO studio_settings(key,value) VALUES('last_online',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(String(Date.now()))]);return json({online});}
 if(path==='admin/settings'&&request.method==='GET'){const values=await publicSettings(db);const quick=await db.prepare("SELECT value FROM studio_settings WHERE key='quick_reply'").first<{value:string}>();return json({...values,quickReply:quick?.value||''});}
 if(path==='admin/settings'&&request.method==='POST'){
   const b=await body(request),statements=[];for(const key of ['instagram','x','xiaohongshu','facebook','telegram']){if(b[key]===undefined)continue;const v=str(b[key],500);if(v&&!validSocial(key,v))throw new ApiError(400,'Please use a valid HTTPS profile link for '+key+'.');statements.push(db.prepare('INSERT INTO studio_settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').bind('social_'+key,v));}
   if(b.awayMessage!==undefined)statements.push(db.prepare("INSERT INTO studio_settings(key,value) VALUES('away_message',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(str(b.awayMessage,400,true)));
   if(b.contactEmail!==undefined){const value=email(b.contactEmail);if(!value)throw new ApiError(400,'Enter a contact email.');statements.push(db.prepare("INSERT INTO studio_settings(key,value) VALUES('contact_email',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(value));}
   for(const [field,key,max] of [['announcement','announcement',300],['quickReply','quick_reply',2000]] as const)if(b[field]!==undefined)statements.push(db.prepare('INSERT INTO studio_settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').bind(key,str(b[field],max)));
   for(const [field,key] of [['samplesEnabled','samples_enabled'],['available','available']] as const)if(b[field]!==undefined){if(typeof b[field]!=='boolean')throw new ApiError(400,'Invalid setting.');statements.push(db.prepare('INSERT INTO studio_settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').bind(key,String(b[field])));}
   if(b.freeShipping!==undefined){const value=str(b.freeShipping,20);if(value&&!/^(?:0|[1-9]\d{0,7})(?:\.\d{1,2})?$/.test(value))throw new ApiError(400,'Enter a valid free shipping threshold.');if(value&&Number(value)<=0)throw new ApiError(400,'Free shipping threshold must be greater than zero.');statements.push(db.prepare("INSERT INTO studio_settings(key,value) VALUES('free_shipping',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(value));}
   if(statements.length)await db.batch(statements);return json({ok:true});
 }
 // ===== PRODUCT API (admin only) =====
 if(path.match(/^admin\/products/)){
   const productMatch=path.match(/^admin\/products(?:\/([^\/]+))?(?:\/([^\/]+))?$/);
   const [,productId,action]=productMatch||[];
   // List all products
   if(!productId&&request.method==='GET'){
     const rows=await db.prepare('SELECT p.*,(SELECT count(*) FROM product_sizes WHERE product_id=p.id) size_count FROM products p WHERE active=1 ORDER BY category,name').all();
     return json({products:rows.results});
   }
   // Create product
   if(!productId&&request.method==='POST'){
     const b=await body(request);
     const id=str(b.id,50,true);
     const name=str(b.name,200,true);
     const category=str(b.category,100,true);
     const subcategory=str(b.subcategory,100)||null;
     const description=str(b.description,2000)||null;
     const minOrder=Number(b.minOrder)||50;
     const now=Date.now();
     await db.prepare('INSERT INTO products(id,name,category,subcategory,description,min_order,recommended_order,active,created_at,updated_at) VALUES(?,?,?,?,?,?,?,1,?,?)').bind(id,name,category,subcategory,description,minOrder,minOrder*2,now,now).run();
     return json({ok:true,id},201);
   }
   // Get product details
   if(productId&&!action&&request.method==='GET'){
     const product=await db.prepare('SELECT * FROM products WHERE id=?').bind(productId).first();
     if(!product)throw new ApiError(404,'Product not found.');
     const sizes=await db.prepare('SELECT * FROM product_sizes WHERE product_id=? ORDER BY base_price_usd DESC').bind(productId).all();
     return json({product,sizes:sizes.results});
   }
   // Update product
   if(productId&&!action&&request.method==='POST'){
     const b=await body(request);
     const name=b.name!==undefined?str(b.name,200,true):undefined;
     const category=b.category!==undefined?str(b.category,100,true):undefined;
     const subcategory=b.subcategory!==undefined?str(b.subcategory,100):undefined;
     const description=b.description!==undefined?str(b.description,2000):undefined;
     const minOrder=b.minOrder!==undefined?Number(b.minOrder):undefined;
     const active=b.active!==undefined?Number(Boolean(b.active)):undefined;
     const updates=[],params:unknown[]=[];
     if(name!==undefined){updates.push('name=?');params.push(name);}
     if(category!==undefined){updates.push('category=?');params.push(category);}
     if(subcategory!==undefined){updates.push('subcategory=?');params.push(subcategory);}
     if(description!==undefined){updates.push('description=?');params.push(description);}
     if(minOrder!==undefined){updates.push('min_order=?');params.push(minOrder);}
     if(active!==undefined){updates.push('active=?');params.push(active);}
     if(updates.length){updates.push('updated_at=?');params.push(Date.now());params.push(productId);await db.prepare(`UPDATE products SET ${updates.join(',')} WHERE id=?`).bind(...params).run();}
     return json({ok:true});
   }
   // Product sizes
   if(productId&&action==='sizes'){
     if(request.method==='GET'){
       const sizes=await db.prepare('SELECT * FROM product_sizes WHERE product_id=? ORDER BY base_price_usd DESC').bind(productId).all();
       return json({sizes:sizes.results});
     }
     if(request.method==='POST'){
       const b=await body(request);
       const sizeMm=str(b.size_mm,50,true);
       const sizeInch=str(b.size_inch,50)||null;
       const basePrice=Number(b.base_price_usd)||0;
       const now=Date.now();
       await db.prepare('INSERT INTO product_sizes(product_id,size_mm,size_inch,base_price_usd,created_at) VALUES(?,?,?,?,?)').bind(productId,sizeMm,sizeInch,basePrice,now).run();
       return json({ok:true},201);
     }
   }
 }
 // ===== PAPERS API (admin only) =====
 if(path.match(/^admin\/papers/)){
   if(path==='admin/papers'&&request.method==='GET'){
     const rows=await db.prepare('SELECT * FROM papers WHERE 1=1 ORDER BY material_type,name').all();
     return json({papers:rows.results});
   }
   if(path==='admin/papers'&&request.method==='POST'){
     const b=await body(request);
     const id=str(b.id,50,true);
     const name=str(b.name,200,true);
     const gsm=Number(b.gsm)||null;
     const markup=Number(b.price_markup_percent)||0;
     const now=Date.now();
     await db.prepare('INSERT INTO papers(id,name,gsm,material_type,surface_finish,price_markup_percent,notes,suitable_for,created_at) VALUES(?,?,?,?,?,?,?,?,?)').bind(id,name,gsm,str(b.material_type,100)||null,str(b.surface_finish,100)||null,markup,str(b.notes,500)||null,str(b.suitable_for,200)||null,now).run();
     return json({ok:true,id},201);
   }
 }
 // ===== FINISHES API (admin only) =====
 if(path.match(/^admin\/finishes/)){
   if(path==='admin/finishes'&&request.method==='GET'){
     const rows=await db.prepare('SELECT * FROM finishes ORDER BY category,name').all();
     return json({finishes:rows.results});
   }
   if(path==='admin/finishes'&&request.method==='POST'){
     const b=await body(request);
     const id=str(b.id,50,true);
     const name=str(b.name,200,true);
     const category=str(b.category,100,true);
     const markup=Number(b.price_markup_percent)||0;
     const days=Number(b.production_days)||2;
     const now=Date.now();
     await db.prepare('INSERT INTO finishes(id,name,description,category,price_markup_percent,production_days,notes,created_at) VALUES(?,?,?,?,?,?,?,?)').bind(id,name,str(b.description,500)||null,category,markup,days,str(b.notes,500)||null,now).run();
     return json({ok:true,id},201);
   }
 }
 // ===== ORDERS API =====
 if(path==='admin/order-search'&&request.method==='GET'){
   const q=str(url.searchParams.get('q')||'',100),offset=Number(url.searchParams.get('offset')||0);
   const status=str(url.searchParams.get('status')||'',40);
   if(!Number.isSafeInteger(offset)||offset<0||offset>1000000)throw new ApiError(400,'Invalid page.');
   if(status&&!['awaiting_payment','proofing','awaiting_customer','approved','production','shipped','cancelled','sandbox'].includes(status))throw new ApiError(400,'Invalid order status.');
   await db.prepare('CREATE TABLE IF NOT EXISTS sandbox_receipts (id TEXT PRIMARY KEY, capture TEXT UNIQUE, amount TEXT NOT NULL, items TEXT NOT NULL, created INTEGER NOT NULL, verified INTEGER NOT NULL DEFAULT 0)').run();
   const rows=await db.prepare("SELECT o.order_no AS order_no,o.name,o.email,o.items,o.total,o.status,o.paid_at,o.created_at AS created_at,o.thread_id,coalesce(n.note,'') note,coalesce(w.stage,'proofing') stage,w.proof,w.approved_at,w.carrier,w.tracking,0 sandbox,0 verified FROM shop_orders o LEFT JOIN admin_order_notes n ON n.order_no=o.order_no LEFT JOIN studio_order_workflows w ON w.order_no=o.order_no WHERE (?='' OR instr(lower(o.order_no||' '||o.name||' '||o.email||' '||o.items),lower(?))>0) AND (?='' OR (?='awaiting_payment' AND o.status='awaiting_payment' AND o.paid_at IS NULL) OR (?='cancelled' AND o.status='cancelled') OR (o.status!='cancelled' AND coalesce(w.stage,'proofing')=? AND ? NOT IN ('awaiting_payment','cancelled'))) UNION ALL SELECT 'SB-'||capture,'','',items,CAST(amount AS REAL),'sandbox',NULL,created,NULL,'','sandbox',NULL,NULL,NULL,NULL,1,verified FROM sandbox_receipts WHERE capture IS NOT NULL AND ? IN ('','sandbox') AND (?='' OR instr(lower('sandbox SB-'||capture||' '||items),lower(?))>0) ORDER BY created_at DESC,order_no DESC LIMIT 101 OFFSET ?").bind(q,q,status,status,status,status,status,status,q,q,offset).all();
   return json({orders:rows.results.slice(0,100),hasMore:rows.results.length>100});
 }
 const noteMatch=path.match(/^admin\/order-note\/([\w-]+)$/);
 if(noteMatch&&request.method==='POST'){
   const b=await body(request),note=str(b.note,2000),orderNo=noteMatch[1];
   const order=await db.prepare('SELECT order_no FROM shop_orders WHERE order_no=?').bind(orderNo).first();
   if(!order)throw new ApiError(404,'Order not found.');
   await db.prepare('INSERT INTO admin_order_notes(order_no,note,updated_at,updated_by) VALUES(?,?,?,?) ON CONFLICT(order_no) DO UPDATE SET note=excluded.note,updated_at=excluded.updated_at,updated_by=excluded.updated_by').bind(orderNo,note,Date.now(),user!.email).run();
   return json({ok:true});
 }
 if(path.match(/^admin\/orders/)){
   if(path==='admin/orders'&&request.method==='GET'){
     const before=Number(url.searchParams.get('before')||Number.MAX_SAFE_INTEGER);
     const rows=await db.prepare("SELECT order_no,name customer_name,email customer_email,items,total,status,paid_at,paid_by,created_at FROM shop_orders WHERE created_at<? ORDER BY created_at DESC LIMIT 100").bind(before).all();
     return json({orders:rows.results});
   }
   const paidMatch=path.match(/^admin\/orders\/([\w-]+)\/paid$/);
   if(paidMatch&&request.method==='POST'){
     const orderNo=paidMatch[1];
     const o=await db.prepare('SELECT order_no,thread_id,name,email,total,paid_at,status FROM shop_orders WHERE order_no=?').bind(orderNo).first<{order_no:string;thread_id:string;name:string;email:string;total:number;paid_at:number|null;status:string}>();
     if(!o)throw new ApiError(404,'Order not found.');
     if(o.paid_at)return json({ok:true,already:true,paid_at:o.paid_at});
     if(o.status==='cancelled')throw new ApiError(409,'This order is cancelled.');
     const now=Date.now();
     const results=await db.batch([
       db.prepare("UPDATE shop_orders SET status='paid',paid_at=?,paid_by=?,updated_at=? WHERE order_no=? AND paid_at IS NULL AND status!='cancelled'").bind(now,user!.email,now,orderNo),
       db.prepare("INSERT OR IGNORE INTO chat_messages(thread_id,sender,body,created_at,client_id) SELECT ?,'studio',?,?,? WHERE changes()>0").bind(o.thread_id,`Payment confirmed for ${orderNo}. We will send your proof shortly.`,now,'paid-'+orderNo),
       db.prepare("UPDATE chat_threads SET updated_at=? WHERE id=? AND EXISTS (SELECT 1 FROM shop_orders WHERE order_no=? AND paid_at=?)").bind(now,o.thread_id,orderNo,now),
     ]);
     if(!results[0].meta.changes)throw new ApiError(409,'The order changed; refresh before recording payment.');
     return json({ok:true,paid_at:now});
   }
   if(path==='admin/orders'&&request.method==='POST'){
     const b=await body(request);
     const id=crypto.randomUUID();
     const productId=str(b.product_id,50,true);
     const sizeMm=str(b.size_mm,50,true);
     const quantity=Number(b.quantity)||50;
     const paperId=str(b.paper_id,50)||null;
     const finishIds=Array.isArray(b.finish_ids)?JSON.stringify(b.finish_ids):'[]';
     const now=Date.now();
     await db.prepare('INSERT INTO orders(id,visitor_id,customer_name,customer_email,product_id,size_mm,quantity,paper_id,finish_ids,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,\'pending\',?,?)').bind(id,crypto.randomUUID(),str(b.customer_name,200)||'',str(b.customer_email,160)||'',productId,sizeMm,quantity,paperId,finishIds,now,now).run();
     return json({ok:true,id},201);
   }
 }
 throw new ApiError(404,'Not found.');
 }catch(e){
   const url=new URL(request.url);
   if(user&&request.method==='POST'&&(url.pathname==='/api/studio/admin/compose-email'||/^\/api\/studio\/admin\/threads\/[\w-]+\/messages$/.test(url.pathname)&&url.searchParams.get('channel')==='email')){
     const code=e instanceof ApiError?'EMAIL_REQUEST_REJECTED':'EMAIL_REQUEST_FAILED',requestId=crypto.randomUUID();
     console.error('Inbox email request failure',{code,requestId});
     return json({error:e instanceof ApiError?e.message:'The email request could not be completed. Delivery is unconfirmed. Contact the administrator with this diagnostic code.',code,stage:'request',requestId,accepted:null},e instanceof ApiError?e.status:500);
   }
   if(e instanceof ApiError)return json({error:e.message},e.status);console.error('Studio API error',e instanceof Error?e.message:'Unknown error');return json({error:'We could not complete that request. Please try again or contact us by email.'},500);
 }}
async function addMessage(request:Request,db:D1Database,t:Thread,sender:'visitor'|'studio',env?:Env,ctx?:ExecutionContext){
 const b=await body(request),message=str(b.message,2000,true),clientId=ident(b.clientId);
 const existing=await db.prepare('SELECT id FROM chat_messages WHERE thread_id=? AND client_id=?').bind(t.id,clientId).first<{id:number}>();if(existing)return json({id:existing.id});
 await rate(db,'messages:'+sender+':'+t.id,30,60000);
 const count=await db.prepare('SELECT count(*) n FROM chat_messages WHERE thread_id=?').bind(t.id).first<{n:number}>();if((count?.n||0)>=500)throw new ApiError(409,'Please start a new conversation to continue this project.');
 const now=Date.now();await db.batch([db.prepare('INSERT INTO chat_messages(thread_id,sender,body,created_at,client_id) VALUES(?,?,?,?,?)').bind(t.id,sender,message,now,clientId),db.prepare("UPDATE chat_threads SET status='open',updated_at=? WHERE id=?").bind(now,t.id)]);if(sender==='visitor'&&env)await alertOwner(env,ctx,{kind:'message',name:t.name,email:t.email,subject:t.subject,message});return json({ok:true},201);
}
