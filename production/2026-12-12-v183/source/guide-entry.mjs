import site from './faq-entry.mjs';
import {guides} from './label-articles.mjs';
import {host,hub} from './label-search.mjs';
import {previews} from './guide-images.mjs';
export * from './faq-entry.mjs';
const [thumb,main]=Object.keys(previews);
const original='/shop/img/stickers/products/square-stickers.webp';
const routes=new Set([hub,...guides.map(g=>'/guides/'+g.slug+'/')]);
const qr='/guides/qr-code-stickers/';
export default {...site,async fetch(request,env,ctx){
 const url=new URL(request.url),p=url.pathname;
 if(url.origin!==host||!['GET','HEAD'].includes(request.method))return site.fetch(request,env,ctx);
 if(Object.hasOwn(previews,p)){
   const etag='"'+p.slice(p.lastIndexOf('/')+1)+'"',headers={'content-type':'image/webp','cache-control':'public, max-age=31536000, immutable','x-content-type-options':'nosniff',etag};
   if(request.headers.get('if-none-match')===etag)return new Response(null,{headers,status:304});
   const bytes=request.method==='HEAD'?null:Uint8Array.from(atob(previews[p]),ch=>ch.charCodeAt(0));
   return new Response(bytes,{headers});
 }
 const r=await site.fetch(request,env,ctx);
 if(!routes.has(p)||r.status!==200||request.method==='HEAD'||!r.headers.get('content-type')?.includes('text/html'))return r;
 const html=await r.text();
 return new Response(html.replaceAll(original,p===qr?main:thumb),{status:r.status,headers:r.headers});
}};
