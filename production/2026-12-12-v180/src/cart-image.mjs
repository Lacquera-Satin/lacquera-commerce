export function cartImage(item,{products={},gallery={}}={}){
 const material=products[item.id]?.engine==='sticker'&&gallery.materials?.[item.sel?.material];if(material?.src)return material.src;
 if(item.id==='card-config')return '/hero-embossed-green.jpg';
 if(typeof item.image==='string'&&item.image.startsWith('/')&&!item.image.startsWith('//')){try{const url=new URL(item.image,'https://lacqueras.com'),path=decodeURIComponent(url.pathname);if(url.origin==='https://lacqueras.com'&&!/[\r\n\\]/.test(path)&&/^\/(?:shop\/img\/|images\/|hero-[a-z0-9-]+\.)/i.test(path)&&!/(?:^|\/)\.\.(?:\/|$)/.test(path))return url.pathname+url.search;}catch{}}
 return '/shop/img/'+item.id+'.webp';
}
