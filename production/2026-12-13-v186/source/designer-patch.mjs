import parts from './designer-parts.mjs';
const assets=['/configure-simple.css','/design/designer.js','/design/designer.css','/catalog.js','/configure.js','/configure-fr.js','/pricing.js','/configure-pay.js'];
export function routeFor(path){
 if(assets.includes(path))return path;
 const resolved=path.replace(/^\/[a-z]{2}(?:-[a-z]{2})?(?=\/(?:configure|design)\/)/i,'').replace(/index\.html$/,'');
 if(/^\/(?:configure|design)\/?$/.test(resolved))return resolved.replace(/\/?$/,'/');
}
function section(src,begin,end,value){
 const a=src.indexOf(begin),b=src.indexOf(end,a+begin.length);
 if(a<0||b<0)return src;
 return src.slice(0,a)+value+src.slice(b);
}
function revisions(src){
 for(const file of assets)src=src.replace(new RegExp('(["\\\'])'+file.replaceAll('.','\\.')+'(?:\\?v=[^"\\\']*)?(?=["\\\'])','g'),'$1'+file+'?v=186');
 return src;
}
const bar=[
 'function refreshBar(phase){',
 'const r=P.calculate(P.snapshot(form)),ready=r.complete&&r.lines.length&&r.subtotal>0;',
 "const waiting=phase==='loading'||(!phase&&r.pending[0]==='Calculating your price…');",
 "const error=phase==='error',invalid=phase==='invalid';",
 "const preview=document.querySelector('.cfg-cotton-workspace .config-preview');",
 "let strip=document.getElementById('cfg-live-total');",
 "if(!preview)strip?.remove();else{",
 "if(!strip){strip=document.createElement('button');strip.type='button';strip.id='cfg-live-total';strip.setAttribute('aria-live','polite');strip.onclick=()=>{const lines=price.querySelector('[data-price-lines]');lines.closest('details').open=true;const top=price.querySelector('[data-price-label]');preview.scrollTo({top:preview.scrollTop+top.getBoundingClientRect().top-preview.getBoundingClientRect().top-strip.offsetHeight-12,behavior:'instant'})};preview.prepend(strip)}",
 "const amount=document.createElement('strong'),hint=document.createElement('span');",
 "const print=r.lines.filter(l=>/^(Front|Back) printing/i.test(l.label)).reduce((n,l)=>n+l.amount,0);",
 "amount.textContent=ready?P.money(r.subtotal)+' USD':waiting?'Calculating…':error?'Price unavailable':invalid?'Check options':r.lines.length?'Subtotal '+P.money(r.subtotal):'Custom quote';",
 "hint.textContent=(ready?'Printing '+P.money(print)+' included · ':'')+'Breakdown ↓';strip.replaceChildren(amount,hint);",
 "}",
 'add.disabled=!!(waiting||invalid||error);barButton.disabled=!!(waiting||invalid);',
 "barPrice.textContent=ready?P.money(r.subtotal):waiting?'Calculating…':error?'Price unavailable':invalid?'Check options':r.lines.length?'Subtotal '+P.money(r.subtotal):'Custom quote';",
 "barButton.textContent=ready?'Add to cart':waiting?'Calculating…':error?'Reload price':invalid?'Check options':'Ask the studio';",
 "barButton.dataset.quote=ready?'false':'true';barButton.dataset.retry=error?'yes':'no';",
 '}',
 "form.addEventListener('lacquera:price',e=>{refreshBar(e.detail);if(e.detail==='loading')status.replaceChildren()});",
 "barButton.addEventListener('click',()=>barButton.dataset.retry==='yes'?P.render(form):barButton.dataset.quote==='true'?askStudio():add.click());",
 "refreshBar();\n"
].join('\n');
export function adapt(path,src){
 switch(path){
 case '/configure-simple.css':return src+'\n'+parts.priceStyle;
 case '/configure/':
  // Values must remain stable even if a translator rewrites the visible option text.
  return revisions(src).replace(/<option( selected)?>([^<"]+)<\/option>/g,'<option$1 value="$2">$2</option>')
   .replaceAll('Blind deboss','Deboss').replaceAll('Cotton + blind deboss','Cotton + Deboss')
   .replaceAll('An uninked impression','A recessed detail').replaceAll('A recessed impression without ink.','A design pressed into the card.');
 case '/catalog.js':
  return src.replace('"id":"deboss","name":"Blind deboss","short":"An uninked impression","description":"The design is pressed into the paper without ink.',
    '"id":"deboss","name":"Deboss","short":"A recessed detail","description":"The design is pressed into the paper.');
 case '/configure-fr.js':
  return src.replaceAll("'Blind deboss':'Débossage à sec'","'Deboss':'Débossage'").replaceAll("'An uninked impression':'Une impression sans encre'","'A recessed detail':'Un détail en creux'");
 case '/configure.js':
  return src.replace('A blind impression','Deboss')
    .replace('window.LacqueraPricing?.render(form);','window.LacqueraPricing?.render(form).then(()=>{if(step===3)renderReview()});');
 case '/pricing.js':
  return src.includes('let revision=0;')?src.slice(0,src.indexOf('let revision=0;'))+parts.price:src;
 case '/configure-pay.js':
  return section(src,'function refreshBar()','function askStudio()',bar);
 case '/design/':
  return revisions(src).replace('Design your business card online.','Design your business card')
    .replace(/<p class="geo-summary">[^<]+<\/p><p class="dz-lead">[^<]+<\/p>/,
      '<p class="dz-lead">Choose a layout, add your details and logo, then download a print-ready PDF or order your cards.</p>');
 case '/design/designer.css':return src+'\n'+parts.layout;
 case '/design/designer.js':{
  if(!src.includes('const INDUSTRIES =')||!src.includes('/* gallery */')||!src.includes('/* side, guides, undo */'))return src;
  let code=section(src,'const INDUSTRIES =','/* ---------- drawing',parts.collection);
  code=section(code,'/* gallery */','/* side, guides, undo */',parts.gallery);
  code=section(code,'/* boot */','sizeCanvas(); buildGallery();','/* boot */\n');
  return code.replace('canvas.style.aspectRatio =','canvas.style.setProperty("--ratio",d.w/d.h); canvas.style.aspectRatio =')
    .replace('e.text = state.det[e.field] || PH[e.field];','{e.text = state.det[e.field] || PH[e.field];if(e.fit)fitField(e)}')
    .replace('function syncUi(rebuild) {','function syncUi(rebuild) { refreshLayers();')
    .replace('const p = $(\'#dz-props\'), e = selEl();','const p = $(\'#dz-props\'), e = selEl(); if(p.dataset.sel!==(e?.id||"")){p.dataset.sel=e?.id||"";p.parentElement.scrollTop=0;}')
    .replaceAll('Tap an item on the card to edit it. Drag to move; drag the corner square to resize.', 'Select text or a shape to edit it. Drag to move it or use the corner handle to resize.')
    .replace('if (k === \'text\') delete e.field;', "if (k === 'text') delete e.field;if(k==='size')delete e.fit;")
    .replace('  syncUi();\n}', '  syncUi(); refreshResume();\n}')
    .replace('title="Undo"','title="Undo" aria-label="Undo"').replace('title="Redo"','title="Redo" aria-label="Redo"')
    .replace('>Download print-ready PDF<','>Download PDF<').replace('>Order these cards →<','>Order cards →<')
    .replace('id="dz-canvas"','id="dz-canvas" aria-label="Business card preview"')
    .replace('PDF saved: 3.5 × 2 in, 0.125 in bleed, 300 dpi.','Print-ready PDF saved.')
    .replace('sizeCanvas(); buildGallery();','refreshResume(); sizeCanvas(); buildGallery();');
 }
 default:return src;
 }
}
