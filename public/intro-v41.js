/* Opening controller. Plays once per browser session; the footer "Replay the opening" link plays it again.
   Keeps the hooks other scripts rely on: body.intro-active, --entry-reveal, lacquera:opening / lacquera:entered. */
(()=>{
 'use strict';
 const intro=document.getElementById('intro'),content=document.getElementById('site-content'),skip=document.getElementById('skip-intro');
 const root=document.documentElement;
 if(intro)intro.setAttribute('tabindex','-1');
 if(!intro||!content||!skip){root.classList.remove('intro-pending');return;}
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const KEY='lacquera-intro-seen',HOLD=2300,SAFETY=5200,CURTAIN=900;
 let timers=[],done=true;
 const seen=()=>{try{return sessionStorage.getItem(KEY)==='1';}catch(_){return false;}};
 const mark=()=>{try{sessionStorage.setItem(KEY,'1');}catch(_){}};
 const clear=()=>{timers.forEach(clearTimeout);timers=[];};
 function finish(moveFocus){
  if(done)return;
  done=true;clear();mark();
  root.classList.remove('intro-pending');
  intro.classList.remove('is-playing','is-leaving');
  document.body.classList.remove('intro-active');document.body.style.removeProperty('--entry-reveal');
  content.inert=false;content.removeAttribute('inert');
  dispatchEvent(new Event('lacquera:entered'));
  if(moveFocus){const title=document.getElementById('hero-title')||content.querySelector('h1');if(title){title.setAttribute('tabindex','-1');title.focus({preventScroll:true});}}
 }
 function leave(){
  if(done||intro.classList.contains('is-leaving'))return;
  intro.classList.add('is-leaving');
  document.body.style.setProperty('--entry-reveal','1');
  timers.push(setTimeout(()=>finish(true),CURTAIN));
 }
 function play(){
  clear();done=false;
  root.classList.add('intro-pending');
  intro.classList.remove('is-playing','is-leaving');
  content.inert=true;
  document.body.classList.add('intro-active');document.body.style.setProperty('--entry-reveal','0');
  void intro.offsetWidth;
  dispatchEvent(new Event('lacquera:opening'));
  requestAnimationFrame(()=>requestAnimationFrame(()=>intro.classList.add('is-playing')));
  timers.push(setTimeout(leave,HOLD),setTimeout(()=>finish(false),SAFETY));
  intro.focus({preventScroll:true});
 }
 skip.addEventListener('click',event=>{event.stopPropagation();finish(true);});
 intro.addEventListener('click',()=>leave());
 document.addEventListener('keydown',event=>{
  if(done)return;
  if(event.key==='Escape'){event.preventDefault();finish(true);}
  else if(event.key==='Tab'){event.preventDefault();skip.focus();}
 });
 document.getElementById('replay-intro')?.addEventListener('click',()=>{if(reduced.matches)return;scrollTo({top:0,behavior:'instant'});play();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&!done)finish(false);});
 addEventListener('pagehide',()=>finish(false));
 // First paint is already covered by the overlay when "intro-pending" was set early; otherwise start now.
 if(reduced.matches||seen()){root.classList.remove('intro-pending');content.inert=false;content.removeAttribute('inert');}
 else play();
})();
