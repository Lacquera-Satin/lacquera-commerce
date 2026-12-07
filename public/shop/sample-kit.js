import {cart} from '/shop/shop.js?v=55';

const root = document.querySelector('[data-sample-order]');
if (root) {
  root.innerHTML = '<label>Shipping destination <select name="sample-country"></select></label><p data-sample-shipping role="status">Loading shipping…</p><button type="button" class="sc-button" data-sample-add disabled>Add free kit to cart</button> <a href="/checkout/">Checkout</a>';
  const country = root.querySelector('[name=sample-country]');
  const status = root.querySelector('[data-sample-shipping]');
  const button = root.querySelector('[data-sample-add]');
  const item = {id:'sample-kit', sel:{qty:1}, name:'Free Sample Kit', image:'/images/scenes/sample-kit-hands.jpg'};
  let sequence = 0;
  const estimate = async () => {
    const request = ++sequence;
    button.disabled = true;
    status.textContent = 'Calculating shipping…';
    try {
      const response = await fetch('/api/shop/freight', {method:'POST', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({items:[item],country:country.value})});
      const data = await response.json();
      if (!response.ok || !Number.isFinite(data.quote?.usd)) throw Error(data.error || 'Shipping is temporarily unavailable.');
      if (request === sequence) { status.textContent = `Shipping: $${data.quote.usd.toFixed(2)} USD`; button.disabled = false; }
    } catch (error) {
      if (request === sequence) status.textContent = error.message || 'Shipping is temporarily unavailable.';
    }
  };
  country.addEventListener('change', estimate);
  button.addEventListener('click', () => {
    try {
      const saved = JSON.parse(localStorage.getItem('lqx-cart-v1') || '[]');
      if (!Array.isArray(saved)) throw Error('Your cart could not be read. Please contact the studio.');
      const buyer = JSON.parse(localStorage.getItem('lqx-buyer') || '{}');
      if (!buyer || typeof buyer !== 'object' || Array.isArray(buyer)) throw Error('Your checkout details could not be read.');
      localStorage.setItem('lqx-buyer', JSON.stringify({...buyer, country:country.value}));
      cart.add(item);
      if (cart.get().length !== saved.length + 1) throw Error('Your cart could not be saved. Please try again.');
      status.textContent = 'Sample kit added to your cart.';
    } catch (error) {
      status.textContent = error.message || 'Your cart could not be saved. Please try again.';
    }
  });
  Promise.all([
    fetch('/shop/settings.json?v=42').then(r => {if (!r.ok) throw Error('Shipping destinations are unavailable.'); return r.json();}),
    fetch('/api/studio/settings').then(r => {if (!r.ok) throw Error('Sample kit availability is unavailable.'); return r.json();}),
  ]).then(([settings, studio]) => {
    if (!studio.samplesEnabled) throw Error('Sample kits are currently unavailable. Please contact the studio.');
    for (const entry of settings.countries) country.add(new Option(entry.name, entry.code));
    country.value = 'US';
    return estimate();
  }).catch(error => {status.textContent = error.message || 'Sample kits are temporarily unavailable.';});
}
