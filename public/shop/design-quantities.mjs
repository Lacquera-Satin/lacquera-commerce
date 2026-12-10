export function designQuantities(selection, quantityKey = 'qty') {
  const rows = selection?.designQuantities;
  if (rows === undefined) return null;
  if (!Array.isArray(rows) || !rows.length || rows.length > 50 ||
      rows.some(quantity => !Number.isSafeInteger(quantity) || quantity <= 0))
    throw Error('Enter between 1 and 50 designs with positive whole quantities.');
  const total = rows.reduce((sum, quantity) => sum + quantity, 0);
  if (!Number.isSafeInteger(total) || Number(selection[quantityKey]) !== total || Number(selection.designs) !== rows.length)
    throw Error('The total quantity and number of designs must match the design quantities.');
  return [...rows];
}

export function designSelection(selection, rows, quantityKey = 'qty') {
  return {...selection, designQuantities: [...rows], designs: rows.length, [quantityKey]: rows.reduce((sum, quantity) => sum + quantity, 0)};
}

export function designUnit(id = '', language = 'en') {
  const key = id === 'sample-kit' || id.includes('suites') || id === 'wedding-invitations' ? 'sets'
    : id === 'sticker-sheets' ? 'sheets' : /sticker|label|seals/.test(id) ? 'stickers'
    : id.includes('brochure') ? 'brochures' : id.includes('envelope') ? 'envelopes'
    : id.includes('folder') ? 'folders' : id.includes('sleeve') ? 'sleeves'
    : /flyer|menu|program/.test(id) ? 'copies' : 'cards';
  return language.startsWith('zh') ? {sets:'套',sheets:'张',stickers:'枚',brochures:'册',envelopes:'封',folders:'个',sleeves:'个',copies:'份',cards:'张'}[key]
    : language.startsWith('fr') ? {sets:'ensembles',sheets:'feuilles',stickers:'autocollants',brochures:'brochures',envelopes:'enveloppes',folders:'chemises',sleeves:'étuis',copies:'exemplaires',cards:'cartes'}[key] : key;
}

export function designSummary(rows, language = 'en', unit = 'items') {
  const zh = language === 'zh-CN';
  return rows.map((quantity, index) => `${zh ? '款式' : 'Design'} ${index + 1}: ${quantity} ${unit}`).join(' · ');
}

export function createDesignEditor(rows, {unit = 'items', language = 'en', allowed = [], onChange}) {
  const zh = language.startsWith('zh'), fr = language.startsWith('fr'), root = document.createElement('fieldset');
  root.className = 'lqx-field lqx-designs';
  const node = (tag, text) => {const element = document.createElement(tag); if (text) element.textContent = text; return element;};
  root.append(node('legend', zh ? '款式及各款数量' : fr ? 'Modèles et quantités' : 'Designs and quantities'));
  rows.forEach((quantity, index) => {
    const row = node('div'), label = node('label', `${zh ? '款式' : fr ? 'Modèle' : 'Design'} ${index + 1} (${unit})`), input = node('input');
    input.type = 'number'; input.min = '1'; input.step = '1'; input.required = true;
    input.value = String(quantity); input.dataset.designQuantity = String(index);
    input.setAttribute('aria-label', label.textContent);
    input.addEventListener('change', () => onChange(rows.map((value, i) => i === index ? Number(input.value) : value)));
    label.append(input); row.append(label);
    if (rows.length > 1) {
      const remove = node('button', zh ? '移除款式' : fr ? 'Supprimer ce modèle' : 'Remove design'); remove.type = 'button'; remove.dataset.removeDesign = String(index);
      remove.addEventListener('click', () => onChange(rows.filter((_, i) => i !== index))); row.append(remove);
    }
    root.append(row);
  });
  const add = node('button', zh ? '添加款式' : fr ? 'Ajouter un modèle' : 'Add design'); add.type = 'button'; add.dataset.addDesign = ''; add.disabled = rows.length >= 50;
  add.addEventListener('click', () => onChange([...rows, allowed[0] || rows[0] || 1]));
  root.append(add, node('p', `${zh ? '总数量' : fr ? 'Quantité totale' : 'Total quantity'}: ${rows.reduce((sum, quantity) => sum + quantity, 0)} ${unit}`));
  if (allowed.length) root.append(node('small', `${zh ? '各款可选数量' : fr ? 'Quantités disponibles par modèle' : 'Available quantities per design'}: ${allowed.join(', ')}`));
  return root;
}
