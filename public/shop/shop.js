// Lacquera shop v42 client: mega menu, search, cart, product configurator, checkout.
import * as P from '/shop/pricing.mjs?v=57';
import {createDesignEditor, designQuantities, designSelection, designUnit} from '/shop/design-quantities.mjs?v=1';
import {sampleDestinations, validSampleDestination} from '/shop/sample-destinations.mjs?v=1';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const REG = document.documentElement.dataset, REGSYM = {GBP: '£', AUD: 'A$', CAD: 'C$'};
const money = n => {
  if (REG.cur) {
    const v = n * Number(REG.rate);
    if (REG.cur === 'EUR') return v.toLocaleString('fr-FR', {style: 'currency', currency: 'EUR'});
    return (REGSYM[REG.cur] || '$') + (Math.round(v * 100) / 100).toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2});
  }
  return '$' + (Math.round(n * 100) / 100).toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2});
};
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
let catalogP;
const catalog = () => catalogP ||= fetch('/shop/catalog.json?v=42').then(r => r.json());
async function pvcQuote(token, product = false) {
  const response = await fetch('/api/studio/'+(product?'product-quote':'pvc-quote'), {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({token}), cache:'no-store'});
  const data = await response.json();
  if (!response.ok) throw Error(data.error || 'Unable to load the product quote.');
  return data;
}
const unitUsd = n => '$' + Number(n).toLocaleString('en-US', {minimumFractionDigits:2, maximumFractionDigits:6});

// ---------------------------------------------------------------- toast
function toast(html) {
  $('.lqx-toast')?.remove();
  const t = document.createElement('div'); t.className = 'lqx-toast'; t.setAttribute('role', 'status'); t.innerHTML = html;
  document.body.append(t); setTimeout(() => t.remove(), 5200);
}

// ---------------------------------------------------------------- mega menu
function initNav() {
  const triggers = $$('.lqx-cat[aria-controls]');
  let open = null, timer;
  const close = (focus) => { if (!open) return; open.setAttribute('aria-expanded', 'false'); $('#' + open.getAttribute('aria-controls')).hidden = true; if (focus) open.focus(); open = null; };
  const show = b => { clearTimeout(timer); if (open === b) return; close(); open = b; b.setAttribute('aria-expanded', 'true'); $('#' + b.getAttribute('aria-controls')).hidden = false; };
  const desktop = () => matchMedia('(min-width:1151px)').matches;
  triggers.forEach(b => {
    const li = b.closest('li');
    li.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch' && desktop()) { clearTimeout(timer); timer = setTimeout(() => show(b), open ? 0 : 90); } });
    li.addEventListener('pointerleave', () => { clearTimeout(timer); timer = setTimeout(() => close(), 160); });
    b.addEventListener('click', () => open === b ? close() : show(b));
    b.addEventListener('keydown', e => { if (e.key === 'ArrowDown') { e.preventDefault(); show(b); $('#' + b.getAttribute('aria-controls') + ' a')?.focus(); } });
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { close(true); closeDrawer(); } });
  document.addEventListener('pointerdown', e => { if (!e.target.closest('.lqx-cats')) close(); });
  const drawer = $('#lqx-drawer');
  const closeDrawer = () => { if (drawer && !drawer.hidden) { drawer.hidden = true; $('.lqx-burger')?.setAttribute('aria-expanded', 'false'); document.body.style.overflow = ''; } };
  $('.lqx-burger')?.addEventListener('click', () => { drawer.hidden = false; $('.lqx-burger').setAttribute('aria-expanded', 'true'); document.body.style.overflow = 'hidden'; $('.lqx-drawer-close').focus(); });
  drawer?.addEventListener('click', e => { if (e.target === drawer || e.target.closest('.lqx-drawer-close')) closeDrawer(); });
}

// ---------------------------------------------------------------- search
function initSearch() {
  const box = $('.lqx-search input'); if (!box) return;
  const out = $('.lqx-results'); let idx, sel = -1;
  const load = () => idx ||= fetch('/shop/search-index.json?v=42').then(r => r.json());
  const render = async () => {
    const q = box.value.trim().toLowerCase(); if (q.length < 2) { out.classList.remove('is-open'); return; }
    const words = q.split(/\s+/);
    const hits = (await load()).map(it => ({it, s: words.reduce((a, w) => a + (it.t.toLowerCase().includes(w) ? 3 : 0) + (it.k.includes(w) ? 1 : 0), 0)}))
      .filter(x => x.s >= words.length).sort((a, b) => b.s - a.s).slice(0, 8);
    out.innerHTML = hits.length ? hits.map(h => `<a href="${h.it.u}" role="option">${esc(h.it.t)}<small>${esc(h.it.c)}</small></a>`).join('') : `<a href="/help/">No match for “${esc(box.value)}”. Ask the studio<small>Help</small></a>`;
    out.classList.add('is-open'); sel = -1;
  };
  box.addEventListener('input', render); box.addEventListener('focus', () => { load(); render(); });
  box.addEventListener('keydown', e => {
    const a = $$('a', out); if (!a.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + a.length) % a.length; a.forEach((x, i) => x.setAttribute('aria-selected', String(i === sel))); }
    if (e.key === 'Enter') { e.preventDefault(); location.href = (a[sel] || a[0]).href; }
  });
  document.addEventListener('pointerdown', e => { if (!e.target.closest('.lqx-search')) out.classList.remove('is-open'); });
}

// ---------------------------------------------------------------- cart (browser storage, no account needed)
const CART = 'lqx-cart-v1';
const checkoutUrl = '/checkout/';
if (new URLSearchParams(location.search).get('sandbox') === 'paypal') {
  try {
    const old = JSON.parse(localStorage.getItem('lqx-paypal-test-cart') || '[]');
    if (old.length) {
      const items = JSON.parse(localStorage.getItem(CART) || '[]');
      const keys = new Set(items.map(item => item.key));
      localStorage.setItem(CART, JSON.stringify([...items, ...old.filter(item => !keys.has(item.key))]));
      localStorage.removeItem('lqx-paypal-test-cart');
    }
  } catch {}
}
export const cart = {
  get() { try { return JSON.parse(localStorage.getItem(CART)) || []; } catch { return []; } },
  set(items) { try { localStorage.setItem(CART, JSON.stringify(items)); } catch {} updateCount(); },
  add(item) { const c = cart.get(); c.push({...item, key: Date.now().toString(36) + Math.random().toString(36).slice(2, 6)}); cart.set(c); },
  remove(key) { cart.set(cart.get().filter(i => i.key !== key)); },
};
function updateCount() { $$('.lqx-count').forEach(n => { const k = cart.get().length; n.textContent = k ? String(k) : ''; }); }

// ---------------------------------------------------------------- configurator
const pill = (name, value, label, checked, sub = '', disabled = false) =>
  `<label class="lqx-pill"><input type="radio" name="${name}" value="${esc(value)}"${checked ? ' checked' : ''}${disabled ? ' disabled' : ''}><span>${label}${sub ? `<small>${sub}</small>` : ''}</span></label>`;
const field = (legend, inner, small = '') => `<fieldset class="lqx-field"><legend>${legend}${small ? `<small>${small}</small>` : ''}</legend>${inner}</fieldset>`;
const select = (name, opts, cur) => `<select name="${name}">${opts.map(o => `<option value="${esc(o.v)}"${String(o.v) === String(cur) ? ' selected' : ''}>${esc(o.t)}</option>`).join('')}</select>`;

