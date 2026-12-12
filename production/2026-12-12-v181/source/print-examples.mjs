import { photos, paths, indexes, paperSleeves, imgPath } from './pictures.mjs';

export const exampleAssets=Object.keys(photos).flatMap(id=>[imgPath(id),imgPath(id,true)]);
const locales=/^\/en-(?:au|ca|gb|us|nz)(?=\/)/;
const canonical=path=>path.replace(locales,'');
const sleeveCategory='/sleeves-envelopes-invitations/';
const laminated='/business-cards/laminated-paper/';
const selected=path=>Object.hasOwn(paths,path)||indexes.includes(path)||path===paperSleeves||path===laminated||/^\/sleeves-envelopes-invitations\/[\w-]+\/$/.test(path);
const clean=text=>text.replace(/(priced at proof) *\/ *校样时报{1,2}价/gi,'$1');
function englishShopLabels(script){
  // Quotes may return a bilingual line label. Only change the text rendered by the storefront.
  return clean(script).replace(/esc\((l\.label|q\.lines\?\.\[0\]\?\.label \|\| '')\)/g,
    (_,value)=>"esc(String(("+value+") ?? '').replace(/(priced at proof) *\\/ *校样时报{1,2}价/gi,'$1'))");
}
const esc=v=>v.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const alt=id=>'Illustration of '+photos[id][1][0].toLowerCase()+photos[id][1].slice(1);
function figure(id,caption,eager=false){
  const [w,h]=id.startsWith('T')?[1200,800]:[1200,900];
  return '<figure data-print-example="'+id+'" style="margin:0;max-width:100%"><img src="'+imgPath(id)+'" alt="'+esc(alt(id))+'" width="'+w+'" height="'+h+'" style="display:block;width:100%;height:auto;border-radius:3px" '+(eager?'fetchpriority="high"':'loading="lazy"')+' decoding="async"><figcaption style="font-size:13px;line-height:1.55;margin:10px 0 0;color:#4a5364">'+esc(caption)+'</figcaption></figure>';
}
function gallery(html,ids){
  // Keep the original image, including any later product-specific samples.
  return html.replace(/(<div class="lqx-gallery">)(<img src="(\/shop\/img\/[\w./-]+)" alt="([^"]*)"[^>]*>)(?=<\/div>|<!-- laminated-gallery:start -->)/,(all,start,img,src,origAlt)=>{
    const original={src,thumb:src,title:origAlt};
    const variants=ids.map(id=>({src:imgPath(id),thumb:imgPath(id,true),title:esc(alt(id))}));
    const firstNew=ids[0].startsWith('F');
    const views=firstNew?[...variants,original]:[original,...variants];
    const hero=firstNew?'<img src="'+views[0].src+'" alt="'+views[0].title+'" width="1200" height="900" fetchpriority="high">':img;
    const buttons=views.map((v,i)=>'<button type="button" aria-label="Show view '+(i+1)+' of '+views.length+' — '+v.title+'" data-src="'+v.src+'" data-alt="'+v.title+'" aria-pressed="'+(i===0)+'"><img src="'+v.thumb+'" alt="" loading="lazy" width="84" height="63" style="display:block;height:auto"></button>').join('');
    return start+hero+'<div data-print-example="'+ids.join(' ')+'" class="lqx-thumbs" role="group" aria-label="Product views">'+buttons+'</div><p class="lqx-note" style="margin-top:8px">Includes design mockups. Colours and finishes may vary on the final stock.</p>';
  });
}
function tiles(html){
  return html.replace(/(<a class="lqx-tile" href="([^"]+)">)<img [^>]*>/g,(all,link,target)=>{
    const id=paths[canonical(target)]?.[0];
    if(!id||id[0]!=='F')return all;
    return link+'<img src="'+imgPath(id,true)+'" alt="'+esc(alt(id))+'" loading="lazy" width="576" height="432" data-print-tile="'+id+'">';
  });
}
export function render(path,html){
  if(path.startsWith(sleeveCategory))html=clean(html);
  const ids=paths[path],id=ids?.[0];
  if(path===paperSleeves){
    // Retain the existing dynamic gallery in the introduction.
    return html.replace('<section class="material-notes wrap">','<section class="wrap" style="max-width:850px;margin:32px auto">'+figure('E01a','Sleeve mockup with a thumb notch. We size the pocket to fit your card.')+'</section><section class="material-notes wrap">');
  }
  if(path===laminated)return gallery(html,['M04']);
  if(id?.startsWith('T')){
    return html.replace(/<div class="sc-finish-placeholder">[^]*?<\/div>/,figure(id,'Finish illustration. Please ask for a sample to check the result on your chosen stock.',true))
      .replace('Sample photographs for this process will be added. Ask the studio to confirm a suitable reference for your project.','Ask the studio to confirm a suitable reference for your project.');
  }
  if(id?.startsWith('M')){
    const caption='Surface illustration. '+photos[id][1]+' Please confirm the finish with a physical sample.';
    const preview='<div style="max-width:720px;margin:24px auto 32px">'+figure(id,caption)+'</div>';
    return html.replace(/(<section id="specifications"[^>]*><div class="sc-wrap"><div class="sc-heading">[^]*?<\/div>)/,'$1'+preview)
      .replace(/(<a class="sc-card" href="([^"]+)"><div class="sc-card-photo">)<div class="sc-finish-placeholder">[^]*?<\/div>/g,(all,tag,href)=>{
        const f=paths[canonical(href)]?.[0];
        if(!f?.startsWith('T'))return all;
        return tag+'<img src="'+imgPath(f,true)+'" alt="'+esc(alt(f))+'" width="576" height="384" loading="lazy" data-print-tile="'+f+'">';
      });
  }
  if(id)html=gallery(html,ids);
  return tiles(html);
}

export function withPrintExamples(original){
  return {...original,async fetch(request,env,ctx){
    const url=new URL(request.url),path=canonical(url.pathname),script=path==='/shop/shop.js';
    if(url.origin!=='https://lacqueras.com'||!['HEAD','GET'].includes(request.method)||(!script&&!selected(path)))
      return original.fetch.call(original,request,env,ctx);
    let forwarded=request;
    if(request.headers.has('if-none-match')||request.headers.has('if-modified-since')){
      const headers=new Headers(request.headers);
      headers.delete('if-none-match');headers.delete('if-modified-since');
      forwarded=new Request(request,{headers});
    }
    const res=await original.fetch.call(original,forwarded,env,ctx);
    if(res.status!==200||!(script?/javascript/:/text\/html/i).test(res.headers.get('content-type')||''))return res;
    const headers=new Headers(res.headers);
    for(const key of ['etag','last-modified','content-length','content-encoding','content-md5','digest'])headers.delete(key);
    if(request.method==='HEAD')return new Response(null,{status:200,headers});
    const body=await res.text();
    const transformed=script?englishShopLabels(body):render(path,body);
    return new Response(transformed,{status:res.status,headers});
  }};
}

