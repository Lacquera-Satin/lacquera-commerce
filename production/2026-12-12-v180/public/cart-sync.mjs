const CART='lqx-cart-v1',OWNER='lacquera:cart-owner',PREFIX='lacquera:cart-base:';
let active=null,dirty=false,epoch=0,scheduled;
function read(key){try{const value=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(value)?value:[];}catch{return [];}}
function stable(value){if(Array.isArray(value))return value.map(stable);if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().map(k=>[k,stable(value[k])]));return value;}
const same=(a,b)=>JSON.stringify(stable(a))===JSON.stringify(stable(b)),selection=i=>[i.id,i.sel,i.productQuoteToken||null,i.pvcQuoteToken||null];
function merge(base,remote,local){const b=new Map(base.map(i=>[i.key,i])),r=new Map(remote.map(i=>[i.key,i])),l=new Map(local.map(i=>[i.key,i]));for(const key of b.keys())if(!l.has(key))r.delete(key);for(const [key,value]of l)if(!b.has(key)||!same(selection(b.get(key)),selection(value)))r.set(key,value);return [...r.values()];}
const signal=()=>window.dispatchEvent(new CustomEvent('lacquera:cart-synced'));
async function api(path,body){const response=await fetch('/api/customer/'+path,{method:body?'POST':'GET',credentials:'same-origin',headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined});const data=await response.json();if(!response.ok)throw Error(data.error||'Your cart could not be synced.');return data;}
export function syncAccountCart(expectedCustomerId){
 if(expectedCustomerId){epoch++;active=null;clearTimeout(scheduled);}
 dirty=true;if(active)return active;const generation=epoch;let job;
 job=(async()=>{try{
  const session=await api('session');if(generation!==epoch)return;
  const owner=localStorage.getItem(OWNER);
  if(!session.signedIn||!session.id){if(owner){localStorage.removeItem(CART);localStorage.removeItem(OWNER);signal();}dirty=false;return;}
  if(expectedCustomerId&&session.id!==expectedCustomerId)throw Error('Your account changed. Refresh before syncing your cart.');
  const baseKey=PREFIX+session.id;
  if(owner!==session.id){if(owner)localStorage.removeItem(CART);localStorage.setItem(baseKey,'[]');localStorage.setItem(OWNER,session.id);}
  for(let attempt=0;attempt<5&&dirty&&generation===epoch;attempt++){
   dirty=false;const snapshot=read(CART),base=read(baseKey),saved=await api('cart',{customerId:session.id,base,items:snapshot});
   if(generation!==epoch||localStorage.getItem(OWNER)!==session.id)return;
   const current=await api('session');if(generation!==epoch||localStorage.getItem(OWNER)!==session.id)return;
   if(!current.signedIn||current.id!==session.id){localStorage.removeItem(CART);localStorage.removeItem(OWNER);dirty=false;signal();return;}
   if(saved.customerId!==session.id)throw Error('Your account changed. Refresh before syncing your cart.');
   const latest=read(CART),changed=!same(snapshot,latest),items=changed?merge(snapshot,saved.items,latest):saved.items;
   localStorage.setItem(baseKey,JSON.stringify(saved.items));localStorage.setItem(CART,JSON.stringify(items));dirty=dirty||changed;signal();
  }
  if(dirty&&generation===epoch)requestCartSync();
 }catch(error){if(generation===epoch)window.dispatchEvent(new CustomEvent('lacquera:cart-sync-error',{detail:{message:error.message}}));}
 finally{if(active===job)active=null;}})();active=job;return job;
}
export function requestCartSync(){clearTimeout(scheduled);scheduled=setTimeout(()=>syncAccountCart(),350);}
export function clearAccountCart(){epoch++;active=null;dirty=false;clearTimeout(scheduled);localStorage.removeItem(CART);localStorage.removeItem(OWNER);for(let i=localStorage.length-1;i>=0;i--){const key=localStorage.key(i);if(key?.startsWith(PREFIX))localStorage.removeItem(key);}signal();}
window.addEventListener('storage',event=>{if(event.key===null||event.key===OWNER||event.key===CART&&event.newValue===null){epoch++;active=null;dirty=false;clearTimeout(scheduled);}else if(event.key===CART)requestCartSync();});
