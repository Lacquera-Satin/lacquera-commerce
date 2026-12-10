import PostalMime from 'postal-mime';
import {uploadArtwork} from './artwork';

type MailEnv={DB?:D1Database;RESEND_API_KEY?:string};
const mailbox='info@lacqueras.com';
const visitor='email-inbox';
const addressPattern=/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i;
const imageLimit=8*1024*1024;
function base64Size(value:string){
 if(!value.length||value.length%4||value.length>Math.ceil(imageLimit/3)*4)return -1;
 const padding=value.endsWith('==')?2:value.endsWith('=')?1:0;
 if(/[^A-Za-z0-9+/]/.test(value.slice(0,value.length-padding)))return -1;
 return value.length/4*3-padding;
}
async function digest(value:string){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));
 return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
}
async function save(db:D1Database,id:string,address:string,subject:string,body:string,key:string,incoming:boolean){
 const now=Date.now();
 await db.batch([
  db.prepare('INSERT OR IGNORE INTO chat_visitors(id,token_hash,created_at) VALUES(?,?,?)').bind(visitor,visitor,now),
  db.prepare("INSERT OR IGNORE INTO chat_threads(id,visitor_id,name,email,subject,created_at,updated_at,request_key) VALUES(?,?,?,?,?,?,?,?)").bind(id,visitor,address,address,subject,now,now,id),
  db.prepare('INSERT OR IGNORE INTO chat_messages(thread_id,sender,body,created_at,client_id) VALUES(?,?,?,?,?)').bind(id,incoming?'visitor':'studio',body,now,key),
  db.prepare("UPDATE chat_threads SET updated_at=?,status='open' WHERE id=? AND changes()>0").bind(now,id)
 ]);
}
export async function receiveEmail(message:ForwardableEmailMessage,env:MailEnv){
 if(message.to.toLowerCase()!==mailbox||message.rawSize>12*1024*1024){message.setReject('Unsupported recipient or message size');return;}
 const mail=await PostalMime.parse(await new Response(message.raw).arrayBuffer());
 const address=String(mail.from?.address||message.from).toLowerCase();
 if(!addressPattern.test(address)){message.setReject('Invalid sender');return;}
 const subject=(mail.subject||'(No subject)').replace(/[\r\n]/g,' ').slice(0,300);
 const content=mail.text||mail.html?.replace(/<[^>]*>/g,' ')||'';
 const body=(content.slice(0,64000)+(mail.attachments.length?'\nAttachments: '+mail.attachments.map(a=>a.filename||'attachment').join(', '):'')).trim()||'(Empty message)';
 const key=(mail.messageId||await digest(address+subject+body)).slice(0,500);
 const db=env.DB!;
 let id='mail-'+(await digest(address+'\n'+key)).slice(0,32);
 const tag=subject.match(/\[LQ-([a-f0-9]{32})\]/i);
 if(tag){
  const t=await db.prepare('SELECT id FROM chat_threads WHERE id=? AND email=? AND visitor_id=?').bind('mail-'+tag[1],address,visitor).first<{id:string}>();
  if(t)id=t.id;
 }else if(mail.inReplyTo){
  const t=await db.prepare('SELECT t.id FROM chat_threads t JOIN chat_messages m ON m.thread_id=t.id WHERE t.visitor_id=? AND t.email=? AND m.client_id=?').bind(visitor,address,mail.inReplyTo).first<{id:string}>();
  if(t)id=t.id;
 }
 await save(db,id,address,subject,body,key,true);
}
export async function sendInboxEmail(env:MailEnv,input:Record<string,unknown>,thread?:{id:string;email:string;subject:string}){
 const key=String(input.clientId||''),body=String(input.message||'').trim();
 const address=String(thread?.email||input.to||'').trim().toLowerCase();
 const subject=String(thread?.subject||input.subject||'').trim();
 if(!/^[a-f0-9-]{36}$/.test(key)||!addressPattern.test(address)||!subject||subject.length>300||/[\r\n]/.test(subject)||body.length>8000)return Response.json({error:'Check the recipient, subject and message.'},{status:400});
 const raw=input.attachments===undefined?[]:input.attachments;
 if(!Array.isArray(raw)||raw.length>3)return Response.json({error:'Choose up to 3 PNG or JPEG images, 8 MB total.'},{status:400});
 const attachments:{filename:string;content:string;content_type:string}[]=[];
 let size=0;
 for(const item of raw){
  if(!item||typeof item!=='object'||typeof item.filename!=='string'||typeof item.content!=='string'||!item.filename||item.filename.length>160||/[\x00-\x1f\x7f/\\]/.test(item.filename))return Response.json({error:'Invalid image attachment.'},{status:400});
  const length=base64Size(item.content);
  if(length<0)return Response.json({error:'Invalid image attachment.'},{status:400});
  size+=length;
  if(!length||size>imageLimit)return Response.json({error:'Images must total at most 8 MB.'},{status:400});
  let bytes:string;
  try{bytes=atob(item.content.slice(0,12));}catch{return Response.json({error:'Invalid image attachment.'},{status:400});}
  const png=bytes.startsWith('\x89PNG\r\n\x1a\n'),jpeg=bytes.startsWith('\xff\xd8\xff');
  if(!((png&&/\.png$/i.test(item.filename))||(jpeg&&/\.jpe?g$/i.test(item.filename))))return Response.json({error:'Only valid PNG and JPEG images are supported.'},{status:400});
  attachments.push({filename:item.filename,content:item.content,content_type:png?'image/png':'image/jpeg'});
 }
 if(!body&&!attachments.length)return Response.json({error:'Check the recipient, subject and message.'},{status:400});
 const id=thread?.id||'mail-'+(await digest(key)).slice(0,32),db=env.DB!;
 const fingerprint=await digest(JSON.stringify({address,subject,body,attachments}));
 const prior=await db.prepare("SELECT client_id FROM chat_messages WHERE thread_id=? AND (client_id=? OR client_id LIKE ?)").bind(id,key,key+':%').first<{client_id:string}>();
 if(prior)return prior.client_id===key+':'+fingerprint||prior.client_id===key&&!attachments.length?Response.json({id}):Response.json({error:'This send identifier was already used for a different email.'},{status:409});
 const tag='[LQ-'+id.slice(5)+']';
 if(!env.RESEND_API_KEY)return Response.json({error:'Email sending is not configured. The email has not been sent.'},{status:503});
 const titled=(thread&&!/^re:/i.test(subject)?'Re: ':'')+subject;
 const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':'inbox-'+key},body:JSON.stringify({from:'Lacquera <'+mailbox+'>',reply_to:mailbox,to:[address],subject:titled.includes(tag)?titled:titled+' '+tag,text:body,...(attachments.length?{attachments}:{})})});
 if(!response.ok)return Response.json({error:'Email was not accepted by the sending service.'},{status:502});
 const originals:string[]=[];
 for(const attachment of attachments){
  const bytes=Uint8Array.from(atob(attachment.content),character=>character.charCodeAt(0));
  const uploaded=await uploadArtwork(new Request('https://studio.invalid/api/studio/admin/media?name='+encodeURIComponent(attachment.filename),{method:'POST',body:bytes}),db);
  if(!uploaded.ok)return Response.json({error:'Email was accepted, but its attachment record could not be saved. Retry to restore the record.'},{status:502});
  const file=await uploaded.json<{id:string}>();
  originals.push('/api/studio/admin/media/'+file.id);
 }
 const record=body+(attachments.length?'\n\nSent images: '+attachments.map(a=>a.filename).join(', ')+'\n'+originals.join('\n'):'');
 await save(db,id,address,subject,record,key+':'+fingerprint,false);
 return Response.json({id});
}

export async function inboxStatus(env:MailEnv){
 const evidence=await env.DB!.prepare(`SELECT
   max(CASE WHEN m.sender='visitor' THEN m.created_at END) last_received,
   max(CASE WHEN m.sender='studio' THEN m.created_at END) last_sent
   FROM chat_messages m JOIN chat_threads t ON t.id=m.thread_id WHERE t.visitor_id='email-inbox'`).first();
 return Response.json({mailbox,inbound:'email-routing',outbound:'resend',outboundConfigured:!!env.RESEND_API_KEY,
   evidence,mailboxHistorySync:false},{headers:{'Cache-Control':'no-store, private'}});
}