async function initConfigurator() {
  const root = $('#lqx-config'); if (!root) return;
  const id = root.dataset.product, c = await catalog(), prod = P.PRODUCTS[id];
  const countries = prod.line === 'pvc' ? (await fetch('/shop/settings.json?v=42').then(r => r.json())).countries : [];
  let pvcCountry = 'US', pvcFreight = {key: '', value: null, error: '', loading: false};
  let sel = P.defaults(c, id);
  let sticker;
  if (prod.engine === 'sticker' && root.dataset.stickerProfile) {
    try {
      const {stickerExperience} = await import('/shop/sticker-experience.js?v=2');
      sticker = await stickerExperience(root, c);
      Object.assign(sel, sticker.defaults);
    } catch (error) {
      console.error('Unable to load sticker experience', error);
      root.innerHTML = '<p class="lqx-msg is-err">Unable to load sticker options. Please reload this page or contact the studio.</p>';
      return;
    }
  }
  // URL presets, e.g. ?size=5x7&qty=100
  const qp = new URLSearchParams(location.search);
  for (const k of ['size', 'qty', 'variant', 'paper', 'material', 'fold', 'shape', 'lamination']) if (qp.get(k)) sel[k] = k === 'qty' ? Number(qp.get(k)) : qp.get(k);
  const designDraftKey = 'lqx-design-selection:'+id;
  if (!qp.has('quote-admin')) {
    try {const saved=JSON.parse(localStorage.getItem(designDraftKey)||'null');if(saved?.designQuantities){designQuantities(saved);sel=saved;}}
    catch(error){console.warn('Unable to restore the product design selection.',error);}
  }
  const quoteAdmin = qp.get('quote-admin') === '1' && window.parent !== window;
  if (quoteAdmin && qp.has('thread')) {
    const {mountQuoteForm}=await import('/admin/quote-form.mjs?v=1');
    await mountQuoteForm(root,id,()=>structuredClone(sel));
  } else if (id === 'bc-pvc' && quoteAdmin) {
    try {
      const auth = await fetch('/api/studio/auth', {cache:'no-store'}).then(r=>r.json());
      if (!auth.admin) throw Error('Administrator access is required. Please sign in again.');
      const form=document.createElement('form');
      form.innerHTML='<h2>Create a custom PVC quote</h2><p>Choose the PVC configuration below, then enter the total price in USD. Free delivery to supported destinations is included. Links expire after 7 days.</p><label>Product total (USD) <input name="amount" type="number" min="0.01" max="9999999" step="0.01" required></label> <button type="submit">Generate link</button><p role="status"></p>';
      document.body.replaceChildren(form,root);
      const style=document.createElement('style');style.textContent='body{padding:20px!important}.lqx-cta,.lqx-trust{display:none!important}';document.head.append(style);
      form.addEventListener('submit',async event=>{
        event.preventDefault();
        const button=form.querySelector('button'),status=form.querySelector('[role=status]');
        button.disabled=true; status.textContent='Creating quote…';
        try {
          const response=await fetch('/api/studio/admin/pvc-quote',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sel:structuredClone(sel),amount:form.elements.amount.value})});
          const data=await response.json(); if(!response.ok)throw Error(data.error||'Unable to create quote.');
          window.parent.postMessage({type:'pvc-quote-created',url:data.url},location.origin);
          status.textContent='Quote created. Review the link in your reply before sending.';
        } catch(error) { status.textContent=error.message; } finally { button.disabled=false; }
      });
    } catch(error) { root.innerHTML=`<p class="lqx-msg is-err">${esc(error.message || 'Unable to verify administrator access.')}</p>`;return; }
  }

  const fixSel = () => {
    const o = P.options(c, id, sel);
    if (!sel.designQuantities && o.quantities && !o.quantities.includes(Number(sel.qty))) sel.qty = o.quantities.find(q => q >= sel.qty) || o.quantities[0];
    if (prod.engine === 'bc' && o.surfaces && !o.surfaces.includes(sel.surface)) sel.surface = o.surfaces[0];
    if (prod.engine === 'card') {
      if (o.papers.length && !o.papers.some(p => p.id === sel.paper)) sel.paper = (o.papers.find(p => p.bestseller) || o.papers[0]).id;
      if (!o.papers.length) sel.paper = null;
      if (!o.laminations.includes(sel.lamination)) sel.lamination = o.laminations.includes('matte') ? 'matte' : o.laminations[0];
    }
    if (prod.engine === 'flyer') {
      if (!o.folds.some(f => f.id === sel.fold)) sel.fold = o.folds[0]?.id;
      if (!o.laminations.some(l => l.id === sel.lamination)) sel.lamination = o.laminations[0]?.id;
    }
    if (prod.engine === 'sticker') {
      if (!o.laminations.includes(sel.lamination)) sel.lamination = 'none';
      if (sel.size !== 'custom' && !o.sizes.some(z => z.id === sel.size)) sel.size = o.sizes[0]?.id || 'custom';
    }
    for (const [f, v] of Object.entries(sel.finishes || {})) { const fo = o.finishes?.find(x => x.id === f); if (v && fo && fo.state === 'no') delete sel.finishes[f]; }
    return o;
  };

  const qtyBlock = (o) => {
    if(sel.designQuantities)return '';
    const cells = o.quantities.map(q => {
      const r = P.quote(c, id, {...sel, qty: q});
      const unit = r.total && r.qty ? r.total / r.qty : 0;
      return pill('qty', q, `<b>${q.toLocaleString('en-US')}</b>`, Number(sel.qty) === q, r.total ? `${money(r.total)} · ${unit < 1 ? (unit * 100).toFixed(1) + '¢' : money(unit)} each` : '');
    }).join('');
    return field(prod.engine === 'sticker' ? 'Quantity per design' : 'Quantity', `<div class="lqx-qty">${cells}</div>`);
  };

  const finishBlock = (o) => {
    if (!o.finishes?.length) return '';
    const base = P.quote(c, id, {...sel, finishes: {}, corners: sel.corners}).total;
    const rows = o.finishes.map(f => {
      const on = !!(sel.finishes?.[f.id]?.on);
      const without = P.quote(c, id, {...sel, finishes: Object.fromEntries(Object.entries(sel.finishes || {}).filter(([k]) => k !== f.id))});
      const trialFinish = {on: true, sides: 1, colours: 1, pvcColours: [{name: c.businessCards.foilColours[2], sides: 1}]};
      const trial = P.quote(c, id, {...sel, finishes: {...(sel.finishes || {}), [f.id]: trialFinish}});
      const delta = f.state === 'yes' ? (trial.quoted.length > without.quoted.length ? 'Priced at proof' : '+' + money(trial.total - without.total)) : '';
      const off = f.state !== 'yes';
      let sub = '';
      if (on && prod.line === 'pvc' && ['laserNumber', 'printNumber'].includes(f.id)) {
        const chosen = sel.finishes[f.id].sides === 2 ? 'both' : sel.finishes[f.id].side || 'front';
        sub += `<select data-sub="pvcSide" data-f="${f.id}" aria-label="${esc(f.name)} side">${['front', 'back', ...(f.oneSide ? [] : ['both'])].map(s => `<option value="${s}"${chosen === s ? ' selected' : ''}>${{front: 'Front', back: 'Back', both: 'Both sides (×2)'}[s]}</option>`).join('')}</select>`;
        if (f.oneSide) sub += '<span>One side only</span>';
      } else if (on && f.doubles && !f.oneSide && !(prod.line === 'pvc' && f.id === 'hotFoil')) sub += `<select data-sub="sides" data-f="${f.id}"><option value="1"${sel.finishes[f.id].sides !== 2 ? ' selected' : ''}>One side</option><option value="2"${sel.finishes[f.id].sides === 2 ? ' selected' : ''}>Both sides (×2)</option></select>`;
      if (on && f.id === 'hotFoil' && prod.line === 'pvc') {
        const selected = sel.finishes.hotFoil.pvcColours || [];
        sub += `<div>Foil colours${o.foilColours.map(fc => {
          const colour = selected.find(x => x.name === fc);
          return `<div><label><input type="checkbox" data-sub="pvcColour" value="${esc(fc)}"${colour ? ' checked' : ''}> ${esc(fc)}</label>${colour ? ` <select data-sub="pvcColourSides" data-colour="${esc(fc)}" aria-label="${esc(fc)} sides"><option value="1"${colour.sides === 1 ? ' selected' : ''}>One side</option><option value="2"${colour.sides === 2 ? ' selected' : ''}>Both sides (×2)</option></select>` : ''}</div>`;
        }).join('')}</div>`;
      } else if (on && f.id === 'hotFoil') {
        const n = sel.finishes.hotFoil.colours || 1;
        sub += `<select data-sub="colours" data-f="hotFoil">${[1, 2, 3].map(k => `<option value="${k}"${k === n ? ' selected' : ''}>${k} foil colour${k > 1 ? 's' : ''}</option>`).join('')}</select>`;
        for (let k = 0; k < n; k++) sub += `<select data-sub="colourName" data-i="${k}" aria-label="Foil colour ${k + 1}">${o.foilColours.map(fc => `<option${(sel.finishes.hotFoil.colourNames || [])[k] === fc ? ' selected' : ''}>${esc(fc)}</option>`).join('')}</select>`;
      }
      return `<div class="lqx-fin${off ? ' is-off' : ''}"><input type="checkbox" id="f-${f.id}" data-fin="${f.id}"${on ? ' checked' : ''}${off ? ' disabled' : ''}><label for="f-${f.id}"><b>${esc(f.name)}</b></label><span class="lqx-delta">${off ? (f.state === 'tbc' ? 'Being confirmed' : 'Not on this stock') : delta}</span><p>${esc(off && f.reason ? f.reason : f.text)}</p>${sub ? `<div class="lqx-sub">${sub}</div>` : ''}</div>`;
    }).join('');
    const count = Object.values(sel.finishes || {}).filter(v => v?.on).length;
    return `<details class="lqx-more"${count ? ' open' : ''}><summary>Add a finish${count ? ` (${count} selected)` : ' (optional)'}</summary>${rows}</details>`;
  };

  let renderRevision = 0;
  async function render() {
    const revision = ++renderRevision;
    const o = fixSel();
    root._quote = null;
    try { await P.prepare(c, id, structuredClone(sel)); }
    catch (error) {
      if (revision === renderRevision) root.innerHTML = `<p class="lqx-msg is-err">${esc(error.message || 'Unable to load prices. Please reload this page.')}</p>`;
      return;
    }
    if (revision !== renderRevision) return;
    let h = '';
    if (prod.engine === 'bc') {
      h += field('Thickness', `<div class="lqx-pills">${o.variants.map(v => pill('variant', v.id, esc(v.name), sel.variant === v.id, esc(v.lead))).join('')}</div>`);
      const sname = {laminated: 'Lamination', fine: 'Paper', cotton: 'Paper colour', pvc: 'Surface', metal: 'Surface'}[prod.line];
      h += field(sname, o.surfaces.length > 6 ? select('surface', o.surfaces.map(s => ({v: s, t: s})), sel.surface) : `<div class="lqx-pills">${o.surfaces.map(s => pill('surface', s, esc(s), sel.surface === s)).join('')}</div>`);
      if (o.sizes.length > 1) h += field('Size', `<div class="lqx-pills">${o.sizes.map(s => pill(prod.line === 'metal' ? 'metalSize' : 'size', s.metal || s.id, esc(s.name), (s.metal ? sel.metalSize === s.metal : sel.size === s.id))).join('')}</div>`);
      if (o.ink) h += field('Letterpress ink colours', `<div class="lqx-row" style="grid-template-columns:1fr 1fr">${['front', 'back'].map(side => `<label>${side === 'front' ? 'Front' : 'Back'}${select('ink-' + side, [0, 1, 2, 3].map(n => ({v: n, t: n ? n + ' colour' + (n > 1 ? 's' : '') : 'No ink' + (side === 'front' ? ' (blind)' : '')})), sel.ink?.[side] || 0)}</label>`).join('')}</div>`, 'each colour is hand-mixed and printed separately');
      if (o.flood) h += field('Full-bleed colour', `<div class="lqx-pills">${[0, 1, 2].map(n => pill('flood', n, ['None', 'One side', 'Both sides'][n], (sel.finishes?.flood?.sides || 0) === n)).join('')}</div>`);
      h += qtyBlock(o);
      if (o.corners.length > 1) h += field('Corners', `<div class="lqx-pills">${pill('corners', 'square', 'Square', sel.corners !== 'rounded')}${pill('corners', 'rounded', 'Rounded', sel.corners === 'rounded')}</div>`);
      h += finishBlock(o);
    }
    if (prod.engine === 'card') {
      h += field('Size', `<div class="lqx-pills">${o.sizes.map(s => pill('size', s.id, esc(s.label), sel.size === s.id)).join('')}</div>`);
      h += field('Thickness', `<div class="lqx-pills">${o.variants.map(v => pill('variant', v.id, esc(v.name), sel.variant === v.id, esc(v.lead))).join('')}</div>`);
      if (o.papers.length) h += field('Paper', select('paper', o.papers.map(p => ({v: p.id, t: p.name + (p.bestseller ? ' (best seller)' : '') + (p.texture && p.texture !== 'To be confirmed' ? ' · ' + p.texture : '')})), sel.paper));
      if (o.laminations.length > 1) h += field('Lamination', `<div class="lqx-pills">${o.laminations.map(l => pill('lamination', l, {gloss: 'Gloss', matte: 'Matte', sparkle: 'Sparkle', softTouch: 'Soft-touch'}[l], sel.lamination === l)).join('')}</div>`, 'included in the price');
      h += qtyBlock(o);
      h += field('Corners', `<div class="lqx-pills">${pill('corners', 'square', 'Square', sel.corners !== 'rounded')}${pill('corners', 'rounded', 'Rounded', sel.corners === 'rounded')}</div>`);
      h += finishBlock(o);
    }
    if (prod.engine === 'flyer') {
      const sizes = o.sizes.map(s => ({v: s.id, t: s.label}));
      if (o.custom) sizes.push({v: 'custom', t: 'Custom size…'});
      if (o.folds.length > 1) h += field('Fold', `<div class="lqx-pills">${o.folds.map(f => pill('fold', f.id, esc(f.name), sel.fold === f.id)).join('')}</div>`);
      h += field(o.folds.length > 1 || sel.fold !== 'none' ? 'Flat size (before folding)' : 'Size', sizes.length > 5 ? select('size', sizes, sel.size) : `<div class="lqx-pills">${sizes.map(s => pill('size', s.v, esc(s.t), sel.size === s.v)).join('')}</div>`);
      if (sel.size === 'custom') h += `<div class="lqx-row"><label>Width (mm)<input type="number" min="100" max="600" step="1" name="cw" value="${sel.custom.w}"></label><label>Height (mm)<input type="number" min="100" max="600" step="1" name="ch" value="${sel.custom.h}"></label></div>`;
      h += field('Paper', select('paper', o.papers.map(p => ({v: p.id, t: `${p.name} (${p.us})`})), sel.paper));
      if (o.laminations.length > 1) h += field('Finish', `<div class="lqx-pills">${o.laminations.map(l => pill('lamination', l.id, esc(l.name), sel.lamination === l.id)).join('')}</div>`, 'no extra charge');
      h += qtyBlock(o);
    }
    if (prod.engine === 'sticker') {
      h += field('Material', sticker ? sticker.materials(o, sel) : (o.materials.length > 4 ? select('material', o.materials.map(m => ({v: m.id, t: m.name})), sel.material) : `<div class="lqx-pills">${o.materials.map(m => pill('material', m.id, esc(m.name), sel.material === m.id)).join('')}</div>`));
      const shapeName = {square: 'Square corners', rounded: 'Rounded corners', circle: 'Circle', custom: 'Custom shape'};
      if (o.shapes.length > 1) h += field('Shape', `<div class="lqx-pills">${o.shapes.map(s => pill('shape', s, shapeName[s], sel.shape === s)).join('')}</div>`, 'same price for every shape');
      const sizes = o.sizes.map(z => ({v: z.id, t: z.label + (z.sheet ? ' sheet' : '')}));
      if (o.custom) sizes.push({v: 'custom', t: 'Custom size…'});
      h += field('Size', sizes.length > 6 ? select('size', sizes, sel.size) : `<div class="lqx-pills">${sizes.map(s => pill('size', s.v, esc(s.t), sel.size === s.v)).join('')}</div>`);
      if (sel.size === 'custom') h += `<div class="lqx-row"><label>${sel.shape === 'circle' ? 'Diameter' : 'Width'} (mm)<input type="number" min="18" max="430" name="cw" value="${sel.custom.w}"></label>${sel.shape === 'circle' ? '' : `<label>Height (mm)<input type="number" min="18" max="430" name="ch" value="${sel.custom.h}"></label>`}</div>`;
      h += qtyBlock(o);
      if (o.laminations.length > 1) h += `<details class="lqx-more"${sel.lamination !== 'none' ? ' open' : ''}><summary>Lamination (optional)</summary>${field('', `<div class="lqx-pills">${o.laminations.map(l => pill('lamination', l, {none: 'None', gloss: 'Gloss', matte: 'Matte'}[l], sel.lamination === l)).join('')}</div>`)}<p class="lqx-note">Gloss and matte lamination are included at no extra charge.</p></details>`;
    }
    if (prod.engine === 'sleeve') {
      h += field('Project details', `<div class="lqx-pills">${o.variants.map(v => pill('option', v, esc(v), sel.option === v)).join('')}</div>`, 'Custom dimensions, paper and finishing are confirmed with the proof');
      h += qtyBlock(o);
    }
    const q = P.quote(c, id, sel);
    if (prod.line === 'pvc' && !quoteAdmin) {
      const key = JSON.stringify([sel.variant, sel.size, sel.qty, pvcCountry, q.ok]);
      if (key !== pvcFreight.key) {
        pvcFreight = {key, value: null, error: q.ok ? '' : 'Complete your selection to calculate shipping.', loading: q.ok};
        if (q.ok) fetch('/api/shop/freight', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({items: [{id, sel: structuredClone(sel)}], country: pvcCountry})})
          .then(async response => {
            const data = await response.json();
            if (!response.ok || !Number.isFinite(data.quote?.usd)) throw new Error(data.error || 'Shipping is temporarily unavailable.');
            if (pvcFreight.key === key) { pvcFreight.value = data.quote.usd; pvcFreight.loading = false; render(); }
          }).catch(error => {
            if (pvcFreight.key === key) { pvcFreight.error = error.message; pvcFreight.loading = false; render(); }
          });
      }
    }
    const lead = q.lead ? `Ready in <b>${esc(q.lead)}</b> after proof approval` : '';
    const quotedPrice = prod.engine === 'sleeve' || q.quoted?.length;
    h += `<div class="lqx-price" aria-live="polite"><div><div class="lqx-price-total">${quotedPrice ? 'Priced at proof / 校样时报价' : (q.ok || q.total ? money(q.total) : '—')}</div><div class="lqx-note">${quotedPrice ? 'Dimensions, materials, quantity and finishing are confirmed before production.' : `${q.qty ? `${money(q.total / q.qty)} each · ` : ''}USD, tax and shipping shown at checkout`}</div></div><div class="lqx-price-meta">${lead}</div></div>`;
    if (prod.line === 'pvc' && !quoteAdmin) h += `<div class="lqx-note"><label>Shipping destination ${select('pvc-country', countries.map(k => ({v: k.code, t: k.name})), pvcCountry)}</label><p>Shipping: ${pvcFreight.loading ? 'Calculating…' : pvcFreight.error ? esc(pvcFreight.error) : pvcFreight.value == null ? 'To be confirmed' : money(pvcFreight.value)}</p>${pvcFreight.error ? '<button type="button" data-retry-pvc>Retry shipping</button>' : ''}</div>`;
    if (q.lines?.length > 1 || q.quoted?.length) h += `<ul class="lqx-lines">${q.lines.map(l => `<li><span>${esc(l.label)}</span><span>${l.amount == null ? 'priced at proof' : money(l.amount)}</span></li>`).join('')}</ul>`;
    for (const e of q.errors || []) h += `<p class="lqx-msg is-err">${esc(e)}</p>`;
    for (const w of (q.warnings || []).slice(0, 2)) h += `<p class="lqx-msg is-warn">${esc(w)}</p>`;
    h += `<div class="lqx-cta"><button type="button" class="lqx-btn is-foil" data-go="checkout"${q.ok ? '' : ' disabled'}>Order now</button><button type="button" class="lqx-btn is-ghost" data-go="cart"${q.ok ? '' : ' disabled'}>Add to cart</button></div>`;
    h += `<ul class="lqx-trust"><li>Free digital proof before printing</li><li>No account needed</li><li>Reprint if we make a mistake</li></ul>`;
    root.innerHTML = h;
    if(sel.designQuantities&&!quoteAdmin)try{localStorage.setItem(designDraftKey,JSON.stringify(sel));}catch(error){console.warn('Unable to save the product design selection.',error);}
    if(prod.engine !== 'sample'){
      const rows=sel.designQuantities || Array.from({length:sel.designs||1},()=>Number(sel.qty));
      const unit=designUnit(id,document.documentElement.lang);
      const editor=createDesignEditor(rows,{unit,language:document.documentElement.lang,allowed:o.quantities,onChange:quantities=>{
        sel=designSelection(sel,quantities);
        if(!quoteAdmin)try{localStorage.setItem(designDraftKey,JSON.stringify(sel));}catch(error){console.warn('Unable to save the product design selection.',error);}
        render();
      }});
      root.querySelector('.lqx-price').before(editor);
    }
    root._quote = q;
  }

  root.addEventListener('change', async e => {
    const t = e.target, n = t.name;
    if(t.dataset.designQuantity!==undefined)return;
    if (t.dataset.fin) { sel.finishes ||= {}; if (t.checked) sel.finishes[t.dataset.fin] = {on: true, sides: 1, colours: 1, ...(prod.line === 'pvc' && t.dataset.fin === 'hotFoil' ? {pvcColours: [{name: c.businessCards.foilColours[2], sides: 1}]} : {})}; else delete sel.finishes[t.dataset.fin]; }
    else if (t.dataset.sub === 'sides') sel.finishes[t.dataset.f].sides = Number(t.value);
    else if (t.dataset.sub === 'pvcSide') { sel.finishes[t.dataset.f].sides = t.value === 'both' ? 2 : 1; sel.finishes[t.dataset.f].side = t.value; }
    else if (t.dataset.sub === 'pvcColour') {
      const colours = sel.finishes.hotFoil.pvcColours;
      sel.finishes.hotFoil.pvcColours = t.checked ? [...colours, {name: t.value, sides: 1}] : colours.filter(x => x.name !== t.value);
    }
    else if (t.dataset.sub === 'pvcColourSides') sel.finishes.hotFoil.pvcColours.find(x => x.name === t.dataset.colour).sides = Number(t.value);
    else if (t.dataset.sub === 'colours') sel.finishes.hotFoil.colours = Number(t.value);
    else if (t.dataset.sub === 'colourName') { const a = sel.finishes.hotFoil.colourNames ||= []; a[Number(t.dataset.i)] = t.value; }
    else if (n === 'pvc-country') pvcCountry = t.value;
    else if (n === 'qty' || n === 'designs') sel[n] = Number(t.value);
    else if (n?.startsWith('ink-')) { sel.ink ||= {}; sel.ink[n.slice(4)] = Number(t.value); }
    else if (n === 'flood') { sel.finishes ||= {}; if (Number(t.value)) sel.finishes.flood = {sides: Number(t.value)}; else delete sel.finishes.flood; }
    else if (n === 'cw' || n === 'ch') { sel.custom[n === 'cw' ? 'w' : 'h'] = Number(t.value); }
    else if (n) sel[n] = t.value;
    if (sel.finishes?.hotFoil && !sel.finishes.hotFoil.colourNames) sel.finishes.hotFoil.colourNames = [c.businessCards.foilColours[2]];
    await render();
    if (n === 'material') sticker?.materialChanged(sel.material);
    // keep the focused control in view after re-render
    const again = n ? root.querySelector(`[name="${n}"][value="${CSS.escape(t.value)}"]`) || root.querySelector(`[name="${n}"]`) : t.dataset.fin && root.querySelector(`[data-fin="${t.dataset.fin}"]`);
    again?.focus({preventScroll: true});
  });
  root.addEventListener('click', e => {
    if (e.target.closest('[data-retry-pvc]')) { pvcFreight.key = ''; render(); return; }
    const b = e.target.closest('[data-go]'); if (!b) return;
    const q = root._quote; if (!q?.ok) return;
    cart.add({id, sel: structuredClone(sel), name: prod.name, image: root.dataset.image, total: q.total, lines: q.lines.map(l => l.label)});
    if (window.gtag) gtag('event', 'add_to_cart', {currency: 'USD', value: q.total, items: [{item_id: id, item_name: prod.name, price: q.total}]});
    if (b.dataset.go === 'checkout') location.href = checkoutUrl;
    else toast(`Added to cart: ${esc(prod.name)} <a href="${checkoutUrl}">Checkout</a>`);
  });
  render();
  if (sticker) sticker.materialChanged(sel.material);
}

