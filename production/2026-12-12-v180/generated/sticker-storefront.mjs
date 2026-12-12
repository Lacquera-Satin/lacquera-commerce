import {createStickerDetails,stickerCover,withProductExamples} from './sticker-details.mjs';
import {STICKERS,defaultFor} from './sticker-catalog.mjs';
const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dollar=value=>'$'+Number(value).toFixed(2);
const version='20261211-stickers';
export function createStickerStorefront({catalog,products,options,quote,base}){
 const assets=new Map(),startingPrices={},publicCatalog=structuredClone(base.publicCatalog),gallery=structuredClone(base.gallery);
 const fresh=html=>html.replaceAll('/shop/shop.js?v=60','/shop/shop.js?v='+version).replaceAll('/home-navigation.js?v=13','/home-navigation.js?v='+version);
 let publicPricing=base.publicPricing;
 const productStart=publicPricing.indexOf('export const PRODUCTS = '),productEnd=publicPricing.indexOf(';',productStart);
 const publicProducts=JSON.parse(publicPricing.slice(productStart+'export const PRODUCTS = '.length,productEnd));
 for(const def of STICKERS)publicProducts[def.id]=products[def.id];
 publicPricing=publicPricing.slice(0,productStart)+'export const PRODUCTS = '+JSON.stringify(publicProducts)+publicPricing.slice(productEnd);
 const choiceKey=(material,shape)=>JSON.stringify([null,null,material,shape]);
 for(const [id,p]of Object.entries(products))if(p.engine==='sticker'){
  const def=STICKERS.find(d=>d.id===id),seed=def?defaultFor(def,catalog):publicCatalog.defaults[id];
  if(!seed)continue;
  publicCatalog.defaults[id]=structuredClone(seed);publicCatalog.optionSets[id]={};
  const opts=options(catalog,id,seed);
  for(const material of opts.materials)for(const shape of opts.shapes){const option=options(catalog,id,{...seed,material:material.id,shape});option.materials=option.materials.map(({rate,band,...safe})=>safe);publicCatalog.optionSets[id][choiceKey(material.id,shape)]=option;}
  const qty=Math.min(...opts.quantities),candidates=opts.materials.map(m=>{const sel={...seed,material:m.id,size:'s1_5in',qty,designs:1};return {sel,result:quote(catalog,id,sel)};}).filter(x=>x.result.ok&&!x.result.quoted?.length);
  candidates.sort((a,b)=>a.result.total-b.result.total);
  if(candidates.length)startingPrices[id]={total:candidates[0].result.total,quantity:qty,selection:candidates[0].sel,material:opts.materials.find(m=>m.id===candidates[0].sel.material).name};
 }
 for(const def of STICKERS)gallery.profiles['catalog-'+def.id]={...gallery.profiles[def.gallery],product:def.id,title:def.name,intro:def.description,example:{src:stickerCover(def),title:'Product example',alt:def.name+' printed sticker example',caption:def.name+' — product example. Choose your material, size and artwork in the configurator.'}};
 const imageFor=def=>stickerCover(def);
 function frame(title,description,path,main,schema){
  let head=base.category.slice(0,base.category.indexOf('</head>'));
  head=head.replace(/<title>[\s\S]*?<\/title>/,'<title>'+escapeHtml(title)+' | Lacquera</title>').replace(/<meta (?:name="description"|property="og:[^"]*"|name="twitter:[^"]*")[^>]*>/g,'').replace(/<link rel="canonical"[^>]*>/g,'').replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g,'');
  head+='<link rel="stylesheet" href="/product-scroll.css?v=2"><link rel="stylesheet" href="/product-details.css?v=2">';
  const canonical='https://lacqueras.com'+path;
  head+='<meta name="description" content="'+escapeHtml(description)+'"><link rel="canonical" href="'+canonical+'"><meta property="og:title" content="'+escapeHtml(title)+'"><meta property="og:description" content="'+escapeHtml(description)+'"><meta property="og:url" content="'+canonical+'"><link rel="stylesheet" href="/shop/sticker-catalog.css?v='+version+'"><script type="application/ld+json">'+JSON.stringify(schema).replaceAll('<','\\u003c')+'</script></head>';
  const original=base.category,bodyStart=original.indexOf('<body'),mainStart=original.indexOf('<main'),mainEnd=original.lastIndexOf('</main>');
  return fresh(head+original.slice(bodyStart,mainStart)+'<main id="main">'+main+'</main>'+original.slice(mainEnd+7));
 }
 function cards(definitions){return definitions.map(def=>{const start=startingPrices[def.id];return '<a class="lc-sticker-card" data-sticker-product="'+def.id+'" href="'+products[def.id].path+'"><div class="lc-sticker-picture"><img loading="lazy" src="'+imageFor(def)+'" alt="'+escapeHtml(def.name)+' material example"></div><div class="lc-sticker-copy"><span class="lc-sticker-group">'+def.group+'</span><h3>'+escapeHtml(def.name)+'</h3><p>'+escapeHtml(def.description)+'</p><div class="lc-sticker-price">From <strong>'+dollar(start.total)+'</strong><span>for '+start.quantity+' labels · 1.5 × 1.5 in</span></div><span class="lc-sticker-link">Choose your options <span aria-hidden="true">↗</span></span></div></a>';}).join('');}
 const collections=[['paper','Paper Stickers','paper-stickers'],['fine-paper','Textured Paper Stickers','fine-paper-stickers'],['clear-waterproof','Synthetic Labels','clear-waterproof-stickers'],['candle-wine-labels','Candle & Wine Collection','candle-wine-labels']];
 const details=createStickerDetails({catalog,products,options,quote,startingPrices,collections,STICKERS,escapeHtml});
 const collectionLinks='<div class="lc-material-links">'+collections.map(([slug,name])=>'<a href="/stickers-and-labels/'+slug+'/">'+escapeHtml(name)+' ↗</a>').join('')+'</div>';
 const originalTrust='<ul class="lqx-trust"><li>Instant prices, no quote forms</li><li>Free digital proof</li><li>No account needed</li></ul>';
 const category='<div class="lc-sticker-wrap"><p class="lc-eyebrow">SMALL DETAILS. YOUR BRAND.</p><div class="lc-sticker-intro"><div><h1>Stickers &amp; Labels</h1><p>Find the right shape, surface and finishing touch for your next order.</p></div><div class="lc-sticker-guide"><strong>Clear prices, from the start.</strong><p>Whole-order starting prices below are for the quantity shown at 1.5 × 1.5 in, using each product’s lowest-priced material. Tax and shipping are extra.</p></div></div><nav class="lc-sticker-filters" aria-label="Browse sticker products"><a href="#sticker-shape">By shape</a><a href="#sticker-business">For your business</a><a href="#sticker-specialty">Specialty materials</a></nav>'+[['Shape','By shape'],['Business','For your business'],['Specialty','Specialty materials']].map(([group,name])=>'<section class="lc-sticker-section" id="sticker-'+group.toLowerCase()+'"><div class="lc-section-heading"><h2>'+name+'</h2><span>'+STICKERS.filter(d=>d.group===group).length+' options</span></div><div class="lc-sticker-grid">'+cards(STICKERS.filter(d=>d.group===group))+'</div></section>').join('')+'<section class="lc-sticker-collections"><h2>Explore by material</h2>'+collectionLinks+'</section></div>';
 assets.set('/stickers-and-labels/',frame('Stickers & Labels','Sixteen practical sticker and label options. Explore materials and whole-order starting prices.','/stickers-and-labels/',category.replace('<nav class="lc-sticker-filters"',originalTrust+'<nav class="lc-sticker-filters"').replace('<section class="lc-sticker-collections"><h2>Explore by material</h2>'+collectionLinks+'</section>',details.relatedCards('Explore by material'))+details.categoryInfo(),{'@context':'https://schema.org','@type':'CollectionPage',name:'Stickers & Labels',url:'https://lacqueras.com/stickers-and-labels/'}));
 function productPage(def){
  const p=products[def.id],start=startingPrices[def.id],profile=def.profile||'catalog-'+def.id;
  const main='<div class="lqx-wrap lc-product-wrap"><nav class="lc-sticker-breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a><a href="/stickers-and-labels/">Stickers &amp; Labels</a><span>'+escapeHtml(def.name)+'</span></nav><div class="lqx-product"><div class="lqx-gallery sticker-viewer" data-sticker-gallery><button class="sticker-zoom" type="button" aria-label="Enlarge selected label image"><span>A closer look +</span></button><dialog class="sticker-lightbox" aria-label="Label image detail"><button type="button" data-close>Close</button><img alt=""><p></p></dialog></div><div><p class="lc-eyebrow">'+escapeHtml(def.group||'MATERIAL COLLECTION')+'</p><h1>'+escapeHtml(def.name)+'</h1><p class="lc-product-intro">'+escapeHtml(def.description)+'</p><p class="lc-product-start">From <strong>'+dollar(start.total)+'</strong> for '+start.quantity+' labels · 1.5 × 1.5 in<br><small>'+escapeHtml(start.material)+' · tax and shipping extra</small></p><div class="lqx-config" id="lqx-config" data-product="'+def.id+'" data-image="'+imageFor(def)+'" data-sticker-profile="'+profile+'"><p>Loading options and prices…</p></div></div></div><section class="lc-sticker-facts"><div><h2>Made for your artwork</h2><p>Upload a print-ready design or choose design help at checkout. We send a digital proof before printing.</p></div><div><h2>A straightforward size rule</h2><p>1 × 1 in stickers are available. The minimum billable area is 1.5 × 1.5 in; larger labels are priced by their actual area.</p></div><div><h2>Choose the right surface</h2><p>'+(/waterproof|bottle/i.test(def.id)?'White polypropylene, clear film and matte silver film are synthetic choices. Confirm the application and surface with the studio.':'Paper labels are intended for dry applications. Material texture and final artwork are checked with your proof.')+'</p></div></section><section class="lc-sticker-collections"><h2>Keep exploring</h2><a class="lc-all-link" href="/stickers-and-labels/">See all 16 sticker options ↗</a>'+collectionLinks+'</section></div>';
  const informationStart=main.indexOf('<section class="lc-sticker-collections"><h2>Keep exploring');
  if(informationStart<0)throw Error('Sticker related section is missing');
  const restoredMain=main.slice(0,informationStart)+details.productInfo(def)+details.relatedCards()+'</div>';
  return frame(def.name,def.description,p.path,restoredMain,{'@context':'https://schema.org','@type':'Product',name:def.name,description:def.description,image:imageFor(def),brand:{'@type':'Brand',name:'Lacquera'},offers:{'@type':'Offer',priceCurrency:'USD',price:start.total.toFixed(2),availability:'https://schema.org/InStock',url:'https://lacqueras.com'+p.path,description:start.quantity+' labels, 1.5 × 1.5 in, '+start.material}});
 }
 for(const def of STICKERS)assets.set(products[def.id].path,productPage(def));
 for(const [slug,name,id]of collections){const profile=gallery.profiles[slug];assets.set('/stickers-and-labels/'+slug+'/',productPage({id,name,profile:slug,description:profile.intro,group:'MATERIAL COLLECTION'}));}
 assets.set('/shop/catalog.json',JSON.stringify(publicCatalog));assets.set('/shop/pricing.mjs',publicPricing);
 let shop=base.shopScript.replace('/shop/pricing.mjs?v=57','/shop/pricing.mjs?v='+version).replace('/shop/catalog.json?v=42','/shop/catalog.json?v='+version).replace(/import\('\/shop\/sticker-experience\.js[^']*'\)/,"import('/shop/sticker-catalog-gallery.js?v="+version+"')");
 shop=shop.replace("${sel.shape === 'circle' ? '' :", "${sel.shape === 'circle' || prod.squareOnly ? '' :").replace("    await render();\n    if (n === 'material')", "    if (prod.squareOnly && sel.size === 'custom') sel.custom.h = sel.custom.w;\n    await render();\n    if (n === 'material')");
 shop=shop.replace("const shapeName = {square: 'Square corners'", "h += '<p class=\"lqx-note\">Minimum billable area: 1.5 × 1.5 in. Smaller physical sizes remain available.</p>';\n      const shapeName = {square: 'Square corners'");
 assets.set('/shop/shop.js',shop);assets.set('/shop/sticker-catalog-experience.json',JSON.stringify(gallery));assets.set('/shop/sticker-catalog-gallery.js',withProductExamples(base.galleryScript.replace('/shop/sticker-experience.json?v=20261210','/shop/sticker-catalog-experience.json?v='+version)));assets.set('/shop/sticker-catalog.css',base.css);
 const navHtml='<div class="compact-products-grid"><section class="compact-product-group"><div class="compact-category-columns">'+[['Shape','By shape'],['Business','By use'],['Specialty','By material']].map(([g,t])=>'<div class="compact-product-column"><h2 class="compact-category-title">'+t+'</h2>'+STICKERS.filter(d=>d.group===g).map(d=>'<a href="'+products[d.id].path+'">'+escapeHtml(d.name)+'</a>').join('')+'</div>').join('')+'</div><a class="compact-product-image" href="/stickers-and-labels/"><img src="/images/navigation-stickers-honey.jpg" alt="Oh Honey stickers on a yellow background." loading="lazy"><span>View all stickers &amp; labels <span aria-hidden="true">&#8599;</span></span></a><a class="compact-all-products" href="/products/">View all products &#8599;</a></section></div>';
 assets.set('/home-navigation.js',base.navigation+'\n(()=>{const region=location.pathname.match(/^\\/(en-us|en-gb|en-au|en-ca)\\//)?.[1],prefix=region?"/"+region:"";for(const panel of document.querySelectorAll(".compact-products-panel"))if(panel.querySelector(\'a[href$="/stickers-and-labels/paper/"]\'))panel.innerHTML='+JSON.stringify(navHtml)+'.replaceAll(\'href="/stickers-and-labels\',\'href="\'+prefix+\'/stickers-and-labels\');})();');
 function localize(html,path,region){
  const prefix=region?'/'+region:'',regions=[['','en','EN'],['en-us','en-us','US'],['en-gb','en-gb','UK'],['en-au','en-au','AU'],['en-ca','en-ca','CA']];
  if(region)html=html.replace(/href="(\/stickers-and-labels(?:\/[^"#?]*)?)([?#][^"]*)?"/g,(_,p,q)=>'href="'+prefix+p+(q||'')+'"').replaceAll('https://lacqueras.com'+path,'https://lacqueras.com'+prefix+path);
  html=html.replace(/<link rel="alternate"[^>]*hreflang="[^"]*"[^>]*>/g,'');
  html=html.replace('</head>',regions.map(([r,lang])=>'<link rel="alternate" hreflang="'+lang+'" href="https://lacqueras.com'+(r?'/'+r:'')+path+'">').join('')+'<link rel="alternate" hreflang="x-default" href="https://lacqueras.com'+path+'"></head>');
  html=html.replace(/(<div class="lang-switch"[^>]*>)[\s\S]*?(<\/div>)/,(_,start,end)=>start+regions.map(([r,lang,label])=>'<a href="'+(r?'/'+r:'')+path+'" hreflang="'+lang+'"'+(r===region?' aria-current="true"':'')+'>'+label+'</a>').join('')+'<a href="/fr/" hreflang="fr">FR</a>'+end);
  const label=regions.find(([r])=>r===region)?.[2]||'EN';html=html.replace(/(class="[^"]*compact-locale-trigger[^>]*>)(?:EN|US|UK|AU|CA)/,'$1'+label);
  return html;
 }
 function asset(request){
  if(!['GET','HEAD'].includes(request.method))return null;
  const url=new URL(request.url),region=url.pathname.match(/^\/(en-us|en-gb|en-au|en-ca)\//)?.[1]||'';let path=url.pathname.replace(/^\/(?:en-us|en-gb|en-au|en-ca)\//,'/');
  if(!path.endsWith('/')&&assets.has(path+'/'))return Response.redirect(new URL(url.pathname+'/'+url.search,url.origin).href,308);
  if(path.endsWith('/index.html')&&assets.has(path.slice(0,-10)))path=path.slice(0,-10);
  if(!assets.has(path))return null;
  const type=path.endsWith('.css')?'text/css':path.endsWith('.json')?'application/json':/\.(?:mjs|js)$/.test(path)?'text/javascript':'text/html';
  return new Response(request.method==='HEAD'?null:type==='text/html'?localize(assets.get(path),path,region):assets.get(path),{headers:{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store','X-Lacquera-Sticker-Catalog':'20261211-v1'}});
 }
 return {asset,startingPrices,paths:[...assets.keys()]};
}
