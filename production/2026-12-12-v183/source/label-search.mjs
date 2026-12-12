import {guides} from './label-articles.mjs';
import {productCopy,quick} from './label-questions.mjs';
import {STICKERS} from './sticker-catalog.mjs';
export const host='https://lacqueras.com', hub='/guides/stickers-and-labels/', shop='/stickers-and-labels/', material='/guides/sticker-materials/', shell='/guides/artwork-setup/';
const page=g=>'/guides/'+g.slug+'/', picture=(g,small=false)=>'/shop/img/stickers/'+g.image+(small&&!g.image.startsWith('products/')?'-thumb':'')+'.webp';
const names=Object.fromEntries(STICKERS.map(d=>[d.slug,d.name]));
Object.assign(names,{paper:'Paper Stickers','fine-paper':'Textured Paper Stickers','clear-waterproof':'Synthetic Labels','candle-wine-labels':'Candle & Wine Collection'});
const slugs=Object.keys(names),products=slugs.map(k=>shop+k+'/');
const regions=['en-us','en-gb','en-ca','en-au'],reg=/^\/(en-us|en-gb|en-ca|en-au)\//;
const searches=[hub,...guides.map(page)],existing=['/faq/','/guides/','/help/',material,shell,shop,...products];
const files=['/sitemap.xml','/sitemap-regions.xml','/llms.txt','/llms-full.txt'];
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const a=(url,s)=>'<a href="'+esc(url)+'">'+esc(s)+'</a>';
const jsonLd=o=>'<script type="application/ld+json">'+JSON.stringify(o).replaceAll('<','\\u003c')+'</script>';
const label=k=>a(shop+k+'/',names[k]);
const group=i=>a(page(guides[i]),guides[i].short);
const summary='Compare sticker materials, measure bottles, prepare artwork and check prices for 50 labels. Browse practical examples and answers from Lacquera.';
const style='<style id="lq-guides">'+
'.lg{--ink:#122140;--rule:#d7d9d7;--warm:#8a562a;color:var(--ink);max-width:1160px;margin:0 auto;padding:38px 30px 64px;font:400 16px/1.72 Manrope,Arial,sans-serif}.lg *{box-sizing:border-box}.lg h1,.lg h2,.lg h3{font:500 36px/1.09 "Cormorant Garamond",Georgia,serif;color:var(--ink);letter-spacing:-.018em;margin:0 0 18px}.lg h1{font-size:clamp(40px,4.5vw,66px);text-wrap:balance}.lg a{color:inherit;text-underline-offset:4px}.lg a:hover,.lg summary:hover{color:#8b5424}.lg a:focus-visible,.lg summary:focus-visible{outline:2px solid #895327;outline-offset:4px}.lg p{margin:0 0 18px}.lg .lg-crumb{display:flex;gap:10px;align-items:center;flex-wrap:wrap;font-size:12px;margin:0 0 32px}.lg-banner{display:grid;grid-template-columns:1.4fr 1fr;gap:6%;align-items:center;padding:0 0 42px;border-bottom:1px solid var(--rule)}.lg img{width:100%;object-fit:cover;display:block;border-radius:4px}.lg-banner img{height:auto;aspect-ratio:1.22}.lg .lg-kicker{font:700 11px/1.6 Manrope,Arial,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--warm);margin-bottom:12px}.lg .lg-date{font-size:13px;margin:12px 0 0}.lg-body{display:grid;grid-template-columns:minmax(0,2.1fr) minmax(210px,1fr);gap:7%;padding-top:42px}.lg article,.lg-body>*{min-width:0}.lg .lg-box{padding:24px;background:#eee9df;border-radius:5px;margin-bottom:30px}.lg-box p:last-child{margin-bottom:0}.lg .lg-box a{display:block;margin:12px 0;font-size:15px}.lg .lg-box h2{font-size:29px}.lg table{width:100%;border-collapse:collapse;margin:24px 0;table-layout:fixed;font-size:14px;line-height:1.5}.lg th,.lg td{text-align:left;vertical-align:top;overflow-wrap:anywhere;padding:13px 11px;border-bottom:1px solid var(--rule)}.lg thead th{background:#172644;color:white}.lg tbody th{font-weight:700}.lg .lg-tip{border-left:3px solid #b7874a;padding:4px 0 4px 20px;margin-bottom:40px}.lg details{border-top:1px solid var(--rule);padding:0;margin:0}.lg details:last-of-type{border-bottom:1px solid var(--rule)}.lg summary{position:relative;padding:17px 32px 17px 0;font-weight:700;cursor:pointer;list-style:none}.lg summary::-webkit-details-marker{display:none}.lg summary:after{content:"+";position:absolute;right:4px;top:12px;font:24px Georgia}.lg details[open]>summary:after{content:"−"}.lg details p{font-size:15px;max-width:76ch}.lg .lg-links{display:flex;flex-wrap:wrap;column-gap:22px;row-gap:8px;margin:14px 0;font-size:14px;font-weight:600}.lg .lg-cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:24px}.lg .lg-card{display:block;border:1px solid var(--rule);text-decoration:none;background:white;border-radius:5px;overflow:hidden}.lg .lg-card:hover{border-color:var(--warm)}.lg-card img{height:auto;aspect-ratio:2/1;border-radius:0}.lg .lg-card span{display:block;margin:16px 18px 5px}.lg .lg-card strong{display:block;font:500 26px/1.13 "Cormorant Garamond",Georgia,serif;margin:0 18px 21px}.lg section.lg-more{margin-top:48px}.lg .lg-button{display:inline-block;padding:12px 18px;background:#162443;color:white;border-radius:3px;text-decoration:none;font-size:14px}.lg .lg-button:hover{background:#354668;color:white}.lg-index{max-width:1140px;margin:26px auto;padding:28px;border-top:1px solid #d0d3dc;color:#142241;font:400 15px/1.6 Manrope,Arial,sans-serif}.lg-index a,.lg-related a{color:#192e54;text-decoration:underline;text-underline-offset:4px;font-size:14px}.lg-index h2{font:500 34px/1.1 "Cormorant Garamond",Georgia,serif;margin:0 0 12px}.lg-index p{margin:10px 0 14px}.lg-index .lg-links{display:flex;flex-wrap:wrap;gap:12px 26px}.lg-related{margin-top:20px}.lg-index summary{cursor:pointer;font-weight:700;padding:13px 0}.lg-index details{border-top:1px solid #dbdce2}.lg-index details p{max-width:75ch}'+
'@media(max-width:800px){.lg{padding:24px 20px 44px;font-size:15px}.lg .lg-crumb{margin-bottom:22px}.lg-banner,.lg-body{grid-template-columns:1fr;gap:26px}.lg-banner{padding-bottom:28px}.lg-banner img{aspect-ratio:1.75}.lg-body{padding-top:30px}.lg .lg-cards{grid-template-columns:1fr 1fr;gap:14px}.lg .lg-box{margin-bottom:12px}.lg-index{padding:22px 18px}.lg h2{font-size:32px}.lg table{font-size:13px}.lg th,.lg td{padding:10px 6px}}@media(max-width:550px){.lg .lg-cards{grid-template-columns:1fr}.lg .lg-card{display:grid;grid-template-columns:33% 1fr;grid-template-rows:auto 1fr}.lg .lg-card img{height:100%;grid-row:1/3;aspect-ratio:auto}.lg .lg-card strong{font-size:23px;margin:0 12px 14px}.lg .lg-card span{margin:12px 12px 4px;font-size:10px}}@media print{.lg details>*{display:block}.lg .lg-more,.lg aside{display:none}.lg-body{display:block}}</style>';
function accordion(list){return list.map(([q,b,n])=>'<details data-label-question><summary>'+esc(q)+'</summary><div><p>'+esc(b)+(n==null?'':' '+group(n))+'</p></div></details>').join('')}
function table(rows){const [titles,...data]=rows;return '<table><thead><tr>'+titles.map(x=>'<th scope="col">'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+data.map(r=>'<tr><th scope="row">'+esc(r[0])+'</th>'+r.slice(1).map(c=>'<td>'+esc(c)+'</td>').join('')+'</tr>').join('')+'</tbody></table>'}
const crumbs=list=>({'@type':'BreadcrumbList',itemListElement:list.map(([path,name],i)=>({'@type':'ListItem',position:i+1,name,item:host+path}))});
const itemList=items=>({'@type':'ItemList',numberOfItems:items.length,itemListElement:items.map(([url,name],i)=>({'@type':'ListItem',position:i+1,url:host+url,name}))});
function cards(list,title){return '<section class="lg-more"><h2>'+esc(title)+'</h2><div class="lg-cards">'+list.map(g=>'<a class="lg-card" href="'+page(g)+'"><img src="'+picture(g,true)+'" alt="" width="360" height="180" loading="lazy"><span class="lg-kicker">'+esc(g.topic)+'</span><strong>'+esc(g.title)+'</strong></a>').join('')+'</div></section>'}
const starterKeys=['paper','fine-paper','clear-waterproof'];
export function prices(s){const out={};for(const [,id,total] of s.matchAll(/<a class="lc-sticker-card"[^>]* href="\/stickers-and-labels\/([\w-]+)\/"[^>]*>(?:(?!<\/a>)[\s\S])*?From <strong>(\$\d+\.\d\d)/g))out[id]=total;return out}
function comparison(costs){return '<div class="lg-box"><h2>50 labels at 1.5 × 1.5 in</h2>'+starterKeys.map(k=>a(shop+k+'/',names[k]+(costs[k]?' from '+costs[k]:' · Check price'))).join('')+'<p>Starting totals in USD for one design on the lowest-priced compatible stock. Tax and shipping are extra.</p></div>'}
function meta(title,desc,path,img,isArticle){
 const t=esc(title+' | Lacquera'),d=esc(desc),u=host+path;
 return '<title>'+t+'</title><meta name="description" content="'+d+'"><link rel="canonical" href="'+u+'"><meta property="og:type" content="'+(isArticle?'article':'website')+'"><meta property="og:site_name" content="Lacquera"><meta property="og:title" content="'+t+'"><meta property="og:url" content="'+u+'"><meta property="og:description" content="'+d+'"><meta property="og:image" content="'+esc(img)+'"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="'+t+'"><meta name="twitter:description" content="'+d+'"><meta name="twitter:image" content="'+esc(img)+'">';
}
function stripped(s){return s.replace(/<title>[^<]*<\/title>|<meta (?:name="(?:description|twitter:[^"]+)"|property="og:[^"]+")[^>]*>|<link rel="canonical"[^>]*>/g,'')}
const jsonTag=/<script type="application\/ld\+json">[\s\S]*?<\/script>/g;
export function guidePage(s,path,costs){
 const g=guides.find(t=>page(t)===path),hero=g||{image:'scenes/chocolate-gift',alt:'Textured label on a boxed chocolate gift'},title=g?.title||'Sticker and label guides',desc=g?.desc||summary,img=host+picture(hero);
 const list=[['/','Home'],['/guides/','Guides'],[hub,'Stickers & labels']];if(g)list.push([path,g.short]);
 const publisher={'@type':'Organization','@id':host+'/#organization',name:'Lacquera',url:host+'/',logo:host+'/brand/lacquera-lockup.svg'};
 const schema={'@context':'https://schema.org','@graph':[publisher,crumbs(list),{'@type':g?'Article':'CollectionPage','@id':host+path+'#page',name:title,url:host+path,image:img,description:desc,inLanguage:'en',publisher:{'@id':publisher['@id']},...(g?{mainEntityOfPage:host+path,headline:title,datePublished:'2026-12-12',dateModified:'2026-12-12',author:{'@id':publisher['@id']},articleSection:g.topic}:{mainEntity:itemList(guides.map(x=>[page(x),x.title]))})}]};
 const top='<main id="main" class="lg"><nav class="lg-crumb" aria-label="Breadcrumb">'+list.map(([url,name],i)=>i===list.length-1?'<span aria-current="page">'+esc(name)+'</span>':a(url,name)).join('<span aria-hidden="true">/</span>')+'</nav><div class="lg-banner"><div><p class="lg-kicker">'+esc(g?.topic||'Lacquera print guides')+'</p><h1>'+esc(title)+'</h1><p>'+esc(g?.lead||'Find the right stock, measure a container and check a proof before you print. Start with a question or browse the twelve guides below.')+'</p>'+(g?'<p class="lg-date">By Lacquera · <time datetime="2026-12-12">December 12, 2026</time></p>':'<a class="lg-button" href="#library">Browse all guides ↓</a>')+'</div><img fetchpriority="high" src="'+img+'" alt="'+esc(hero.alt)+'" width="540" height="450"></div>';
 const inside=g?'<div class="lg-body"><article><h2>'+esc(g.section)+'</h2><p>'+esc(g.body)+'</p>'+table(g.table)+'<p class="lg-tip">'+esc(g.tip)+'</p><h2>Frequently asked questions</h2>'+accordion(g.faq)+'</article><aside><div class="lg-box"><h2>Explore the options</h2>'+g.products.map(label).join('')+a(shop,'All stickers and labels →')+'</div>'+(g===guides[0]?comparison(costs):'')+'<div class="lg-links">'+a(material,'Compare 20 materials')+a(shell,'Print file checklist')+a(hub,'All sticker guides')+'</div></aside></div>'+cards(g.related.map(i=>guides[i]),'Related guides'):'<div class="lg-body"><section><h2>Quick answers</h2>'+accordion(quick)+'</section><aside>'+comparison(costs)+'<div class="lg-links">'+a(shop,'Shop all 16 options')+a(material,'Compare 20 materials')+'</div></aside></div><div id="library" style="scroll-margin-top:100px">'+cards(guides.slice(0,3),'Size, shape and artwork')+cards(guides.slice(3,6),'Choosing a material')+cards(guides.slice(6,9),'Bottles, jars and pouches')+cards(guides.slice(9),'Testing, application and ordering')+'</div>';
 const head=stripped(s).replace(jsonTag,'').replace(/<link rel="alternate"[^>]*>/g,'').replace('</head>',()=>meta(g?.seo||'Sticker and Label FAQs, Prices and Printing Guides',desc,path,img,!!g)+jsonLd(schema)+style+'</head>');
 const intro=g===guides[0]&&starterKeys.every(k=>costs[k])?top.replace('<p>'+esc(g.lead),()=>'<p>For 50 labels at 1.5 × 1.5 in, paper starts at '+costs.paper+', textured stock at '+costs['fine-paper']+' and synthetic film at '+costs['clear-waterproof']+' USD, before shipping and tax.</p><p>'+esc(g.lead)):top;
 return head.replace(/<main\b[^>]*>[\s\S]*?<\/main>/,()=>intro+inside+'</main>').replace(/<div class="lang-switch"[^>]*>[\s\S]*?<\/div>/,block=>block.replace('href="'+shell+'"','href="'+path+'"').replaceAll(shell,'/guides/'));
}

