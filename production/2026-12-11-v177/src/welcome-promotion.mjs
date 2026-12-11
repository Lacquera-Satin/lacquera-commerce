const cents=value=>Math.round(Number(value)*100),money=value=>cents(value)/100;
// A cancelled order releases eligibility only when no payment was recorded.
const active="(o.paid_at IS NOT NULL OR (coalesce(o.status,'') NOT IN ('cancelled','canceled') AND NOT EXISTS(SELECT 1 FROM admin_order_state s WHERE s.order_no=o.order_no AND s.shipping_status='cancelled')))";
const history=`SELECT 1 FROM shop_orders o WHERE (o.email=? COLLATE NOCASE OR EXISTS(SELECT 1 FROM customer_order_links l WHERE l.order_no=o.order_no AND l.customer_id=?)) AND ${active}`;
export async function promotionPreview(db,actor,gross,email){
 const subtotal=money(gross);if(!Number.isFinite(subtotal)||subtotal<0)throw Error('Invalid products total.');
 const result={eligible:false,code:'WELCOME15',percent:15,grossSubtotal:subtotal,discount:0,netSubtotal:subtotal,reason:'sign_in'};
 if(!actor?.id)return result;
 const customer=await db.prepare('SELECT id,email,email_verified_at FROM customer_accounts WHERE id=?').bind(actor.id).first();
 if(!customer?.email_verified_at)return {...result,reason:'verify_email'};
 if(email&&String(email).trim().toLowerCase()!==customer.email.toLowerCase())return {...result,reason:'email_mismatch'};
 if(await db.prepare(history+' LIMIT 1').bind(customer.email,customer.id).first())return {...result,reason:'previous_order'};
 const reserved=await db.prepare(`SELECT r.order_no FROM customer_welcome_redemptions r LEFT JOIN shop_orders o ON o.order_no=r.order_no WHERE r.customer_id=? AND (o.order_no IS NULL OR ${active})`).bind(customer.id).first();
 if(reserved)return {...result,reason:'reserved'};
 const discount=Math.floor((cents(subtotal)*15+50)/100)/100;return {...result,eligible:true,discount,netSubtotal:money(subtotal-discount),reason:'eligible'};
}
export function promotionStatements(db,actor,orderNo,promo,now){
 if(!promo.eligible||!promo.discount)return {before:[],after:[]};
 // The NOT NULL owner in the discount row aborts the entire order batch if the
 // reservation lost a race or eligibility changed after the displayed preview.
 return {before:[
  db.prepare(`DELETE FROM customer_welcome_redemptions WHERE customer_id=? AND EXISTS(SELECT 1 FROM shop_orders o WHERE o.order_no=customer_welcome_redemptions.order_no AND NOT ${active})`).bind(actor.id),
  db.prepare(`INSERT INTO customer_welcome_redemptions(customer_id,order_no,reserved_at) SELECT a.id,?,? FROM customer_accounts a WHERE a.id=? AND a.email_verified_at IS NOT NULL AND NOT EXISTS(${history})`).bind(orderNo,now,actor.id,actor.email,actor.id)
 ],after:[db.prepare('INSERT INTO shop_order_discounts(order_no,customer_id,code,gross_subtotal,discount,net_subtotal,created_at) VALUES(?,(SELECT customer_id FROM customer_welcome_redemptions WHERE order_no=? AND customer_id=?),?,?,?,?,?)').bind(orderNo,orderNo,actor.id,promo.code,promo.grossSubtotal,promo.discount,promo.netSubtotal,now)]};
}
export function paymentLines(priced,promo,shipping,speed){
 const gross=priced.map(p=>cents(p.q.total)),total=gross.reduce((a,b)=>a+b,0),discount=cents(promo.discount||0),shares=gross.map((amount,index)=>({index,exact:discount*amount/(total||1)})),reductions=shares.map(s=>Math.floor(s.exact));
 let remaining=discount-reductions.reduce((a,b)=>a+b,0);
 for(const part of shares.sort((a,b)=>(b.exact-Math.floor(b.exact))-(a.exact-Math.floor(a.exact))||a.index-b.index)){if(!remaining)break;if(reductions[part.index]<gross[part.index]){reductions[part.index]++;remaining--;}}
 const lines=priced.map((p,i)=>({name:`${p.name}: ${p.q.lines?.[0]?.label||''}${discount?' (first-order saving)':''}`,amount:(gross[i]-reductions[i])/100})).filter(p=>p.amount>0);
 if(shipping)lines.push({name:`Shipping (${speed})`,amount:shipping});return lines;
}
