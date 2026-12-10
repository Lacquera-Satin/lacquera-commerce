import {settingsKey} from './payment-settings';
import {xlsxMime} from './attachment-format';

const chunkSize = 256 * 1024;
const checkoutLimit = 4 * 1024 * 1024;
const tokenContext = new TextEncoder().encode('lacquera-checkout-artwork-v1');
const encode = (bytes:Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const decode = (value:string) => Uint8Array.from(atob(value.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));

export async function uploadCheckoutArtwork(request:Request,db:D1Database,env:{PAYMENT_SETTINGS_KEY?:string}){
 let key:CryptoKey;
 try{key=await settingsKey(env);}catch{console.error('Checkout artwork encryption key unavailable');return Response.json({error:'Artwork upload is temporarily unavailable.'},{status:503});}
 const name=(new URL(request.url).searchParams.get('name')||'').replace(/[\x00-\x1f\x7f/\\]/g,'_').slice(0,160);
 if(!/\.(pdf|png|jpe?g)$/i.test(name))return Response.json({error:'Choose a PDF, PNG or JPEG file.'},{status:400});
 const length=Number(request.headers.get('content-length'));
 if(length>checkoutLimit)return Response.json({error:'Each file must be 4 MB or smaller.'},{status:413});
 const reader=request.body?.getReader();
 if(!reader)return Response.json({error:'Select a file.'},{status:400});
 const chunks:Uint8Array[]=[];let size=0;
 for(;;){
  const {done,value}=await reader.read();if(done)break;
  size+=value.length;
  if(size>checkoutLimit){await reader.cancel();return Response.json({error:'Each file must be 4 MB or smaller.'},{status:413});}
  chunks.push(value);
 }
 const bytes=new Uint8Array(size);let offset=0;
 for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
 const hex=[...bytes.slice(0,8)].map(b=>b.toString(16).padStart(2,'0')).join('');
 const valid=/\.pdf$/i.test(name)?hex.startsWith('255044462d'):/\.png$/i.test(name)?hex==='89504e470d0a1a0a':hex.startsWith('ffd8ff');
 if(!valid)return Response.json({error:'The file does not match its format.'},{status:400});
 const saved=await uploadArtwork(new Request(request.url,{method:'POST',body:bytes}),db);
 if(!saved.ok)return saved;
 const {id}=await saved.json<{id:string}>();
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const payload=new TextEncoder().encode(JSON.stringify({id,expires:Date.now()+48*60*60*1000}));
 const cipher=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:tokenContext},key,payload));
 const token=new Uint8Array(iv.length+cipher.length);token.set(iv);token.set(cipher,iv.length);
 return Response.json({token:encode(token),name},{status:201,headers:{'Cache-Control':'no-store, private'}});
}

