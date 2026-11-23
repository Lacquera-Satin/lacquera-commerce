const finishes = {
  letterpress: {
    number: '01',
    name: 'Letterpress',
    description: 'Ink is pressed into the cotton sheet, leaving colour and a subtle impression together. The result feels deliberate even when the design is spare.',
    look: 'Crisp, understated',
    feel: 'A gentle pressed edge',
    best: 'Type-led identities',
    image: 'photos/letterpress.jpg',
    alt: 'Real printed cards showing coloured type and an uninked impression'
  },
  blind: {
    number: '02',
    name: 'Blind deboss',
    description: 'An uninked impression lets the paper do the talking. Light and shadow reveal the mark as the card moves in your hand.',
    look: 'Quiet, sculptural',
    feel: 'Recessed into the fibre',
    best: 'Simple, confident marks',
    image: 'photos/impression.jpg',
    alt: 'Close view of an uninked impression on thick cotton paper'
  },
  foil: {
    number: '03',
    name: 'Foil stamping',
    description: 'A small metallic accent brings a change in light and texture. It works best when given room to breathe on the soft paper surface.',
    look: 'A restrained glint',
    feel: 'Smooth against soft paper',
    best: 'Small signature details',
    image: 'photos/gold-cotton.jpg',
    alt: 'Real cotton paper business cards with light-catching metallic lettering'
  }
};

const tabs = [...document.querySelectorAll('.finish-tab')];
const panel = document.getElementById('finish-panel');
const image = document.getElementById('finish-image');
const imageWrap = document.querySelector('.finish-image-wrap');
let finishSwapTimer;

function selectFinish(button) {
  const finish = finishes[button.dataset.finish];
  if (!finish) return;
  tabs.forEach(tab => {
    const active = tab === button;
    tab.classList.toggle('is-active', active);
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
  });
  panel.setAttribute('aria-labelledby', button.id);
  document.getElementById('finish-name').textContent = finish.name;
  document.getElementById('finish-description').textContent = finish.description;
  document.getElementById('finish-look').textContent = finish.look;
  document.getElementById('finish-feel').textContent = finish.feel;
  document.getElementById('finish-best').textContent = finish.best;
  panel.querySelector('.finish-copy .eyebrow').textContent = 'PRINT FINISH';
  panel.querySelector('.image-tag').textContent = 'PHOTOGRAPHED DETAIL';
  imageWrap.classList.add('is-changing');
  clearTimeout(finishSwapTimer);
  finishSwapTimer = setTimeout(() => {
    image.src = finish.image;
    image.alt = finish.alt;
    image.style.objectPosition = button.dataset.finish === 'foil' ? '53% center' : 'center';
    image.addEventListener('load', () => imageWrap.classList.remove('is-changing'), { once: true });
    if (image.complete) requestAnimationFrame(() => imageWrap.classList.remove('is-changing'));
  }, 130);
}

tabs.forEach((button, index) => {
  button.addEventListener('click', () => selectFinish(button));
  button.addEventListener('keydown', event => {
    let next = index;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % tabs.length;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = tabs.length - 1;
    else return;
    event.preventDefault();
    tabs[next].focus();
    selectFinish(tabs[next]);
  });
});
tabs.forEach(tab => { tab.tabIndex = tab.classList.contains('is-active') ? 0 : -1; });

