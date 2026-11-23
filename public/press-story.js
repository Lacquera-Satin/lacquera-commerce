(() => {
  const frames = [...document.querySelectorAll('.press-frame')];
  if (!frames.length) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (!('IntersectionObserver' in window) || reduced.matches) { frames.forEach(frame => frame.classList.add('is-visible')); return; }
  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('is-visible');
    observer.unobserve(entry.target);
  }), {rootMargin:'0px 0px -60px 0px', threshold:.12});
  frames.forEach(frame => observer.observe(frame));
})();
