const reply=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store, private','Vary':'Cookie'}});
function stable(value){if(Array.isArray(value))return value.map(stable);if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().map(k=>[k,stable(value[k])]));return value;}
const same=(a,b)=>JSON.stringify(stable(a))===JSON.stringify(stable(b));
const invalid=message=>Object.assign(Error(message),{status:400});
const selection=item=>[item.id,item.sel,item.productQuoteToken||null,item.pvcQuoteToken||null];
export function mergeCart(base,remote,local){const b=new Map(base.map(i=>[i.key,i])),r=new Map(remote.map(i=>[i.key,i])),l=new Map(local.map(i=>[i.key,i]));for(const key of b.keys())if(!l.has(key))r.delete(key);for(const [key,value]of l)if(!b.has(key)||!same(selection(b.get(key)),selection(value)))r.set(key,value);return [...r.values()];}
async function validateItems(items,deps,price=true){
 if(!Array.isArray(items)||items.length>20)throw invalid('Please keep your cart to 20 items or fewer.');const keys=new Set(),result=[];
 for(const item of items){if(!item||typeof item.id!=='string'||item.id.length>160||typeof item.key!=='string'||!/^[a-zA-Z0-9._:-]{1,80}$/.test(item.key)||keys.has(item.key)||!item.sel||typeof item.sel!=='object'||Array.isArray(item.sel)||JSON.stringify(item.sel).length>5000||['productQuoteToken','pvcQuoteToken'].some(k=>item[k]!==undefined&&!/^[a-f0-9]{64}$/.test(item[k])))throw invalid('Please check your cart items.');keys.add(item.key);if(!price){result.push(item);continue;}let valid;try{valid=await deps.validate({id:item.id,sel:item.sel,image:item.image,...(item.productQuoteToken?{productQuoteToken:item.productQuoteToken}:{}),...(item.pvcQuoteToken?{pvcQuoteToken:item.pvcQuoteToken}:{})});}catch{throw invalid('One of your cart selections is no longer available. Please review it.');}result.push({key:item.key,id:valid.id,sel:valid.sel,name:valid.name,image:valid.image,...(item.productQuoteToken?{productQuoteToken:item.productQuoteToken}:{}),...(item.pvcQuoteToken?{pvcQuoteToken:item.pvcQuoteToken}:{})});}
 return result;
}
export async function cartAction(request,env,actor,input,deps){
 if(!actor?.id)return reply({error:'Please sign in.'},401);
 try{
  const db=env.DB;
  if(request.method==='GET'){const row=await db.prepare('SELECT items,revision FROM customer_cart_state WHERE customer_id=?').bind(actor.id).first();return reply({customerId:actor.id,items:row?JSON.parse(row.items):[],revision:row?.revision||0});}
  if(request.method!=='POST')return reply({error:'Method not allowed.'},405);
  if(request.headers.get('Origin')!==new URL(request.url).origin)return reply({error:'Please use the Lacquera website.'},403);
  if(input?.customerId!==actor.id)return reply({error:'Your account changed. Refresh this page before syncing your cart.'},409);
  const local=await validateItems(input?.items,deps),base=await validateItems(input?.base||[],deps,false);await db.prepare("INSERT OR IGNORE INTO customer_cart_state(customer_id,items,revision,updated_at) VALUES(?,'[]',0,?)").bind(actor.id,Date.now()).run();
  for(let attempt=0;attempt<4;attempt++){
   const current=await db.prepare('SELECT items,revision FROM customer_cart_state WHERE customer_id=?').bind(actor.id).first(),remote=JSON.parse(current.items),merged=await validateItems(mergeCart(base,remote,local),deps);if(same(merged,remote))return reply({customerId:actor.id,items:remote,revision:current.revision});const result=await db.prepare('UPDATE customer_cart_state SET items=?,revision=revision+1,updated_at=? WHERE customer_id=? AND revision=?').bind(JSON.stringify(merged),Date.now(),actor.id,current.revision).run();if(result.meta.changes===1)return reply({customerId:actor.id,items:merged,revision:current.revision+1});
  }
  return reply({error:'Your cart changed on another device. Please try again.'},409);
 }catch(error){return reply({error:error.status===400?error.message:'Your cart could not be saved. Please try again.'},error.status===400?400:503);}
}
