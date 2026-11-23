/* An automatic material study, with a deliberate pause for every way of inspecting it. */
(() => {
  const theatre = document.querySelector('.paper-theatre');
  const stage = theatre?.querySelector('.theatre-stage');
  if (!stage) return;
  const buttons = [...stage.querySelectorAll('[data-phase-go]')];
  const toggle = stage.querySelector('[data-material-toggle]');
  const status = stage.querySelector('[data-material-status]');
  const title = stage.querySelector('[data-material-title]');
  const detail = stage.querySelector('[data-material-detail]');
  const progress = stage.querySelector('[data-material-progress]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const phases = [
    ['Cotton, before colour.', 'A soft, tactile surface with a naturally visible fibre.'],
    ['Colour, one pass at a time.', 'Navy ink gives the original crane composition its contrast.'],
    ['An impression you can feel.', 'Pressure presses the engraved wordmark into the cotton surface.'],
    ['A quiet flash of metal.', 'An optional foil accent catches the light as the card turns.'],
    ['More substance. By design.', 'Sheets separate to reveal how bonding can build a thicker card.'],
    ['Colour beyond the face.', 'An optional painted edge gives the card a crisp navy outline.'],
    ['Considered from every angle.', 'An original Lacquera composition, brought together in cotton.']
  ];
  const duration = 5000;
  stage.classList.add('material-enhanced');
  buttons.forEach(button => { button.disabled = false; });
  let elapsed = 0, last = null, raf = 0, active = -1, userPaused = reduced.matches;
  let inView = !('IntersectionObserver' in window);
  let currentProgress = 0;
  const ease = value => { const t = Math.min(1, Math.max(0, value)); return t*t*(3-2*t); };
  function canPlay() { return inView && !document.hidden && !userPaused && !reduced.matches; }
  function apply(index, value) {
    currentProgress = value;
    stage.style.setProperty('--material-progress', String(value));
    if (progress) progress.style.setProperty('--phase-progress', String((elapsed % duration) / duration));
    window.lacqueraPaper?.setProgress(value);
    if (index === active) return;
    active = index;
    stage.dataset.phase = String(index);
    if (title) title.textContent = phases[index][0];
    if (detail) detail.textContent = phases[index][1];
    buttons.forEach((button, i) => {
      button.classList.toggle('is-active', i === index);
      button.setAttribute('aria-expanded', String(i === index));
      if (i === index) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
  }
  function controls() {
    if (!toggle) return;
    toggle.disabled = reduced.matches;
    toggle.setAttribute('aria-pressed', String(!userPaused && !reduced.matches));
    toggle.setAttribute('aria-label', reduced.matches ? 'Automatic animation disabled by reduced motion preference' : userPaused ? 'Play the material study' : 'Pause the material study');
    toggle.textContent = reduced.matches ? 'Motion off' : userPaused ? 'Play study' : 'Pause study';
    stage.classList.toggle('is-playing', canPlay());
  }
  function frame(time) {
    raf = 0;
    if (!canPlay()) { last = null; return; }
    if (last !== null) elapsed = (elapsed + Math.min(500, Math.max(0, time-last))) % (duration * phases.length);
    last = time;
    const phase = Math.floor(elapsed / duration);
    const local = (elapsed % duration) / duration;
    // Finish the transition at the start of a chapter, then hold it for inspection.
    const value = phase === 0 ? 0 : (phase - 1 + ease(local / .35)) / (phases.length-1);
    apply(phase, value);
    raf = requestAnimationFrame(frame);
  }
  function sync() {
    last = null;
    controls();
    if (canPlay()) { if (!raf) raf = requestAnimationFrame(frame); }
    else if (raf) { cancelAnimationFrame(raf); raf = 0; }
  }
  function select(index, focus = false) {
    index = Math.max(0, Math.min(phases.length-1, index));
    userPaused = true;
    // Manual selection lands on a finished view, never halfway between finishes.
    elapsed = index * duration + duration*.4;
    apply(index, index/(phases.length-1));
    if (status) status.textContent = `${phases[index][0]} Study paused.`;
    if (focus) buttons[index]?.focus();
    sync();
  }
  buttons.forEach((button, index) => {
    button.addEventListener('click', () => select(index));
    button.addEventListener('keydown', event => {
      const next = {ArrowDown:index+1, ArrowRight:index+1, ArrowUp:index-1, ArrowLeft:index-1, Home:0, End:phases.length-1}[event.key];
      if (next === undefined) return;
      event.preventDefault(); select(next, true);
    });
  });
  toggle?.addEventListener('click', () => {
    if (reduced.matches) return;
    userPaused = !userPaused;
    if (status) status.textContent = userPaused ? 'Material study paused.' : 'Material study playing.';
    sync();
  });
  // Direct manipulation pauses the process so a finish stays under the pointer.
  stage.querySelector('#paper-canvas')?.addEventListener('pointerdown', () => {
    userPaused = true; sync();
  });
  document.addEventListener('visibilitychange', sync);
  addEventListener('lacquera:paper-ready', () => window.lacqueraPaper?.setProgress(currentProgress));
  reduced.addEventListener('change', () => { if (reduced.matches) userPaused = true; sync(); });
  if ('IntersectionObserver' in window) new IntersectionObserver(entries => {
    inView = entries[0].isIntersecting; sync();
  }, {threshold:.12}).observe(stage);
  if (reduced.matches) { elapsed = 6 * duration + duration*.4; apply(6, 1); }
  else apply(0, 0);
  sync();
})();
