const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const reply=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store, private'}});
export const defaultCategories=[
 {id:'business-cards',name:'Business Cards',description:'Cotton, specialty paper, PVC and metal cards, made for a lasting introduction.',href:'/business-cards/',image:'/images/home-cotton-cardstock.jpg'},
 {id:'stickers',name:'Stickers & Labels',description:'Custom shapes, packaging labels and expressive paper textures.',href:'/stickers-and-labels/',image:'/shop/img/stickers/scenes/thank-you-parcel.webp'},
 {id:'cards',name:'Cards & Postcards',description:'Thoughtful invitations, thank-you notes and printed keepsakes.',href:'/cards-and-postcards/',image:'/shop/img/postcards.webp'},
 {id:'flyers',name:'Flyers & Brochures',description:'From a single page to a carefully folded story.',href:'/flyers-and-brochures/',image:'/shop/img/flyers.webp'},
 {id:'sleeves',name:'Sleeves & Envelopes',description:'Printed wraps, card sleeves and finishing touches for your stationery.',href:'/sleeves-envelopes-invitations/',image:'/shop/img/card-sleeves.png'}
];
export async function seedCategories(db){await db.batch(defaultCategories.map((c,i)=>db.prepare('INSERT OR IGNORE INTO storefront_categories(id,name,description,href,image,visible,sort_order,updated_at) VALUES(?,?,?,?,?,1,?,?)').bind(c.id,c.name,c.description,c.href,c.image,(i+1)*10,Date.now())));}
function path(value,image=false){if(typeof value!=='string'||value.length>250||!/^\/(?!\/)[a-zA-Z0-9_./%?=&-]+$/.test(value)||/[\\\r\n]/.test(value)||/%(?:2f|5c|00)/i.test(value)||/(?:^|\/)\.\.(?:\/|$)/.test(value)||/^\/(?:api|admin|account)(?:\/|$|\?)/.test(value))throw Error('Use a public page or image on this website.');if(image&&!/\.(?:png|webp|jpe?g|svg)(?:\?|$)/i.test(value))throw Error('Choose an image file.');return value;}
export async function categoriesAction(request,db,{canWrite=false}={}){
 if(!canWrite)return reply({error:'Administrator write access required.'},403);
 if(request.method!=='GET'&&request.headers.get('Origin')!==new URL(request.url).origin)return reply({error:'Please use the Lacquera dashboard.'},403);
 try{
  if(request.method==='GET')return reply({categories:(await db.prepare('SELECT * FROM storefront_categories ORDER BY sort_order,id').all()).results});
  if(!['POST','DELETE'].includes(request.method))return reply({error:'Method not allowed.'},405);
  let c;try{const text=await request.text();if(text.length>4000)throw Error();c=JSON.parse(text);}catch{return reply({error:'Please check the category details.'},400);}
  if(!/^[a-z0-9-]{1,60}$/.test(c?.id||''))return reply({error:'Use a short category ID with letters, numbers and hyphens.'},400);
  if(request.method==='DELETE'||c.action==='delete'){await db.prepare('DELETE FROM storefront_categories WHERE id=?').bind(c.id).run();return reply({ok:true});}
  let href,image;try{href=path(c.href);image=path(c.image,true);}catch(error){return reply({error:error.message},400);}
  if(typeof c.name!=='string'||!c.name.trim()||c.name.length>80||typeof c.description!=='string'||c.description.length>350||!Number.isInteger(c.sort_order)||Math.abs(c.sort_order)>10000||typeof c.visible!=='boolean')return reply({error:'Please check the category name, description and sort order.'},400);
  await db.prepare('INSERT INTO storefront_categories(id,name,description,href,image,visible,sort_order,updated_at) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,description=excluded.description,href=excluded.href,image=excluded.image,visible=excluded.visible,sort_order=excluded.sort_order,updated_at=excluded.updated_at').bind(c.id,c.name.trim(),c.description,href,image,c.visible?1:0,c.sort_order,Date.now()).run();return reply({ok:true});
 }catch{return reply({error:'Categories are temporarily unavailable.'},503);}
}
export async function renderCategories(db){const rows=(await db.prepare('SELECT id,name,description,href,image FROM storefront_categories WHERE visible=1 ORDER BY sort_order,id LIMIT 40').all()).results;return `<section class="lc-products" aria-labelledby="lc-products-title"><p class="lc-eyebrow">PRINT WITH INTENTION</p><h1 id="lc-products-title">Find your next print project</h1><p>Explore materials, choose your finish and make it yours.</p><div class="lc-category-grid">${rows.map(c=>`<a data-category="${escape(c.id)}" href="${escape(c.href)}"><img src="${escape(c.image)}" alt="${escape(c.name)}" loading="lazy" width="640" height="480"><div><h2>${escape(c.name)}</h2><p>${escape(c.description)}</p><span>Explore products &rarr;</span></div></a>`).join('')}</div></section>`;}