function fixNames(s){
 return s.replace(/(clear and )07( film)?\b/gi,'$1matte silver film').replaceAll('<td>07</td>','<td>Matte Silver Film</td>').replaceAll(' in in ',' in on ');
}
function box(title,links,body=''){return '<section class="lg-index" id="sticker-guides"><h2>'+esc(title)+'</h2>'+body+'<div class="lg-links">'+a(hub,'All sticker guides and FAQs →')+links.map(group).join('')+'</div></section>'}
export function enhance(s,p,prefix,costs){
 let extra='',end='',path=prefix+p;
 if(p.startsWith(shop)){
   const key=p.slice(shop.length,-1),entry=productCopy[key],original=JSON.parse(s.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
   let title='Custom Stickers and Labels, Materials and Prices',desc='Compare 16 custom sticker and label options with whole-order prices for 50. Choose paper, cotton, linen, kraft, white PP or clear film and get a digital proof.';
   const crumbsList=[[prefix+'/','Home'],[prefix+shop,'Stickers & labels']];
   const image=new URL(original.image||picture(guides[10]),host).href;
   if(entry){
     title=entry[1];desc=entry[2];crumbsList.push([path,names[key]]);
     original.image=image;
     const faqs=accordion([[entry[3],entry[4]],[entry[5],entry[6]]]);
     s=s.replace('<div class="lqx-faq">',()=>'<div class="lqx-faq">'+faqs)
     .replace(/(<div class="lqx-faq">[\s\S]*?<\/details>)<\/div>/,x=>x+'<p class="lg-related">'+group(entry[0])+' &nbsp; · &nbsp; '+a(hub,'All sticker FAQs')+'</p>');
   }else{
     original.mainEntity=itemList(slugs.map(k=>[prefix+shop+k+'/',names[k]]));
     end=box('Sticker printing guides',[0,1,2,3,6,11]);
   }
   extra=meta(title,desc,path,image,false)+jsonLd(original)+jsonLd({'@context':'https://schema.org',...crumbs(crumbsList)});
   s=fixNames(stripped(s).replace(jsonTag,''));
 }else if(p===material){
   s=fixNames(s).replace('Updated 2026-11-24','Updated 2026-12-12').replace(/("dateModified":\s*)"2026-11-24"/,'$1"2026-12-12"')
   .replace('<h2>All materials</h2>',()=>'<h2>All materials</h2><p>Rates below are base rates. Your order total depends on the billing area, quantity and material. '+a(page(guides[0]),'See how sticker prices work')+'.</p>');
   end=box('Choose a label for your project',[3,4,5,7]);
 }else if(p==='/faq/'){
   const add=box('Stickers and labels',[0,4,11],accordion(quick.slice(0,4)));
   s=s.replace(/<section class="lqx-section editorial-faq-group"/,x=>add+x);
 }else if(p==='/guides/'){
   s=fixNames(s).replace(/(<h1>Guides<\/h1><p[^>]*>[^<]*<\/p>)/,x=>x+box('Sticker and label guides',[0,2,3,6]));
 }else if(p==='/help/'){
   end=box('Help with stickers and labels',[2,10,11]);
 }else if(p===shell){
   end=box('Preparing a sticker file',[1,2,9]);
   // Both edges of a print require bleed. The old illustration added it only once.
   s=s.replaceAll('3.625 × 2.125 in','3.75 × 2.25 in with 1/8 in bleed on each edge');
 }
 return s.replace('</head>',()=>extra+style+'</head>').replace('</main>',()=>end+'</main>');
}
function sitemap(s,regional){
 const list=regional?regions.flatMap(v=>products.map(p=>'/'+v+p)):[...products,...searches];
 const old=new Set(Array.from(s.matchAll(/<loc>([^<]*)<\/loc>/g),m=>m[1]));
 const add=list.filter(p=>!old.has(host+p)).map(p=>'<url><loc>'+host+p+'</loc></url>\n').join('');
 return s.replace('</urlset>',add+'</urlset>');
}
export function summaryFile(s,full,costs){
 const section=full?'## Stickers & Labels':'### Stickers & Labels';
 const end=full?'## Flyers & Brochures':'### Flyers & Brochures';
 const start=s.indexOf('\n'+section+'\n'),finish=s.indexOf('\n'+end+'\n',start+1);
 if(start<0||finish<0)return s;
 const block=[section,'','[Lacquera sticker catalog]('+host+shop+')','Starting totals cover 50 labels of one design at 1.5 × 1.5 in on the lowest-priced compatible material. USD, excluding tax and shipping. A 1 × 1 in label is cut at its ordered size and uses the same minimum billing area. For other sizes, select the exact dimensions and quantity on the product page.',''];
 for(const k of slugs){
   const row=productCopy[k],price=costs[k]?' from '+costs[k]+' USD for 50':'';
   block.push('- ['+names[k]+']('+host+shop+k+'/)'+price+'. '+row[2]);
   if(full)block.push('  - '+row[3]+' '+row[4],'  - '+row[5]+' '+row[6]);
 }
 block.push('','For sticker sheets, return address labels or envelope seals, confirm the format and backing with the studio.','[Sticker and label FAQ]('+host+hub+')');
 for(const g of guides)block.push('- ['+g.title+']('+host+page(g)+') '+(full?g.lead:g.desc));
 return (s.slice(0,start+1)+block.join('\n')+'\n\n'+s.slice(finish+1)).replace(/clear and 07\b/gi,'clear and matte silver film').replace(/(priced at proof)\s*\/\s*校样时报价/gi,'$1');
}
export function withGuides(original){
 const call=(req,env,ctx)=>original.fetch.call(original,req,env,ctx);
 return {...original,async fetch(request,env,ctx){
   const u=new URL(request.url);
   if(!['GET','HEAD'].includes(request.method)||u.origin!==host)return call(request,env,ctx);
   const raw=u.pathname, prefix=raw.match(reg)?.[0].slice(0,-1)||'',local=raw.slice(prefix.length);
   const path=local.endsWith('/index.html')?local.slice(0,-10):local, isGuide=!prefix&&searches.includes(path);
   if(!prefix&&((!raw.endsWith('/')&&searches.includes(raw+'/'))||(isGuide&&raw!==path)))return Response.redirect(host+(isGuide?path:raw+'/')+u.search,308);
   if(!isGuide&&!files.includes(raw)&&!existing.includes(path))return call(request,env,ctx);
   const head=request.method==='HEAD',args=[env,ctx];
   const headers=new Headers(request.headers);
   for(const name of ['if-none-match','if-modified-since','range','if-range'])headers.delete(name);
   const response=await call(isGuide?new Request(host+shell):new Request(request,{headers}),...args);
   if(response.status!==200)return response;
   const kind=response.headers.get('content-type')||'';
   if(!files.includes(raw)&&!kind.includes('text/html'))return response;
   const h=new Headers(response.headers);
   for(const k of ['content-length','etag','last-modified','content-encoding','content-md5','digest','link','content-location'])h.delete(k);
   h.set('X-Lacquera-Guides','20261212');h.set('Cache-Control','public, max-age=0, must-revalidate');h.set('CDN-Cache-Control','no-store');
   if(head)return new Response(null,{headers:h});
   const src=await response.text();
   let costs={};
   if(raw===hub||raw===page(guides[0])||raw.startsWith('/llms')){
     try{const catalog=await call(new Request(host+shop),...args);if(catalog.ok)costs=prices(await catalog.text())}catch{}
   }
   let out;
   if(raw.startsWith('/sitemap'))out=sitemap(src,raw==='/sitemap-regions.xml');
   else if(raw.startsWith('/llms'))out=summaryFile(src,raw==='/llms-full.txt',costs);
   else if(isGuide)out=guidePage(src,path,costs);
   else out=enhance(src,path,prefix,costs);
   return new Response(out,{headers:h});
 }};
}
