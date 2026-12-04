const esc = value => String(value ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

export async function stickerExperience(root, catalog) {
  const response = await fetch('/shop/sticker-experience.json?v=1');
  if (!response.ok) throw new Error('Unable to load sticker category options.');
  const data = await response.json();
  const slug = root.dataset.stickerProfile;
  const profile = data.profiles[slug];
  if (!profile || profile.product !== root.dataset.product) throw new Error('Sticker category configuration is unavailable.');
  const gallery = document.querySelector('[data-sticker-gallery]');
  if (!gallery) throw new Error('Sticker image gallery is unavailable.');
  const image = gallery.querySelector('.sticker-zoom img');
  const caption = gallery.querySelector('[data-scene-caption]');
  const thumbs = [...gallery.querySelectorAll('[data-scene]')];
  const dialog = gallery.querySelector('dialog');
  const show = (src, alt, button) => {
    image.removeAttribute('width');
    image.removeAttribute('height');
    image.src = src;
    image.alt = alt;
    caption.textContent = alt;
    for (const thumb of thumbs) thumb.setAttribute('aria-pressed', String(thumb === button));
  };
  const scene = button => show(button.querySelector('img').src, button.getAttribute('aria-label').replace(/^View /, ''), button);
  for (const [i, button] of thumbs.entries()) {
    button.addEventListener('click', () => scene(button));
    button.addEventListener('keydown', event => {
      const index = {ArrowRight:(i + 1) % thumbs.length, ArrowLeft:(i + thumbs.length - 1) % thumbs.length, Home:0, End:thumbs.length - 1}[event.key];
      if (index === undefined) return;
      event.preventDefault();
      scene(thumbs[index]);
      thumbs[index].focus({preventScroll:true});
      thumbs[index].scrollIntoView({block:'nearest',inline:'nearest'});
    });
  }
  gallery.querySelector('.sticker-zoom').addEventListener('click', () => {
    dialog.querySelector('img').src = image.src;
    dialog.querySelector('img').alt = image.alt;
    dialog.querySelector('p').textContent = image.alt;
    dialog.showModal();
  });
  dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  const materialName = id => catalog.stickers.materials.find(m => m.id === id)?.name || id;
  return {
    defaults: profile.defaults || {},
    materials(options, selection) {
      return `<div class="sticker-material-options">${options.materials.map(m => {
        const index = Number(m.id.slice(1));
        const sample = index === 7 ? '<span class="sticker-missing-sample">No exact photo</span>' :
          `<img src="/sticker-artwork/material-${index}.webp" alt="" width="76" height="56" loading="lazy">`;
        return `<label class="sticker-material"><input type="radio" name="material" value="${esc(m.id)}"${selection.material === m.id ? ' checked' : ''}><span>${sample}<span>${esc(m.name)}</span></span></label>`;
      }).join('')}</div><p class="lqx-note">Printed material samples, not colour guarantees. Application photos are illustrative.</p>`;
    },
    materialChanged(id) {
      const matching = thumbs.find(t => t.dataset.material === id);
      if (matching) scene(matching);
      else if (id !== 'm7') show(`/sticker-artwork/material-${Number(id.slice(1))}.webp`, materialName(id) + ' - printed sample', null);
      else {
        // Do not substitute another stock's photo for the missing cotton sample.
        caption.textContent = 'Off-White Cotton selected. No exact material sample photo supplied; scene remains illustrative.';
        for (const thumb of thumbs) thumb.setAttribute('aria-pressed','false');
      }
    },
  };
}
