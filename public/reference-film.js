/* The temporary reference film uses the original picture with its audio track removed. */
(() => {
  const video=document.querySelector('.reference-build-video');if(!video)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');let inView=false,userPaused=false;
  function sync(){
    if(!inView||document.hidden||reduced.matches||userPaused){video.pause();return;}
    video.muted=true;video.play()?.catch(()=>{});
  }
  video.addEventListener('pause',()=>{if(inView&&!document.hidden&&!reduced.matches)userPaused=true;});
  video.addEventListener('play',()=>{userPaused=false;});
  if('IntersectionObserver'in window)new IntersectionObserver(entries=>{inView=entries[0].isIntersecting;sync();},{threshold:.25}).observe(video);
  document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',()=>{if(reduced.matches)video.pause();else sync();});
})();
