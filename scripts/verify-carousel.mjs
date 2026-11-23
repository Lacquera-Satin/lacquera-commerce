import test from 'node:test';
import assert from 'node:assert/strict';
import {createCarousel} from '../public/hero-carousel.mjs';

function setup(load=async()=>true){
  let tick=0,id=0;const timers=new Map(),seen=[];
  const clock={setTimeout(fn,ms){timers.set(++id,{fn,at:tick+ms});return id;},clearTimeout(id){timers.delete(id);}};
  const carousel=createCarousel({count:3,dwell:5500,load,show:i=>seen.push(i),clock});
  async function advance(ms){tick+=ms;for(const [id,t] of [...timers])if(t.at<=tick){timers.delete(id);t.fn();}await Promise.resolve();await Promise.resolve();}
  return {carousel,seen,advance,timers};
}
test('cycles through all three photographs automatically',async()=>{
 const s=setup();s.carousel.resume('opening');await s.advance(5500);await s.advance(5500);await s.advance(5500);assert.deepEqual(s.seen,[1,2,0]);
});
test('independent pause reasons require independent resume',async()=>{
 const s=setup();s.carousel.resume('opening');s.carousel.pause('hover');s.carousel.pause('hidden');s.carousel.resume('hover');await s.advance(20000);assert.deepEqual(s.seen,[]);s.carousel.resume('hidden');await s.advance(5499);assert.deepEqual(s.seen,[]);await s.advance(1);assert.deepEqual(s.seen,[1]);
});
test('manual selection restarts a full viewing interval',async()=>{
 const s=setup();s.carousel.resume('opening');await s.advance(5000);await s.carousel.select(2);await s.advance(500);assert.deepEqual(s.seen,[2]);await s.advance(5000);assert.deepEqual(s.seen,[2,0]);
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
