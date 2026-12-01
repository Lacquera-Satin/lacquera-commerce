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
const fileLabel=make('label','field-label','Upload artwork (PNG, JPEG or PDF, up to 8 MB)');
const file=document.createElement('input');file.type='file';file.accept='.png,.jpg,.jpeg,.pdf';file.id='cfg-file';fileLabel.append(file);designer.after(fileLabel);
const fileStatus=make('p','field-hint');fileStatus.setAttribute('role','status');fileLabel.after(fileStatus);
let uploadSequence=0,uploadedLink='';
const clear=make('button','account-text-button','Remove file');clear.type='button';clear.hidden=true;fileStatus.after(clear);
file.addEventListener('change',async()=>{
 const seq=++uploadSequence,chosen=file.files[0],link=field('artworkLink');
 if(uploadedLink && link.value===uploadedLink){link.value='';link.dispatchEvent(new Event('input',{bubbles:true}));}
 uploadedLink='';delete file.dataset.uploaded;clear.hidden=!chosen;fileStatus.textContent='';
 if(!chosen)return;
 if(chosen.size>8*1024*1024){fileStatus.textContent='Maximum file size is 8 MB.';return;}
 fileStatus.textContent='Uploading artwork…';
 try{
  const res=await fetch('/api/studio/artwork?name='+encodeURIComponent(chosen.name),{method:'POST',body:chosen});
  const result=await res.json();if(!res.ok)throw Error(result.error||'Upload failed.');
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
})();
