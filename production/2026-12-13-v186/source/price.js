let revision=0;
async function render(form){
 const box=document.querySelector('#live-price');if(!box)return;
 const n=++revision,s=snapshot(form),k=key(s);
 const get=sel=>box.querySelector(sel),list=get('[data-price-lines]');
 const emit=phase=>form.dispatchEvent(new CustomEvent('lacquera:price',{detail:phase}));
 function display(title,amount,note){
   get('[data-price-label]').textContent=title;get('[data-price-total]').textContent=amount;
   get('[data-price-caption]').textContent=note;list.replaceChildren();
 }
 if(!cache.has(k)){display('YOUR CONFIGURED PRICE','Calculating…','');emit('loading')}
 try{await prepare(s)}catch{
   if(n!==revision)return;
   display('PRICE UNAVAILABLE','Try again','Check your connection to reload your price.');
   const retry=document.createElement('button');retry.type='button';retry.textContent='Reload price';
   retry.onclick=()=>render(form);get('[data-price-caption]').append(' ',retry);emit('error');return;
 }
 if(n!==revision)return;
 const r=calculate(s);
 const select=get('#price-quantity'),source=form.elements.namedItem('quantity');
 if(select&&source){select.replaceChildren(...[...source.options].map(o=>o.cloneNode(true)));select.value=source.value;select.disabled=s.request==='samples'}
 box.classList.toggle('price-pending',!r.complete);
 const empty=!r.lines.length&&!r.complete;
 if(empty&&s.request!=='samples'&&!r.pending.length){
  display('CHECK SELECTION','Check your options',cache.get(k)?.errors?.[0]||'Check your quantity and selected options.');emit('invalid');return;
 }
 display(r.complete?'YOUR CONFIGURED PRICE':empty?'PRICE TO CONFIRM':'ESTIMATED SUBTOTAL',
  empty?(s.request==='samples'?'Sample kit':'Custom quote'):money(r.subtotal),
  r.complete?'USD · '+r.quantity.toLocaleString('en-US')+' cards total':empty?'See the items below.':'Priced items only · see the remaining items below.');
 summary(r).slice(0,-1).forEach(([label,value])=>{
  const row=document.createElement('div'),a=document.createElement('span'),b=document.createElement('span');
  a.textContent=label;b.textContent=value;row.append(a,b);list.append(row)
 });
 emit(r.complete?'ready':'quote');
}
window.LacqueraPricing={calculate,prepare,snapshot,summary,render,money};
})();
