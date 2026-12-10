(()=>{
'use strict';
const form=document.querySelector('#config-form');if(!form)return;
const $=(s,r=document)=>r.querySelector(s),field=n=>form.elements.namedItem(n);
const make=(tag,cls,text)=>{const e=document.createElement(tag);e.className=cls||'';if(text)e.textContent=text;return e;};
const section=n=>$(`[data-step="${n}"]`,form),first=section(0),craft=section(1),project=section(2),review=section(3);
const details=(title,id)=>{const d=make('details','cfg-simple-group');d.id=id;const s=make('summary');s.append(make('strong','',title),make('span','cfg-summary'),make('span','cfg-symbol','+'));d.append(s);return d;};
$('.config-steps').hidden=true;$('.config-bottom').hidden=true;
const size=$('[name=size]',first).closest('fieldset'),custom=$('#custom-size');
first.insertBefore(size,first.querySelector('label'));size.after(custom);
const paper=details('Paper','cfg-paper');
for(const node of [...first.children])if(!node.matches('.kicker,h2,fieldset,#custom-size'))paper.append(node);
const tones=$('#config-tones').closest('fieldset');paper.append(tones);first.append(paper);
const craftGroup=details('Print & finishes','cfg-craft');craft.before(craftGroup);craftGroup.append(craft);
const projectGroup=details('More options & project details','cfg-project');project.before(projectGroup);projectGroup.append(project);
const art=field('artwork').closest('label');projectGroup.before(art);
const artHint=make('p','field-hint','Have artwork? Share a link or send it to the studio later. Online design is free.');art.after(artHint);
const designer=make('a','mini-link','Open the free online designer ↗');designer.href='/design/';artHint.after(designer);
const fileLabel=make('label','field-label','Upload artwork');
const file=document.createElement('input');file.type='file';file.id='cfg-file';fileLabel.append(file);designer.after(fileLabel);
const fileStatus=make('p','field-hint');fileStatus.setAttribute('role','status');fileLabel.after(fileStatus);
let uploadSequence=0,uploadedLink='';
const clear=make('button','account-text-button','Remove file');clear.type='button';clear.hidden=true;fileStatus.after(clear);
form.addEventListener('reset',()=>{
 ++uploadSequence;uploadedLink='';delete file.dataset.uploaded;clear.hidden=true;fileStatus.textContent='';
});
file.addEventListener('change',async()=>{
 const seq=++uploadSequence,chosen=file.files[0],link=field('artworkLink');
 if(uploadedLink && link.value===uploadedLink){link.value='';link.dispatchEvent(new Event('input',{bubbles:true}));}
 uploadedLink='';delete file.dataset.uploaded;clear.hidden=!chosen;fileStatus.textContent='';
 if(!chosen)return;
 fileStatus.textContent='Uploading artwork…';
 try{
  const query=new URLSearchParams({name:chosen.name,size:String(chosen.size)});
  const post=async(url,body)=>{
    const res=await fetch(url,{method:'POST',body});
    const result=await res.json();if(!res.ok)throw Error(result.error||'Upload failed.');
    return result;
  };
  let result;
  if(chosen.size<=4*1024*1024)result=await post('/api/studio/artwork?'+query,chosen);
  else{
    const {ticket,transferSize}=await post('/api/studio/artwork-transfer?'+query);
    for(let offset=0;offset<chosen.size;){
      if(seq!==uploadSequence)return;
      result=await post('/api/studio/artwork-transfer/'+ticket+'?offset='+offset,chosen.slice(offset,offset+transferSize));
      offset=result.next;
      fileStatus.textContent='Uploading artwork… '+Math.round(offset/chosen.size*100)+'%';
    }
  }
  if(seq!==uploadSequence)return;
  uploadedLink=location.origin+'/api/studio/admin/media/'+result.id;link.value=uploadedLink;link.dispatchEvent(new Event('input',{bubbles:true}));file.dataset.uploaded='true';fileStatus.textContent='Uploaded: '+chosen.name;
 }catch(error){if(seq===uploadSequence)fileStatus.textContent=error.message+' Select the file again to retry.';}
});
clear.onclick=()=>{file.value='';file.dispatchEvent(new Event('change',{bubbles:true}));};
['send-studio','send-whatsapp','send-email'].forEach(id=>document.getElementById(id).addEventListener('click',event=>{if(file.files.length&&!file.dataset.uploaded){event.stopImmediatePropagation();file.focus();}},true));

const reviewGroup=details('Ask the studio','cfg-review');review.before(reviewGroup);reviewGroup.append(review);
reviewGroup.addEventListener('toggle',()=>{if(reviewGroup.open)document.querySelector('[data-step-go="3"]').click();});
const quantity=field('designs').closest('label');art.before(quantity);
const designRows=form.querySelector('[data-design-editor]'),designAction=form.querySelector('[data-edit-designs]');
if(designRows&&designAction)quantity.after(designRows,designAction);
const note=$('#quantity-note');quantity.after(note);
const refresh=()=>{
 const selected=name=>field(name)?.selectedOptions?.[0]?.textContent?.trim()||'';
 const tone=$('[name=tone]:checked',form)?.closest('label')?.textContent.trim()||'';
 paper.querySelector('.cfg-summary').textContent=[selected('paper'),selected('surface'),tone].filter(Boolean).join(' · ');
 const finishes=[...form.querySelectorAll('[name=finishes]:checked')].map(e=>e.closest('label').querySelector('strong').textContent);
 craftGroup.querySelector('.cfg-summary').textContent=[selected('front'),selected('back'),...finishes].join(' · ');
 projectGroup.querySelector('.cfg-summary').textContent=field('designs').value+' design(s)';
};
form.addEventListener('change',()=>setTimeout(refresh,0));form.addEventListener('input',()=>setTimeout(refresh,0));
$('#reset-config').addEventListener('click',()=>setTimeout(refresh,0));
refresh();

// Keep the same form controls and pricing logic while presenting cotton as a
// sequence of cards. Anchors restore the shared configurator for other stocks.
let cottonLayout=null;
function layoutCotton(){
 const cotton=field('material').value==='cotton';
 if(cotton===!!cottonLayout)return;
 if(!cotton){
  cottonLayout.headerObserver.disconnect();
  cottonLayout.cleanups.forEach(cleanup=>cleanup());
  for(const [node,anchor] of [...cottonLayout.moves].reverse())anchor.replaceWith(node);
  cottonLayout.workspace.remove();
  cottonLayout.cards.forEach(card=>card.remove());
  paper.open=cottonLayout.paperOpen;craftGroup.open=cottonLayout.craftOpen;
  document.body.classList.remove('cfg-cotton');cottonLayout=null;return;
 }
 const state={moves:[],cards:[],cleanups:[],choices:[],paperOpen:paper.open,craftOpen:craftGroup.open};
 const card=(parent,before,title,panel,requirement)=>{
  const box=make('section','cfg-cotton-card');
  box.dataset.cfgPanel=panel;
  const heading=make('h3','cfg-cotton-heading',title);
  if(requirement)heading.append(make('span','cfg-requirement'+(requirement==='Required'?' is-required':''),requirement));
  box.append(heading);parent.insertBefore(box,before);state.cards.push(box);return box;
 };
 const move=(node,target)=>{const anchor=document.createComment('cotton layout');node.before(anchor);state.moves.push([node,anchor]);target.append(node);};
 const choices=(name,title)=>{
  const select=field(name),label=select.closest('label'),tabIndex=select.tabIndex;
  const group=make('fieldset','cfg-choice-group');group.append(make('legend','',title));
  label.after(group);label.classList.add('cfg-native-control');label.setAttribute('aria-hidden','true');select.tabIndex=-1;
  const sync=()=>{
   const options=[...select.options];
   if(group.dataset.options!==options.map(o=>o.value).join('|')){
    group.querySelectorAll('label').forEach(e=>e.remove());
    for(const option of options){
     const choice=make('label','cfg-choice'),input=document.createElement('input');
     input.type='radio';input.name='cfg-'+name;input.value=option.value;input.required=true;
     const text=make('span','',option.textContent);
     choice.append(input,text);group.append(choice);
     input.addEventListener('change',()=>{if(input.checked){select.value=input.value;select.dispatchEvent(new Event('change',{bubbles:true}));}});
    }
    group.dataset.options=options.map(o=>o.value).join('|');
   }
   group.querySelectorAll('input').forEach(input=>{input.checked=input.value===select.value;input.disabled=select.disabled||options.find(o=>o.value===input.value).disabled;});
  };
  state.choices.push(sync);
  state.cleanups.push(()=>{group.remove();label.classList.remove('cfg-native-control');label.removeAttribute('aria-hidden');select.tabIndex=tabIndex;});
  sync();
 };
 const sizeCard=card(first,size,'Finished size','size','Required');move(size,sizeCard);move(custom,sizeCard);
 const paperCard=card(paper,paper.children[1],'Paper','paper','Required');
 const corners=field('corners').closest('label');
 for(const node of [...paper.children])if(node!==paperCard&&node!==corners&&!node.matches('summary'))move(node,paperCard);
 const paperDetails=make('details','cfg-paper-details');paperDetails.append(make('summary','','Paper details & materials'));paperCard.append(paperDetails);
 for(const node of [$('#paper-hint'),paperCard.querySelector('.mini-link'),field('surface').closest('label'),tones.querySelector('.field-hint')])move(node,paperDetails);
 const cornerCard=card(paper,null,'Corners','corners','Required');move(corners,cornerCard);choices('corners','Corners');
 const printPair=craft.querySelector('.field-pair'),printHint=$('#print-hint');
 const printCard=card(craft,printPair,'Printing','printing','Required');move(printPair,printCard);move(printHint,printCard);
 choices('front','Front');choices('back','Reverse');
 const inkDetails=make('details','cfg-paper-details');inkDetails.append(make('summary','','Ink & coverage guidance'));printCard.append(inkDetails);move(printHint,inkDetails);
 const finishCard=card(craft,printCard.nextSibling,'Additional finishes','finishes','Optional');
 const finishDetails=make('details','cfg-cotton-finishes'),finishSummary=make('summary');
 const finishIntro=make('span','cfg-finish-intro');finishIntro.append(make('strong','','Add a finish'),make('small','','Foil, impression, edges and more'));
 const finishMark=make('span','cfg-finish-mark');finishMark.setAttribute('aria-hidden','true');
 const finishSymbol=make('span','cfg-symbol','+');finishSymbol.setAttribute('aria-hidden','true');
 finishSummary.append(finishMark,finishIntro,finishSymbol);
 finishDetails.append(finishSummary);finishCard.append(finishDetails);
 for(const node of [...craft.children])if(node!==printCard&&node!==finishCard&&!node.matches('.kicker,h2'))move(node,finishDetails);
 const finishOptions=finishDetails.querySelector('.finish-options');
 for(const [title,ids] of [['On the design',['foil','deboss','emboss','doming']],['On the whole card',['edge','duplex','diecut','laser']]]){
  const group=make('div','cfg-finish-group'),grid=make('div','cfg-finish-grid');
  group.append(make('h4','',title),grid);finishOptions.append(group);
  for(const id of ids)move(finishOptions.querySelector(`[data-finish-option="${id}"]`),grid);
  state.cleanups.push(()=>group.remove());
 }
 const price=$('#live-price'),quick=price.querySelector('.quick-quantity');
 const quantityCard=card(price,price.firstChild,'Quantity','quantity');
 move(quick,quantityCard);move(quantity,quantityCard);move($('#custom-quantity'),quantityCard);move(note,quantityCard);
 if(designRows&&designAction){move(designRows,quantityCard);move(designAction,quantityCard);}
 const preview=$('.config-preview'),specification=make('details','cfg-paper-details cfg-selected-details');
 const previewCard=$('#preview-card'),stage=make('div','cfg-preview-stage'),plane=make('div','cfg-preview-plane');
 previewCard.before(stage);stage.append(plane);move(previewCard,plane);
 const fitPreview=()=>{
  const width=previewCard.offsetWidth,height=previewCard.offsetHeight;
  if(!width||!height||!stage.clientWidth||!stage.clientHeight)return;
  const diagonal=Math.hypot(width,height),shadow=24;
  const perspective=parseFloat(getComputedStyle(stage).perspective),depth=diagonal/2+shadow;
  // Bound every flip angle, the gentle pointer tilt and the complete cast shadow.
  const scale=Math.min(1,
   stage.clientWidth/(diagonal+2*shadow+stage.clientWidth*depth/perspective),
   stage.clientHeight/(height+.23*width+2*shadow+stage.clientHeight*depth/perspective));
  plane.style.setProperty('--cfg-preview-scale',String(scale));
 };
 let previewRatio=previewCard.style.aspectRatio;
 const aspectObserver=new MutationObserver(()=>{
  if(previewCard.style.aspectRatio===previewRatio)return;
  previewRatio=previewCard.style.aspectRatio;fitPreview();
 });
 aspectObserver.observe(previewCard,{attributes:true,attributeFilter:['style']});
 const stageObserver=new ResizeObserver(fitPreview);stageObserver.observe(stage);
 state.cleanups.push(()=>{aspectObserver.disconnect();stageObserver.disconnect();stage.remove();});
 specification.append(make('summary','','Selected specification'));preview.querySelector('.preview-summary').before(specification);
 move(preview.querySelector('.preview-summary'),specification);state.cleanups.push(()=>specification.remove());
 const previewTools=make('div','cfg-preview-tools');specification.before(previewTools);previewTools.append(specification);
 move($('#reset-config'),previewTools);state.cleanups.push(()=>previewTools.remove());
 move(price,preview);
 const breakdown=price.querySelector('details'),priceOpen=breakdown.open;breakdown.open=false;
 state.cleanups.push(()=>{breakdown.open=priceOpen;});
 const design=make('section','cfg-cotton-design');design.append(make('h3','cfg-cotton-heading','Your design'));
 preview.append(design);state.cleanups.push(()=>design.remove());
 move(designer,design);move(fileLabel,design);move(fileStatus,design);move(clear,design);
 const artworkDetails=make('details','cfg-paper-details');artworkDetails.append(make('summary','','Artwork details'));design.append(artworkDetails);
 move(art,artworkDetails);move(artHint,artworkDetails);move(field('artworkLink').closest('label'),artworkDetails);
 // The left column may scroll internally on short screens, but its sticky
 // boundary is still the fifth option, never the rest of the form.
 const workspace=make('div','cfg-cotton-workspace'),options=make('div','cfg-cotton-options');
 first.before(workspace);move(preview,workspace);workspace.append(options);
 move(first,options);move(craftGroup,options);
 const header=$('header.commerce-header');
 const updatePreviewTop=()=>{
  workspace.style.setProperty('--cfg-preview-top',`${Math.ceil(header.getBoundingClientRect().height)+16}px`);
  workspace.style.setProperty('--cfg-options-height',`${options.getBoundingClientRect().height}px`);
 };
 const headerObserver=new ResizeObserver(updatePreviewTop);headerObserver.observe(header,{box:'border-box'});headerObserver.observe(options,{box:'border-box'});updatePreviewTop();
 state.workspace=workspace;state.headerObserver=headerObserver;
 state.syncChoices=()=>state.choices.forEach(sync=>sync());
 paper.open=true;craftGroup.open=true;document.body.classList.add('cfg-cotton');cottonLayout=state;fitPreview();
}
form.addEventListener('change',e=>{if(e.target.name==='material')layoutCotton();cottonLayout?.syncChoices();});
$('#reset-config').addEventListener('click',()=>{layoutCotton();cottonLayout?.syncChoices();});
// Inside the form, synchronize before its input handler re-renders pricing.
// The custom quantity now lives here too, so skip the old project-step jump.
for(const event of ['input','change'])$('#price-quantity').addEventListener(event,e=>{
 if(!cottonLayout)return;
 e.stopImmediatePropagation();
 field('quantity').value=e.target.value;
 field('quantity').dispatchEvent(new Event('change',{bubbles:true}));
},true);
layoutCotton();
})();
