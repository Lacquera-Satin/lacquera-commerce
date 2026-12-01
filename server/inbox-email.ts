import PostalMime from 'postal-mime';

type MailEnv={DB?:D1Database;RESEND_API_KEY?:string};
const mailbox='info@lacqueras.com';
const visitor='email-inbox';
const addressPattern=/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i;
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
 if(!/^[a-f0-9-]{36}$/.test(key)||!addressPattern.test(address)||!subject||subject.length>300||/[\r\n]/.test(subject)||!body||body.length>8000)return Response.json({error:'Check the recipient, subject and message.'},{status:400});
 const id=thread?.id||'mail-'+(await digest(key)).slice(0,32),db=env.DB!;
 if(await db.prepare('SELECT id FROM chat_messages WHERE thread_id=? AND client_id=?').bind(id,key).first())return Response.json({id});
 const tag='[LQ-'+id.slice(5)+']';
 const titled=(thread&&!/^re:/i.test(subject)?'Re: ':'')+subject;
 const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':'inbox-'+key},body:JSON.stringify({from:'Lacquera <'+mailbox+'>',reply_to:mailbox,to:[address],subject:titled.includes(tag)?titled:titled+' '+tag,text:body})});
 if(!response.ok)return Response.json({error:'Email was not accepted by the sending service.'},{status:502});
 await save(db,id,address,subject,body,key,false);
 return Response.json({id});
}
