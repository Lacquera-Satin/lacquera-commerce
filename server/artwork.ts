const chunkSize = 256 * 1024;
async function schema(db:D1Database) {
 await db.batch([
  db.prepare('CREATE TABLE IF NOT EXISTS artwork_files(id TEXT PRIMARY KEY,name TEXT NOT NULL,mime TEXT NOT NULL,size INTEGER NOT NULL,created INTEGER NOT NULL)'),
  db.prepare('CREATE TABLE IF NOT EXISTS artwork_parts(file_id TEXT NOT NULL,part INTEGER NOT NULL,bytes BLOB NOT NULL,PRIMARY KEY(file_id,part))')
 ]);
}
export async function uploadArtwork(request:Request,db:D1Database){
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
   pending.push(db.prepare('INSERT INTO artwork_files VALUES(?,?,?,?,?)').bind(id,name,'application/octet-stream',size,Date.now()));
   await db.batch(pending);
 }catch(error){
   await db.prepare('DELETE FROM artwork_parts WHERE file_id=?').bind(id).run();throw error;
 }
 return Response.json({id},{status:201});
}
export async function mediaLibrary(db:D1Database,id:string,preview:boolean){
 await schema(db);
 if(!id)return Response.json({files:(await db.prepare('SELECT id,name,size,created FROM artwork_files ORDER BY created DESC').all()).results});
 const f=await db.prepare('SELECT name,size FROM artwork_files WHERE id=?').bind(id).first<{name:string;size:number}>();
 if(!f)return new Response('File not found',{status:404});
 let type='application/octet-stream';
 if(preview){
   const head=await db.prepare('SELECT hex(substr(bytes,1,12)) AS sig FROM artwork_parts WHERE file_id=? AND part=0').bind(id).first<string>('sig')||'';
   if(head.startsWith('89504E470D0A1A0A'))type='image/png';
   else if(head.startsWith('FFD8FF'))type='image/jpeg';
   else if(/^47494638(37|39)61/.test(head))type='image/gif';
   else if(/^52494646.{8}57454250/.test(head))type='image/webp';
   else if(head.startsWith('255044462D'))type='application/pdf';
   else return new Response('Preview unavailable',{status:415});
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
 return new Response(stream,{headers:{'Content-Type':type,'Content-Security-Policy':"sandbox; default-src 'none'",'Content-Disposition':(preview?'inline':'attachment')+"; filename*=UTF-8''"+encodeURIComponent(f.name),'Cache-Control':'private,no-store','X-Content-Type-Options':'nosniff'}});
}
