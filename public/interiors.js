(() => {
  'use strict';
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const data = window.LacqueraCatalog;
  const menu = $('#site-menu'), toggle = $('.menu-toggle');
  const closeMenu = () => { if (!menu) return; menu.hidden = true; toggle.setAttribute('aria-expanded', 'false'); };
  toggle?.addEventListener('click', () => { menu.hidden = !menu.hidden; toggle.setAttribute('aria-expanded', String(!menu.hidden)); });
  document.addEventListener('click', e => { if (menu && !menu.hidden && !menu.contains(e.target) && !toggle.contains(e.target)) closeMenu(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu && !menu.hidden) { closeMenu(); toggle.focus(); } });
  $$('[data-filter]').forEach(button => button.addEventListener('click', () => {
    $$('[data-filter]').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    let count = 0;
    $$('.product-card').forEach(card => { card.hidden = button.dataset.filter !== 'all' && card.dataset.category !== button.dataset.filter; if (!card.hidden) count++; });
    $('#filter-count').textContent = `${count} ${count === 1 ? 'DIRECTION' : 'DIRECTIONS'}`;
  }));
  $$('[data-stock]').forEach(button => button.addEventListener('click', () => {
    const p = data.papers.find(p => p.id === button.dataset.stock);
    $$('[data-stock]').forEach(b => { b.classList.toggle('is-active', b === button); b.setAttribute('aria-pressed', String(b === button)); });
    $('#stock-large-weight').replaceChildren(document.createTextNode(p.weight), Object.assign(document.createElement('small'), {textContent: ' gsm'}));
    $('#stock-large-name').textContent = `${p.name} · ${p.thickness} mm`;
    $('#stock-compatibility').textContent = p.edge ? 'Compatible with painted edges.' : 'No painted-edge option on this stock. Explore an uninked impression instead.';
    $('#use-stock').href = `/configure/?paper=${p.id}`;
    $$('.paper-stack>i').forEach((sheet, i) => { sheet.style.translate = `${(i+1)*3}px ${(i+1)*Number(p.thickness)*10}px`; });
  }));
  const craftTabs = $$('[data-craft]');
  function showCraft(button) {
    const f = data.finishes.find(f => f.id === button.dataset.craft);
    craftTabs.forEach(b => { b.setAttribute('aria-selected', String(b === button)); b.tabIndex = b === button ? 0 : -1; });
    $('#craft-panel').setAttribute('aria-labelledby', button.id);
    $('#craft-photo').src = `/photos/${f.image}`; $('#craft-photo').alt = `${f.name} material reference`;
    ['short', 'title', 'description', 'note'].forEach(key => { $(`#craft-${key}`).textContent = f[key === 'title' ? 'name' : key]; });
    $('#use-finish').href = `/configure/?finish=${f.id}`;
  }
  craftTabs.forEach((button, i) => {
    button.addEventListener('click', () => showCraft(button));
    button.addEventListener('keydown', e => {
      let next = null;
      if (['ArrowRight', 'ArrowDown'].includes(e.key)) next = (i + 1) % craftTabs.length;
      if (['ArrowLeft', 'ArrowUp'].includes(e.key)) next = (i - 1 + craftTabs.length) % craftTabs.length;
      if (e.key === 'Home') next = 0; if (e.key === 'End') next = craftTabs.length - 1;
      if (next !== null) { e.preventDefault(); showCraft(craftTabs[next]); craftTabs[next].focus(); }
    });
  });
  const dialog = $('#photo-dialog');
  $$('.portfolio-photo').forEach(button => button.addEventListener('click', () => {
    $('#large-photo').src = button.dataset.photo; $('#large-photo').alt = button.querySelector('img').alt;
    $('#photo-title').textContent = button.dataset.title; $('#photo-configure').href = `/configure/?preset=${button.dataset.preset}`;
    dialog.showModal();
  }));
  $('#close-photo')?.addEventListener('click', () => dialog.close());
  dialog?.addEventListener('click', e => { const r = dialog.getBoundingClientRect(); if (e.target === dialog && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) dialog.close(); });
  $$('[data-guide-size]').forEach(button => button.addEventListener('click', () => {
    const square = button.dataset.guideSize === 'square';
    $$('[data-guide-size]').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    $('.bleed-diagram').style.aspectRatio = square ? '1' : '1.67';
    $('#guide-measure').textContent = square ? 'Finished size: 65 × 65 mm · File with bleed: 71 × 71 mm.' : 'Finished size: 88.9 × 50.8 mm · File with bleed: 94.9 × 56.8 mm.';
    $('#download-template').href = `/templates/${square ? 'square' : 'standard'}.svg`;
  }));
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.add('is-visible'); observer.unobserve(entry.target); } }), {threshold: .08});
    $$('.product-card,.portfolio-piece,.detail-options>div,.sample-reasons>li').forEach(el => { el.classList.add('reveal-block'); observer.observe(el); });
  }
})();
