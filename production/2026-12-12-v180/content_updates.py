from pathlib import Path

def apply_content(out,replace):
 p=out/'sticker-storefront.mjs';s=p.read_text(encoding='utf-8')
 s="import {createStickerDetails,stickerCover,withProductExamples} from './sticker-details.mjs';\n"+s
 s=replace(s,"title:def.name,intro:def.description};", "title:def.name,intro:def.description,example:{src:stickerCover(def),title:'Product example',alt:def.name+' printed sticker example',caption:def.name+' — product example. Choose your material, size and artwork in the configurator.'}};")
 s=replace(s,"base.galleryScript.replace('/shop/sticker-experience.json?v=20261210','/shop/sticker-catalog-experience.json?v='+version)","withProductExamples(base.galleryScript.replace('/shop/sticker-experience.json?v=20261210','/shop/sticker-catalog-experience.json?v='+version))")
 s=replace(s,' const imageFor=def=>gallery.materials[startingPrices[def.id].selection.material].src;',' const imageFor=def=>stickerCover(def);')
 s=replace(s,' const collectionLinks='," const details=createStickerDetails({catalog,products,options,quote,startingPrices,collections,STICKERS,escapeHtml});\n const collectionLinks=")
 s=replace(s,"  const canonical='https://lacqueras.com'+path;",'''  head+='<link rel="stylesheet" href="/product-scroll.css?v=2"><link rel="stylesheet" href="/product-details.css?v=2">';
  const canonical='https://lacqueras.com'+path;''')
 s=replace(s,' const category='," const originalTrust='<ul class=\"lqx-trust\"><li>Instant prices, no quote forms</li><li>Free digital proof</li><li>No account needed</li></ul>';\n const category=")
 s=replace(s,"category,{'@context':'https://schema.org','@type':'CollectionPage'","category.replace('<nav class=\"lc-sticker-filters\"',originalTrust+'<nav class=\"lc-sticker-filters\"').replace('<section class=\"lc-sticker-collections\"><h2>Explore by material</h2>'+collectionLinks+'</section>',details.relatedCards('Explore by material'))+details.categoryInfo(),{'@context':'https://schema.org','@type':'CollectionPage'")
 s=replace(s,"  return frame(def.name,def.description,p.path,main,",'''  const informationStart=main.indexOf('<section class="lc-sticker-collections"><h2>Keep exploring');
  if(informationStart<0)throw Error('Sticker related section is missing');
  const restoredMain=main.slice(0,informationStart)+details.productInfo(def)+details.relatedCards()+'</div>';
  return frame(def.name,def.description,p.path,restoredMain,''')
 old='<a class="compact-product-all" href="/stickers-and-labels/">All stickers &amp; labels '
 a=s.index(old);b=s.index('</a>',a)+4
 feature='<a class="compact-product-image" href="/stickers-and-labels/"><img src="/images/navigation-stickers-honey.jpg" alt="Oh Honey stickers on a yellow background." loading="lazy"><span>View all stickers &amp; labels <span aria-hidden="true">&#8599;</span></span></a><a class="compact-all-products" href="/products/">View all products &#8599;</a>'
 s=s[:a]+feature+s[b:]
 p.write_text(s,encoding='utf-8',newline='\n')

 entry=out/'sticker-entry.mjs'
 text=entry.read_text(encoding='utf-8')
 import json
 anchor='export default stickerHandler(original,'
 start=text.index(anchor)+len(anchor);end=text.index(');',start)
 paths=json.loads(text[start:end]);assert len(paths)==62
 paths += ['/shop/img/stickers/products/square-stickers.webp','/shop/img/stickers/products/custom-shape-stickers.webp']
 entry.write_text(text[:start]+json.dumps(paths)+text[end:],encoding='utf-8',newline='\n')
