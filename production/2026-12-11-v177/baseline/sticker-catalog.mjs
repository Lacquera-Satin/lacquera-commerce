const paper=['m0','m1','m2','m3','m4','m5'],allShapes=['square','rounded','circle','custom'];
export const STICKERS=[
 {id:'circle-stickers',slug:'circle-stickers',name:'Round Stickers',group:'Shape',materials:paper,shapes:['circle'],gallery:'paper',description:'Round paper seals for packaging, product branding and everyday messages.'},
 {id:'square-stickers',slug:'square-stickers',name:'Square Stickers',group:'Shape',materials:paper,shapes:['square','rounded'],gallery:'paper',description:'Compact square labels with crisp or softened corners.'},
 {id:'rectangle-stickers',slug:'rectangle-stickers',name:'Rectangle Labels',group:'Shape',materials:paper,shapes:['square','rounded'],gallery:'paper',description:'A little more space for your name, ingredients or product story.'},
 {id:'custom-shape-stickers',slug:'custom-shape-stickers',name:'Custom Shape Stickers',group:'Shape',materials:paper,shapes:['custom'],gallery:'paper',description:'A custom cut outline shaped around your own artwork.'},
 {id:'logo-stickers',slug:'logo-stickers',name:'Brand Logo Stickers',group:'Business',materials:paper,shapes:allShapes,gallery:'paper',description:'Turn your brand mark into a finishing touch for bags, boxes and stationery.'},
 {id:'product-labels',slug:'product-labels',name:'Product Labels',group:'Business',materials:['m0','m1','m2','m3','m4','m17','m18'],shapes:allShapes,gallery:'paper',description:'Paper and synthetic label options for your product range.'},
 {id:'packaging-stickers',slug:'packaging-stickers',name:'Packaging Seals',group:'Business',materials:paper,shapes:allShapes,gallery:'paper',description:'Close a parcel or finish a gift with your own printed seal.'},
 {id:'thank-you-stickers',slug:'thank-you-stickers',name:'Thank You Seals',group:'Business',materials:paper,shapes:['circle','square','rounded'],gallery:'paper',description:'Add a personal thank-you to outgoing orders and gifts.'},
 {id:'bottle-jar-labels',slug:'bottle-jar-labels',name:'Bottle & Jar Labels',group:'Business',materials:['m17','m18','m19'],shapes:['square','rounded','circle'],gallery:'clear-waterproof',description:'White, clear and silver synthetic labels for bottles and jars.'},
 {id:'coffee-bag-labels',slug:'coffee-bag-labels',name:'Coffee Labels',group:'Business',materials:['m0','m1','m3','m4'],shapes:['square','rounded','circle'],gallery:'paper',description:'Coated and kraft labels for coffee bags, tins and roast details.'},
 {id:'candle-labels',slug:'candle-labels',name:'Candle Labels',group:'Specialty',materials:['m6','m7','m9','m10','m11','m13','m17'],shapes:['square','rounded','circle'],gallery:'candle-wine-labels',description:'Textured papers and white synthetic labels for candle vessels and packaging.'},
 {id:'wine-labels',slug:'wine-labels',name:'Wine Labels',group:'Specialty',materials:['m6','m7','m9','m10','m11','m13'],shapes:['square','rounded'],gallery:'candle-wine-labels',description:'Distinctive paper textures for bottles, vintages and gift collections.'},
 {id:'kraft-labels',slug:'kraft-labels',name:'Kraft Labels',group:'Specialty',materials:['m3','m4'],shapes:allShapes,gallery:'paper',description:'Light and brown kraft papers with a warm, natural character.'},
 {id:'cotton-paper-stickers',slug:'cotton-paper-stickers',name:'Cotton Labels',group:'Specialty',materials:['m7'],shapes:allShapes,gallery:'fine-paper',description:'Soft off-white cotton paper for a tactile finishing detail.'},
 {id:'linen-labels',slug:'linen-labels',name:'Linen Labels',group:'Specialty',materials:['m10'],shapes:allShapes,gallery:'fine-paper',description:'Fine woven texture for elegant jars, boxes and product collections.'},
 {id:'clear-waterproof-labels',slug:'clear-waterproof-labels',name:'Clear & Waterproof Labels',group:'Specialty',materials:['m17','m18','m19'],shapes:allShapes,gallery:'clear-waterproof',description:'Choose white polypropylene, transparent film or matte silver film.'}
];
export function defaultFor(def,catalog){
 const materials=catalog.stickers.materials.filter(m=>def.materials.includes(m.id)).sort((a,b)=>catalog.stickers.bands[a.band].rate-catalog.stickers.bands[b.band].rate);
 return {material:materials[0].id,shape:def.shapes[0],size:'s1_5in',qty:50,lamination:'none',delivery:'single',designs:1,custom:{w:38.1,h:38.1}};
}
export function applyStickerCatalog(products,catalog){
 const sizes=catalog.stickers.sizes.filter(z=>!z.sheet).map(z=>z.id).concat('custom');
 const template=catalog.stickers.products.find(p=>p.name==='Paper Stickers');
 for(const preset of catalog.stickers.products)if(preset.name!=='Custom Sticker Sheets')preset.sizes.allow=[...new Set(['s1in','s1_5in',...preset.sizes.allow])];
 for(const def of STICKERS){
  const product={...products[def.id],engine:'sticker',preset:'Lacquera '+def.id,name:def.name,short:def.name,squareOnly:def.id==='square-stickers',category:'stickers-and-labels',path:'/stickers-and-labels/'+def.slug+'/'};
  products[def.id]=product;
  const allowedSizes=product.squareOnly?sizes.filter(id=>id==='custom'||catalog.stickers.sizes.some(z=>z.id===id&&z.w===z.h)):sizes;
  const preset={...structuredClone(template),name:product.preset,materials:{allow:[...def.materials],default:defaultFor(def,catalog).material},shapes:{allow:[...def.shapes],default:def.shapes[0]},sizes:{allow:allowedSizes,default:'s1_5in'},quantities:{allow:[50,100,200,500,1000,2000,3000,4000,5000],default:50}};
  catalog.stickers.products.push(preset);
 }
 const silver=catalog.stickers.materials.find(m=>m.id==='m19');if(silver)silver.name='Matte Silver Film';
}
