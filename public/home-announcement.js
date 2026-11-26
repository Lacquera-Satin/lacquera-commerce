(() => {
  const bar = document.querySelector('[data-home-announcement]');
  if (!bar) return;
  const slides = [...bar.querySelectorAll('a')];
  if (slides.length < 2) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let current = 0;
  let timer;
  let hovered = false;
  let focused = false;
  function stop() {
    clearInterval(timer);
    timer = undefined;
  }
  function start() {
    stop();
    if (motion.matches || hovered || focused || document.hidden) return;
    timer = setInterval(() => {
      slides[current].hidden = true;
      current = (current + 1) % slides.length;
      slides[current].hidden = false;
    }, 4000);
  }
  bar.addEventListener('pointerenter', () => { hovered = true; stop(); });
  bar.addEventListener('pointerleave', () => { hovered = false; start(); });
  bar.addEventListener('focusin', () => { focused = true; stop(); });
  bar.addEventListener('focusout', event => {
    if (!bar.contains(event.relatedTarget)) { focused = false; start(); }
  });
  motion.addEventListener('change', start);
  document.addEventListener('visibilitychange', start);
  start();
})();