export async function checkoutArtwork(token:unknown,db:D1Database,env:{PAYMENT_SETTINGS_KEY?:string}){
 if(typeof token!=='string'||!/^[A-Za-z0-9_-]{1,512}$/.test(token))return null;
 const key=await settingsKey(env);
 let data:{id:string;expires:number};
 try{
  const bytes=decode(token);
  const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12),additionalData:tokenContext},key,bytes.slice(12));
  data=JSON.parse(new TextDecoder().decode(plain));
 }catch{return null;}
 if(!data||typeof data.id!=='string'||!/^[a-f0-9-]{36}$/.test(data.id)||!Number.isSafeInteger(data.expires)||data.expires<Date.now())return null;
 return await db.prepare('SELECT id,name FROM artwork_files WHERE id=?').bind(data.id).first<{id:string;name:string}>();
}
async function schema(db:D1Database) {
 await db.batch([
  db.prepare('CREATE TABLE IF NOT EXISTS artwork_files(id TEXT PRIMARY KEY,name TEXT NOT NULL,mime TEXT NOT NULL,size INTEGER NOT NULL,created INTEGER NOT NULL)'),
  db.prepare('CREATE TABLE IF NOT EXISTS artwork_parts(file_id TEXT NOT NULL,part INTEGER NOT NULL,bytes BLOB NOT NULL,PRIMARY KEY(file_id,part))')
 ]);
}
export async function uploadArtwork(request:Request,db:D1Database,mime='application/octet-stream'){
 const fail=(error:string,status:number)=>Response.json({error},{status});
 const reader=request.body?.getReader();if(!reader)return fail('Select a file.',400);
 const name=(new URL(request.url).searchParams.get('name')||'Artwork').replace(/[\x00-\x1f\x7f/\\]/g,'_').slice(0,160);
 const id=crypto.randomUUID();await schema(db);
 let buffer=new Uint8Array(chunkSize),used=0,size=0,part=0;
 const pending:D1PreparedStatement[]=[];
 async function queue(bytes:Uint8Array){
   pending.push(db.prepare('INSERT INTO artwork_parts VALUES(?,?,?)').bind(id,part++,bytes.slice().buffer));
   if(pending.length>=8)await db.batch(pending.splice(0));
 }
 try{
   for(;;){
     const {done,value}=await reader.read();if(done)break;
     size+=value.length;
     for(let i=0;i<value.length;){
       const n=Math.min(chunkSize-used,value.length-i);
       buffer.set(value.subarray(i,i+n),used);used+=n;i+=n;
       if(used===chunkSize){await queue(buffer);used=0;}
     }
   }
   if(!size)return fail('The selected file is empty.',400);
   if(used)await queue(buffer.subarray(0,used));
   pending.push(db.prepare('INSERT INTO artwork_files VALUES(?,?,?,?,?)').bind(id,name,mime,size,Date.now()));
   await db.batch(pending);
 }catch(error){
   await db.prepare('DELETE FROM artwork_parts WHERE file_id=?').bind(id).run();throw error;
 }
 return Response.json({id},{status:201});
}
const transferSize=4*1024*1024;
export async function artworkTransfer(request:Request,db:D1Database,ticket:string){
 const url=new URL(request.url);
 if(!ticket){
   const size=Number(url.searchParams.get('size')),name=(url.searchParams.get('name')||'Artwork').replace(/[\x00-\x1f/\\]/g,'_').slice(0,160);
   if(!Number.isSafeInteger(size)||size<=0)return Response.json({error:'Invalid file length.'},{status:400});
   await schema(db);
   await db.prepare('CREATE TABLE IF NOT EXISTS artwork_transfers(ticket TEXT PRIMARY KEY,id TEXT UNIQUE,name TEXT,size INTEGER,next INTEGER)').run();
   ticket=crypto.randomUUID();
   await db.prepare('INSERT INTO artwork_transfers VALUES(?,?,?,?,0)').bind(ticket,crypto.randomUUID(),name,size).run();
   return Response.json({ticket,transferSize});
 }
 const t=await db.prepare('SELECT id,name,size,next FROM artwork_transfers WHERE ticket=?').bind(ticket).first<{id:string;name:string;size:number;next:number}>();
 if(!t)return Response.json({error:'Upload session unavailable.'},{status:404});
 const start=Number(url.searchParams.get('offset'));
 if(!Number.isSafeInteger(start)||start<0||start>=t.size||start%transferSize!==0||start>t.next)return Response.json({error:'Invalid upload position.'},{status:409});
 if(start<t.next)return Response.json({next:t.next,id:t.next===t.size?t.id:undefined});
 const expected=Math.min(transferSize,t.size-start);
 if(Number(request.headers.get('content-length'))!==expected)return Response.json({error:'Incomplete upload segment.'},{status:400});
 const bytes=new Uint8Array(await request.arrayBuffer());
 if(bytes.length!==expected)return Response.json({error:'Incomplete upload segment.'},{status:400});
 const writes=[];
 for(let i=0;i<bytes.length;i+=chunkSize){
   writes.push(db.prepare('INSERT OR IGNORE INTO artwork_parts(file_id,part,bytes) VALUES(?,?,?)').bind(t.id,(start+i)/chunkSize,bytes.slice(i,i+chunkSize).buffer));
 }
 const next=start+bytes.length;
 writes.push(db.prepare('UPDATE artwork_transfers SET next=? WHERE ticket=? AND next=?').bind(next,ticket,start));
 if(next===t.size)writes.push(db.prepare('INSERT OR IGNORE INTO artwork_files VALUES(?,?,?,?,?)').bind(t.id,t.name,'application/octet-stream',t.size,Date.now()));
 await db.batch(writes);
 return Response.json({next,id:next===t.size?t.id:undefined});
}
export async function mediaLibrary(db:D1Database,id:string,preview:boolean){
 await schema(db);
 if(!id)return Response.json({files:(await db.prepare('SELECT id,name,size,created FROM artwork_files ORDER BY created DESC').all()).results});
 const f=await db.prepare('SELECT name,size,mime FROM artwork_files WHERE id=?').bind(id).first<{name:string;size:number;mime:string}>();
 if(!f)return new Response('File not found',{status:404});
 const parts=await db.prepare('SELECT count(*) AS count,coalesce(sum(length(bytes)),0) AS size,min(part) AS first,max(part) AS last,coalesce(sum(CASE WHEN length(bytes)!=min(?,?-part*?) THEN 1 ELSE 0 END),0) AS invalid FROM artwork_parts WHERE file_id=?').bind(chunkSize,f.size,chunkSize,id).first<{count:number;size:number;first:number;last:number;invalid:number}>();
 const expected=Math.ceil(f.size/chunkSize);
 if(!Number.isSafeInteger(f.size)||f.size<=0||!parts||parts.count!==expected||parts.size!==f.size||parts.first!==0||parts.last!==expected-1||parts.invalid!==0){
   console.error('Artwork data is incomplete',id);
   return new Response('The stored file is incomplete. Please contact the studio administrator.',{status:500,headers:{'Cache-Control':'private,no-store','X-Content-Type-Options':'nosniff'}});
 }
 let type=['image/png','image/jpeg','application/pdf',xlsxMime].includes(f.mime)?f.mime:'application/octet-stream';
 if(preview){
   if(!/\.(?:pdf|png|jpe?g|gif|webp)$/i.test(f.name))return new Response('Download the original file instead.',{status:415,headers:{'Cache-Control':'private,no-store','X-Content-Type-Options':'nosniff'}});
   const head=await db.prepare('SELECT hex(substr(bytes,1,12)) AS sig FROM artwork_parts WHERE file_id=? AND part=0').bind(id).first<string>('sig')||'';
   if(head.startsWith('89504E470D0A1A0A'))type='image/png';
   else if(head.startsWith('FFD8FF'))type='image/jpeg';
   else if(/^47494638(37|39)61/.test(head))type='image/gif';
   else if(/^52494646.{8}57454250/.test(head))type='image/webp';
   else if(head.startsWith('255044462D'))type='application/pdf';
   else return new Response('Preview is available only for PDF, PNG, JPEG, GIF and WebP files. Download the original instead.',{status:415,headers:{'Cache-Control':'private,no-store','X-Content-Type-Options':'nosniff'}});
 }
 let part=0;
 const stream=new ReadableStream<Uint8Array>({
  async pull(controller){
   const row=await db.prepare('SELECT bytes FROM artwork_parts WHERE file_id=? AND part=?').bind(id,part).first<{bytes:number[]|ArrayBuffer}>();
   if(!row)throw Error('Artwork data is missing.');
   controller.enqueue(new Uint8Array(row.bytes));part++;
   if(part*chunkSize>=f.size)controller.close();
  }
 });
 const filename=encodeURIComponent(f.name).replace(/['()*]/g,c=>'%'+c.charCodeAt(0).toString(16).toUpperCase());
 return new Response(stream,{headers:{'Content-Type':type,'Content-Security-Policy':"sandbox; default-src 'none'",'Content-Disposition':(preview?'inline':'attachment')+"; filename*=UTF-8''"+filename,'Cache-Control':'private,no-store','X-Content-Type-Options':'nosniff'}});
}
