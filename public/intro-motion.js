/* Original interactive crane scene; accessible lifecycle around the recovered v14 renderer. */
(()=>{
 'use strict';
 const intro=document.getElementById('intro'),content=document.getElementById('site-content'),trigger=document.getElementById('intro-trigger'),skip=document.getElementById('skip-intro');
 if(!intro||!content||!trigger||!skip)return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let running=false,raf=0,timer=0,generation=0;
 const renderer=()=>window.LacqueraOriginalCrane;
 const clamp=v=>Math.min(1,Math.max(0,v));
 const smooth=v=>{v=clamp(v);return v*v*(3-2*v);};
 function cancel(){generation++;cancelAnimationFrame(raf);clearTimeout(timer);raf=timer=0;}
 function finish(moveFocus=true){
  if(intro.hidden)return;
  cancel();running=false;renderer()?.finishOpening();
  intro.hidden=true;intro.classList.remove('is-unfolding');
  document.body.classList.remove('intro-active');document.body.style.removeProperty('--entry-reveal');
  content.inert=false;content.removeAttribute('inert');trigger.disabled=false;
  dispatchEvent(new Event('lacquera:entered'));
  if(moveFocus){const title=document.getElementById('hero-title')||content.querySelector('h1');if(title){title.setAttribute('tabindex','-1');title.focus({preventScroll:true});}}
 }
 function enter(instant=false){
  if(intro.hidden)return;
  if(instant){finish();return;}
  if(running)return;
  running=true;trigger.disabled=true;skip.focus({preventScroll:true});
  intro.classList.add('is-unfolding');scrollTo({top:0,behavior:'instant'});
  if(reduced.matches||!renderer()?.hasOrigami){document.body.style.setProperty('--entry-reveal','1');timer=setTimeout(finish,reduced.matches?80:260);return;}
  const ticket=++generation,start=performance.now();
  // Independent safety timer also covers a delayed or stopped animation frame.
  timer=setTimeout(()=>{if(ticket===generation)finish();},4200);
  function frame(now){
   if(ticket!==generation)return;
   const p=clamp((now-start)/3000);
   renderer()?.setOpening(p);
   document.body.style.setProperty('--entry-reveal',smooth((p-.61)/.34));
   intro.style.setProperty('--crane-shadow',.5*(1-smooth(p/.52)));
   intro.style.setProperty('--shadow-width',1+p*2);
   if(p<1)raf=requestAnimationFrame(frame);else finish();
  }
  raf=requestAnimationFrame(frame);
 }
 function show(replay=false){
  cancel();running=false;trigger.disabled=false;
  intro.hidden=false;content.inert=true;intro.classList.remove('is-unfolding');
  intro.style.removeProperty('--crane-shadow');intro.style.removeProperty('--shadow-width');
  document.body.style.setProperty('--entry-reveal','0');document.body.classList.add('intro-active');
  renderer()?.restartOpening();renderer()?.setVisible(!document.hidden);
  dispatchEvent(new Event('lacquera:opening'));
  if(replay){scrollTo({top:0,behavior:'instant'});trigger.focus({preventScroll:true});}
 }
 trigger.addEventListener('click',()=>enter());skip.addEventListener('click',()=>enter(true));
 document.getElementById('replay-intro')?.addEventListener('click',()=>show(true));
 intro.addEventListener('pointermove',event=>{if(!running&&!intro.hidden&&!reduced.matches&&event.pointerType!=='touch')renderer()?.lookAt(event.clientX/innerWidth*2-1,event.clientY/innerHeight*2-1);});
 intro.addEventListener('pointerleave',()=>{if(!running)renderer()?.lookAt(0,0);});
 document.addEventListener('keydown',event=>{
  if(intro.hidden)return;
  if(event.key==='Escape'){event.preventDefault();enter(true);return;}
  if(event.key==='Tab'){
   event.preventDefault();
   const current=document.activeElement;
   if(trigger.disabled||current===trigger)skip.focus();else if(current===skip)trigger.focus();else(event.shiftKey?trigger:skip).focus();
  }
 });
 reduced.addEventListener('change',()=>{if(running)finish();else renderer()?.setVisible(!document.hidden&&!intro.hidden);});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&running){finish(false);return;}renderer()?.setVisible(!document.hidden&&!intro.hidden);});
 addEventListener('pagehide',()=>finish(false));
 show();
})();
