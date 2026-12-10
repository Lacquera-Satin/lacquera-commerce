import PostalMime from 'postal-mime';
import {uploadArtwork} from './artwork';
import {attachmentMime} from './attachment-format';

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
 let stage='validation',accepted=false;
 const requestId=typeof input.clientId==='string'&&/^[a-f0-9-]{36}$/.test(input.clientId)?input.clientId:crypto.randomUUID();
 const failure=(error:string,code:string,status:number,extra:Record<string,unknown>={})=>{
  console.error('Inbox email failure',{code,stage,requestId,...extra});
  return Response.json({error,code,stage,requestId,accepted,...extra},{status});
 };
 try{
 const key=String(input.clientId||''),body=String(input.message||'').trim();
 const address=String(thread?.email||input.to||'').trim().toLowerCase();
 const subject=String(thread?.subject||input.subject||'').trim();
 if(!/^[a-f0-9-]{36}$/.test(key)||!addressPattern.test(address)||!subject||subject.length>300||/[\r\n]/.test(subject)||body.length>8000)return Response.json({error:'Check the recipient, subject and message.'},{status:400});
 const raw=input.attachments===undefined?[]:input.attachments;
 if(!Array.isArray(raw))return Response.json({error:'Invalid attachments.'},{status:400});
 const attachments:{filename:string;content:string;content_type:string}[]=[];
 let size=0;
 for(const item of raw){
  if(!item||typeof item!=='object'||typeof item.filename!=='string'||typeof item.content!=='string'||!item.filename||item.filename.length>160||/[\x00-\x1f\x7f/\\]/.test(item.filename))return Response.json({error:'Invalid attachments.'},{status:400});
  const length=base64Size(item.content);
  if(length<0)return Response.json({error:'Invalid attachments.'},{status:400});
  size+=length;
  if(!length||size>imageLimit)return Response.json({error:'Files must total at most 8 MB.'},{status:400});
  const bytes=Uint8Array.from(atob(item.content),character=>character.charCodeAt(0));
  const mime=await attachmentMime(item.filename,bytes) || 'application/octet-stream';
  attachments.push({filename:item.filename,content:item.content,content_type:mime});
 }
 if(!body&&!attachments.length)return Response.json({error:'Check the recipient, subject and message.'},{status:400});
 const id=thread?.id||'mail-'+(await digest(key)).slice(0,32),db=env.DB!;
 const fingerprint=await digest(JSON.stringify({address,subject,body,attachments}));
 stage='lookup';
 const prior=await db.prepare("SELECT client_id FROM chat_messages WHERE thread_id=? AND (client_id=? OR client_id LIKE ?)").bind(id,key,key+':%').first<{client_id:string}>();
 if(prior)return prior.client_id===key+':'+fingerprint||prior.client_id===key&&!attachments.length?Response.json({id}):Response.json({error:'This send identifier was already used for a different email.'},{status:409});
 const tag='[LQ-'+id.slice(5)+']';
 if(!env.RESEND_API_KEY)return failure('Email sending is not configured. The email has not been sent.','EMAIL_NOT_CONFIGURED',503);
 const titled=(thread&&!/^re:/i.test(subject)?'Re: ':'')+subject;
 stage='provider';
 // Resend requires a body even for files-only mail; empty text disables HTML-to-text generation.
 const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':'inbox-'+key},body:JSON.stringify({from:'Lacquera <'+mailbox+'>',reply_to:mailbox,to:[address],subject:titled.includes(tag)?titled:titled+' '+tag,text:body,...(!body?{html:'<div></div>'}:{}),...(attachments.length?{attachments}:{})})});
 if(!response.ok){
  const known=new Set(['validation_error','missing_api_key','restricted_api_key','suspended_api_key','invalid_permission','invalid_attachment','missing_required_field','missing_required_parameter','daily_quota_exceeded','monthly_quota_exceeded','rate_limit_exceeded','concurrent_idempotent_requests','invalid_idempotent_request','application_error','service_unavailable','invalid_idempotency_key']);
  let name='unknown',reason='';
  const reader=response.body?.getReader();
  if(reader){
   const chunks:Uint8Array[]=[];let size=0;
   for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>16384){await reader.cancel();break;}chunks.push(value);}
   if(size<=16384){
    const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
    try{const detail=JSON.parse(new TextDecoder().decode(bytes));if(known.has(detail.name))name=detail.name;if(typeof detail.message==='string')reason=detail.message;}catch{console.warn('Inbox email provider returned a non-JSON error.');}
   }
  }
  const providerFields=['from','to','subject','reply_to','html','text','attachments','attachments.filename','attachments.content','attachments.content_type'].filter(field=>['`','"',"'"].some(quote=>reason.includes(quote+field+quote)));
  if(!providerFields.length&&/missing.*(?:html|text)|(?:html|text).*required/i.test(reason))providerFields.push('html','text');
  const diagnostic={providerStatus:response.status,providerCode:name,providerFields};
  if(name==='daily_quota_exceeded'||name==='monthly_quota_exceeded')return failure('Email sending quota has been reached. Check the Resend plan or wait for the quota to reset.','EMAIL_PROVIDER_QUOTA',502,diagnostic);
  if(response.status===429||name==='rate_limit_exceeded')return failure('Email sending is rate limited. Wait a minute, then retry the unchanged reply.','EMAIL_PROVIDER_RATE_LIMIT',502,diagnostic);
  if(response.status===401||['missing_api_key','restricted_api_key','suspended_api_key','invalid_permission'].includes(name)||/api key/i.test(reason))return failure('Email sending credentials were rejected. Ask the administrator to check the Resend API key and permissions.','EMAIL_PROVIDER_AUTH',502,diagnostic);
  if(response.status===403&&/domain|testing emails/i.test(reason))return failure('The sender domain or recipient is not permitted by Resend. Check domain verification and sending permissions.','EMAIL_PROVIDER_DOMAIN',502,diagnostic);
  if(name==='invalid_idempotent_request')return failure('Resend rejected a changed retry. Restore the original reply or reselect the files to start a new send.','EMAIL_PROVIDER_RETRY_CONFLICT',502,diagnostic);
  if(name==='concurrent_idempotent_requests')return failure('This email is still being processed. Wait a moment, then retry without changing it.','EMAIL_PROVIDER_PENDING',502,diagnostic);
  if(name==='invalid_attachment'||/attachment|file type|file extension/i.test(reason))return failure('Resend rejected an attachment. Check the filename and file type; the sending service may block some formats.','EMAIL_PROVIDER_ATTACHMENT',502,diagnostic);
  if(providerFields.some(field=>field==='html'||field==='text'))return failure('Resend rejected the message body format. Contact the administrator with this diagnostic code.','EMAIL_PROVIDER_BODY',502,diagnostic);
  if(['validation_error','missing_required_field','missing_required_parameter'].includes(name))return failure('Resend rejected the email fields. Check the recipient, subject and message.','EMAIL_PROVIDER_VALIDATION',502,diagnostic);
  return failure('Email was not accepted by the sending service.','EMAIL_PROVIDER_REJECTED',502,diagnostic);
 }
 accepted=true;stage='record';
 const originals:string[]=[];
 for(const attachment of attachments){
  const bytes=Uint8Array.from(atob(attachment.content),character=>character.charCodeAt(0));
  const uploaded=await uploadArtwork(new Request('https://studio.invalid/api/studio/admin/media?name='+encodeURIComponent(attachment.filename),{method:'POST',body:bytes}),db,attachment.content_type);
  if(!uploaded.ok)return failure('Resend accepted this email, but its local record could not be saved. Do not send a new copy. Retry the unchanged reply to restore its record.','EMAIL_RECORD_SAVE_FAILED',502);
  const file=await uploaded.json<{id:string}>();
  originals.push(attachment.filename+'\n/api/studio/admin/media/'+file.id);
 }
 const record=body+(attachments.length?'\n\nSent '+(attachments.every(a=>a.content_type.startsWith('image/'))?'images':'files')+': '+attachments.map(a=>a.filename).join(', ')+'\n'+originals.join('\n'):'');
 await save(db,id,address,subject,record,key+':'+fingerprint,false);
 return Response.json({id});
 }catch{
  if(accepted)return failure('Resend accepted this email, but its local record could not be saved. Do not send a new copy. Retry the unchanged reply to restore its record.','EMAIL_RECORD_SAVE_FAILED',502);
  if(stage==='provider')return failure('The email service connection failed. Delivery is unconfirmed. Retry the unchanged reply, not a new copy.','EMAIL_PROVIDER_CONNECTION',502,{accepted:null});
  return failure('The email record could not be checked. Nothing was submitted to Resend. Retry, or contact the administrator with this error code.','EMAIL_STORAGE_CHECK_FAILED',503);
 }
}

export async function inboxStatus(env:MailEnv){
 const evidence=await env.DB!.prepare(`SELECT
   max(CASE WHEN m.sender='visitor' THEN m.created_at END) last_received,
   max(CASE WHEN m.sender='studio' THEN m.created_at END) last_sent
   FROM chat_messages m JOIN chat_threads t ON t.id=m.thread_id WHERE t.visitor_id='email-inbox'`).first();
 return Response.json({mailbox,inbound:'email-routing',outbound:'resend',outboundConfigured:!!env.RESEND_API_KEY,
   evidence,mailboxHistorySync:false},{headers:{'Cache-Control':'no-store, private'}});
}
