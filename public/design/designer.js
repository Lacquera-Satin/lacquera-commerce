(() => {
'use strict';
const root = document.getElementById('designer');
if (!root) return;

const DPI = 300, BLEED = 37.5, TW = 1050, TH = 600; // trim 3.5 x 2 in, bleed 0.125 in
const KEY = 'lqx-design-v1';
const FONTS = ['Manrope', 'Helvetica Neue', 'Arial', 'Georgia', 'Palatino', 'Times New Roman', 'Trebuchet MS', 'Courier New'];
const $ = (s, r = root) => r.querySelector(s);
const uid = () => Math.random().toString(36).slice(2, 9);
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

const state = {
  orient: 'landscape', side: 'front', sel: null, guides: true,
  bg: {front: '#ffffff', back: '#ffffff'}, els: {front: [], back: []},
  det: {name: '', title: '', company: '', phone: '', email: '', website: '', address: ''},
};
let undo = [], redo = [], tplId = '';
const imgCache = new Map();

const dims = (o = state.orient) => o === 'landscape' ? {w: TW + 2 * BLEED, h: TH + 2 * BLEED} : {w: TH + 2 * BLEED, h: TW + 2 * BLEED};
const PH = {name: 'Your Name', title: 'Job Title', company: 'Company', phone: '+1 555 010 0199', email: 'you@company.com', website: 'company.com', address: '12 Main Street, City'};

/* ---------- templates (coordinates in full-bleed canvas px) ---------- */
const T = (field, text, x, y, size, o = {}) => ({type: 'text', field, text, x, y, size, font: 'Manrope', weight: 400, color: '#1f2433', align: 'left', italic: false, ...o});
const R = (x, y, w, h, fill, o = {}) => ({type: 'rect', x, y, w, h, fill, radius: 0, ...o});
const O = BLEED;
const TEMPLATES = [
  {id: 'classic', name: 'Classic', orient: 'landscape', industries: ['all'], build: () => ({
    bg: ['#faf7f0', '#faf7f0'],
    front: [T('name', 'Your Name', O + 70, O + 150, 58, {font: 'Georgia', weight: 700}), T('title', 'Job Title', O + 70, O + 225, 28, {font: 'Georgia', italic: true, color: '#6b6354'}),
      R(O + 70, O + 285, 90, 4, '#a47a2c'),
      T('phone', '+1 555 010 0199', O + 70, O + 345, 26), T('email', 'you@company.com', O + 70, O + 385, 26), T('website', 'company.com', O + 70, O + 425, 26)],
    back: [T('company', 'Company', O + 525, O + 255, 64, {font: 'Georgia', weight: 700, align: 'center'}), R(O + 465, O + 345, 120, 4, '#a47a2c')]})},
  {id: 'midnight', name: 'Midnight', orient: 'landscape', industries: ['all'], build: () => ({
    bg: ['#141c30', '#141c30'],
    front: [T('name', 'Your Name', O + 70, O + 120, 60, {weight: 800, color: '#ffffff'}), T('title', 'Job Title', O + 70, O + 200, 28, {color: '#c9a45c', weight: 600}),
      T('phone', '+1 555 010 0199', O + 70, O + 380, 26, {color: '#d8dbe6'}), T('email', 'you@company.com', O + 70, O + 420, 26, {color: '#d8dbe6'}), T('website', 'company.com', O + 70, O + 460, 26, {color: '#d8dbe6'})],
    back: [R(O + 465, O + 190, 120, 6, '#c9a45c'), T('company', 'Company', O + 525, O + 250, 62, {weight: 800, color: '#ffffff', align: 'center'})]})},
  {id: 'band', name: 'Colour band', orient: 'landscape', industries: ['creative', 'all'], build: () => ({
    bg: ['#ffffff', '#1f6f5c'],
    front: [R(0, 0, 330, 675, '#1f6f5c'), T('company', 'Company', 165, 300, 40, {weight: 800, color: '#ffffff', align: 'center'}),
      T('name', 'Your Name', 380, 190, 54, {weight: 800}), T('title', 'Job Title', 380, 262, 26, {color: '#1f6f5c', weight: 600}),
      T('phone', '+1 555 010 0199', 380, 380, 25), T('email', 'you@company.com', 380, 418, 25), T('website', 'company.com', 380, 456, 25), T('address', '12 Main Street, City', 380, 494, 25, {color: '#5a6070'})],
    back: [T('company', 'Company', 562, 300, 70, {weight: 800, color: '#ffffff', align: 'center'})]})},
  {id: 'minimal', name: 'Minimal', orient: 'landscape', industries: ['all'], build: () => ({
    bg: ['#ffffff', '#ffffff'],
    front: [T('name', 'Your Name', O + 60, O + 60, 40, {weight: 700}), T('title', 'Job Title', O + 60, O + 112, 24, {color: '#777c8a'}),
      T('phone', '+1 555 010 0199', O + 60, O + 405, 24), T('email', 'you@company.com', O + 60, O + 440, 24), T('website', 'company.com', O + 60, O + 475, 24)],
    back: [R(O + 500, O + 280, 50, 50, '#141c30', {radius: 25})]})},
  {id: 'gold', name: 'Gold frame', orient: 'landscape', industries: ['finance', 'law', 'all'], build: () => ({
    bg: ['#0f1a2b', '#0f1a2b'],
    front: [R(O + 25, O + 25, 1000, 550, 'rgba(0,0,0,0)', {stroke: '#c9a45c', sw: 3}), T('name', 'Your Name', 562, O + 190, 56, {font: 'Georgia', color: '#f4e7c5', align: 'center'}),
      R(O + 465, O + 275, 120, 3, '#c9a45c'), T('title', 'Job Title', 562, O + 305, 26, {font: 'Georgia', italic: true, color: '#c9a45c', align: 'center'}),
      T('phone', '+1 555 010 0199', 562, O + 400, 24, {color: '#e8e2d0', align: 'center'}), T('email', 'you@company.com', 562, O + 435, 24, {color: '#e8e2d0', align: 'center'})],
    back: [T('company', 'Company', 562, 300, 60, {font: 'Georgia', color: '#f4e7c5', align: 'center'}), R(O + 465, O + 390, 120, 3, '#c9a45c')]})},
  {id: 'bold', name: 'Bold type', orient: 'landscape', industries: ['creative', 'all'], build: () => ({
    bg: ['#f2c94c', '#141c30'],
    front: [T('name', 'YOUR\nNAME', O + 60, O + 70, 120, {weight: 800, color: '#141c30'}), T('title', 'Job Title', O + 60, O + 360, 30, {weight: 700, color: '#141c30'}),
      T('phone', '+1 555 010 0199', O + 60, O + 450, 24, {color: '#141c30'}), T('email', 'you@company.com', O + 60, O + 485, 24, {color: '#141c30'})],
    back: [T('company', 'Company', 562, 300, 74, {weight: 800, color: '#f2c94c', align: 'center'})]})},
  {id: 'p-classic', name: 'Portrait classic', orient: 'portrait', industries: ['all'], build: () => ({
    bg: ['#faf7f0', '#faf7f0'],
    front: [T('name', 'Your Name', 337, O + 130, 50, {font: 'Georgia', weight: 700, align: 'center'}), T('title', 'Job Title', 337, O + 200, 26, {font: 'Georgia', italic: true, color: '#6b6354', align: 'center'}),
      R(O + 262, O + 270, 80, 4, '#a47a2c'),
      T('phone', '+1 555 010 0199', 337, O + 640, 24, {align: 'center'}), T('email', 'you@company.com', 337, O + 676, 24, {align: 'center'}), T('website', 'company.com', 337, O + 712, 24, {align: 'center'})],
    back: [T('company', 'Company', 337, 560, 52, {font: 'Georgia', weight: 700, align: 'center'})]})},
  {id: 'p-dark', name: 'Portrait dark', orient: 'portrait', industries: ['all'], build: () => ({
    bg: ['#141c30', '#c9a45c'],
    front: [R(O + 60, O + 100, 6, 70, '#c9a45c'), T('name', 'Your Name', O + 90, O + 90, 46, {weight: 800, color: '#ffffff'}), T('title', 'Job Title', O + 90, O + 150, 24, {color: '#c9a45c', weight: 600}),
      T('phone', '+1 555 010 0199', O + 60, O + 650, 24, {color: '#d8dbe6'}), T('email', 'you@company.com', O + 60, O + 686, 24, {color: '#d8dbe6'}), T('website', 'company.com', O + 60, O + 722, 24, {color: '#d8dbe6'})],
    back: [T('company', 'Company', 337, 560, 54, {weight: 800, color: '#141c30', align: 'center'})]})},
  {id: 'p-band', name: 'Portrait band', orient: 'portrait', industries: ['creative', 'all'], build: () => ({
    bg: ['#ffffff', '#1f6f5c'],
    front: [R(0, 0, 675, 260, '#1f6f5c'), T('company', 'Company', 337, 110, 40, {weight: 800, color: '#ffffff', align: 'center'}),
      T('name', 'Your Name', 337, 330, 50, {weight: 800, align: 'center'}), T('title', 'Job Title', 337, 400, 26, {color: '#1f6f5c', weight: 600, align: 'center'}),
      T('phone', '+1 555 010 0199', 337, 640, 24, {align: 'center'}), T('email', 'you@company.com', 337, 676, 24, {align: 'center'}), T('website', 'company.com', 337, 712, 24, {align: 'center'})],
    back: [T('company', 'Company', 337, 560, 56, {weight: 800, color: '#ffffff', align: 'center'})]})},
];
const INDUSTRIES = [['all', 'All'], ['creative', 'Creative'], ['finance', 'Finance'], ['law', 'Law']];

/* ---------- drawing ---------- */
function measure(ctx, e) {
  ctx.font = `${e.italic ? 'italic ' : ''}${e.weight} ${e.size}px "${e.font}", sans-serif`;
  const lines = String(e.text || ' ').split('\n');
  const w = Math.max(...lines.map(l => ctx.measureText(l).width));
  return {lines, w, h: lines.length * e.size * 1.2};
}
function box(ctx, e) {
  if (e.type !== 'text') return {x: e.x, y: e.y, w: e.w, h: e.h};
  const m = measure(ctx, e), x = e.align === 'center' ? e.x - m.w / 2 : e.align === 'right' ? e.x - m.w : e.x;
  return {x, y: e.y, w: m.w, h: m.h};
}
function getImg(src, cb) {
  let i = imgCache.get(src);
  if (i) return i.complete ? i : null;
  i = new Image(); i.onload = cb; i.src = src; imgCache.set(src, i);
  return null;
}
function draw(ctx, side, opt = {}) {
  const {w, h} = dims();
  ctx.save();
  ctx.fillStyle = state.bg[side]; ctx.fillRect(0, 0, w, h);
  for (const e of state.els[side]) {
    ctx.save();
    if (e.type === 'text') {
      const m = measure(ctx, e);
      ctx.fillStyle = e.color; ctx.textBaseline = 'top'; ctx.textAlign = e.align;
      m.lines.forEach((l, i) => ctx.fillText(l, e.x, e.y + i * e.size * 1.2 + e.size * 0.1));
    } else if (e.type === 'rect' || e.type === 'ellipse') {
      ctx.beginPath();
      if (e.type === 'ellipse') ctx.ellipse(e.x + e.w / 2, e.y + e.h / 2, Math.abs(e.w / 2), Math.abs(e.h / 2), 0, 0, Math.PI * 2);
      else if (e.radius && ctx.roundRect) ctx.roundRect(e.x, e.y, e.w, e.h, Math.min(e.radius, Math.abs(e.w) / 2, Math.abs(e.h) / 2));
      else ctx.rect(e.x, e.y, e.w, e.h);
      ctx.fillStyle = e.fill; ctx.fill();
      if (e.stroke) { ctx.strokeStyle = e.stroke; ctx.lineWidth = e.sw || 3; ctx.stroke(); }
    } else if (e.type === 'img') {
      const im = getImg(e.src, opt.redraw);
      if (im) ctx.drawImage(im, e.x, e.y, e.w, e.h);
    }
    ctx.restore();
  }
  if (!opt.clean) {
    if (state.guides) {
      ctx.lineWidth = 2; ctx.setLineDash([10, 8]);
      ctx.strokeStyle = 'rgba(214,40,40,.9)'; ctx.strokeRect(BLEED, BLEED, w - 2 * BLEED, h - 2 * BLEED);
      ctx.strokeStyle = 'rgba(30,130,230,.9)'; ctx.strokeRect(BLEED + 30, BLEED + 30, w - 2 * BLEED - 60, h - 2 * BLEED - 60);
      ctx.setLineDash([]);
    }
    const e = state.els[side].find(x => x.id === state.sel);
    if (e) {
      const b = box(ctx, e);
      ctx.strokeStyle = '#2a7bf6'; ctx.lineWidth = 3; ctx.strokeRect(b.x, b.y, b.w, b.h);
      ctx.fillStyle = '#fff'; ctx.fillRect(b.x + b.w - 12, b.y + b.h - 12, 24, 24); ctx.strokeRect(b.x + b.w - 12, b.y + b.h - 12, 24, 24);
    }
  }
  ctx.restore();
}

/* ---------- state helpers ---------- */
const cur = () => state.els[state.side];
const selEl = () => cur().find(e => e.id === state.sel);
const snap = () => JSON.stringify({o: state.orient, bg: state.bg, els: state.els, det: state.det, t: tplId});
function commit() {
  const s = snap();
  if (undo.length && undo[undo.length - 1] === s) return;
  undo.push(s); if (undo.length > 60) undo.shift(); redo = [];
  try { localStorage.setItem(KEY, s); } catch {}
  syncUi();
}
function restore(s) {
  const d = JSON.parse(s);
  state.orient = d.o; state.bg = d.bg; state.els = d.els; state.det = d.det; tplId = d.t || ''; state.sel = null;
  sizeCanvas(); render(); syncUi(true);
}
const withIds = a => a.map(e => ({id: uid(), ...e}));
function loadTemplate(t) {
  const d = t.build();
  undo = []; redo = [];
  state.orient = t.orient; state.side = 'front'; state.sel = null; tplId = t.id;
  state.bg = {front: d.bg[0], back: d.bg[1]};
  state.els = {front: withIds(d.front), back: withIds(d.back)};
  applyDetails();
  sizeCanvas(); render(); commit(); syncUi(true);
}
function blank(orient) {
  undo = []; redo = [];
  state.orient = orient; state.side = 'front'; state.sel = null; tplId = '';
  state.bg = {front: '#ffffff', back: '#ffffff'}; state.els = {front: [], back: []};
  sizeCanvas(); render(); commit(); syncUi(true);
}
function applyDetails() {
  for (const side of ['front', 'back']) for (const e of state.els[side]) if (e.type === 'text' && e.field) e.text = state.det[e.field] || PH[e.field];
}

/* ---------- DOM ---------- */
root.innerHTML = `
<div class="dz-gallery" id="dz-gallery">
  <div class="dz-bar"><div class="dz-seg" id="dz-orient"><button data-o="all" class="on">All</button><button data-o="landscape">Landscape</button><button data-o="portrait">Portrait</button></div>
  <div class="dz-seg" id="dz-ind">${INDUSTRIES.map(([k, l], i) => `<button data-i="${k}" class="${i ? '' : 'on'}">${l}</button>`).join('')}</div></div>
  <div class="dz-grid" id="dz-grid"></div>
  <div class="dz-blank"><span>Prefer a clean slate?</span><button class="dz-btn" data-blank="landscape">Start blank · landscape</button><button class="dz-btn" data-blank="portrait">Start blank · portrait</button><button class="dz-btn" id="dz-resume" hidden>Continue my last design</button></div>
</div>
<div class="dz-editor" id="dz-editor" hidden>
  <div class="dz-top">
    <button class="dz-btn" id="dz-back">← Templates</button>
    <div class="dz-seg" id="dz-side"><button data-s="front" class="on">Front</button><button data-s="back">Back</button></div>
    <span class="dz-grow"></span>
    <button class="dz-btn" id="dz-undo" title="Undo">↶</button><button class="dz-btn" id="dz-redo" title="Redo">↷</button>
    <label class="dz-chk"><input type="checkbox" id="dz-guides" checked> Print guides</label>
  </div>
  <div class="dz-main">
    <aside class="dz-left">
      <h3>Your details</h3>
      <div class="dz-fields">${Object.keys(PH).map(k => `<label>${k[0].toUpperCase() + k.slice(1)}<input data-det="${k}" placeholder="${PH[k]}" maxlength="80" autocomplete="off"></label>`).join('')}</div>
      <h3>Add</h3>
      <div class="dz-add"><button class="dz-btn" data-add="text">Text</button><button class="dz-btn" data-add="rect">Rectangle</button><button class="dz-btn" data-add="ellipse">Circle</button><button class="dz-btn" data-add="line">Line</button><label class="dz-btn dz-file">Logo / image<input type="file" id="dz-file" accept="image/png,image/jpeg,image/svg+xml,image/webp" hidden></label></div>
      <h3>Background</h3><input type="color" id="dz-bg" aria-label="Background colour">
    </aside>
    <section class="dz-stage"><div class="dz-canvaswrap"><canvas id="dz-canvas"></canvas></div>
      <p class="dz-legend"><i class="r"></i>Trim line (card edge) <i class="b"></i>Safe area. Keep text inside it. The outer margin is bleed.</p></section>
    <aside class="dz-right">
      <div id="dz-props"><p class="dz-hint">Tap an item on the card to edit it. Drag to move; drag the corner square to resize.</p></div>
    </aside>
  </div>
  <div class="dz-foot">
    <button class="dz-btn" id="dz-png">Download PNG</button>
    <button class="dz-btn" id="dz-pdf">Download print-ready PDF</button>
    <button class="dz-btn dz-primary" id="dz-order">Order these cards →</button>
    <span id="dz-msg" role="status"></span>
  </div>
</div>`;

const canvas = $('#dz-canvas'), ctx = canvas.getContext('2d');
function sizeCanvas() { const d = dims(); canvas.width = d.w; canvas.height = d.h; canvas.style.aspectRatio = `${d.w}/${d.h}`; }
function render() { draw(ctx, state.side, {redraw: render}); }

/* gallery */
let fOrient = 'all', fInd = 'all';
function thumb(t) {
  const prev = {...state, bg: state.bg, els: state.els, orient: state.orient};
  const s0 = JSON.stringify([state.orient, state.bg, state.els, state.guides]);
  const d = t.build();
  state.orient = t.orient; state.bg = {front: d.bg[0], back: d.bg[1]}; state.els = {front: withIds(d.front), back: withIds(d.back)}; state.guides = false;
  const c = document.createElement('canvas'), dm = dims(); c.width = dm.w; c.height = dm.h;
  const dd = {...PH}; for (const e of state.els.front) if (e.field) e.text = dd[e.field];
  draw(c.getContext('2d'), 'front', {clean: true, redraw() {}});
  const [o, b, e, g] = JSON.parse(s0); state.orient = o; state.bg = b; state.els = e; state.guides = g;
  return c;
}
function buildGallery() {
  const g = $('#dz-grid'); g.textContent = '';
  for (const t of TEMPLATES) {
    if (fOrient !== 'all' && t.orient !== fOrient) continue;
    if (fInd !== 'all' && !t.industries.includes(fInd)) continue;
    const b = document.createElement('button'); b.className = 'dz-card'; b.type = 'button';
    const c = thumb(t); c.setAttribute('aria-hidden', 'true'); b.append(c);
    const sp = document.createElement('span'); sp.textContent = t.name; b.append(sp);
    b.onclick = () => { loadTemplate(t); show('editor'); };
    g.append(b);
  }
}
function show(which) {
  $('#dz-gallery').hidden = which !== 'gallery'; $('#dz-editor').hidden = which !== 'editor';
  if (which === 'editor') { sizeCanvas(); render(); } else buildGallery();
  root.scrollIntoView({block: 'start', behavior: 'smooth'});
}
$('#dz-orient').onclick = e => { const b = e.target.closest('button'); if (!b) return; fOrient = b.dataset.o; [...e.currentTarget.children].forEach(x => x.classList.toggle('on', x === b)); buildGallery(); };
$('#dz-ind').onclick = e => { const b = e.target.closest('button'); if (!b) return; fInd = b.dataset.i; [...e.currentTarget.children].forEach(x => x.classList.toggle('on', x === b)); buildGallery(); };
root.querySelectorAll('[data-blank]').forEach(b => b.onclick = () => { blank(b.dataset.blank); show('editor'); });
$('#dz-back').onclick = () => show('gallery');

/* side, guides, undo */
$('#dz-side').onclick = e => { const b = e.target.closest('button'); if (!b) return; state.side = b.dataset.s; state.sel = null; [...e.currentTarget.children].forEach(x => x.classList.toggle('on', x === b)); syncUi(true); render(); };
$('#dz-guides').onchange = e => { state.guides = e.target.checked; render(); };
$('#dz-undo').onclick = () => { if (undo.length < 2) return; redo.push(undo.pop()); restore(undo[undo.length - 1]); };
$('#dz-redo').onclick = () => { if (!redo.length) return; const s = redo.pop(); undo.push(s); restore(s); };

/* details */
root.querySelectorAll('[data-det]').forEach(i => i.oninput = () => { state.det[i.dataset.det] = i.value; applyDetails(); render(); clearTimeout(i._t); i._t = setTimeout(commit, 500); });
$('#dz-bg').oninput = e => { state.bg[state.side] = e.target.value; render(); clearTimeout(e.target._t); e.target._t = setTimeout(commit, 400); };

/* add elements */
const center = () => { const d = dims(); return {cx: d.w / 2, cy: d.h / 2}; };
function addEl(e) { e.id = uid(); cur().push(e); state.sel = e.id; render(); commit(); syncUi(true); }
root.querySelectorAll('[data-add]').forEach(b => b.onclick = () => {
  const {cx, cy} = center(), k = b.dataset.add;
  if (k === 'text') addEl({type: 'text', text: 'Your text', x: cx, y: cy - 20, size: 40, font: 'Manrope', weight: 400, color: '#1f2433', align: 'center', italic: false});
  if (k === 'rect') addEl({type: 'rect', x: cx - 100, y: cy - 60, w: 200, h: 120, fill: '#c9a45c', radius: 0});
  if (k === 'ellipse') addEl({type: 'ellipse', x: cx - 70, y: cy - 70, w: 140, h: 140, fill: '#c9a45c'});
  if (k === 'line') addEl({type: 'rect', x: cx - 150, y: cy - 2, w: 300, h: 4, fill: '#1f2433', radius: 0});
});
$('#dz-file').onchange = e => {
  const f = e.target.files[0]; e.target.value = '';
  if (!f) return;
  if (f.size > 4e6) return say('Please choose an image under 4 MB.');
  const r = new FileReader();
  r.onload = () => {
    const im = new Image();
    im.onload = () => {
      // shrink big uploads so the saved design stays small
      const k = Math.min(1, 1200 / Math.max(im.width, im.height)), c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      const src = c.toDataURL(f.type === 'image/jpeg' ? 'image/jpeg' : 'image/png', .9);
      const d = dims(), s = Math.min(300 / c.width, 300 / c.height);
      addEl({type: 'img', src, x: d.w / 2 - c.width * s / 2, y: d.h / 2 - c.height * s / 2, w: c.width * s, h: c.height * s});
    };
    im.onerror = () => say('That image could not be read.');
    im.src = r.result;
  };
  r.readAsDataURL(f);
};

/* properties panel */
function field(label, html) { return `<label class="dz-p">${label}${html}</label>`; }
function syncUi(rebuild) {
  $('#dz-undo').disabled = undo.length < 2; $('#dz-redo').disabled = !redo.length;
  $('#dz-bg').value = state.bg[state.side];
  root.querySelectorAll('[data-det]').forEach(i => { if (document.activeElement !== i) i.value = state.det[i.dataset.det] || ''; });
  if (!rebuild) return;
  const p = $('#dz-props'), e = selEl();
  if (!e) { p.innerHTML = '<p class="dz-hint">Tap an item on the card to edit it. Drag to move; drag the corner square to resize.</p>'; return; }
  let h = '';
  if (e.type === 'text') {
    h += field('Text', `<textarea data-k="text" rows="3" maxlength="300">${e.text.replace(/</g, '&lt;')}</textarea>`);
    h += field('Font', `<select data-k="font">${FONTS.map(f => `<option${f === e.font ? ' selected' : ''}>${f}</option>`).join('')}</select>`);
    h += field('Size', `<input type="range" data-k="size" min="14" max="160" value="${e.size}">`);
    h += `<div class="dz-row"><label class="dz-chk"><input type="checkbox" data-k="weight" ${e.weight >= 700 ? 'checked' : ''}> Bold</label><label class="dz-chk"><input type="checkbox" data-k="italic" ${e.italic ? 'checked' : ''}> Italic</label></div>`;
    h += field('Align', `<select data-k="align">${['left', 'center', 'right'].map(a => `<option${a === e.align ? ' selected' : ''}>${a}</option>`).join('')}</select>`);
    h += field('Colour', `<input type="color" data-k="color" value="${e.color}">`);
  } else if (e.type === 'rect' || e.type === 'ellipse') {
    h += field('Fill', `<input type="color" data-k="fill" value="${/^#/.test(e.fill) ? e.fill : '#ffffff'}">`);
    if (e.type === 'rect') h += field('Corner radius', `<input type="range" data-k="radius" min="0" max="120" value="${e.radius || 0}">`);
  } else h += '<p class="dz-hint">Drag the corner square to resize the image.</p>';
  h += `<div class="dz-row"><button class="dz-btn" data-act="dup">Duplicate</button><button class="dz-btn" data-act="front">Bring forward</button><button class="dz-btn" data-act="backw">Send back</button><button class="dz-btn" data-act="del">Delete</button></div>`;
  p.innerHTML = h;
}
$('#dz-props').addEventListener('input', ev => {
  const e = selEl(), t = ev.target, k = t.dataset.k;
  if (!e || !k) return;
  e[k] = k === 'size' || k === 'radius' ? +t.value : k === 'weight' ? (t.checked ? 700 : 400) : k === 'italic' ? t.checked : t.value;
  if (k === 'text') delete e.field;
  render(); clearTimeout(t._t); t._t = setTimeout(commit, 400);
});
$('#dz-props').addEventListener('click', ev => {
  const a = ev.target.dataset.act, e = selEl(), arr = cur();
  if (!a || !e) return;
  const i = arr.indexOf(e);
  if (a === 'del') { arr.splice(i, 1); state.sel = null; }
  if (a === 'dup') { const c = {...e, id: uid(), x: e.x + 30, y: e.y + 30}; delete c.field; arr.push(c); state.sel = c.id; }
  if (a === 'front' && i < arr.length - 1) [arr[i], arr[i + 1]] = [arr[i + 1], arr[i]];
  if (a === 'backw' && i > 0) [arr[i], arr[i - 1]] = [arr[i - 1], arr[i]];
  render(); commit(); syncUi(true);
});

/* pointer interaction */
let drag = null;
const pt = ev => { const r = canvas.getBoundingClientRect(); return {x: (ev.clientX - r.left) * canvas.width / r.width, y: (ev.clientY - r.top) * canvas.height / r.height}; };
canvas.addEventListener('pointerdown', ev => {
  const p = pt(ev), arr = cur();
  const s = selEl();
  if (s) { const b = box(ctx, s); if (Math.abs(p.x - (b.x + b.w)) < 30 && Math.abs(p.y - (b.y + b.h)) < 30) { drag = {mode: 'size', e: s, p, o: {...s}, b}; canvas.setPointerCapture(ev.pointerId); return; } }
  let hit = null;
  for (let i = arr.length - 1; i >= 0; i--) { const b = box(ctx, arr[i]); if (p.x >= b.x - 6 && p.x <= b.x + b.w + 6 && p.y >= b.y - 6 && p.y <= b.y + b.h + 6) { hit = arr[i]; break; } }
  const changed = (hit && hit.id) !== state.sel;
  state.sel = hit ? hit.id : null;
  if (hit) { drag = {mode: 'move', e: hit, p, o: {...hit}}; canvas.setPointerCapture(ev.pointerId); }
  render(); if (changed) syncUi(true);
});
canvas.addEventListener('pointermove', ev => {
  if (!drag) return;
  const p = pt(ev), dx = p.x - drag.p.x, dy = p.y - drag.p.y, e = drag.e, o = drag.o;
  if (drag.mode === 'move') { e.x = o.x + dx; e.y = o.y + dy; }
  else if (e.type === 'text') e.size = clamp(Math.round(o.size * (1 + dx / Math.max(80, drag.b.w))), 14, 200);
  else if (e.type === 'img') { const k = Math.max(.05, (o.w + dx) / o.w); e.w = o.w * k; e.h = o.h * k; }
  else { e.w = o.w + dx; e.h = o.h + dy; }
  render();
});
const endDrag = () => { if (drag) { drag = null; commit(); syncUi(true); } };
canvas.addEventListener('pointerup', endDrag); canvas.addEventListener('pointercancel', endDrag);
canvas.addEventListener('dblclick', () => { const t = $('[data-k="text"]'); if (t) t.focus(); });
document.addEventListener('keydown', ev => {
  const e = selEl();
  if (!e || root.hidden || $('#dz-editor').hidden || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
  const st = ev.shiftKey ? 10 : 2;
  if (ev.key === 'Delete' || ev.key === 'Backspace') { cur().splice(cur().indexOf(e), 1); state.sel = null; }
  else if (ev.key.startsWith('Arrow')) { e.x += ev.key === 'ArrowRight' ? st : ev.key === 'ArrowLeft' ? -st : 0; e.y += ev.key === 'ArrowDown' ? st : ev.key === 'ArrowUp' ? -st : 0; }
  else return;
  ev.preventDefault(); render(); commit(); syncUi(true);
});

/* export */
const say = m => { $('#dz-msg').textContent = m; };
function renderSide(side, type, q) {
  const c = document.createElement('canvas'), d = dims(); c.width = d.w; c.height = d.h;
  draw(c.getContext('2d'), side, {clean: true, redraw() {}});
  return c;
}
const toBlob = (c, type, q) => new Promise(r => c.toBlob(r, type, q));
const dl = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
async function allImagesReady() {
  const srcs = ['front', 'back'].flatMap(s => state.els[s].filter(e => e.type === 'img').map(e => e.src));
  await Promise.all(srcs.map(s => new Promise(r => { const i = imgCache.get(s) || (() => { const n = new Image(); n.src = s; imgCache.set(s, n); return n; })(); i.complete ? r() : (i.onload = i.onerror = r); })));
}
async function jpegB64(side, q) { await allImagesReady(); const c = renderSide(side); const b = await toBlob(c, 'image/jpeg', q); return {blob: b, bytes: new Uint8Array(await b.arrayBuffer())}; }
$('#dz-png').onclick = async () => {
  await allImagesReady();
  for (const s of ['front', 'back']) dl(await toBlob(renderSide(s), 'image/png'), `lacquera-card-${s}.png`);
  say('Saved front and back PNG files, with bleed.');
};
function pdf(pages, wPx, hPx) {
  const enc = new TextEncoder(), parts = [], offs = [];
  let len = 0;
  const push = x => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; };
  const obj = (n, body) => { offs[n] = len; push(`${n} 0 obj\n`); body.forEach(push); push('\nendobj\n'); };
  const W = wPx * 72 / DPI, H = hPx * 72 / DPI, bl = BLEED * 72 / DPI, n = pages.length;
  push('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n');
  obj(1, ['<< /Type /Catalog /Pages 2 0 R >>']);
  obj(2, [`<< /Type /Pages /Kids [${pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}] /Count ${n} >>`]);
  pages.forEach((jpg, i) => {
    const pg = 3 + i * 3, im = pg + 1, ct = pg + 2, content = `q ${W.toFixed(3)} 0 0 ${H.toFixed(3)} 0 0 cm /Im0 Do Q`;
    obj(pg, [`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W.toFixed(3)} ${H.toFixed(3)}] /BleedBox [0 0 ${W.toFixed(3)} ${H.toFixed(3)}] /TrimBox [${bl.toFixed(3)} ${bl.toFixed(3)} ${(W - bl).toFixed(3)} ${(H - bl).toFixed(3)}] /Resources << /XObject << /Im0 ${im} 0 R >> >> /Contents ${ct} 0 R >>`]);
    obj(im, [`<< /Type /XObject /Subtype /Image /Width ${wPx} /Height ${hPx} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`, jpg, '\nendstream']);
    obj(ct, [`<< /Length ${content.length} >>\nstream\n${content}\nendstream`]);
  });
  const total = 3 + n * 3, xref = len;
  push(`xref\n0 ${total}\n0000000000 65535 f \n`);
  for (let i = 1; i < total; i++) push(String(offs[i]).padStart(10, '0') + ' 00000 n \n');
  push(`trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(parts, {type: 'application/pdf'});
}
$('#dz-pdf').onclick = async () => {
  say('Preparing PDF…');
  const f = await jpegB64('front', .95), b = await jpegB64('back', .95), d = dims();
  dl(pdf([f.bytes, b.bytes], d.w, d.h), 'lacquera-business-card-print-ready.pdf');
  say('PDF saved: 3.5 × 2 in, 0.125 in bleed, 300 dpi.');
};
const b64 = bytes => { let s = ''; for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192)); return btoa(s); };
$('#dz-order').onclick = async () => {
  const btn = $('#dz-order'); btn.disabled = true; say('Saving your design…');
  try {
    let out = {};
    for (const s of ['front', 'back']) {
      for (const q of [.88, .78, .66, .55]) { const r = await jpegB64(s, q); out[s] = b64(r.bytes); if (out[s].length < 800000) break; }
      if (out[s].length >= 800000) throw new Error('Your design is too detailed to save. Try a smaller image.');
    }
    const r = await fetch('/api/shop/design', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({orient: state.orient, ...out})});
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'We could not save the design. Please download the PDF and email it to us.');
    try { localStorage.setItem('lqx-design-id', j.id); } catch {}
    location.href = '/configure/?design=' + j.id;
  } catch (e) { say(e.message); btn.disabled = false; }
};

/* boot */
try {
  const saved = localStorage.getItem(KEY);
  if (saved) { $('#dz-resume').hidden = false; $('#dz-resume').onclick = () => { undo = [saved]; restore(saved); show('editor'); }; }
} catch {}
sizeCanvas(); buildGallery();
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { buildGallery(); render(); });
if (new URLSearchParams(location.search).get('start') === 'blank') { blank('landscape'); show('editor'); }
})();
