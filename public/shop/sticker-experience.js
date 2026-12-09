const esc = value => String(value ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

export async function stickerExperience(root, catalog) {
  const response = await fetch('/shop/sticker-experience.json?v=1');
  if (!response.ok) throw new Error('Unable to load sticker category options.');
  const data = await response.json();
  const slug = root.dataset.stickerProfile;
  const profile = data.profiles[slug];
  if (!profile || profile.product !== root.dataset.product) throw new Error('Sticker category configuration is unavailable.');
  return {
    defaults: profile.defaults || {},
    materials(options, selection) {
      return `<div class="sticker-material-options">${options.materials.map(m => {
        return `<label class="sticker-material"><input type="radio" name="material" value="${esc(m.id)}"${selection.material === m.id ? ' checked' : ''}><span><span>${esc(m.name)}</span></span></label>`;
      }).join('')}</div>`;
    },
    materialChanged() {},
  };
}
