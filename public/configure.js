(() => {
  'use strict';
  function resolveArtwork(initial,query){
    const next={...initial},request=query.get('request'),decision=query.get('artwork');
    if(/^[a-f0-9]{24}$/.test(query.get('design')||'')){try{localStorage.setItem('lqx-design-id',query.get('design'))}catch{}next.request='cards';next.artwork='Designed online (free)';return next;}
    if(['cards','design','samples'].includes(request))next.request=request;
    if(request!=='samples'&&['ready','help'].includes(decision)){
      next.request=decision==='help'&&request==='design'?'design':'cards';
      next.artwork=decision==='help'?'Designed online (free)':'Print-ready artwork';
    }else{
      if(['I have a logo and need a layout','I need help developing the design'].includes(next.artwork)||next.request==='design')next.artwork='Designed online (free)';
      if(next.request==='samples')next.artwork='I am exploring materials first';
    }
    return next;
  }
  if(typeof module==='object'&&module.exports){module.exports={resolveArtwork};return;}
  const data=window.LacqueraCatalog, form=document.querySelector('#config-form');
  if(!form||!data)return;
  const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
  const field=n=>form.elements.namedItem(n), value=n=>field(n)?.value||'';
  const node=(tag,text,cls)=>Object.assign(document.createElement(tag),{textContent:text||'',className:cls||''});
  const finishes=()=>$$('[name="finishes"]:checked').map(e=>e.value);
  const stock=()=>data.papers.find(p=>p.id===value('paper'));
  const family=()=>data.families.find(f=>f.id===value('material'));
  const title=s=>s.replace(/-/g,' ').replace(/\b\w/g,c=>c.toUpperCase());
  const stockLabel=p=>`${p.name}${p.weight?' · '+p.weight+' gsm':''} · ${p.thickness==='TBC'?'thickness to confirm':p.thickness+' mm'}`;
  const key='lacquera-card-v2', savedFields=['material','paper','surface','tone','size','width','height','corners','front','back','foil','edge','finishSide','request','quantity','designs','customQuantity','artwork'];
  let step=0,reverse=false,requestKey=null,requestSnapshot='',sending=false;
  const preview=$('#preview-card');
  function set(n,v){const e=field(n);if(!e||typeof v!=='string'||v.length>200)return;if(e instanceof RadioNodeList){if([...e].some(x=>x.value===v&&!x.disabled))e.value=v;}else if(e.tagName==='SELECT'){if([...e.options].some(x=>x.value===v&&!x.disabled))e.value=v;}else if(e.type==='number'&&Number.isFinite(Number(v))&&Number(v)>=Number(e.min)&&Number(v)<=Number(e.max))e.value=v;}
  function options(n,items,chosen){field(n).replaceChildren(...items.map(([v,t])=>{const e=node('option',t);e.value=v;return e;}));set(n,chosen);}
  function foundation(v={}){
    const requested=data.papers.find(p=>p.id===v.paper);
    if(requested)set('material',requested.family);else set('material',v.material);
    const papers=data.papers.filter(p=>p.family===value('material'));
    options('paper',papers.map(p=>[p.id,stockLabel(p)]),v.paper||papers[0].id);
    stockControls(v);
  }
  function stockControls(v={}){
    const p=stock(),f=family(),previousTone=v.tone||value('tone');
    const prices=window.LacqueraPrices?.variants[p.id]; if(prices){const prior=v.quantity||value('quantity'); options('quantity',[...prices.quantities.map(q=>[String(q),String(q)]),['custom','Another quantity']],prices.quantities.includes(Number(prior))?prior:String(prices.quantities[0]));}
    options('surface',p.surfaces.map(s=>[s,title(s)]),v.surface||p.surfaces.find(s=>s.toLowerCase()==='matte')||p.surfaces[0]);
    const mappedTone=previousTone==='ivory'?'beige':previousTone==='white'&&p.tones.some(t=>t.id==='cream-white')?'cream-white':previousTone;
    const selected=p.tones.find(t=>t.id===mappedTone)?.id||p.tones.find(t=>t.id==='cream-white')?.id||p.tones[0].id;
    $('#config-tones').replaceChildren(...p.tones.map(t=>{const label=node('label','','tone-choice'),input=document.createElement('input'),span=node('span'),caption=node('small',t.name);input.type='radio';input.name='tone';input.value=t.id;input.checked=t.id===selected;span.style.setProperty('--tone',t.hex);label.append(input,span,caption);return label;}));
    const printOptions=f.mode==='spot'?[['0','No ink'],['1','1 spot colour'],['2','2 spot colours'],['3','3 spot colours']]:f.mode==='metal'?[['0','No printed colour'],['full','Full-colour printing'],['screen','Screen colour']]:[['0','No printed colour'],['full','Full-colour printing']];
    for(const side of ['front','back'])options(side,printOptions,v[side]||(side==='front'?(f.mode==='spot'?'1':f.mode==='metal'?'0':'full'):'0'));
    if(p.family==='pvc'){set('front','full');set('back','full');}
    field('front').disabled=p.family==='pvc';field('back').disabled=p.family==='pvc';
    $('#print-hint').textContent=f.mode==='spot'?'Choose up to three spot colours per side. White ink and large solid areas need an artwork review.':p.family==='pvc'?'Full-colour printing on both sides is included in this PVC direction.':'Printed colours and artwork coverage are confirmed with your quotation.';
    $$('[name="size"]').forEach(e=>{e.disabled=p.family==='pvc'&&e.value!=='standard';});
    if(p.family==='pvc')set('size','standard');
    const rounded=['pvc','metal'].includes(p.family);field('corners').options[0].disabled=rounded;if(rounded)set('corners','rounded');
    $('#standard-size-label').textContent=p.family==='pvc'?'85.5 × 54 mm':p.family==='metal'?'89 × 51 mm':'88.9 × 50.8 mm';
    const removed=[];
    $$('[name="finishes"]').forEach(e=>{const allowed=p.finishes.includes(e.value);if(!allowed&&e.checked)removed.push(data.finishes.find(f=>f.id===e.value).name);e.disabled=!allowed;e.closest('label').hidden=!allowed;if(!allowed)e.checked=false;});
    $('#compatibility-note').textContent=(removed.length?removed.join(', ')+' removed for this stock. ':'')+'Options shown suit this material direction. Final combinations are confirmed after artwork review.';
    $('#paper-hint').textContent=stockLabel(p)+(p.family==='pvc'?' · Fixed format with rounded corners.':p.family==='metal'?' · Rounded corners; alloy and colour to confirm.':p.weight?' · Paper shade and availability confirmed in your quote.':' · Thickness shown; paper weight confirmed in your quote.');
  }
  function apply(v={}){
    foundation(v);for(const n of savedFields)if(!['material','paper','surface','tone'].includes(n))set(n,v[n]);
    if(Array.isArray(v.finishes))$$('[name="finishes"]').forEach(e=>{e.checked=!e.disabled&&v.finishes.includes(e.value);});
    if(value('material')==='pvc'){set('size','standard');set('corners','rounded');set('front','full');set('back','full');}
  }
  const quoteAdmin=new URLSearchParams(location.search).get('quote-admin')==='1'&&window.parent!==window;
  let initial={material:'laminated',paper:'c320'};try{const stored=!quoteAdmin&&JSON.parse(localStorage.getItem(key));if(stored&&typeof stored==='object')initial={...initial,...stored};}catch(_){}
  const query=new URLSearchParams(location.search),preset=data.products.find(p=>p.id===query.get('preset'));
  if(preset)initial={...initial,material:'cotton',paper:'m530',tone:preset.tone,front:preset.ink,back:'0',finishes:preset.finish};
  if(data.families.some(f=>f.id===query.get('material')))initial={...initial,material:query.get('material'),paper:'',front:'',back:'',tone:'',surface:''};
  if(data.papers.some(p=>p.id===query.get('paper')))initial={...initial,paper:query.get('paper')};
  if(query.get('surface'))initial.surface=query.get('surface');
  const finish=query.get('finish');if(data.finishes.some(f=>f.id===finish)){let p=data.papers.find(p=>p.id===initial.paper&&p.finishes.includes(finish))||data.papers.find(p=>p.family===(initial.material||'cotton')&&p.finishes.includes(finish))||data.papers.find(p=>p.finishes.includes(finish));initial={...initial,paper:p.id,finishes:[finish]};}
  initial=resolveArtwork(initial,query);
  apply(initial);
  if(Array.isArray(initial.designQuantities))form.designQuantities=[...initial.designQuantities];
  const designRoot=node('div'),designButton=node('button','Set quantities by design');
  designRoot.dataset.designEditor='';
  designButton.type='button';designButton.dataset.editDesigns='';
  $('#quantity-fields').after(designRoot,designButton);
  let designTools;
  function renderDesigns(){
    const active=!!form.designQuantities&&!quoteAdmin&&value('request')!=='samples';
    designButton.hidden=active||quoteAdmin||value('request')==='samples';
    designRoot.hidden=!active;designRoot.replaceChildren();
    field('designs').closest('label').hidden=active;
    if(active)field('designs').value=String(form.designQuantities.length);
    if(active&&designTools)designRoot.append(designTools.createDesignEditor(form.designQuantities,{
      unit:designTools.designUnit('card-config',document.documentElement.lang),language:document.documentElement.lang,allowed:window.LacqueraPrices?.variants[stock().id]?.quantities||[],
      onChange:rows=>{form.designQuantities=rows;renderDesigns();update();},
    }));
    const quantity=$('#price-quantity');if(quantity)(quantity.closest('.quick-quantity')||quantity).hidden=active;
  }
  import('/shop/design-quantities.mjs?v=1').then(tools=>{designTools=tools;renderDesigns();update(false);}).catch(error=>{console.error('Unable to load design quantities.',error);$('#request-status').textContent='Unable to load design quantities. Please reload this page.';});
  designButton.addEventListener('click',()=>{
    const quantity=Number(value('quantity')==='custom'?value('customQuantity'):value('quantity')),count=Number(value('designs'))||1;
    if(count>50){$('#request-status').textContent='Per-design quantities support up to 50 designs. Your existing selection has not changed.';return;}
    form.designQuantities=Array.from({length:count},()=>quantity);renderDesigns();update();
  });
  function toggle(selector,show){const wrapper=$(selector);wrapper.hidden=!show;wrapper.querySelectorAll('input,select').forEach(e=>e.disabled=!show);}
  const dimensions=()=>value('material')==='pvc'?[85.5,54]:value('material')==='metal'&&value('size')==='standard'?[89,51]:value('size')==='square'?[65.024,65.024]:value('size')==='custom'?[Number(value('width')),Number(value('height'))]:[88.9,50.8];
  const samples=()=>window.LacqueraSampleSelection?.get()||[];
  const sampleOrder=document.createElement('p');
  sampleOrder.hidden=true;
  sampleOrder.dataset.sampleOrderLink='';
  sampleOrder.append('For a free sample kit and its shipping estimate, ',Object.assign(document.createElement('a'),{href:'/sample-kit/',textContent:'visit the sample kit page'}),'.');
  $('#quantity-fields').before(sampleOrder);
  function update(persist=true){
    const p=stock(),f=finishes(),tone=p.tones.find(t=>t.id===value('tone'))||p.tones[0];
    const profile=p.paperProfiles?.find(x=>x.name===value('surface'));if(profile)$('#paper-hint').textContent=profile.name+' · '+profile.weight+' gsm · '+(profile.texture==='To be confirmed'?'Texture to confirm':profile.texture)+'.';preview.classList.toggle('paper-linen',value('surface')==='Linen');preview.classList.toggle('paper-eggshell',value('surface')==='Eggshell');
    const surface=f.some(id=>!['edge','duplex','diecut','laser','nfc'].includes(id));
    toggle('#custom-size',value('size')==='custom');['width','height'].forEach(n=>field(n).required=value('size')==='custom');
    toggle('#foil-colour-field',f.includes('foil')||f.includes('coldfoil'));toggle('#edge-colour-field',f.includes('edge'));toggle('#finish-side-field',surface);
    const isSample=value('request')==='samples';sampleOrder.hidden=!isSample;toggle('#quantity-fields',!isSample&&!form.designQuantities);toggle('#custom-quantity',!isSample&&!form.designQuantities&&value('quantity')==='custom');field('customQuantity').required=!isSample&&!form.designQuantities&&value('quantity')==='custom';$('#quantity-note').hidden=isSample;
    const qty=Number(value('quantity')==='custom'?value('customQuantity'):value('quantity')),designs=Number(value('designs'));
    $('#quantity-note').textContent=`${qty.toLocaleString('en-US')} cards × ${designs.toLocaleString('en-US')} design${designs===1?'':'s'} = ${(qty*designs).toLocaleString('en-US')} cards total.`;
    if(form.designQuantities)$('#quantity-note').textContent=form.designQuantities.map((quantity,index)=>`Design ${index+1}: ${quantity} cards`).join(' · ')+' · Total: '+form.designQuantities.reduce((sum,quantity)=>sum+quantity,0)+' cards';
    designButton.hidden=!!form.designQuantities||quoteAdmin||isSample;designRoot.hidden=!form.designQuantities||isSample;
    const [w,h]=dimensions(),ratio=w/h;preview.style.aspectRatio=String(Math.min(2.6,Math.max(.65,Number.isFinite(ratio)?ratio:1.75)));
    const rgb=tone.hex.slice(1).match(/../g).map(s=>parseInt(s,16)),dark=rgb[0]*.299+rgb[1]*.587+rgb[2]*.114<125;
    preview.style.setProperty('--paper-colour',tone.hex);preview.style.setProperty('--mark-colour',dark?'#e6d8bd':'#595348');preview.style.setProperty('--card-radius',value('corners')==='rounded'?'13px':'1px');
    const edgeColours={'09 blue':'#34577d','Black':'#27272c','Red':'#9e4141','Gold tone':'#af8d51','Custom colour':'#a98c69'};
    preview.style.setProperty('--edge-colour',f.includes('edge')?edgeColours[value('edge')]:'#c9bca4');
    data.families.forEach(x=>preview.classList.toggle('material-'+x.id,p.family===x.id));
    ['gloss','mirror','sparkle','brushed','frosted','matte','soft-touch'].forEach(s=>preview.classList.toggle('surface-'+s,value('surface').toLowerCase()===s));
    preview.classList.toggle('is-duplex',f.includes('duplex'));preview.classList.toggle('dark-paper',dark);
    const faceFinishes=surface&&(value('finishSide')==='both'||value('finishSide')===(reverse?'back':'front'));
    preview.classList.toggle('has-foil',faceFinishes&&(f.includes('foil')||f.includes('coldfoil')));preview.classList.toggle('is-deboss',faceFinishes&&['deboss','engraving','etching'].some(id=>f.includes(id))&&!f.includes('foil'));preview.classList.toggle('is-emboss',faceFinishes&&f.includes('emboss'));
    preview.classList.toggle('silver-foil',value('foil')==='Silver');preview.classList.toggle('rose-foil',value('foil')==='09');
    for(const side of ['front','back']){const hasFinish=surface&&(value('finishSide')==='both'||value('finishSide')===side);$(`.card-${side} .preview-mark`).style.opacity=value(side)==='0'&&!hasFinish?'0':'1';}
    $('#preview-name').textContent=value('company').trim()||'Lacquera';
    $('#selection-name').textContent=p.family==='cotton'?(f.includes('foil')?'Foil on cotton':f.includes('deboss')?'A blind impression':f.includes('edge')?'Colour at the edge':f.includes('duplex')?'Layered cotton':'Cotton letterpress'):family().name;
    $('#selection-spec').textContent=`${stockLabel(p)} · ${w||'—'} × ${h||'—'} mm`;
    $('#selection-tags').replaceChildren(...[tone.name,title(value('surface')),...data.finishes.filter(x=>f.includes(x.id)).map(x=>x.name)].map(t=>node('span',t)));
    const chosen=samples();$('#config-samples').hidden=!chosen.length;$('#config-sample-list').replaceChildren(...chosen.map(photo=>{const e=node('figure'),img=document.createElement('img'),label=node('figcaption',photo.title);img.src=photo.src||'/library/'+photo.thumbnail;img.alt='';e.append(img,label);return e;}));
    if(persist&&!quoteAdmin)try{localStorage.setItem(key,JSON.stringify(Object.fromEntries([...savedFields.map(n=>[n,value(n)]),['finishes',f],...(form.designQuantities?[['designQuantities',form.designQuantities]]:[])])));}catch(_){}
    window.LacqueraPricing?.render(form);
    if(step===3)renderReview();
  }
  function groups(){
    const p=stock(),tone=p.tones.find(t=>t.id===value('tone'))||p.tones[0],f=finishes(),[w,h]=dimensions();
    const craft=[['Front printing',field('front').selectedOptions[0].textContent],['Reverse printing',field('back').selectedOptions[0].textContent],['Finishes',data.finishes.filter(x=>f.includes(x.id)).map(x=>x.name).join(', ')||'None']];
    if(f.includes('foil')||f.includes('coldfoil'))craft.push(['Foil',value('foil')]);if(f.includes('edge'))craft.push(['Edge colour',value('edge')]);if(!$('#finish-side-field').hidden)craft.push(['Finish placement',{front:'Front',back:'Reverse',both:'Both sides'}[value('finishSide')]]);
    const project=[['Request',field('request').selectedOptions[0].textContent]];
    if(value('request')!=='samples'){const qty=value('quantity')==='custom'?value('customQuantity'):value('quantity');project.push(['Quantity',form.designQuantities?form.designQuantities.map((quantity,index)=>`Design ${index+1}: ${quantity} cards`).join(' · '):`${qty} per design × ${value('designs')} design(s) = ${Number(qty)*Number(value('designs'))} cards`]);}
    project.push(['Artwork',value('artwork')],...(value('artwork')==='Designed online (free)'&&localStorage.getItem('lqx-design-id')?[['Online design',location.origin+'/api/shop/design/'+localStorage.getItem('lqx-design-id')+'/front.jpg']]:[]),['Name',value('name').trim()],['Email',value('email').trim()||'Reply in this conversation / chosen messaging app'],['Brand',value('company').trim()||'To discuss'],['Destination',value('country').trim()],['Required by',value('deadline')||'Flexible / to discuss']);
    if(value('artworkLink').trim())project.push(['Reference link',value('artworkLink').trim()]);if(value('notes').trim())project.push(['Notes',value('notes').trim()]);
    const g=[{title:'Material & format',step:0,rows:[['Family',family().name],['Stock',stockLabel(p)],['Surface',title(value('surface'))],['Colour preference',tone.name],['Size',`${w} × ${h} mm (${value('size')})`],['Corners',value('corners')==='rounded'?'Rounded':'Square']]},{title:'Print & craft',step:1,rows:craft},{title:'Your project',step:2,rows:project}];
    if(window.LacqueraPricing)g.push({title:'Pricing in USD',step:2,rows:window.LacqueraPricing.summary(window.LacqueraPricing.calculate(window.LacqueraPricing.snapshot(form)))});
    if(samples().length)g.push({title:'Sample references',step:2,rows:[['Selected studies',samples().map(p=>`${p.title} [${p.id}]`).join('\n')],['Reference library',location.origin+'/work/'],['Sample request','The standard sample kit is free; please confirm shipping to my destination and available sample contents. Exact pictured examples are subject to availability.']]});return g;
  }
  function renderReview(){$('#review-details').replaceChildren(...groups().map(group=>{const section=node('section','','review-group'),head=node('div'),dl=node('dl'),edit=node('button','Edit');edit.type='button';edit.setAttribute('aria-label','Edit '+group.title);edit.addEventListener('click',()=>go(group.step));head.append(node('h3',group.title),edit);group.rows.forEach(([label,text])=>dl.append(node('dt',label),node('dd',text)));section.append(head,dl);return section;}));}
  function setStep(next,focus=true){step=next;$$('.config-step').forEach(e=>e.hidden=false);if(step===3)renderReview();if(focus){const target=$(`[data-step="${step}"]`);for(let parent=target.parentElement;parent;parent=parent.parentElement)if(parent.tagName==='DETAILS')parent.open=true;const heading=target.querySelector('h2');heading.tabIndex=-1;heading.focus({preventScroll:true});heading.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth',block:'start'});}}
  function validate(limit){for(const e of form.querySelectorAll('input,select,textarea')){const group=e.closest('[data-step]');if(group&&Number(group.dataset.step)>limit)continue;if(!e.disabled&&!e.checkValidity()){for(let p=e.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;e.reportValidity();e.focus();return false;}}return true;}
  function go(next){update();if(next>step&&!validate(Math.min(next-1,2)))return;setStep(next);$('#request-status').textContent='';}
  $$('[data-step-go]').forEach(b=>b.addEventListener('click',()=>go(Number(b.dataset.stepGo))));$('#step-next').addEventListener('click',()=>go(step+1));$('#step-back').addEventListener('click',()=>go(step-1));form.noValidate=true;form.addEventListener('submit',e=>{e.preventDefault();if(step<3)go(step+1);});
  form.addEventListener('change',e=>{if(e.target.name==='material')foundation({material:value('material')});else if(e.target.name==='paper')stockControls();if(['material','paper'].includes(e.target.name))renderDesigns();update();});form.addEventListener('input',e=>{if(!['material','paper'].includes(e.target.name)&&e.target.dataset.designQuantity===undefined)update();});
  document.addEventListener('lacquera:samples',()=>update(false));
  $('#flip-card').addEventListener('click',()=>{reverse=!reverse;preview.classList.toggle('is-back',reverse);$('#flip-card').setAttribute('aria-pressed',String(reverse));$('#flip-card').textContent=reverse?'View front ↻':'View reverse ↻';update(false);});
  if(matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)').matches){$('#preview-scene').addEventListener('pointermove',e=>{const r=e.currentTarget.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;preview.style.setProperty('--tilt-x',`${18+(y-.5)*15}deg`);preview.style.setProperty('--tilt-y',`${-18+(x-.5)*24}deg`);preview.style.setProperty('--shine',`${x*100}%`);});$('#preview-scene').addEventListener('pointerleave',()=>{preview.style.removeProperty('--tilt-x');preview.style.removeProperty('--tilt-y');});}
  $('#reset-config').addEventListener('click',()=>{
    const material=value('material'),paper=data.papers.find(p=>p.family===material).id;
    delete form.designQuantities;form.reset();apply({material,paper,finishes:[]});renderDesigns();
    reverse=false;preview.classList.remove('is-back');
    $('#flip-card').setAttribute('aria-pressed','false');$('#flip-card').textContent='View reverse ↻';
    try{localStorage.removeItem(key);}catch(_){}
    const resetQuery=new URLSearchParams({material});
    if(query.get('lang')==='fr')resetQuery.set('lang','fr');
    history.replaceState(null,'',location.pathname+'?'+resetQuery);
    setStep(0);update(false);
  });
  const brief=()=>'LACQUERA — PROJECT REQUEST\n\n'+groups().map(g=>g.title.toUpperCase()+'\n'+g.rows.map(([label,text])=>label+': '+text).join('\n')).join('\n\n')+'\n\nPlease confirm availability, finishing suitability, pricing and delivery timing. Thank you.';
  function prepared(){update();return validate(2);}
  $('#send-studio').addEventListener('click',async()=>{if(sending||!prepared())return;const button=$('#send-studio'),text=brief();if(text!==requestSnapshot){requestSnapshot=text;requestKey=crypto.randomUUID();}sending=true;button.disabled=true;$('#request-status').textContent='Sending your brief…';try{if(!window.LacqueraChat)throw Error('Chat is loading. Please try again.');await window.LacqueraChat.submitBrief({name:value('name'),email:value('email'),subject:field('request').selectedOptions[0].textContent,context:text,message:'Please review my selected configuration and sample references for a quotation.',clientId:requestKey});$('#request-status').textContent='Your request is saved. The studio can reply in the chat on this browser.';}catch(e){$('#request-status').textContent=e.message||'Please try again, or send your brief by email / WhatsApp.';}finally{sending=false;button.disabled=false;}});
  $('#send-whatsapp').addEventListener('click',()=>{if(!prepared())return;window.open(`https://wa.me/${data.whatsapp}?text=${encodeURIComponent(brief())}`,'_blank','noopener,noreferrer');$('#request-status').textContent='Continue in WhatsApp to review and send your brief. If no window opens, copy the brief and use the WhatsApp link below.';});
  $('#send-email').addEventListener('click',()=>{if(!prepared())return;location.href=`mailto:${data.email}?subject=${encodeURIComponent('Lacquera — '+field('request').selectedOptions[0].textContent)}&body=${encodeURIComponent(brief())}`;$('#request-status').textContent='Your email app is being opened. Review and send the draft there. You can also copy or download the brief and email it to '+data.email+'.';});
  $('#copy-request').addEventListener('click',async()=>{if(!prepared())return;try{await navigator.clipboard.writeText(brief());$('#request-status').textContent='Brief copied. Paste it into your message to the studio.';}catch(_){$('#request-status').textContent='Copy is unavailable in this browser. Use Download brief to save your request.';}});
  $('#download-request').addEventListener('click',()=>{if(!prepared())return;const url=URL.createObjectURL(new Blob([brief()],{type:'text/plain;charset=utf-8'})),a=Object.assign(document.createElement('a'),{href:url,download:'Lacquera-project-request.txt'});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);$('#request-status').textContent='Your brief is ready to save. Attach it when contacting the studio.';});
  update();setStep(0,false);
  if(quoteAdmin){
    document.querySelectorAll('.site-header,.site-footer,.studio-chat').forEach(element=>element.hidden=true);
    import('/admin/quote-form.mjs?v=1').then(({mountQuoteForm})=>mountQuoteForm(form,'card-config',()=>window.LacqueraPricing.snapshot(form)))
      .catch(error=>{$('#request-status').textContent='Quote form could not be loaded: '+error.message;});
  }
})();
