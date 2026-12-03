(() => {
'use strict';
const data=window.LacqueraPrices,cat=window.LacqueraCatalog;
const money=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(n);
const round=n=>Math.round((n+Number.EPSILON)*100)/100;
function calculate(s){
 const v=data?.variants[s.paper],qty=Number(s.quantity),designs=Number(s.designs||1),lines=[],pending=[];
 const cotton=v?.family==='cotton',cottonPrices=globalThis.LacqueraCottonPricing;
 const add=(label,amount)=>lines.push({label,amount:cotton?amount*designs:round(amount*designs)}),wait=t=>{if(!pending.includes(t))pending.push(t);};
 if(s.request==='samples')return {lines:[],pending:['The standard sample kit is free. Shipping is confirmed for your destination; exact sample contents depend on availability.'],subtotal:0,complete:false};
 if(!v||!Number.isInteger(qty)||qty<1||!Number.isInteger(designs)||designs<1)return {lines:[],pending:['Choose a valid quantity and number of designs.'],subtotal:0,complete:false};
 const format=v.family==='pvc'?'creditCard85_5x54':s.size;
 const base=cotton?cottonPrices?.base(s.paper,qty):v.tables[format]?.[qty];
 if(cotton&&(!v.quantities.includes(qty)||!['standard','square'].includes(s.size)||base==null))wait('This size or quantity needs a custom quotation.');
 else if(cotton)add(`${qty.toLocaleString('en-US')} cards × ${designs} design${designs===1?'':'s'} · cotton stock`,base*qty*cottonPrices.markup);
 else if(!v.confirmed)wait(v.family==='metal'?'Metal surface, printing and production specification: price pending confirmation.':'NFC stock and chip specification: price pending confirmation.');
 else if(base===undefined)wait('This size or quantity needs a custom quotation.');
 else add(`${qty.toLocaleString('en-US')} cards × ${designs} design${designs===1?'':'s'} · stock & full-colour print`,base);
 if(qty<v.minimum)wait(`This stock starts at ${v.minimum} cards per design. Ask the studio about smaller runs.`);
 if(s.size==='custom')wait('Custom dimensions and any size-dependent finishing: price pending confirmation.');
 if(s.request==='design')wait('Studio design assistance: price and scope pending confirmation.');
 if(cotton){
  const front=Number(s.front),back=Number(s.back),spot=cottonPrices?.finish('spot',qty);
  if(![0,1,2,3].includes(front)||![0,1,2,3].includes(back))wait('Spot-colour selection needs confirmation.');
  else if(front&&back)wait('Two-sided spot-colour printing: price pending confirmation.');
  else if(front||back){if(spot==null)wait('Spot-colour printing: price pending confirmation.');else add('Spot-colour printing',spot*qty*(front+back)*cottonPrices.markup);}
 }
 const f=[...(s.finishes||[])];if(s.corners==='rounded'&&!v.roundedIncluded)f.push('rounded');
 const sides=s.finishSide==='both'?2:1;
 for(const id of f){
  const label=id==='rounded'?'Rounded corners':cat?.finishes.find(x=>x.id===id)?.name||id;
  const table=data.finishes.find(t=>t.id===id&&t.stocks.includes(s.paper));
  const unit=cotton?cottonPrices?.finish(id,qty):table?.tiers[qty];
  const special=(cotton?!cat.papers.find(p=>p.id===s.paper)?.finishes.includes(id)&&id!=='rounded':!table)||unit==null||s.size==='custom'||(table?.singleSideOnly&&sides===2)||(table?.standardMatteOnly&&(s.size!=='standard'||s.surface.toLowerCase()!=='matte'))||((table?.thinCottonSingleSide||cotton&&['deboss','emboss'].includes(id))&&['wilde300','montericca360'].includes(s.paper)&&sides===2)||(['foil','coldfoil'].includes(id)&&/custom|other/i.test(s.foil))||(id==='edge'&&s.edge==='Custom colour');
  if(special){wait(label+': price / suitability pending confirmation.');continue;}
  const perCard=cotton?!['foil','deboss','doming'].includes(id):table.multiplier==='perCard';
  const multiplier=perCard?1:sides;
  add(label+(['foil','coldfoil'].includes(id)?' · 1 colour':'')+(!perCard?` · ${sides} side${sides===1?'':'s'}`:''),unit*qty*multiplier*(cotton?cottonPrices.markup:1));
 }
 if(s.artwork==='Designed online (free)'){
  /* free online designer: no fee, nothing pending */
 }else if(s.artwork&&s.artwork!=='Print-ready artwork')wait('Artwork direction and any additional design scope are confirmed by the studio.');
 const subtotal=round(lines.reduce((n,l)=>n+l.amount,0));
 return {lines,pending,subtotal,complete:pending.length===0,quantity:qty*designs};
}
function snapshot(form){const get=n=>form.elements.namedItem(n)?.value||'';return Object.fromEntries(['paper','size','width','height','tone','surface','corners','front','back','foil','edge','finishSide','request','designs','artwork'].map(n=>[n,get(n)]).concat([['quantity',get('quantity')==='custom'?get('customQuantity'):get('quantity')],['finishes',[...form.querySelectorAll('[name=finishes]:checked')].map(x=>x.value)]]));}
function summary(result){return [...result.lines.map(l=>[l.label,money(l.amount)]),[result.complete?'Configured price (USD)':'Known items subtotal (USD)',result.lines.length?money(result.subtotal):'Pending confirmation'],...result.pending.map(p=>['Pending',p]),['Exclusions','Tax and shipping are excluded. Artwork and production suitability are reviewed before confirmation.']];}
function render(form){const box=document.querySelector('#live-price');if(!box)return;const r=calculate(snapshot(form));const select=box.querySelector('#price-quantity'),source=form.elements.namedItem('quantity');if(select&&source){select.replaceChildren(...[...source.options].map(o=>o.cloneNode(true)));select.value=source.value;select.disabled=form.elements.namedItem('request').value==='samples';}box.classList.toggle('price-pending',!r.complete);box.querySelector('[data-price-label]').textContent=r.complete?'YOUR CONFIGURED PRICE':'PRICE TO CONFIRM';box.querySelector('[data-price-total]').textContent=r.lines.length?money(r.subtotal):'Let’s confirm';box.querySelector('[data-price-caption]').textContent=r.complete?'USD · '+r.quantity.toLocaleString('en-US')+' cards total':r.lines.length?'Known items only · this is not the full quotation':'Your selected details will be reviewed by the studio.';const list=box.querySelector('[data-price-lines]');list.replaceChildren();summary(r).slice(0,-1).forEach(([label,value])=>{const row=document.createElement('div'),a=document.createElement('span'),b=document.createElement('span');a.textContent=label;b.textContent=value;row.append(a,b);list.append(row);});}
window.LacqueraPricing={calculate,snapshot,summary,render,money};
})();
