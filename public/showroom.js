(() => {
  'use strict';
  const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const header=$('.sc-header');
  if(header){
    let queued=false;
    function update(){if(document.body.classList.contains('showroom-home'))header.classList.toggle('is-scrolled',scrollY>60);document.documentElement.style.setProperty('--sc-nav-bottom',header.getBoundingClientRect().bottom+'px');queued=false;}
    addEventListener('scroll',()=>{if(!queued){queued=true;requestAnimationFrame(update);}},{passive:true});addEventListener('resize',update);if('ResizeObserver'in window)new ResizeObserver(update).observe(header);update();
  }
  $$('[data-hero-carousel]').forEach(async root=>{
    const images=[...root.querySelectorAll('.sc-hero-slides img')],buttons=[...root.querySelectorAll('[data-hero-slide]')];
    const {createCarousel}=await import('/hero-carousel.mjs?v=34');
    const toggle=root.querySelector('[data-carousel-toggle]');
    const controller=createCarousel({count:images.length,load:async i=>{try{await images[i].decode();return images[i].naturalWidth>0;}catch{return false;}},show:i=>{
      images.forEach((x,j)=>x.classList.toggle('is-active',i===j));buttons.forEach((x,j)=>x.setAttribute('aria-pressed',String(i===j)));
    }});
    let paused=reduced.matches;
    function syncToggle(){toggle.setAttribute('aria-label',paused?'Play slideshow':'Pause slideshow');toggle.setAttribute('aria-pressed',String(paused));toggle.querySelector('span').textContent=paused?'▶':'Ⅱ';}
    function setUserPause(value){paused=value;if(paused)controller.pause('user');else controller.play();syncToggle();}
    setUserPause(paused);
    if(!document.body.classList.contains('intro-active'))controller.resume('opening');
    addEventListener('lacquera:entered',()=>controller.resume('opening'));
    addEventListener('lacquera:opening',()=>controller.pause('opening'));
    toggle.addEventListener('click',()=>setUserPause(!paused));
    buttons.forEach((b,i)=>b.addEventListener('click',()=>controller.select(i)));
    const controls=root.querySelector('.sc-hero-dots');
    controls.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')controller.pause('hover');});
    controls.addEventListener('pointerleave',()=>controller.resume('hover'));
    controls.addEventListener('focusin',()=>controller.pause('focus'));
    controls.addEventListener('focusout',e=>{if(!controls.contains(e.relatedTarget))controller.resume('focus');});
    function visibility(){controller[document.hidden?'pause':'resume']('hidden');}document.addEventListener('visibilitychange',visibility);visibility();
    if('IntersectionObserver'in window)new IntersectionObserver(entries=>controller[entries[0].isIntersecting?'resume':'pause']('offscreen'),{threshold:.1}).observe(root);
    reduced.addEventListener('change',()=>setUserPause(reduced.matches));
  });
  const paperStage=$('.theatre-stage');
  if(paperStage){let loaded=false;function loadPaper(){if(loaded)return;loaded=true;const script=document.createElement('script');script.src='/paper-engine.js?v=34';script.onload=()=>dispatchEvent(new Event('lacquera:paper-ready'));script.onerror=()=>paperStage.classList.add('no-webgl');document.head.append(script);}
    if('IntersectionObserver'in window){const observer=new IntersectionObserver(entries=>{if(entries[0].isIntersecting){loadPaper();observer.disconnect();}},{rootMargin:'700px'});observer.observe(paperStage);}else loadPaper();
  }
  $$('[data-gallery]').forEach(root=>{
    const buttons=[...root.querySelectorAll('[data-gallery-image]')],main=root.querySelector('.sc-gallery-stage>img');let current=0;
    function select(i){current=(i+buttons.length)%buttons.length;const b=buttons[current];main.src=b.dataset.galleryImage;main.alt=b.dataset.galleryAlt;buttons.forEach((x,j)=>x.setAttribute('aria-pressed',String(j===current)));root.querySelector('[data-inspect]').classList.remove('is-inspecting');}
    buttons.forEach((b,i)=>b.addEventListener('click',()=>select(i)));
    root.querySelector('[data-gallery-prev]').addEventListener('click',()=>select(current-1));root.querySelector('[data-gallery-next]').addEventListener('click',()=>select(current+1));
    root.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();select(current+(e.key==='ArrowRight'?1:-1));buttons[current].focus();}});
  });
  $$('[data-inspect]').forEach(root=>{
    const img=root.querySelector('img'),lens=root.querySelector('.sc-lens');if(!img||!lens)return;
    root.addEventListener('pointermove',e=>{if(e.pointerType==='touch'||!matchMedia('(hover:hover)').matches||!img.naturalWidth)return;const r=root.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,z=2.4,scale=Math.max(r.width/img.naturalWidth,r.height/img.naturalHeight),w=img.naturalWidth*scale,h=img.naturalHeight*scale;lens.style.left=x+'px';lens.style.top=y+'px';lens.style.backgroundImage='url("'+img.currentSrc+'")';lens.style.backgroundSize=(w*z)+'px '+(h*z)+'px';lens.style.backgroundPosition=(lens.offsetWidth/2-(x+(w-r.width)/2)*z)+'px '+(lens.offsetHeight/2-(y+(h-r.height)/2)*z)+'px';root.classList.add('is-inspecting');});
    root.addEventListener('pointerleave',()=>root.classList.remove('is-inspecting'));
  });
  $$('[data-audience]').forEach(root=>{
    const img=root.querySelector('.sc-audience-photo img'),note=root.querySelector('.sc-audience-photo>p'),buttons=[...root.querySelectorAll('button')];
    buttons.forEach(b=>b.addEventListener('click',()=>{img.src=b.dataset.audienceImage;img.alt=b.dataset.audienceAlt;note.textContent=b.dataset.audienceNote;buttons.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));}));
  });
  if('IntersectionObserver'in window&&!reduced.matches){const observer=new IntersectionObserver(entries=>entries.forEach(x=>{if(x.isIntersecting){x.target.classList.add('sc-reveal');observer.unobserve(x.target);}}),{threshold:.08});$$('.sc-grid>.sc-card,.sc-design-steps article,.sc-fact-grid article').forEach(x=>observer.observe(x));}
})();
