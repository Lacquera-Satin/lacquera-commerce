(() => {
  const stage = document.getElementById('study-panel');
  if (!stage) return;
  const studies = [
    {src:'/library/gold-crest-pair.jpg', alt:'Pale business cards with a small gold crest', caption:'GOLD CREST / FOIL ON COTTON', description:'A small gold crest catches the light on softly textured paper.', link:'/cases/gold-crest/'},
    {src:'/library/blue-white-pair.jpg', alt:'A navy and white business card pair with a fine outlined emblem', caption:'NAVY & IVORY / QUIET CONTRAST', description:'Two paper tones, one carefully spaced identity.', link:'/cases/blue-white-emblem/'},
    {src:'/library/copper-edge-columns.jpg', alt:'Two stacks of white cards showing reflective copper coloured edges', caption:'COPPER EDGE / THE SIDE VIEW', description:'The colour appears at the edge, before the front is seen.', link:'/cases/copper-edge/'}
  ];
  const photo = document.getElementById('study-photo');
  const img = document.getElementById('study-main-image');
  const lens = photo.querySelector('.editorial-magnifier');
  const dots = [...stage.querySelectorAll('[data-study]')];
  const counter = document.getElementById('study-counter');
  const index = document.querySelector('.editorial-index span');
  const caption = document.getElementById('study-main-caption');
  const description = document.getElementById('study-description');
  const link = document.getElementById('study-link');
  let current = 0, pending = 0, timer = null, downX = null, touchLensTimer = null;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  studies.slice(1).forEach(s => { const preload = new Image(); preload.src = s.src; });
  function zoomAt(clientX, clientY, touch = false) {
    if (reduced.matches || (!touch && !matchMedia('(hover:hover)').matches)) return;
    const r = photo.getBoundingClientRect();
    const x = Math.min(r.width, Math.max(0, clientX - r.left));
    const y = Math.min(r.height, Math.max(0, clientY - r.top));
    const iw = img.naturalWidth || 1600, ih = img.naturalHeight || 1200;
    const cover = Math.max(r.width / iw, r.height / ih), scale = 2.3;
    const sw = iw * cover * scale, sh = ih * cover * scale;
    const cropX = (iw * cover - r.width) / 2, cropY = (ih * cover - r.height) / 2;
    const half = lens.offsetWidth / 2;
    lens.style.left = `${x}px`;
    lens.style.top = `${y}px`;
    lens.style.backgroundImage = `url("${img.currentSrc || img.src}")`;
    lens.style.backgroundSize = `${sw}px ${sh}px`;
    lens.style.backgroundPosition = `${half - (x + cropX) * scale}px ${half - (y + cropY) * scale}px`;
    photo.classList.add('is-inspecting');
  }
  photo.addEventListener('pointermove', e => zoomAt(e.clientX, e.clientY));
  photo.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') photo.classList.remove('is-inspecting'); });
  function select(next) {
    next = (next + studies.length) % studies.length;
    if (next === current) return;
    const target = studies[next];
    const request = ++pending;
    const preload = new Image();
    preload.onload = preload.onerror = () => {
      if (request !== pending) return;
      stage.classList.add('is-changing');
      photo.classList.remove('is-inspecting');
      setTimeout(() => {
        if (request !== pending) return;
        current = next;
        img.src = target.src; img.alt = target.alt;
        caption.textContent = target.caption;
        description.textContent = target.description;
        link.href = target.link;
        if (counter) counter.textContent = '';
        if (index) index.textContent = '';
        dots.forEach((button, i) => button.setAttribute('aria-pressed', String(i === next)));
        requestAnimationFrame(() => stage.classList.remove('is-changing'));
      }, reduced.matches ? 0 : 260);
    };
    preload.src = target.src;
  }
  const advance = delta => { select(current + delta); resetTimer(); };
  document.getElementById('study-prev').addEventListener('click', () => advance(-1));
  document.getElementById('study-next').addEventListener('click', () => advance(1));
  dots.forEach((button, i) => button.addEventListener('click', () => { select(i); resetTimer(); }));
  stage.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); advance(e.key === 'ArrowRight' ? 1 : -1); }
  });
  photo.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') { downX = e.clientX; zoomAt(e.clientX,e.clientY,true); clearTimeout(touchLensTimer); touchLensTimer = setTimeout(() => photo.classList.remove('is-inspecting'),2200); } });
  photo.addEventListener('pointerup', e => { if (downX === null) return; const distance = e.clientX - downX; downX = null; if (Math.abs(distance) > 45) advance(distance < 0 ? 1 : -1); });
  function stopTimer() { if (timer) clearInterval(timer); timer = null; }
  function startTimer() { if (timer || reduced.matches || document.hidden) return; timer = setInterval(() => { if (!document.body.classList.contains('intro-active')) select(current + 1); }, 6000); }
  function resetTimer() { stopTimer(); startTimer(); }
  stage.addEventListener('pointerenter', stopTimer);
  stage.addEventListener('pointerleave', startTimer);
  stage.addEventListener('focusin', stopTimer);
  stage.addEventListener('focusout', e => { if (!stage.contains(e.relatedTarget)) startTimer(); });
  document.addEventListener('visibilitychange', () => document.hidden ? stopTimer() : startTimer());
  startTimer();
})();
