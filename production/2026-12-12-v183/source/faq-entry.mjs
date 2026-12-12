import current from './search-entry.mjs';
import {guides} from './label-articles.mjs';
import {hub,host} from './label-search.mjs';
export * from './search-entry.mjs';

const aliases=new Set(['/faq/',hub,...guides.map(g=>'/guides/'+g.slug+'/')]);
export function withEnglishFallback(site){
 return {...site,async fetch(request,env,ctx){
   const u=new URL(request.url);
   if(u.origin!==host||!['GET','HEAD'].includes(request.method))return site.fetch(request,env,ctx);
   const match=u.pathname.match(/^\/(?:en-us|en-gb|en-au|en-ca)(\/(?:faq|guides\/[a-z-]+)(?:\/index\.html|\/)?)$/);
   if(!match)return site.fetch(request,env,ctx);
   const target=match[1].replace(/(?:\/index\.html|\/)?$/,'/');
   if(!aliases.has(target))return site.fetch(request,env,ctx);
   const r=await site.fetch(request,env,ctx);
   if(r.status!==404)return r;
   return Response.redirect(host+target+u.search,308);
 }};
}
export default withEnglishFallback(current);
