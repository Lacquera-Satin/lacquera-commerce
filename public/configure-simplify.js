/* Simplifies the card configurator without touching its pricing/preview logic (configure.js).
   Only moves existing form controls into collapsible groups, so every name, id and listener keeps working.
   Runs after configure.js (both deferred). Safe to run twice. */
(()=>{
 'use strict';
 const form=document.querySelector('form');
 if(!form||form.dataset.simplified)return;
 form.dataset.simplified='1';
 const $=(s,r=form)=>r.querySelector(s),$$=(s,r=form)=>[...r.querySelectorAll(s)];
 const el=(tag,cls,html)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e;};
 const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const labelOf=name=>{const f=$(`[name="${name}"]`);return f&&f.closest('label');};
 function more(id,title,hint){
  const d=el('details','cfg-more');d.id=id;
  const s=el('summary','',`<span class="cfg-more-title">${esc(title)}</span><small class="cfg-more-hint">${esc(hint||'')}</small><i aria-hidden="true"></i>`);
  d.append(s,el('div','cfg-more-body'));return d;
 }
 const body=d=>d.querySelector('.cfg-more-body');

 /* Step 1 (Material): texture, colour and corners fold into one "More options" group. */
 const step0=$('[data-step="0"]');
 if(step0){
  const tones=$('#config-tones'),toneSet=tones&&tones.closest('fieldset');
  const parts=[labelOf('surface'),toneSet,labelOf('corners')].filter(Boolean);
  if(parts.length){
   const d=more('cfg-more-material','More options','Texture, colour, corners');
   parts.forEach(p=>body(d).append(p));step0.append(d);
   const sum=()=>{
    const pick=n=>{const f=$(`[name="${n}"]`);return f&&f.selectedOptions&&f.selectedOptions[0]?f.selectedOptions[0].textContent.trim():'';};
    const tone=$('[name="tone"]:checked'),toneName=tone&&tone.closest('label')?tone.closest('label').textContent.trim():'';
    d.querySelector('.cfg-more-hint').textContent=[pick('surface'),toneName,pick('corners')].filter(Boolean).join(' · ')||'Texture, colour, corners';
   };
   form.addEventListener('change',()=>setTimeout(sum,0));setTimeout(sum,0);
  }
 }

 /* Step 2 (Craft): 19 finishes become five collapsed groups plus a one-line summary of what is selected. */
 const opts=$('.finish-options');
 if(opts){
  const groups=[
   ['Foil and metal',['foil','coldfoil','metalprint']],
   ['Impression and texture',['deboss','emboss','engraving','etching']],
   ['Edges and shape',['edge','duplex','diecut','laser']],
   ['Colour and gloss',['screen','inkcoat','flatuv','raiseduv','doming']],
   ['Numbering and digital',['numbering','lasernumber','nfc']]
  ];
  const byId=Object.fromEntries($$('[data-finish-option]',opts).map(l=>[l.dataset.finishOption,l]));
  const wrap=el('div','finish-groups');
  const summary=el('div','finish-summary');summary.setAttribute('aria-live','polite');
  const built=groups.map(([title,ids])=>{
   const labels=ids.map(i=>byId[i]).filter(Boolean);
   const d=more('','' ,'');d.classList.add('finish-group');d.querySelector('.cfg-more-title').textContent=title;
   const badge=d.querySelector('.cfg-more-hint');badge.classList.add('finish-count');
   const grid=el('div','finish-options');labels.forEach(l=>grid.append(l));body(d).append(grid);
   wrap.append(d);return {d,labels,badge};
  });
  opts.replaceWith(wrap);wrap.before(summary);
  const refresh=()=>{
   const chosen=$$('[name="finishes"]:checked');
   summary.replaceChildren();
   if(!chosen.length){summary.append(el('span','finish-none','No additional finishes selected. Open a group below to add one.'));}
   else chosen.forEach(inp=>{
    const name=inp.closest('label').querySelector('strong').textContent;
    const chip=el('span','finish-chip',`${esc(name)} `);
    const x=el('button','','<span aria-hidden="true">×</span>');x.type='button';x.setAttribute('aria-label','Remove '+name);
    x.addEventListener('click',()=>{inp.checked=false;inp.dispatchEvent(new Event('input',{bubbles:true}));inp.dispatchEvent(new Event('change',{bubbles:true}));});
    chip.append(x);summary.append(chip);
   });
   built.forEach(({d,labels,badge})=>{
    const visible=labels.filter(l=>!l.hidden),n=labels.filter(l=>!l.hidden&&l.querySelector('input').checked).length;
    const hide=!visible.length,label=n?`${n} selected`:`${visible.length} option${visible.length===1?'':'s'}`;
    if(d.hidden!==hide)d.hidden=hide;
    if(badge.textContent!==label)badge.textContent=label;
    if(n&&!d.open)d.open=true;
   });
  };
  form.addEventListener('change',()=>setTimeout(refresh,0));form.addEventListener('input',()=>setTimeout(refresh,0));
  const watch=new MutationObserver(refresh);built.forEach(({labels})=>labels.forEach(l=>{watch.observe(l,{attributes:true,attributeFilter:['hidden']});watch.observe(l.querySelector('input'),{attributes:true,attributeFilter:['disabled']});}));
  $('#reset-config')?.addEventListener('click',()=>setTimeout(refresh,50));
  refresh();
 }

 /* Step 3 (Project): company, required-by date and artwork link are optional, so they fold away. */
 const notes=labelOf('notes');
 const optional=[labelOf('company'),labelOf('deadline'),labelOf('artworkLink')].filter(Boolean);
 if(notes&&optional.length){
  const link=labelOf('artworkLink'),hint=link&&link.nextElementSibling&&link.nextElementSibling.classList.contains('field-hint')?link.nextElementSibling:null;
  const d=more('cfg-more-project','More details','Company, required-by date, artwork link. All optional');
  optional.forEach(l=>body(d).append(l));if(hint)body(d).append(hint);
  notes.before(d);
  $$('.field-pair').forEach(p=>{if(!p.children.length)p.remove();});
 }

 /* Step 4 (Review): one clear action, the other ways of sending tucked underneath. */
 const actions=$('.send-actions'),utilities=$('.brief-utilities');
 if(actions&&$('#send-studio')){
  const d=more('cfg-more-send','Send another way','WhatsApp, email, copy or download');
  const b=body(d);
  ['#send-whatsapp','#send-email'].forEach(s=>{const n=$(s);if(n){n.className='outline-link';b.append(n);}});
  const hint=actions.nextElementSibling;if(hint&&hint.classList.contains('field-hint'))b.append(hint);
  if(utilities)b.append(utilities);
  actions.after(d);
 }
})();
