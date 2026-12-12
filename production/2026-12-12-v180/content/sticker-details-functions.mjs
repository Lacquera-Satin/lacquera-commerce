const COVERS={
 'circle-stickers':'/shop/img/stickers/materials/coated-157.webp',
 'square-stickers':'/shop/img/stickers/products/square-stickers.webp',
 'rectangle-stickers':'/shop/img/stickers/materials/light-kraft.webp',
 'custom-shape-stickers':'/shop/img/stickers/products/custom-shape-stickers.webp',
 'logo-stickers':'/images/navigation-stickers-honey.jpg',
 'product-labels':'/shop/img/stickers/materials/white-pp.webp',
 'packaging-stickers':'/shop/img/stickers/scenes/thank-you-parcel.webp',
 'thank-you-stickers':'/shop/img/stickers/materials/coated-128.webp',
 'bottle-jar-labels':'/shop/img/stickers/scenes/skincare-bottle.webp',
 'coffee-bag-labels':'/shop/img/stickers/scenes/coffee-packaging.webp',
 'candle-labels':'/shop/img/stickers/scenes/candle-jar.webp',
 'wine-labels':'/shop/img/stickers/scenes/wine-bottle.webp',
 'kraft-labels':'/shop/img/stickers/materials/brown-kraft.webp',
 'cotton-paper-stickers':'/shop/img/stickers/materials/cotton-off-white.webp',
 'linen-labels':'/shop/img/stickers/materials/linen-white.webp',
 'clear-waterproof-labels':'/shop/img/stickers/materials/clear-film.webp'
};
export function stickerCover(def){return COVERS[def.id]||('/shop/img/'+({'paper-stickers':'paper-stickers','fine-paper-stickers':'fine-paper-stickers','clear-waterproof-stickers':'clear-waterproof-stickers','candle-wine-labels':'candle-wine-labels'}[def.id]||'paper-stickers')+'.jpg');}
export function withProductExamples(source){
 const replace=(a,b)=>{if(source.split(a).length!==2)throw Error('Gallery source anchor missing: '+a);source=source.replace(a,b);};
 replace('  let thumbnails;','  let thumbnails;\n  let activeMaterial;');
 replace("      const items = sample ? [{ ...sample, title: 'Material sample' }, ...scenes] : scenes;", "      const originalItems = sample ? [{ ...sample, title: 'Material sample' }, ...scenes] : scenes;\n      const example = profile.example;\n      const items = example ? [example, ...originalItems] : originalItems;\n      const previousSource = selected?.src;\n      const switchedMaterial = activeMaterial !== undefined && activeMaterial !== id;\n      activeMaterial = id;");
 replace('Printed material sample. Application photographs show design ideas; your order is printed with your own artwork.', "Printed material sample; its shape may differ from your selected shape. Application photographs show design ideas; your order is printed with your own artwork.");
 replace('      if (items.length) show(items[0], 0);', "      if (items.length) {\n        const previousIndex = items.findIndex(item => item.src === previousSource);\n        const index = switchedMaterial && sample ? (example ? 1 : 0) : Math.max(0, previousIndex);\n        show(items[index], index);\n      }");
 return source;
}
export function createStickerDetails({catalog,products,options,quote,startingPrices,collections,STICKERS,escapeHtml:e}){
 const money=n=>'$'+Number(n).toFixed(2),safe=q=>q.ok&&!q.quoted?.length;
 function quoted(id,selection){const q=quote(catalog,id,selection);return safe(q)?q:null;}
 function priceSection(def){
  const start=startingPrices[def.id],opt=options(catalog,def.id,start.selection),sizes=opt.sizes.filter(z=>z.id!=='custom'),quantities=opt.quantities;
  const cells=quantities.map(qty=>'<tr><th scope="row">'+qty.toLocaleString('en-US')+'</th>'+sizes.map(size=>{const q=quoted(def.id,{...start.selection,qty,size:size.id});return '<td class="n" data-size="'+e(size.id)+'" data-quantity="'+qty+'">'+(q?money(q.total):'Choose options')+'</td>';}).join('')+'</tr>').join('');
  const bandRows=opt.materials.map(m=>{const q=quoted(def.id,{...start.selection,material:m.id});return q?'<tr><th scope="row">'+e(m.name)+'</th><td class="n">'+money(q.total)+'</td></tr>':'';}).join('');
  return '<div class="lqx-wrap"><h2>'+e(def.name)+' prices</h2><p class="lqx-answer">From <strong>'+money(start.total)+' USD</strong> for '+start.quantity+' labels, 1.5 × 1.5 in, '+e(start.material)+'. Tax and shipping are extra.</p><p>Full-colour printing, one design. A physical 1 × 1 in label uses the 1.5 × 1.5 in minimum billable area. Choose your exact options above for the final quote.</p><h3>'+e(start.material)+' — whole-order prices in USD</h3><div class="lqx-scroll"><table class="lqx-table"><thead><tr><th scope="col">Quantity</th>'+sizes.map(z=>'<th scope="col" class="n">'+e(z.label)+'</th>').join('')+'</tr></thead><tbody>'+cells+'</tbody></table></div><h3>Starting prices by compatible material</h3><p>'+start.quantity+' labels, 1.5 × 1.5 in, one design.</p><div class="lqx-scroll"><table class="lqx-table"><thead><tr><th scope="col">Material</th><th scope="col" class="n">Whole order (USD)</th></tr></thead><tbody>'+bandRows+'</tbody></table></div></div>';
 }
 function productInfo(def){
  const family=def.profile||def.gallery||'paper',start=startingPrices[def.id],opt=options(catalog,def.id,start.selection);
  const faq='<p>Orders start at '+money(start.total)+' USD for '+start.quantity+' labels at 1.5 × 1.5 in in '+e(start.material)+'. The tables above use the same current pricing engine as the configurator. Tax and shipping are extra.</p>';
  const available='<p class="lqx-note"><strong>Available for '+e(def.name)+':</strong> '+opt.materials.map(m=>e(m.name)).join(', ')+'. Shapes: '+opt.shapes.map(e).join(', ')+'. The wider collection guide below is retained for comparison; choose from the compatible options in this product’s configurator.</p>';
  let html=ORIGINALS[family];if(!html)throw Error('Missing original sticker information '+family);
  html=html.replace('__LIVE_PRICE_SECTION__',priceSection(def)).replace('__LIVE_PRICE_FAQ__',faq).replace('__AVAILABLE_MATERIALS__',available).replace('__PRODUCT_NAME__',e(def.name));
  return '<div class="lc-restored-information" data-original-sticker-content="'+e(family)+'">'+html+'</div>';
 }
 function relatedCards(title='Keep exploring'){return '<section class="lc-sticker-collections lc-related-collections"><h2>'+e(title)+'</h2><p>Compare materials and the lowest whole-order starting price for each collection.</p><div class="lc-sticker-grid">'+collections.map(([slug,name,id])=>{const p=startingPrices[id];return '<a class="lc-sticker-card" data-related-collection="'+e(id)+'" href="/stickers-and-labels/'+slug+'/"><div class="lc-sticker-picture"><img loading="lazy" src="'+stickerCover({id})+'" alt="'+e(name)+' printed samples"></div><div class="lc-sticker-copy"><h3>'+e(name)+'</h3><p class="lc-sticker-price">From <strong>'+money(p.total)+' USD</strong><span>for '+p.quantity+' labels · 1.5 × 1.5 in</span></p><p>'+e(p.material)+' · tax and shipping extra</p><span class="lc-sticker-link">Choose your options ↗</span></div></a>';}).join('')+'</div><p><a class="lc-all-link" href="/stickers-and-labels/">See all 16 sticker options ↗</a></p></section>';}
 function categoryInfo(){return '<section class="lqx-section"><div class="lqx-wrap"><h2>Compare stickers &amp; labels</h2><div class="lqx-scroll"><table class="lqx-table"><thead><tr><th>Product</th><th>Best for</th><th>Whole-order starting price (USD)</th><th>Minimum quantity</th><th>Production</th></tr></thead><tbody>'+STICKERS.map(def=>{const p=startingPrices[def.id];return '<tr><th scope="row"><a href="'+products[def.id].path+'">'+e(def.name)+'</a></th><td>'+e(def.description)+'</td><td>'+money(p.total)+'</td><td>'+p.quantity+'</td><td>3–4 business days after proof approval</td></tr>';}).join('')+'</tbody></table></div><p>Minimum quantity, cheapest compatible material, 1.5 × 1.5 in. Tax and shipping are extra.</p></div></section><section class="lqx-section"><div class="lqx-wrap"><h2>Questions</h2><div class="lqx-faq">'+ORIGINALS.categoryFaq+'</div></div></section>';}
 return {productInfo,relatedCards,categoryInfo};
}
