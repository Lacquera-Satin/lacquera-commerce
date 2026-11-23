/* Gentle entry motion and one clear current section, with no decorative counters. */
(() => {
  if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  const targets=document.querySelectorAll('.home-card-grid>a,.project-journey-grid article,.material-family,.case-card,.sample-collection,.cotton-study .craft-spread,.cotton-study .impression-spread');
  const observer=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){e.target.classList.add('studio-enter');observer.unobserve(e.target);}}, {threshold:.12});
  targets.forEach(el=>observer.observe(el));
})();
