(() => {
  const form = document.querySelector('#config-form');
  const material = form?.querySelector('[name=material]');
  if (!material) return;
  const sync = () => document.querySelectorAll('[data-cotton-scroll]').forEach(section => {
    section.hidden = material.value !== 'cotton';
  });
  material.addEventListener('change', sync);
  form.addEventListener('reset', () => setTimeout(sync, 0));
  document.querySelector('#reset-config')?.addEventListener('click', () => setTimeout(sync, 0));
  sync();
})();