// ---------------------------------------------------------------- checkout
async function initCheckout() {
  const root = $('#lqx-checkout'); if (!root) return;
  const quoteIdentity=hash=>{const params=new URLSearchParams(hash.slice(1));return JSON.stringify([params.get('product-quote'),params.get('pvc-quote')]);};
  const initialQuoteIdentity=quoteIdentity(location.hash);
  window.addEventListener('hashchange',()=>{if(quoteIdentity(location.hash)!==initialQuoteIdentity)location.reload();});
  const [c, settings, pays, studio] = await Promise.all([catalog(), fetch('/shop/settings.json?v=42').then(r => r.json()), fetch('/api/shop/payments').then(r => r.json()).catch(() => ({})), fetch('/api/studio/settings').then(r => {if(!r.ok)throw Error('Shipping settings are unavailable. Please reload checkout.');return r.json();})]);
  settings.shipping.freeOver = studio.freeShipping;
  const quoteParams = new URLSearchParams(location.hash.slice(1));
  const productQuote=quoteParams.has('product-quote');
  const quoteToken = productQuote ? quoteParams.get('product-quote') : quoteParams.has('pvc-quote') ? quoteParams.get('pvc-quote') : null;
  const sampleQuantity=new URLSearchParams(location.search).get('sample-kit');
  let quoteItems, initialOffer;
  if(sampleQuantity!==null){
    if(quoteToken!==null||!/^(?:[1-9]|1\d|20)$/.test(sampleQuantity)){root.hidden=false;root.textContent='Choose between 1 and 20 sample kits and open their separate checkout.';return;}
    quoteItems=[{key:'sample-order',id:'sample-kit',sel:{qty:Number(sampleQuantity)},name:'Free Sample Kit',image:'/images/scenes/sample-kit-hands.jpg'}];
  }
  if (quoteToken !== null) {
    try {
      initialOffer=await pvcQuote(quoteToken,productQuote);
      const id=productQuote?initialOffer.id:'bc-pvc';
      quoteItems=[{key:'product-quote',id,sel:initialOffer.sel,[productQuote?'productQuoteToken':'pvcQuoteToken']:quoteToken,name:P.PRODUCTS[id]?.name||'Custom business cards',image:id==='card-config'?'/hero-embossed-green.jpg':'/shop/img/'+id+'.webp'}];
    } catch(error) { root.hidden=false;root.textContent=error.message;return; }
  }
  const checkoutCart = quoteItems ? {get:()=>quoteItems,set:items=>{quoteItems=items;},remove:key=>{quoteItems=quoteItems.filter(it=>it.key!==key);}} : cart;
  const orderKeyName=quoteToken !== null ? 'lqxOrderKey:quote:'+quoteToken : sampleQuantity!==null?'lqxOrderKey:sample:'+sampleQuantity:'lqxOrderKey';
  const pvcQuotes = new Map();
  if(initialOffer) pvcQuotes.set(quoteToken,initialOffer);
  await Promise.all(checkoutCart.get().filter(it=>it.pvcQuoteToken||it.productQuoteToken).map(async it=>{
    const token=it.productQuoteToken||it.pvcQuoteToken;
    if(pvcQuotes.has(token))return;
    try { pvcQuotes.set(token, await pvcQuote(token,!!it.productQuoteToken)); }
    catch(error) { pvcQuotes.set(token, {error:error.message}); }
  }));
  let configPricing;
  if (checkoutCart.get().some(it => it.id === 'card-config')) {
    try {
      await import('/catalog.js');
      await import('/retail-prices.js');
      await import('/pricing.js?v=38');
      configPricing = window.LacqueraPricing;
    } catch (error) {
      console.error('Unable to load card pricing', error);
    }
  }
  const form = $('#lqx-co-form');
  const list = $('#lqx-co-items');
  if(initialOffer){
    list.nextElementSibling.hidden=true;
    const note=document.createElement('p');note.textContent='Custom product quote: configuration and quantity are fixed. Price is in USD and includes free delivery to supported destinations. Valid until '+new Date(initialOffer.expires).toLocaleString()+'.';list.before(note);
  }
  const uploadDialog=$('.lqx-upload-dialog'),uploadError=$('.lqx-upload-error'),uploadSummary=$('.lqx-upload-summary');
  const uploads={front:null,back:null},uploadSequence={front:0,back:0};
  let uploadPending=0,previousArtwork='later';
  const uploadTokens=()=>Object.fromEntries(Object.entries(uploads).filter(([,v])=>v).map(([side,v])=>[side,v.token]));
  const uploadReady=()=>!uploadPending&&!!uploads.front&&$$('.lqx-upload-dialog input[type=file]').every(input=>!input.files.length||uploads[input.dataset.artworkSide]);
  const openUpload=()=>{uploadError.textContent='';if(!uploadDialog.open)uploadDialog.showModal();};
  $('.lqx-upload-open').addEventListener('click',openUpload);
  $('.lqx-upload-cancel').addEventListener('click',()=>uploadDialog.close());
  uploadDialog.addEventListener('close',()=>{if(form.elements.artwork.value==='upload'&&!uploads.front){form.elements.artwork.value=previousArtwork;render();}});
  $$('.lqx-upload-dialog input[type=file]').forEach(input=>{
   const remove=document.createElement('button');remove.type='button';remove.hidden=true;remove.textContent='Remove file';remove.setAttribute('aria-label','Remove '+input.dataset.artworkSide+' file');
   const label=input.parentElement,side=document.createElement('div');label.before(side);side.append(label,remove);
   remove.addEventListener('click',event=>{event.preventDefault();input.value='';input.dispatchEvent(new Event('change',{bubbles:true}));});
   input.addEventListener('change',async()=>{
    const side=input.dataset.artworkSide,seq=++uploadSequence[side],file=input.files[0],status=$(`[data-upload-status="${side}"]`);
    remove.hidden=!file;
    uploads[side]=null;uploadError.textContent='';status.textContent='';
    if(!file)return;
    if(file.size>4*1024*1024){status.textContent='Each file must be 4 MB or smaller.';return;}
    uploadPending++;status.textContent='Uploading…';
    try{
      const response=await fetch('/api/studio/checkout-artwork?'+new URLSearchParams({name:file.name}),{method:'POST',body:file});
      const result=await response.json();
      if(!response.ok)throw Error(result.error||'Upload failed. Please try again.');
      if(seq===uploadSequence[side]){uploads[side]=result;status.textContent='Uploaded: '+result.name;}
    }catch(error){if(seq===uploadSequence[side])status.textContent=error.message||'Upload failed. Please try again.';}
    finally{uploadPending--;}
   });
  });
  $('.lqx-upload-save').addEventListener('click',()=>{
    if(uploadPending){uploadError.textContent='Please wait for the upload to finish.';return;}
    if(!uploadReady()){uploadError.textContent='Upload the front artwork and retry or remove any failed file.';return;}
    form.elements.artwork.value='upload';uploadSummary.textContent=[uploads.front.name,uploads.back?.name].filter(Boolean).join(' · ');
    uploadDialog.close();render();
  });
  const countrySel = form.elements.country;
  let sampleDestinationMode;
  const samplesOnly=()=>checkoutCart.get().length>0&&checkoutCart.get().every(item=>item.id==='sample-kit');
  function updateDestinations(){
    const sample=samplesOnly();if(sample===sampleDestinationMode)return;
    const previous=countrySel.value,entries=sample?sampleDestinations(settings.countries,document.documentElement.lang):settings.countries;
    countrySel.innerHTML=entries.map(k=>`<option value="${k.code}">${esc(k.name)}</option>`).join('');
    countrySel.value=entries.some(entry=>entry.code===previous)?previous:sampleDestinationMode===undefined?'US':'';
    sampleDestinationMode=sample;
  }
  updateDestinations();
  try { const saved = JSON.parse(localStorage.getItem('lqx-buyer') || '{}'); for (const [k, v] of Object.entries(saved)) if (form.elements[k] && v && form.elements[k].type !== 'radio') form.elements[k].value = v; } catch {}
  const sampleCountry=new URLSearchParams(location.search).get('country');
  if(sampleQuantity!==null&&validSampleDestination(sampleCountry))countrySel.value=sampleCountry;

  await Promise.all(checkoutCart.get().map(it => it.productQuoteToken || it.pvcQuoteToken ? undefined
    : it.id === 'card-config' ? configPricing?.prepare(it.sel) : P.prepare(c, it.id, it.sel)));
  function lines() {
    return checkoutCart.get().map(it => {
      if (it.pvcQuoteToken||it.productQuoteToken) {
        const offer=pvcQuotes.get(it.productQuoteToken||it.pvcQuoteToken);
        const invalid=it.productQuoteToken ? it.pvcQuoteToken||it.id!==offer?.id||checkoutCart.get().length!==1 : it.id!=='bc-pvc';
        if(invalid||!offer?.quote||JSON.stringify(it.sel)!==JSON.stringify(offer.sel)) return {it,q:{ok:false,errors:[offer?.error||'This product quote is invalid or changed. Open its separate checkout link.'],total:0,quoted:[],lines:[]}};
        return {it,q:offer.quote};
      }
      if (it.id === 'sample-kit' && !studio.samplesEnabled) return {it, q:{ok:false, errors:['Sample kits are currently unavailable. Please contact the studio.'], total:0, quoted:[], lines:[]}};
      if (it.id !== 'card-config') return {it, q: P.quote(c, it.id, it.sel)};
      const error = !configPricing ? 'Card pricing could not be loaded. Please reload this page.'
        : !it.sel?.tone ? 'This older cart item needs a paper colour. Remove it and configure it again.' : '';
      if (error) return {it, q: {ok:false, errors:[error], total:0, quoted:[], lines:[]}};
      const r = configPricing.calculate(it.sel);
      return {it, q: {ok:r.complete && r.lines.length > 0 && r.subtotal > 0,
        errors:['This selection needs a quotation. Remove it and ask the studio for the full price.'],
        total:r.subtotal, quoted:r.pending, lines:r.lines}};
    });
  }
  function freePvcQuote() {
    const items=lines();
    return items.length===1 && !!(items[0].it.productQuoteToken||items[0].it.pvcQuoteToken) && items[0].q.ok;
  }
  const supportedDestination = () => settings.countries.some(c=>c.code===countrySel.value && c.code!=='OTHER');
  function baseShipping(subtotal) {
    if (freePvcQuote()) return supportedDestination() ? 0 : null;
    if (checkoutCart.get().some(it => it.id === 'bc-pvc' || it.id === 'sample-kit')) return null;
    if (checkoutCart.get().some(it => it.id === 'card-config' && window.LacqueraCatalog?.papers.some(p => p.id === it.sel?.paper && p.family === 'cotton'))) return null;
    const s = settings.shipping;
    const speed = form.elements.speed?.value || 'standard';
    if (speed === 'standard' && s.freeOver && subtotal >= s.freeOver) return 0;
    if (!s.enabled) return null;
    const zone = s.zones.find(z => z.countries.includes(countrySel.value)) || s.zones.find(z => z.countries.includes('*'));
    const rate = zone?.rates?.[speed];
    if (rate == null) return null;
    return rate;
  }
  let freightKey='',freight=null,freightPending=false,freightError='',timer;
  const freightSummary=document.createElement('div');
  freightSummary.className='lqx-checkout-prices';
  freightSummary.setAttribute('aria-live','polite');
  freightSummary.innerHTML='<dl><div><dt>Subtotal</dt><dd data-sub></dd></div><div><dt>Shipping</dt><dd data-ship></dd></div></dl><small></small><dl class="lqx-price-due"><div><dt>Total <small>USD</small></dt><dd data-due></dd></div></dl>';
  const freightNote=freightSummary.querySelector(':scope > small');
  $('#lqx-co-submit').before(freightSummary);
  function shipping(subtotal){return baseShipping(subtotal)??freight?.usd??null;}
  function updateFreight(subtotal){
    const items=checkoutCart.get().map(({id,sel})=>({id,sel}));
    const payload={items,country:countrySel.value};
    const base=baseShipping(subtotal),key=JSON.stringify([base,payload]);
    if(key===freightKey)return;
    freightKey=key;freight=null;freightError='';clearTimeout(timer);
    if(freePvcQuote()&&!supportedDestination()){freightPending=false;freightError='Shipping is unavailable for this destination.';return;}
    freightPending=base==null;
    if(!freightPending)return;
    timer=setTimeout(async()=>{
      try{
        const res=await fetch('/api/shop/freight',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
        const data=await res.json();
        if(!res.ok||!data.quote)throw Error(data.error||'Shipping cannot be estimated for this selection.');
        if(key===freightKey)freight=data.quote;
      }catch(error){if(key===freightKey)freightError=error.message||'Shipping quote unavailable.';}
      if(key===freightKey){freightPending=false;render();}
    },400);
  }
  function render() {
    const L = lines();
    if (!L.length) { root.innerHTML = `<div class="lqx-empty"><h1>Your cart is empty</h1><p class="lqx-lead">Pick a product, choose your options and the price appears straight away.</p><p><a class="lqx-btn" href="/shop/">Browse all products</a></p></div>`; return; }
    updateDestinations();
    list.innerHTML = L.map(({it, q}) => {
      const custom=it.productQuoteToken||it.pvcQuoteToken;
      return `<li><img src="${esc(it.image || '/shop/img/placeholder.jpg')}" alt="" width="72" height="54"><div><h3>${esc(P.PRODUCTS[it.id]?.name || it.name)}</h3>${it.sel?.artworkLink?.includes('/api/studio/admin/media/') ? '<p>Uploaded artwork: '+esc(it.sel.artworkName || 'File attached')+'</p>' : ''}<p>${esc(q.lines?.[0]?.label || '')}</p>${q.lines.slice(1).map(l => `<p>${esc(l.label)}</p>`).join('')}${custom ? `<p>Custom quote · ${q.qty || ''} items · ${q.ok ? 'approximately '+unitUsd(q.total/q.qty)+' USD each' : ''}. ${freePvcQuote() ? 'Free delivery.' : 'Shipping calculated at checkout.'}</p>` : ''}<p>${custom ? '' : `<a href="${it.id === 'card-config' ? '/configure/' : (P.PRODUCTS[it.id]?.path || '/shop/')}">Change options</a> · `}<button type="button" data-remove="${esc(it.key)}">Remove</button></p>${q.ok ? '' : `<p class="lqx-msg is-err">${esc(q.errors[0])}</p>`}</div><div><b>${q.ok ? money(q.total) : '—'}</b>${q.quoted.length ? '<p class="lqx-note">+ items priced at proof</p>' : ''}</div></li>`;
    }).join('');
    const sub = L.reduce((s, x) => s + x.q.total, 0);
    updateFreight(sub);
    const ship = shipping(sub);
    const waiting=freightPending||!!freightError||ship==null;
    freightSummary.classList.toggle('is-calculating',freightPending);
    freightSummary.classList.toggle('is-awaiting-rate',waiting&&!freightPending);
    freightNote.classList.toggle('is-rate-error',!!freightError);
    freightSummary.querySelector('[data-sub]').textContent=money(sub);
    freightSummary.querySelector('[data-ship]').textContent=ship==null?'—':money(ship);
    freightSummary.querySelector('[data-due]').textContent=waiting?(freightPending?'—':'Awaiting shipping'):money(sub+(ship||0));
    freightNote.textContent=freightPending?'Calculating shipping estimate…':freightError||(freePvcQuote()?'Free delivery included.':freight?'Shipping estimate':ship==null?'Shipping estimate unavailable.':'');
    if(freightError){const retry=document.createElement('button');retry.type='button';retry.textContent='Retry quote';retry.onclick=()=>{freightKey='';render();};freightNote.append(' ',retry);}
    const quoted = L.some(x => x.q.quoted.length);
    const total = sub + (ship || 0);
    const online = (pays.stripe || pays.paypal) && total > 0 && L.every(x => x.q.ok);
    const mark = {pay: online, card: online && pays.stripe, paypal: online && pays.paypal};
    const btn = $('#lqx-co-submit'), pp = $('#lqx-co-paypal');
    btn.disabled = waiting || L.some(x => !x.q.ok);
    btn.textContent = mark.card ? `Pay by card · ${money(total)}` : mark.paypal ? `Pay with PayPal · ${money(total)}` : 'Place order (pay after proof)';
    btn.dataset.mode = online ? 'pay' : 'proof';
    btn.dataset.provider = mark.card ? 'stripe' : mark.paypal ? 'paypal' : '';
    pp.hidden = true;
    btn.hidden = !!(mark.paypal && !mark.card);
    if (liveButtons) liveButtons.hidden = waiting || !mark.paypal;
    if (!pp.hidden) pp.textContent = `Pay with PayPal · ${money(total)}`;
    $('#lqx-co-how').hidden=waiting;
    $('#lqx-co-how').textContent = waiting ? '' : online ? samplesOnly() ? `The sample kit is free. Pay ${money(total)} shipping on a secure page. Shipping is based on 300 g per kit and your destination. Dispatch is subject to carrier and service availability.` : `You pay ${money(total)} now on a secure page${quoted ? '; items still priced at proof are billed after we confirm them' : ''}${ship == null ? '; shipping is billed separately once confirmed' : ''}. We email a free digital proof before anything is printed.` : 'Nothing is charged now. Within one business day we email a free digital proof and the final total with a secure payment link. We print once you approve and pay.';
    $('#lqx-speed').hidden = freePvcQuote() || !settings.shipping.enabled;
    root.hidden = false;
  }
  let liveButtons = null;
  if (pays.paypal && checkoutCart.get().length) {
    liveButtons = document.createElement('div');
    liveButtons.className = 'lqx-payment-buttons';
    $('#lqx-co-submit').after(liveButtons);
    const error = $('#lqx-co-error');
    const report = message => { error.textContent = message; error.hidden = false; };
    const sdk = document.createElement('script');
    sdk.src = 'https://www.paypal.com/sdk/js?' + new URLSearchParams({'client-id':pays.paypalClientId,currency:'USD',intent:'capture','enable-funding':'card',components:'buttons'});
    sdk.onerror = () => report('PayPal could not load. Refresh checkout to try again.');
    sdk.onload = async () => {
      let order;
      try {
        await window.paypal.Buttons({
          style:{layout:'vertical',shape:'rect',label:'paypal'},
          onClick:(_,actions) => form.reportValidity() && lines().every(x=>x.q.ok) ? actions.resolve() : actions.reject(),
          createOrder:async () => {
            order = await submitOrder($('#lqx-co-paypal'),'paypal',true);
            const id = order?.paypalOrderId;
            if (!id) throw Error('Unable to start checkout.');
            return id;
          },
          onApprove:async data => {
            const response = await fetch('/api/shop/paypal-capture',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({order:order.order,paypalOrderId:data.orderID})});
            if (!response.ok || !(await response.json()).paid) {
              report('Payment confirmation is pending. Contact the studio with order '+order.order+'.');
              return;
            }
            checkoutCart.set([]); delete sessionStorage[orderKeyName];
            location.assign('/order/thanks/?paid=1&order='+encodeURIComponent(order.order));
          },
          onCancel:() => report('Payment cancelled. Your cart is saved.'),
          onError:() => { if(error.hidden) report('Payment could not be confirmed. Please check your PayPal activity before trying again.'); }
        }).render(liveButtons);
      } catch { sdk.onerror(); }
    };
    document.head.append(sdk);
  }
  if (quoteToken===null && pays.paypalSandbox && checkoutCart.get().length && lines().every(item => item.q.ok)) {
    const panel = document.createElement('section');
    panel.className = 'lqx-sandbox-option';
    panel.innerHTML = '<h3>PayPal Sandbox</h3><p class="lqx-note">Test checkout with a sandbox buyer account. No real charge.</p><div class="sandbox-buttons"></div><p role="status"></p>';
    $('#lqx-co-how').after(panel);
    const message = panel.querySelector('[role=status]');
    const amount = () => {
      if(freightPending||freightError)throw Error("Wait for the shipping estimate.");
      if(form.elements.artwork.value==='upload'&&!uploadReady())throw Error('Finish uploading your artwork before continuing.');
      const items = lines();
      if (!items.length || items.some(item => !item.q.ok)) throw Error('Update your product options and try again.');
      const subtotal = items.reduce((sum,item) => sum + item.q.total, 0);
      return (subtotal + (shipping(subtotal) || 0)).toFixed(2);
    };
    async function receipt(data){
      const res=await fetch('/api/studio/sandbox-receipts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
      if(!res.ok)throw Error('Could not save sandbox order.');
      return res.json();
    }
    async function finish(){
      const data=JSON.parse(sessionStorage.getItem('lacquera-sandbox-paid'));
      panel.querySelector('.sandbox-buttons').hidden=true;
      try{await receipt(data);}catch{
        message.textContent='Payment completed. Refresh to retry saving your order. Capture ID: '+data.capture;
        return;
      }
      sessionStorage.removeItem('lacquera-sandbox-paid');
      checkoutCart.set([]);
      location.assign('/order/thanks/sandbox/?capture='+encodeURIComponent(data.capture));
    }
    if(sessionStorage.getItem('lacquera-sandbox-paid')){render();$('#lqx-co-submit').hidden=true;await finish();return;}
    const sdk = document.createElement('script');
    const {clientId} = await import('/shop/paypal-sandbox.mjs');
    sdk.src = 'https://www.paypal.com/sdk/js?client-id=' + encodeURIComponent(clientId) + '&currency=USD&components=buttons&intent=capture';
    sdk.onerror = () => { message.textContent = 'PayPal Sandbox could not load. Refresh to retry.'; };
    sdk.onload = () => {
      window.paypal.Buttons({
        style:{layout:'vertical',shape:'rect'},
        onClick: (_,actions) => form.reportValidity() ? actions.resolve() : actions.reject(),
        createOrder: async (_,actions) => {
          const value=amount(),items=lines().map(({it,q})=>[P.PRODUCTS[it.id]?.name || it.name,...q.lines.map(line=>line.label)].join(' · ')).join('; ');
          const {id}=await receipt({action:'start',amount:value,items,artwork:lines().filter(({it})=>it.sel?.artworkLink?.includes('/api/studio/admin/media/')).map(({it})=>({link:it.sel.artworkLink,name:it.sel.artworkName||'Uploaded artwork'})),artworkFiles:form.elements.artwork.value==='upload'?uploadTokens():undefined,artworkNotes:form.elements.artwork.value==='upload'?form.elements.artworkNotes.value:undefined});
          sessionStorage.setItem('lacquera-sandbox-key',id);
          return actions.order.create({purchase_units:[{custom_id:id,description:'Lacquera storefront sandbox test',amount:{currency_code:'USD',value}}]});
        },
        onApprove: async (_,actions) => {
          const result = await actions.order.capture();
          const capture = result.purchase_units?.[0]?.payments?.captures?.[0];
          if (capture?.status !== 'COMPLETED') throw Error('Capture not confirmed');
          sessionStorage.setItem('lacquera-sandbox-paid',JSON.stringify({id:result.purchase_units[0].custom_id || sessionStorage.getItem('lacquera-sandbox-key'),capture:capture.id}));
          await finish();
        },
        onCancel: () => { message.textContent = 'Test payment cancelled.'; },
        onError: () => { message.textContent = 'Sandbox payment could not be completed. Check your sandbox account and retry.'; }
      }).render(panel.querySelector('.sandbox-buttons')).catch(sdk.onerror);
    };
    document.head.append(sdk);
  }
  form.elements.postcode.addEventListener('input',render);
  list.addEventListener('click', e => { const b = e.target.closest('[data-remove]'); if (b) { checkoutCart.remove(b.dataset.remove); render(); } });
  form.addEventListener('change', e => {
    if(e.target.name==='artwork'){
      if(e.target.value==='upload')openUpload();else previousArtwork=e.target.value;
    }
    if (['country', 'speed', 'artwork'].includes(e.target.name)) render();
    $('#lqx-link').hidden = form.elements.artwork.value !== 'link';
  });
  $('#lqx-co-paypal').addEventListener('click', () => submitOrder($('#lqx-co-paypal'), 'paypal'));
  form.addEventListener('submit', e => { e.preventDefault(); submitOrder($('#lqx-co-submit'), $('#lqx-co-submit').dataset.provider); });
  async function submitOrder(btn, provider, popup=false) {
    if (!popup && provider==='paypal') return;
    const err = $('#lqx-co-error'); err.hidden = true;
    if (lines().some(x => !x.q.ok)) { err.textContent = 'Remove or update the items that need attention before continuing.'; err.hidden = false; return; }
    if(form.elements.artwork.value==='upload'&&!uploadReady()){err.textContent='Finish uploading your artwork before continuing.';err.hidden=false;openUpload();return;}
    if (!form.reportValidity() || freightPending || freightError || shipping(lines().reduce((sum,x)=>sum+x.q.total,0))===null) return;
    const fd = Object.fromEntries(new FormData(form));
    try { localStorage.setItem('lqx-buyer', JSON.stringify({name: fd.name, email: fd.email, country: fd.country, address: fd.address, city: fd.city, postcode: fd.postcode, phone: fd.phone})); } catch {}
    btn.disabled = true; const label = btn.textContent; btn.textContent = 'Sending…';
    try {
      const subtotal=lines().reduce((sum,x)=>sum+x.q.total,0), expectedShipping=shipping(subtotal);
      const res = await fetch('/api/shop/order', {method: 'POST', headers: {'Content-Type': 'application/json'}, credentials: 'same-origin',
        body: JSON.stringify({clientId: sessionStorage[orderKeyName] ||= crypto.randomUUID(), mode: $('#lqx-co-submit').dataset.mode, provider, expectedTotal: Math.round((subtotal+(expectedShipping||0))*100)/100, expectedShipping, items: checkoutCart.get().map(i => ({id: i.id, sel: i.sel, ...(i.pvcQuoteToken ? {pvcQuoteToken:i.pvcQuoteToken} : {}),...(i.productQuoteToken ? {productQuoteToken:i.productQuoteToken} : {})})), customer: fd, artworkFiles:fd.artwork==='upload'?uploadTokens():undefined})});
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'The order could not be sent. Please try again, or email the studio.');
      if (window.gtag) gtag('event', 'begin_checkout', {currency: 'USD', value: data.total});
      if (popup) { btn.disabled=false; btn.textContent=label; return data; }
      checkoutCart.set([]); delete sessionStorage[orderKeyName];
      location.href = data.payUrl || `/order/thanks/?order=${encodeURIComponent(data.order)}`;
    } catch (x) { err.textContent = x.message; err.hidden = false; btn.disabled = false; btn.textContent = label; }
  }
  render();
}

