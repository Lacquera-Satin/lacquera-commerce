import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createCarousel} from '../public/hero-carousel.mjs';

function setup(load=async()=>true,count=6){
  let tick=0,id=0;const timers=new Map(),seen=[];
  const clock={setTimeout(fn,ms){timers.set(++id,{fn,at:tick+ms});return id;},clearTimeout(id){timers.delete(id);}};
  const carousel=createCarousel({count,dwell:5500,load,show:i=>seen.push(i),clock});
  async function advance(ms){tick+=ms;for(const [id,t] of [...timers])if(t.at<=tick){timers.delete(id);t.fn();}await Promise.resolve();await Promise.resolve();}
  return {carousel,seen,advance,timers};
}
test('cycles through all six photographs automatically and wraps to the first',async()=>{
 const s=setup();s.carousel.resume('opening');for(let i=0;i<6;i++)await s.advance(5500);assert.deepEqual(s.seen,[1,2,3,4,5,0]);
});
test('independent pause reasons require independent resume',async()=>{
 const s=setup();s.carousel.resume('opening');s.carousel.pause('hover');s.carousel.pause('hidden');s.carousel.resume('hover');await s.advance(20000);assert.deepEqual(s.seen,[]);s.carousel.resume('hidden');await s.advance(5499);assert.deepEqual(s.seen,[]);await s.advance(1);assert.deepEqual(s.seen,[1]);
});
test('manual selection restarts a full viewing interval',async()=>{
 const s=setup();s.carousel.resume('opening');await s.advance(5000);await s.carousel.select(5);await s.advance(500);assert.deepEqual(s.seen,[5]);await s.advance(5000);assert.deepEqual(s.seen,[5,0]);
});
test('late decoding cannot overwrite a newer selection',async()=>{
 let release;const s=setup(i=>i===1?new Promise(r=>release=r):Promise.resolve(true));s.carousel.resume('opening');await s.advance(5500);await s.carousel.select(2);release(true);await Promise.resolve();await Promise.resolve();assert.deepEqual(s.seen,[2]);
});
test('a failed image keeps the current photo then tries the next',async()=>{
 const s=setup(async i=>i!==1);s.carousel.resume('opening');await s.advance(5500);assert.deepEqual(s.seen,[]);await s.advance(5500);assert.deepEqual(s.seen,[2]);
});
test('destroy cancels both scheduled and decoding work',async()=>{
 let release;const s=setup(()=>new Promise(r=>release=r));s.carousel.resume('opening');await s.advance(5500);s.carousel.destroy();release(true);await Promise.resolve();await s.advance(20000);assert.deepEqual(s.seen,[]);assert.equal(s.timers.size,0);
});
test('explicit play resumes while controls remain hovered and focused',async()=>{
 const s=setup();s.carousel.resume('opening');s.carousel.pause('hover');s.carousel.pause('focus');s.carousel.pause('user');s.carousel.play();await s.advance(5500);assert.deepEqual(s.seen,[1]);
});
test('explicit play cannot override hidden or offscreen pauses',async()=>{
 const s=setup();s.carousel.resume('opening');s.carousel.pause('hidden');s.carousel.pause('offscreen');s.carousel.play();await s.advance(5500);assert.deepEqual(s.seen,[]);s.carousel.resume('hidden');await s.advance(5500);assert.deepEqual(s.seen,[]);s.carousel.resume('offscreen');await s.advance(5500);assert.deepEqual(s.seen,[1]);
});
test('reduced motion permits manual selection and resumes independently of focus',async()=>{
 const s=setup();s.carousel.pause('reduced-motion');s.carousel.resume('opening');await s.advance(20000);assert.deepEqual(s.seen,[]);
 await s.carousel.select(5);await s.advance(20000);assert.deepEqual(s.seen,[5]);
 s.carousel.pause('focus');s.carousel.resume('reduced-motion');await s.advance(20000);assert.deepEqual(s.seen,[5]);
 s.carousel.resume('focus');await s.advance(5500);assert.deepEqual(s.seen,[5,0]);
});
test('root and regional homepages start with the supplied photo and expose six dot-only controls',()=>{
 for(const region of ['', 'en-us/', 'en-gb/', 'en-au/', 'en-ca/', 'fr/']){
  const html=readFileSync(new URL(`../public/${region}index.html`,import.meta.url),'utf8');
  const hero=html.match(/<section[^>]*data-hero-carousel[\s\S]*?<\/section>/)?.[0];
  assert.ok(hero,region);
  const slides=hero.match(/<div class="sc-hero-slides">([\s\S]*?)<\/div>/)[1];
  const images=[...slides.matchAll(/<img\b[^>]*>/g)].map(m=>m[0]);
  assert.equal(images.length,6,region);
  const sources=images.map(tag=>tag.match(/src="([^"]+)"/)[1]);
  assert.equal(new Set(sources).size,6,region);
  assert.equal(sources[0],'/hero-grey-deboss.jpg',region);
  assert.deepEqual(sources,[
    '/hero-grey-deboss.jpg',
    '/images/hero-sgms-cards.jpg',
    '/images/hero-contour-invitation.jpg',
    '/library/gold-arc.jpg',
    '/library/copper-edge-overlap.jpg',
    '/images/hero-stone-embossed-card.jpg',
  ],region);
  const library=readFileSync(new URL('../public/library-data.js',import.meta.url),'utf8');
  const photos=JSON.parse(library.match(/^window.LacqueraPhotos=(.*?);\n/)[1]);
  const archive=readFileSync(new URL('../public/work/index.html',import.meta.url),'utf8');
  for(const src of sources){
    const photo=photos.find(photo=>(photo.src||'/library/'+photo.filename)===src);
    assert.ok(photo,`Missing library entry for ${src}`);
    assert.ok(archive.includes(`data-photo-id="${photo.id}"`),`Missing archive card for ${src}`);
  }
  assert.match(images[0],/class="is-active hero-grey-deboss"/);
  for(const src of sources)assert.ok(existsSync(new URL('../public'+src,import.meta.url)),src);
  const dots=[...hero.matchAll(/<button\b[^>]*data-hero-slide="(\d+)"[^>]*>/g)];
  assert.deepEqual(dots.map(m=>Number(m[1])),[0,1,2,3,4,5],region);
  assert.equal(dots.filter(m=>m[0].includes('aria-pressed="true"')).length,1,region);
  assert.equal((hero.match(/<button\b/g)||[]).length,6,region);
  assert.doesNotMatch(hero,/data-carousel-toggle/);
 }
});
