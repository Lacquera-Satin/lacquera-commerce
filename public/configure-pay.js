(()=>{
'use strict';
if(new URLSearchParams(location.search).get('quote-admin')==='1'&&window.parent!==window)return;
const form=document.querySelector('#config-form'),price=document.querySelector('#live-price'),P=window.LacqueraPricing;
if(!form||!price||!P)return;
const status=document.createElement('p');status.className='cfg-action-status';status.setAttribute('role','status');status.setAttribute('aria-live','polite');
const add=document.createElement('button');add.type='button';add.className='solid-link cfg-add';add.textContent='Add to cart';
const ask=document.createElement('button');ask.type='button';ask.className='outline-link cfg-ask';ask.textContent='Ask the studio';
price.append(add,ask,status);
const bar=document.createElement('div');bar.className='cfg-mobile-bar';
const barPrice=document.createElement('strong'),barButton=document.createElement('button'),barStatus=document.createElement('span');barStatus.className='cfg-mobile-status';barStatus.setAttribute('role','status');barButton.type='button';bar.append(barPrice,barButton,barStatus);document.body.append(bar);
new MutationObserver(()=>{barStatus.replaceChildren(...[...status.childNodes].map(n=>n.cloneNode(true)));}).observe(status,{childList:true,subtree:true,characterData:true});
function refreshBar(){const r=P.calculate(P.snapshot(form));const complete=r.complete&&r.lines.length&&r.subtotal>0;barPrice.textContent=complete?P.money(r.subtotal):'Price to confirm';barButton.textContent=complete?'Add to cart':'Ask the studio';barButton.dataset.quote=complete?'false':'true';}
form.addEventListener('change',()=>setTimeout(refreshBar,0));form.addEventListener('input',()=>setTimeout(refreshBar,0));barButton.addEventListener('click',()=>barButton.dataset.quote==='true'?askStudio():add.click());refreshBar();
function askStudio(){const group=document.querySelector('#cfg-project');group.open=true;document.querySelector('#cfg-review').open=true;group.scrollIntoView({block:'start'});group.querySelector('summary').focus({preventScroll:true});}
ask.addEventListener('click',askStudio);
add.addEventListener('click',()=>{
 const file=document.querySelector('#cfg-file');
 if(file?.files.length&&!file.dataset.uploaded){status.textContent='Finish the artwork upload or remove the file before continuing.';return;}
 const sel=P.snapshot(form),r=P.calculate(sel);
 if(!r.complete||!r.lines.length||!(r.subtotal>0)){status.textContent='This selection needs a quotation. Ask the studio for the full price.';return;}
 for(const name of ['width','height','designs','customQuantity']){const f=form.elements.namedItem(name);if(f&&!f.disabled&&!f.checkValidity()){for(let p=f.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;f.reportValidity();f.focus();return;}}
 for(const input of form.querySelectorAll('[data-design-quantity]'))if(!input.checkValidity()){input.reportValidity();input.focus();return;}
 let did='';try{did=localStorage.getItem('lqx-design-id')||'';}catch{}
 if(sel.artwork==='Designed online (free)'&&/^[a-f0-9]{24}$/.test(did))sel.designId=did;
 const link=form.elements.namedItem('artworkLink'),notes=form.elements.namedItem('notes');
 if(link.value&&!link.checkValidity()){document.querySelector('#cfg-project').open=true;link.reportValidity();link.focus();return;}
 if(link.value&&!/^https:\/\//i.test(link.value)){document.querySelector('#cfg-project').open=true;status.textContent='Artwork links must start with https://.';link.focus();return;}
 sel.artworkLink=link.value.trim();
 if(file?.dataset.uploaded && sel.artworkLink.includes('/api/studio/admin/media/'))sel.artworkName=file.files[0]?.name;sel.notes=notes.value.trim();
 try{
  const raw=localStorage.getItem('lqx-cart-v1'),items=raw?JSON.parse(raw):[];
  if(!Array.isArray(items))throw Error('Invalid cart');
  items.push({id:'card-config',sel,name:'Custom business cards',image:'/hero-embossed-green.jpg',total:r.subtotal,lines:r.lines.map(l=>l.label),pending:[],key:'cfg'+crypto.randomUUID()});
  localStorage.setItem('lqx-cart-v1',JSON.stringify(items));
  status.replaceChildren(document.createTextNode('Added to cart. '));const link=document.createElement('a');link.href='/checkout/';link.textContent='View cart ↗';status.append(link);
 }catch{status.textContent='Could not save your cart. Please check browser storage and try again.';}
});
})();
