/* gallery */
let fOrient='all', fInd='all', galleryY=0;
const bar=$('.dz-bar'),blanks=$('.dz-blank'),edit=$('#dz-editor');
const count=document.createElement('span'),topic=document.createElement('select');
count.className='dz-count';count.setAttribute('role','status');
topic.id='dz-topic';topic.setAttribute('aria-label','Filter by industry');
for(const [v,label] of INDUSTRIES)topic.add(new Option(v==='all'?'All industries':label,v));
$('#dz-ind').replaceWith(topic);
bar.prepend(count);
const start=document.createElement('details'),more=document.createElement('summary');
start.className='dz-start';more.textContent='+ Start blank';start.append(more,blanks);
blanks.querySelector('span').remove();
for(const btn of blanks.querySelectorAll('[data-blank]'))btn.textContent=btn.dataset.blank==='portrait'?'Portrait':'Landscape';
bar.append(blanks.querySelector('#dz-resume'),start);
bar.querySelector('#dz-resume').textContent='Resume design';
document.addEventListener('click',e=>{if(!start.contains(e.target))start.open=false});
start.onkeydown=e=>{if(e.key==='Escape'){start.open=false;more.focus()}};
const nameplate=document.createElement('span');
nameplate.className='dz-name';
$('#dz-back').after(nameplate);
const guide=$('.dz-legend');
guide.innerHTML='<i class="r"></i>Trim line <i class="b"></i>Safe area <span>Keep text inside the blue line. The outer margin is bleed.</span>';
$('#dz-guides').addEventListener('change',()=>{guide.style.visibility=$('#dz-guides').checked?'visible':'hidden'});
const sideLabel=document.createElement('h3');sideLabel.textContent='Properties';$('.dz-right').prepend(sideLabel);
let lastSelection='';
const layers=document.createElement('div');layers.className='dz-layers';$('.dz-right').append(layers);
function refreshLayers(){
 const key=JSON.stringify([state.side,...cur().map(e=>[e.id,e.type,e.text,e.fill])]);
 if(lastSelection!==key){
  lastSelection=key;
  const h=document.createElement('h3');h.textContent='Layers';layers.replaceChildren(h);
  for(const e of [...cur()].reverse()){
   const b=document.createElement('button');b.type='button';b.dataset.layer=e.id;
   const icon=document.createElement('i');
   if(e.type==='text')icon.textContent='T';else if(e.type==='img')icon.textContent='▧';
   else{icon.style.backgroundColor=e.fill;icon.style.border='1px solid #aeb5c1';icon.style.borderRadius=e.type==='ellipse'?'50%':'2px'}
   const title=document.createElement('span');title.textContent=e.type==='text'?e.text||'Text':e.type==='img'?'Image':e.type==='ellipse'?'Ellipse':e.h<=8||e.w<=8?'Line':'Rectangle';
   b.append(icon,title);layers.append(b);
  }
  layers.hidden=cur().length===0;
 }
 layers.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.layer===state.sel)));
 for(const b of root.querySelectorAll('[data-s]')){
  b.classList.toggle('on',b.dataset.s===state.side);b.setAttribute('aria-pressed',String(b.dataset.s===state.side))
 }
}
layers.onclick=ev=>{const b=ev.target.closest('button');if(!b)return;state.sel=b.dataset.layer;syncUi(true);render();$('.dz-right').scrollTop=0};
function refreshResume(){
 const resume=$('#dz-resume');
 try{resume.hidden=!localStorage.getItem(KEY)}catch{resume.hidden=true}
 resume.onclick=()=>{
  try{
   const saved=localStorage.getItem(KEY);if(!saved)return;
   undo=[saved];redo=[];state.side='front';restore(saved);show('editor');
  }catch{resume.textContent='Could not open draft'}
 }
}
function fitField(e){
 e.size=e.baseSize;
 const widest=measure(ctx,e).w;
 if(widest>e.fit)e.size=Math.max(14,Math.floor(e.baseSize*e.fit/widest));
}
function thumb(t){
 const prev={...state},d=t.build();
 state.orient=t.orient;state.bg={front:d.bg[0],back:d.bg[1]};state.els={front:d.front,back:d.back};
 const c=document.createElement('canvas'),dm=dims(),scale=.58;
 c.width=Math.round(dm.w*scale);c.height=Math.round(dm.h*scale);
 const pen=c.getContext('2d');pen.scale(c.width/dm.w,c.height/dm.h);
 for(const e of d.front)if(e.field){e.text=t.sample?.[e.field]||PH[e.field];if(e.fit)fitField(e)}
 draw(pen,'front',{clean:true});Object.assign(state,prev);
 return c;
}
function buildGallery(){
 const g=$('#dz-grid');g.replaceChildren();let total=0;
 for(const t of TEMPLATES){
  if(fOrient!=='all'&&t.orient!==fOrient||fInd!=='all'&&!t.industries.includes(fInd))continue;
  total++;
  const b=document.createElement('button');b.className='dz-card';b.type='button';b.dataset.tpl=t.id;b.dataset.orient=t.orient;
  const frame=document.createElement('div');frame.className='dz-mat';
  const c=thumb(t);c.setAttribute('aria-hidden','true');frame.append(c);
  const label=document.createElement('span');label.textContent=t.name;
  const tag=document.createElement('small');tag.textContent=t.orient==='portrait'?'Portrait':'Landscape';
  b.append(frame,label,tag);b.onclick=()=>{loadTemplate(t);show('editor')};g.append(b);
 }
 for(const b of bar.querySelectorAll('[data-o]'))b.setAttribute('aria-pressed',String(b.dataset.o===fOrient));
 count.textContent=total+(total===1?' template':' templates');
 if(!total){
  const reset=document.createElement('button');reset.className='dz-btn';reset.type='button';reset.textContent='No matches · Show all templates';
  reset.onclick=()=>{topic.value='all';fInd='all';bar.querySelector('[data-o=all]').click()};g.append(reset)
 }
}
const nav=document.querySelector('header[data-home-navigation]');
function setNav(){root.closest('.dz-wrap').style.setProperty('--dz-nav',(nav?.getBoundingClientRect().height||0)+'px')}
if(nav&&typeof ResizeObserver!=='undefined')new ResizeObserver(setNav).observe(nav);
window.addEventListener('resize',setNav);
function show(which){
 const active=which==='editor';
 if(active)galleryY=window.scrollY;
 start.open=false;
 $('#dz-gallery').hidden=active; edit.hidden=!active;
 document.documentElement.classList.toggle('dz-working',active);
 if(active){
  nameplate.textContent=(TEMPLATES.find(t=>t.id===tplId)?.name||'Blank card')+'  /  '+(state.orient==='portrait'?'2 × 3.5 in':'3.5 × 2 in');
  $('#dz-msg').textContent='';setNav();sizeCanvas();render();refreshLayers();
  $('.dz-left').scrollTop=$('.dz-right').scrollTop=0;
  window.scrollTo({top:0,behavior:'instant'});$('#dz-back').focus({preventScroll:true});
 }else{
  refreshResume();buildGallery();
  window.scrollTo({top:galleryY,behavior:'instant'});
  Array.from($('#dz-grid').children).find(b=>b.dataset.tpl===tplId)?.focus({preventScroll:true});
 }
}
$('#dz-orient').onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 fOrient=b.dataset.o;for(const x of e.currentTarget.children)x.classList.toggle('on',x===b);
 buildGallery()
};
topic.onchange=()=>{fInd=topic.value;buildGallery()};
root.querySelectorAll('[data-blank]').forEach(b=>b.onclick=()=>{blank(b.dataset.blank);show('editor')});
$('#dz-back').onclick=()=>show('gallery');
