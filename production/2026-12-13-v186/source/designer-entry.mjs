import site from './guide-entry.mjs';
export * from './guide-entry.mjs';
import {adapt,routeFor} from './designer-patch.mjs';
export default {...site,async fetch(req,env,ctx){
 const u=new URL(req.url),path=routeFor(u.pathname);
 if(!path||!['GET','HEAD'].includes(req.method)||req.headers.has('Range'))return site.fetch(req,env,ctx);
 const incoming=new Headers(req.headers);
 for(const k of ['if-none-match','if-modified-since'])incoming.delete(k);
 const res=await site.fetch(new Request(req,{headers:incoming}),env,ctx);
 if(res.status!==200 || !/html|javascript|text\/css/.test(res.headers.get('content-type')||''))return res;
 const headers=new Headers(res.headers);
 for(const k of ['content-encoding','content-length','etag','last-modified','digest','content-md5'])headers.delete(k);
 headers.set('Cache-Control','private, no-cache, must-revalidate');
 if(req.method==='HEAD')return new Response(null,{headers});
 const src=await res.text();
 return new Response(adapt(path,src),{headers});
}};
