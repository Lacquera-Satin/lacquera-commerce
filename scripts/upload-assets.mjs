// Cloudflare's documented direct asset upload flow. Only a short-lived asset
// upload token is accepted on stdin; account credentials are never read here.
import {readFile, writeFile} from 'node:fs/promises';
import {createInterface} from 'node:readline';
import path from 'node:path';
const input=createInterface({input:process.stdin,terminal:false});
console.log('Ready for asset upload session JSON on hidden stdin.');
const session=await new Promise(resolve=>input.once('line',line=>{input.close();process.stdin.pause();resolve(JSON.parse(line));}));
const manifest=JSON.parse(await readFile('private/asset-manifest.json','utf8'));
const lookup=new Map(Object.entries(manifest).map(([name,v])=>[v.hash,name]));
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8','.mjs':'application/javascript; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp','.avif':'image/avif','.woff2':'font/woff2','.ico':'image/x-icon','.txt':'text/plain; charset=utf-8','.xml':'application/xml','.pdf':'application/pdf','.mp4':'video/mp4'};
let completion=session.buckets.length ? null : session.jwt;
for(const [i,bucket] of session.buckets.entries()) {
 const form=new FormData();
 for(const hash of bucket) {
  const name=lookup.get(hash);if(!name)throw Error('Unknown asset hash');
  const contents=await readFile(path.join('public',name));
  form.append(hash,new Blob([contents.toString('base64')],{type:mime[path.extname(name)]||'application/octet-stream'}),hash);
 }
 let r,result,error;
 for(let attempt=1;attempt<=4;attempt++){
  try{
   r=await fetch('https://api.cloudflare.com/client/v4/accounts/f430efd2d002a203ed51bfee88dfab32/workers/assets/upload?base64=true',{method:'POST',headers:{Authorization:'Bearer '+session.jwt},body:form});
   result=await r.json();
   if(r.ok&&result.success)break;
   error=Error('Asset upload failed: '+r.status+' '+JSON.stringify(result.errors));
  }catch(e){error=e;}
  if(attempt===4)throw error;
  await new Promise(resolve=>setTimeout(resolve,500*attempt));
 }
 if(result.result?.jwt)completion=result.result.jwt;
 console.log(`Uploaded batch ${i+1}/${session.buckets.length} (${bucket.length} files)`);
}
if(!completion)throw Error('No asset completion token returned');
await writeFile('private/asset-completion.json',JSON.stringify({jwt:completion}),{mode:0o600});
console.log('Asset upload completed. Completion token stored privately.');
