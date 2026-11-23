(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const gallery=document.querySelector('.work-gallery'),track=document.querySelector('.gallery-track'),tiles=[...document.querySelectorAll('.work-tile')];
  const clamp=v=>Math.min(1,Math.max(0,v));let raf=0,smoothGallery=0,galleryTarget=0,last=0;
  function measure(section){const r=section.getBoundingClientRect();return {rect:r,progress:clamp(-r.top/Math.max(1,r.height-innerHeight))};}
  function update(time){raf=0;const dt=Math.min(50,time-(last||time));last=time;
    const g=measure(gallery);galleryTarget=g.progress*Math.max(0,track.scrollWidth-innerWidth);
    smoothGallery+= (galleryTarget-smoothGallery)*(reduced.matches?1:1-Math.exp(-dt/70));
    if(!reduced.matches){track.style.transform=`translate3d(${-smoothGallery}px,0,0)`;
      tiles.forEach(tile=>{tile.style.transform='';tile.querySelector('img').style.transform='';});
    }else{track.style.transform='';}
    gallery.style.setProperty('--gallery-progress',Math.max(.06,g.progress));
    if(Math.abs(galleryTarget-smoothGallery)>.15&&!reduced.matches)queue();
  }
  function queue(){if(!raf)raf=requestAnimationFrame(update);}addEventListener('scroll',queue,{passive:true});addEventListener('resize',queue);reduced.addEventListener('change',queue);queue();
  let keyboardNavigation=false;addEventListener('keydown',e=>{if(e.key==='Tab')keyboardNavigation=true;});addEventListener('pointerdown',()=>{keyboardNavigation=false;},{passive:true});
  // Keyboard focus follows a portfolio piece through the horizontal scene.
  tiles.forEach(tile=>tile.addEventListener('focus',()=>{if(reduced.matches||!keyboardNavigation)return;const target=Math.max(0,tile.offsetLeft-innerWidth*.18);const p=clamp(target/Math.max(1,track.scrollWidth-innerWidth));const r=gallery.getBoundingClientRect();scrollTo({top:scrollY+r.top+p*(r.height-innerHeight),behavior:'instant'});smoothGallery=target;queue();}));
  const revealNodes=[...document.querySelectorAll('.finish-heading,.finish-explorer,.process-heading,.process-steps article,.brief-intro,.brief-tool')];
  const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('is-revealed');observer.unobserve(entry.target);}}),{threshold:.12});
  revealNodes.forEach((el,i)=>{el.classList.add('reveal-on-scroll');el.style.setProperty('--reveal-index',i%4);observer.observe(el);});
  const finishWrap=document.querySelector('.finish-image-wrap'),lens=document.querySelector('.detail-lens'),finishPhoto=document.getElementById('finish-image');
  let touchLensTimer;
  function inspectFinish(event){if(reduced.matches)return;const r=finishWrap.getBoundingClientRect(),x=event.clientX-r.left,y=event.clientY-r.top;
    finishWrap.classList.add('is-inspecting');finishWrap.style.setProperty('--lens-x',`${x}px`);finishWrap.style.setProperty('--lens-y',`${y}px`);lens.style.backgroundImage=`url("${finishPhoto.getAttribute('src')}")`;
    const iw=finishPhoto.naturalWidth||1800,ih=finishPhoto.naturalHeight||1200,cover=Math.max(r.width/iw,r.height/ih),zoom=2.1;const dw=iw*cover,dh=ih*cover;
    lens.style.backgroundSize=`${dw*zoom}px ${dh*zoom}px`;lens.style.backgroundPosition=`${95-(x+(dw-r.width)/2)*zoom}px ${95-(y+(dh-r.height)/2)*zoom}px`;
  }
  finishWrap.addEventListener('pointermove',event=>{if(event.pointerType!=='touch')inspectFinish(event);});
  finishWrap.addEventListener('pointerdown',event=>{if(event.pointerType!=='touch')return;inspectFinish(event);clearTimeout(touchLensTimer);touchLensTimer=setTimeout(()=>finishWrap.classList.remove('is-inspecting'),2200);});
  finishWrap.addEventListener('pointerleave',event=>{if(event.pointerType!=='touch')finishWrap.classList.remove('is-inspecting');});
  document.querySelectorAll('.finish-tab').forEach(b=>b.addEventListener('click',()=>finishWrap.classList.remove('is-inspecting')));
  const dialog=document.getElementById('gallery-dialog'),image=document.getElementById('gallery-dialog-image');let closeTimer;
  function openStudy(src,alt,title,note){clearTimeout(closeTimer);image.src=src;image.alt=alt;document.getElementById('gallery-dialog-title').textContent=title;document.getElementById('gallery-dialog-note').textContent=note;dialog.showModal();requestAnimationFrame(()=>dialog.classList.add('is-visible'));}
  function closeStudy(){dialog.classList.remove('is-visible');closeTimer=setTimeout(()=>dialog.close(),reduced.matches?0:250);}
  tiles.forEach(button=>button.addEventListener('click',()=>openStudy(button.dataset.galleryImage,button.querySelector('img').alt,button.dataset.galleryTitle,button.dataset.galleryNote)));
  document.getElementById('finish-zoom')?.addEventListener('click',()=>openStudy(finishPhoto.getAttribute('src'),finishPhoto.alt,document.getElementById('finish-name').textContent,document.getElementById('finish-description').textContent));
  document.getElementById('gallery-close').addEventListener('click',closeStudy);dialog.addEventListener('cancel',e=>{e.preventDefault();closeStudy();});dialog.addEventListener('click',e=>{if(e.target===dialog)closeStudy();});
})();
