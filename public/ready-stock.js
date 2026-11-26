(() => {
  const page = document.querySelector('.ready-page');
  if (!page) return;
  const sidebar = page.querySelector('#ready-filters');
  const toggle = page.querySelector('.ready-toggle');
  const count = page.querySelector('.ready-count');
  const empty = page.querySelector('.ready-empty');
  const cards = [...page.querySelectorAll('.ready-card')];
  const categories = [...sidebar.querySelectorAll('button[data-category]')];
  const materials = [...sidebar.querySelectorAll('[data-material-filter]')];
  const mobile = window.matchMedia('(max-width: 820px)');
  const french = document.documentElement.lang === 'fr';
  let category = 'all';

  function showFilters() {
    const collapsed = mobile.matches;
    sidebar.hidden = collapsed;
    toggle.hidden = !collapsed;
    toggle.setAttribute('aria-expanded', String(!collapsed));
  }

  function render() {
    const selected = materials.filter(input => input.checked).map(input => input.value);
    let visible = 0;
    cards.forEach(card => {
      card.hidden = (category !== 'all' && card.dataset.category !== category)
        || (selected.length > 0 && !selected.includes(card.dataset.material));
      if (!card.hidden) visible++;
    });
    categories.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.category === category)));
    count.textContent = french ? `${visible} article${visible === 1 ? '' : 's'}` : `${visible} product${visible === 1 ? '' : 's'}`;
    empty.hidden = visible !== 0;
  }

  sidebar.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.hasAttribute('data-category')) category = button.dataset.category;
    if (button.hasAttribute('data-ready-reset')) {
      category = 'all';
      materials.forEach(input => { input.checked = false; });
    }
    render();
  });
  sidebar.addEventListener('change', event => {
    if (event.target.matches('[data-material-filter]')) render();
  });
  toggle.addEventListener('click', () => {
    sidebar.hidden = !sidebar.hidden;
    toggle.setAttribute('aria-expanded', String(!sidebar.hidden));
  });
  mobile.addEventListener('change', showFilters);
  showFilters();
  render();
})();
