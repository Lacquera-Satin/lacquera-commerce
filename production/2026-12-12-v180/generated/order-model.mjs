export const STATUS_LABELS={all:'All',awaiting_payment:'Awaiting payment',artwork_needed:'Artwork needed',in_production:'In production',shipped:'Shipped',cancelled:'Cancelled',review:'Artwork review'};
export const money=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(Number(n)||0);
export function orderStatus(o){
  if(o.status==='cancelled'||o.shipping_status==='cancelled')return 'cancelled';
  if(o.stage==='shipped'||['shipped','delivered'].includes(o.shipping_status))return 'shipped';
  if(!o.paid_at)return 'awaiting_payment';
  if(['in_production','production_completed'].includes(o.production_status)||o.stage==='production')return 'in_production';
  if(!['files_complete'].includes(o.file_status))return 'artwork_needed';
  return 'review';
}
export function canDispatchOrder(o){
 if(!o.paid_at||o.status==='cancelled'||['shipped','delivered','cancelled'].includes(o.shipping_status)||o.stage==='shipped')return false;
 return o.production_status==='production_completed'&&o.file_status==='files_complete'||o.stage==='production'&&(!o.production_status||o.production_status==='in_production');
}
export function shippingAddress(context=''){
  return String(context).match(/^Ship to:\s*([^\r\n]+)$/mi)?.[1]?.trim()||'';
}
export function trackingUrl(carrier,tracking){
  if(!tracking)return null;
  const n=encodeURIComponent(tracking),c=String(carrier||'').trim().toLowerCase();
  if(c==='4px')return 'https://track.4px.com/#/result/0/'+n;
  if(c.includes('dhl'))return 'https://www.dhl.com/global-en/home/tracking.html?tracking-id='+n;
  if(c==='ups')return 'https://www.ups.com/track?tracknum='+n;
  if(c.includes('fedex'))return 'https://www.fedex.com/fedextrack/?trknbr='+n;
  if(c==='usps')return 'https://tools.usps.com/go/TrackConfirmAction?tLabels='+n;
  if(c==='royal mail')return 'https://www.royalmail.com/track-your-item#/tracking-results/'+n;
  return null;
}
export function safePaymentUrl(value){
  let u;try{u=new URL(value);}catch{return null;}
  if(u.protocol!=='https:'||u.username||u.password||u.port)return null;
  if(['www.paypal.com','paypal.com','paypal.me','www.paypal.me','checkout.stripe.com','buy.stripe.com'].includes(u.hostname))return u.href;
  if(u.hostname==='lacqueras.com'&&u.pathname==='/checkout/'&&/^#(?:product-quote|pvc-quote)=[a-f0-9]{64}$/.test(u.hash))return u.href;
  return null;
}
export function parseItems(value){try{const v=typeof value==='string'?JSON.parse(value):value;return Array.isArray(v)?v.filter(i=>i&&typeof i==='object'&&!Array.isArray(i)):[];}catch{return [];}}
export function basicSpecifications(item){
  const s=item.sel||{},labels={qty:'Quantity',material:'Material',paper:'Paper',variant:'Stock',size:'Size',custom:'Custom size',shape:'Shape',corners:'Corners',lamination:'Lamination',surface:'Surface',ink:'Printing',finishes:'Finishes',designs:'Designs',designQuantities:'Quantities per design',delivery:'Delivery'};
  const text=v=>Array.isArray(v)?v.map(text).join(', '):v&&typeof v==='object'?Object.entries(v).map(([k,x])=>k+': '+text(x)).join(', '):String(v);
  return Object.entries(labels).filter(([k])=>s[k]!==undefined&&s[k]!==''&&s[k]!==null).map(([k,label])=>({label,value:text(s[k])}));
}
export function publicOrder(row,describe){
  const items=parseItems(row.items).map(i=>{
    let d;try{d=describe?.(i);}catch{}
    return {id:i.id,name:d?.name||i.name||String(i.id||'Custom print order'),specifications:d?.specifications||basicSpecifications(i),total:Number(i.total)||0};
  });
  const o={order_no:row.order_no,created_at:row.created_at,updated_at:row.updated_at,total:row.total,subtotal:row.subtotal,discount:Number(row.discount)||0,discount_code:row.discount_code||null,shipping:row.shipping,paid_at:row.paid_at,status:row.status,stage:row.stage,file_status:row.file_status,production_status:row.production_status,shipping_status:row.shipping_status,carrier:row.carrier||'',tracking:row.tracking||'',address:shippingAddress(row.context),items};
  o.customer_status=orderStatus(o);o.tracking_url=trackingUrl(o.carrier,o.tracking);
  o.payment_url=!o.paid_at&&o.customer_status!=='cancelled'?safePaymentUrl(row.payment_url):null;
  return o;
}
