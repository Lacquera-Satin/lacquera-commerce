const limit = 8 * 1024 * 1024;
const chunkSize = 256 * 1024;
async function schema(db:D1Database) {
 await db.batch([
  db.prepare('CREATE TABLE IF NOT EXISTS artwork_files(id TEXT PRIMARY KEY,name TEXT NOT NULL,mime TEXT NOT NULL,size INTEGER NOT NULL,created INTEGER NOT NULL)'),
  db.prepare('CREATE TABLE IF NOT EXISTS artwork_parts(file_id TEXT NOT NULL,part INTEGER NOT NULL,bytes BLOB NOT NULL,PRIMARY KEY(file_id,part))')
 ]);
}
export async function uploadArtwork(request:Request,db:D1Database){
 const fail=(error:string,status:number)=>Response.json({error},{status});
 if(Number(request.headers.get('content-length'))>limit)return fail('Maximum file size is 8 MB.',413);
 const reader=request.body?.getReader();if(!reader)return fail('Select a file.',400);
 const chunks:Uint8Array[]=[];let size=0;
 for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>limit){await reader.cancel();return fail('Maximum file size is 8 MB.',413);}chunks.push(value);}
 const data=new Uint8Array(size);let offset=0;
 for(const chunk of chunks){data.set(chunk,offset);offset+=chunk.length;}
 const starts=(signature:number[])=>signature.every((v,i)=>data[i]===v);
 const mime=starts([137,80,78,71,13,10,26,10])?'image/png':starts([255,216,255])?'image/jpeg':starts([37,80,68,70,45])?'application/pdf':'';
 if(!mime)return fail('Choose a PNG, JPEG or PDF file.',415);
 const name=(new URL(request.url).searchParams.get('name')||'Artwork').replace(/[\x00-\x1f\x7f/\\]/g,'_').slice(0,160);
 const id=crypto.randomUUID();await schema(db);
 const writes=[db.prepare('INSERT INTO artwork_files VALUES(?,?,?,?,?)').bind(id,name,mime,size,Date.now())];
 for(let i=0;i<size;i+=chunkSize)writes.push(db.prepare('INSERT INTO artwork_parts VALUES(?,?,?)').bind(id,i/chunkSize,data.slice(i,i+chunkSize).buffer));
 await db.batch(writes);
 return Response.json({id},{status:201});
}
export async function mediaLibrary(db:D1Database,id:string){
 await schema(db);
 if(!id)return Response.json({files:(await db.prepare('SELECT id,name,size,created FROM artwork_files ORDER BY created DESC').all()).results});
 const f=await db.prepare('SELECT name,size FROM artwork_files WHERE id=?').bind(id).first<{name:string;size:number}>();
 if(!f)return new Response('File not found',{status:404});
 let part=0;
 const stream=new ReadableStream<Uint8Array>({
  async pull(controller){
   const row=await db.prepare('SELECT bytes FROM artwork_parts WHERE file_id=? AND part=?').bind(id,part).first<{bytes:number[]|ArrayBuffer}>();
   if(!row)throw Error('Artwork data is missing.');
   controller.enqueue(new Uint8Array(row.bytes));part++;
   if(part*chunkSize>=f.size)controller.close();
  }
 });
 return new Response(stream,{headers:{'Content-Type':'application/octet-stream','Content-Disposition':"attachment; filename*=UTF-8''"+encodeURIComponent(f.name),'Cache-Control':'private,no-store','X-Content-Type-Options':'nosniff'}});
}
