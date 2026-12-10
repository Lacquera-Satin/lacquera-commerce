import {cart} from '/shop/shop.js?v=61';
import {sampleDestinations} from '/shop/sample-destinations.mjs?v=1';

const root = document.querySelector('[data-sample-order]');
if (root) {
  root.innerHTML = '<label>Quantity (kits) <input name="sample-quantity" type="number" min="1" max="20" step="1" value="1" required></label><label>Shipping destination <select name="sample-country"></select></label><p data-sample-shipping role="status">Loading shipping…</p><p>Kit: $0. Shipping uses 300 g per kit and the destination rate. Dispatch is subject to carrier and service availability.</p><div class="sc-actions"><button type="button" class="sc-button" data-sample-buy disabled>Order now</button> <button type="button" class="sc-button" data-sample-add disabled>Add to cart</button></div>';
  const country=root.querySelector('[name=sample-country]'),quantity=root.querySelector('[name=sample-quantity]');
  const status=root.querySelector('[data-sample-shipping]'),buttons=[...root.querySelectorAll('button')];
  const item=()=>({id:'sample-kit',sel:{qty:Number(quantity.value)},name:'Free Sample Kit',image:'/images/scenes/sample-kit-hands.jpg'});
  let sequence=0;
  const estimate=async()=>{
    const request=++sequence;buttons.forEach(button=>button.disabled=true);
    if(!quantity.checkValidity()){status.textContent='Choose between 1 and 20 whole sample kits.';return;}
    status.textContent='Calculating shipping…';
    try{
      const response=await fetch('/api/shop/freight',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({items:[item()],country:country.value})});
      const data=await response.json();
      if(!response.ok||!Number.isFinite(data.quote?.usd))throw Error(data.error||'Shipping is temporarily unavailable.');
      if(request===sequence){status.textContent=`Shipping: $${data.quote.usd.toFixed(2)} USD`;buttons.forEach(button=>button.disabled=false);}
    }catch(error){if(request===sequence)status.textContent=error.message||'Shipping is temporarily unavailable.';}
  };
  country.addEventListener('change',estimate);quantity.addEventListener('input',estimate);
  const saveBuyer=()=>{
    const buyer=JSON.parse(localStorage.getItem('lqx-buyer')||'{}');
    if(!buyer||typeof buyer!=='object'||Array.isArray(buyer))throw Error('Your checkout details could not be read.');
    localStorage.setItem('lqx-buyer',JSON.stringify({...buyer,country:country.value}));
  };
  root.querySelector('[data-sample-buy]').addEventListener('click',()=>{
    if(!quantity.reportValidity())return;
    location.assign('/checkout/?'+new URLSearchParams({'sample-kit':quantity.value,country:country.value}));
  });
  root.querySelector('[data-sample-add]').addEventListener('click',()=>{
    if(!quantity.reportValidity())return;
    try{
      const saved=JSON.parse(localStorage.getItem('lqx-cart-v1')||'[]');
      if(!Array.isArray(saved))throw Error('Your cart could not be read. Please contact the studio.');
      saveBuyer();cart.add(item());
      if(cart.get().length!==saved.length+1)throw Error('Your cart could not be saved. Please try again.');
      status.textContent='Sample kit added to your cart. Shipping for a mixed cart is calculated from its total weight.';
    }catch(error){status.textContent=error.message||'Your cart could not be saved. Please try again.';}
  });
  Promise.all([
    fetch('/shop/settings.json?v=42').then(response=>{if(!response.ok)throw Error('Shipping destinations are unavailable.');return response.json();}),
    fetch('/api/studio/settings').then(response=>{if(!response.ok)throw Error('Sample kit availability is unavailable.');return response.json();}),
  ]).then(([settings,studio])=>{
    if(!studio.samplesEnabled)throw Error('Sample kits are currently unavailable. Please contact the studio.');
    for(const entry of sampleDestinations(settings.countries,document.documentElement.lang))country.add(new Option(entry.name,entry.code));
    country.value='US';return estimate();
  }).catch(error=>{status.textContent=error.message||'Sample kits are temporarily unavailable.';});
}
