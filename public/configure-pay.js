(() => {
'use strict';
const $ = s => document.querySelector(s);
const form = $('#config-form') || document.querySelector('form[data-config]') || [...document.forms].find(f => f.elements.namedItem('paper'));
const send = $('#send-studio');
if (!form || !send || !window.LacqueraPricing) return;
const P = window.LacqueraPricing, CART = 'lqx-cart-v1';
const status = $('#request-status');
const total = document.querySelector('.quote-total');
if (total) {
  const strong = total.querySelector('strong'), note = total.querySelector('p');
  if (strong) strong.textContent = 'Pay now to start your order.';
  if (note) note.textContent = 'You pay the confirmed amount at checkout. Items still priced at proof are billed after we confirm them. A free digital proof comes before printing.';
}
const pay = document.createElement('button');
pay.type = 'button'; pay.id = 'pay-now'; pay.className = 'solid-link';
pay.innerHTML = 'Pay now <span>→</span>';
send.before(pay);
send.className = 'outline-link';
send.innerHTML = 'Ask the studio first <span>↗</span>';
pay.addEventListener('click', () => {
  const sel = P.snapshot(form), r = P.calculate(sel);
  let did = ''; try { did = localStorage.getItem('lqx-design-id') || ''; } catch {}
  if (sel.artwork === 'Designed online (free)' && /^[a-f0-9]{24}$/.test(did)) sel.designId = did;
  if (sel.request === 'samples') { if (status) status.textContent = 'Sample kits are free: use “Ask the studio first” to request one.'; return; }
  if (!r.lines.length || !(r.subtotal > 0)) { if (status) status.textContent = 'This selection needs a quotation first. Use “Ask the studio first” and we will reply with a price.'; return; }
  let items = []; try { items = JSON.parse(localStorage.getItem(CART)) || []; } catch {}
  items = items.filter(i => i.id !== 'card-config');
  items.push({id: 'card-config', sel, name: 'Custom business cards', image: '/hero-embossed-green.jpg', total: r.subtotal,
    lines: [...r.lines.map(l => l.label), ...r.pending], pending: r.pending, key: 'cfg' + Date.now().toString(36)});
  try { localStorage.setItem(CART, JSON.stringify(items)); } catch {}
  location.href = '/checkout/';
});
})();