function initThanks() {
  const el = $('#lqx-order-no'); if (!el) return;
  const id = new URLSearchParams(location.search).get('order'); if (id) el.textContent = id;
  if (new URLSearchParams(location.search).get('paid') === '0') {
    const notice = document.createElement('p');
    notice.className = 'lqx-msg is-err';
    notice.textContent = 'Payment was not confirmed. If PayPal shows a charge, please contact the studio with your order number before trying again.';
    el.closest('.lqx-lead').after(notice);
  }
}

function initGallery() {
  $$('.lqx-thumbs button').forEach(b => b.addEventListener('click', () => {
    const main = $('.lqx-gallery > img'); main.src = b.dataset.src; main.alt = b.dataset.alt || main.alt;
    $$('.lqx-thumbs button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  }));
}

fetch('/api/studio/settings').then(r=>{if(!r.ok)throw Error('Studio settings unavailable');return r.json();}).then(data=>{
 if(data.contactEmail)document.querySelectorAll('a[href^="mailto:lacqueras@gmail.com"]').forEach(a=>{a.href=a.getAttribute('href').replace('mailto:lacqueras@gmail.com','mailto:'+data.contactEmail);if(a.textContent.trim()==='lacqueras@gmail.com')a.textContent=data.contactEmail;});
 if(data.announcement&&!document.querySelector('[data-studio-announcement]')){const banner=document.createElement('div');banner.dataset.studioAnnouncement='';banner.setAttribute('role','status');banner.textContent=data.announcement;banner.style.cssText='padding:10px 20px;text-align:center;background:#101e3a;color:white;font:14px/1.5 system-ui';document.body.prepend(banner);}
}).catch(error=>console.error('Studio settings unavailable',error));
initNav(); initSearch(); updateCount(); initGallery(); initConfigurator(); initCheckout().catch(error=>{const root=$('#lqx-checkout');if(root){root.hidden=false;root.textContent=error.message;}console.error('Checkout unavailable',error);}); initThanks();
