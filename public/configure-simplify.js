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
  for(const [node,anchor] of cottonLayout.moves)anchor.replaceWith(node);
  cottonLayout.workspace.remove();
  cottonLayout.cards.forEach(card=>card.remove());
  paper.open=cottonLayout.paperOpen;craftGroup.open=cottonLayout.craftOpen;
  document.body.classList.remove('cfg-cotton');cottonLayout=null;return;
 }
 const state={moves:[],cards:[],paperOpen:paper.open,craftOpen:craftGroup.open};
 const card=(parent,before,title,number)=>{
  const box=make('section','cfg-cotton-card');
  const heading=make('h3','cfg-cotton-heading',title);
  heading.prepend(make('span','cfg-cotton-number',String(number)));
  box.append(heading);parent.insertBefore(box,before);state.cards.push(box);return box;
 };
 const move=(node,target)=>{const anchor=document.createComment('cotton layout');node.before(anchor);state.moves.push([node,anchor]);target.append(node);};
 const sizeCard=card(first,size,'Finished size',1);move(size,sizeCard);move(custom,sizeCard);
 const paperCard=card(paper,paper.children[1],'Paper',2);
 const corners=field('corners').closest('label');
 for(const node of [...paper.children])if(node!==paperCard&&node!==corners&&!node.matches('summary'))move(node,paperCard);
 const cornerCard=card(paper,null,'Corners',3);move(corners,cornerCard);
 const printPair=craft.querySelector('.field-pair'),printHint=$('#print-hint');
 const printCard=card(craft,printPair,'Printing',4);move(printPair,printCard);move(printHint,printCard);
 const finishCard=card(craft,printCard.nextSibling,'Additional finishes',5);
 const finishDetails=make('details','cfg-cotton-finishes'),finishSummary=make('summary','','Add a finish');
 finishDetails.append(finishSummary);finishCard.append(finishDetails);
 for(const node of [...craft.children])if(node!==printCard&&node!==finishCard&&!node.matches('.kicker,h2'))move(node,finishDetails);
 const price=$('#live-price'),quick=price.querySelector('.quick-quantity');
 const quantityCard=card(price,price.firstChild,'Cards per design',6);
 move(quick,quantityCard);move(quantity,quantityCard);move(note,quantityCard);
 move(price,form);art.before(price);
 // Bound the sticky preview to the first five option cards, not the quotation.
 const workspace=make('div','cfg-cotton-workspace'),options=make('div','cfg-cotton-options');
 first.before(workspace);move($('.config-preview'),workspace);workspace.append(options);
 move(first,options);move(craftGroup,options);
 const header=$('header.commerce-header');
 const updatePreviewTop=()=>workspace.style.setProperty('--cfg-preview-top',`${Math.ceil(header.getBoundingClientRect().height)+16}px`);
 const headerObserver=new ResizeObserver(updatePreviewTop);headerObserver.observe(header,{box:'border-box'});updatePreviewTop();
 state.workspace=workspace;state.headerObserver=headerObserver;
 paper.open=true;craftGroup.open=true;document.body.classList.add('cfg-cotton');cottonLayout=state;
}
form.addEventListener('change',e=>{if(e.target.name==='material')layoutCotton();});
$('#reset-config').addEventListener('click',layoutCotton);
layoutCotton();
})();
