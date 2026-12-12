import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {JSDOM}from 'jsdom';
import {runtime}from './runtime.mjs';
import {STICKERS}from '../baseline/sticker-catalog.mjs';
const rt=runtime(),base='https://lacqueras.com';
const page=async path=>new JSDOM(await rt.stickerStorefront.asset(new Request(base+path)).text(),{url:base+path,runScripts:'outside-only'});
test('all four original material pages retain their complete lower information sections and design guidance',async()=>{
 const ids=['pd-overview','price','specs','options','how','pd-artwork','faq','pd-related','pdx-design','pdx-related','pdx-guides','pdx-services','pd-more-products'];
 for(const slug of ['paper','fine-paper','clear-waterproof','candle-wine-labels']){
  const dom=await page('/stickers-and-labels/'+slug+'/'),d=dom.window.document,original=new JSDOM(fs.readFileSync(new URL('../baseline/original-'+slug+'.html',import.meta.url),'utf8'));
  for(const id of ids)assert.ok(d.getElementById(id),slug+' retains '+id);
  for(const id of ['pd-artwork','pdx-design','pdx-guides','pdx-services','pd-more-products'])assert.equal(d.getElementById(id).textContent,original.window.document.getElementById(id).textContent,slug+' unchanged '+id);
  assert.ok(d.querySelector('link[href^="/product-details.css"]'));assert.ok(d.querySelector('link[href^="/product-scroll.css"]'));assert.equal(d.querySelectorAll('h1').length,1);dom.window.close();original.window.close();
 }
});
test('every product has four illustrated recommendations with real minimum whole-order prices and order quantities',async()=>{
 for(const def of STICKERS){const dom=await page(rt.PRODUCTS[def.id].path),d=dom.window.document,cards=[...d.querySelectorAll('[data-related-collection]')];assert.equal(cards.length,4);
  assert.equal(new Set(cards.map(c=>c.querySelector('img').getAttribute('src'))).size,4);
  for(const c of cards){const id=c.dataset.relatedCollection,p=rt.stickerStorefront.startingPrices[id];assert.ok(p);assert.match(c.textContent,new RegExp('\\$'+p.total.toFixed(2).replace('.','\\.')));assert.ok(c.textContent.includes('for '+p.quantity+' labels'));const q=rt.quote(rt.catalog,id,p.selection);assert.equal(p.total,q.total);}
  assert.ok(d.querySelector('#specs'));assert.ok(d.querySelector('#pd-artwork'));assert.ok(d.querySelector('#faq'));dom.window.close();
 }
});
test('restored price matrices preserve one-inch billing floor and agree with the actual quote engine',async()=>{
 const dom=await page('/stickers-and-labels/paper/'),d=dom.window.document;
 for(const qty of [50,100,200,500]){const small=d.querySelector('#price [data-size="s1in"][data-quantity="'+qty+'"]'),floor=d.querySelector('#price [data-size="s1_5in"][data-quantity="'+qty+'"]');assert.equal(small.textContent,floor.textContent);const p=rt.stickerStorefront.startingPrices['paper-stickers'];assert.equal(floor.textContent,'$'+rt.quote(rt.catalog,'paper-stickers',{...p.selection,qty}).total.toFixed(2));}
 assert.doesNotMatch(d.querySelector('#price').textContent,/\$4\.34\b/);dom.window.close();
});
test('category covers are distinct and the original comparison and FAQ sections remain present',async()=>{
 const dom=await page('/stickers-and-labels/'),d=dom.window.document,cards=[...d.querySelectorAll('[data-sticker-product]')];assert.equal(cards.length,16);assert.equal(new Set(cards.map(c=>c.querySelector('img').getAttribute('src'))).size,16);assert.match(d.querySelector('main').textContent,/Compare stickers & labels/);assert.equal(d.querySelectorAll('.lqx-table tbody tr').length,16);assert.equal(d.querySelectorAll('.lqx-faq details').length,4);dom.window.close();
});
test('runtime navigation preserves the original Honey photograph and all sixteen product links, including regional links',async()=>{
 for(const prefix of ['', '/en-us']){const dom=await page(prefix+'/stickers-and-labels/'),d=dom.window.document,nav=await rt.stickerStorefront.asset(new Request(base+'/home-navigation.js')).text(),start=nav.lastIndexOf('\n(()=>{const region=');assert.ok(start>0);dom.window.eval(nav.slice(start));const image=d.querySelector('.compact-products-panel img[src="/images/navigation-stickers-honey.jpg"]');assert.ok(image);const panel=image.closest('.compact-products-panel');for(const def of STICKERS)assert.ok(panel.querySelector('a[href="'+prefix+rt.PRODUCTS[def.id].path+'"]'));dom.window.close();}
});

test('the service route list retains every original file and adds only the two requested covers',()=>{const names=['baseline','generated'].map(folder=>{const text=fs.readFileSync(new URL('../'+folder+'/sticker-entry.mjs',import.meta.url),'utf8');return JSON.parse(text.slice(text.indexOf('stickerHandler(original,')+'stickerHandler(original,'.length,text.lastIndexOf(');')));});assert.equal(names[0].length,62);assert.equal(names[1].length,64);assert.deepEqual(names[1].slice(0,62),names[0]);assert.ok(names[1].every(p=>p.startsWith('/shop/')));});

test('product galleries initially show the correct product example, then switch to an explicitly labelled material sample',async()=>{
 const dom=await page('/stickers-and-labels/square-stickers/'),w=dom.window,d=w.document;
 w.fetch=async()=>rt.stickerStorefront.asset(new Request(base+'/shop/sticker-catalog-experience.json'));
 const script=await rt.stickerStorefront.asset(new Request(base+'/shop/sticker-catalog-gallery.js')).text();w.eval(script.replace(/^export /gm,'')+';window.startGallery=stickerExperience;');
 const api=await w.startGallery(d.querySelector('#lqx-config'),{});api.materialChanged('m0');assert.match(d.querySelector('.sticker-zoom img').src,/square-stickers\.webp$/);
 api.materialChanged('m1');assert.match(d.querySelector('.sticker-zoom img').src,/coated-157\.webp$/);assert.match(d.querySelector('.sticker-gallery-note').textContent,/shape may differ/);
 api.materialChanged('m1');assert.match(d.querySelector('.sticker-zoom img').src,/coated-157\.webp$/);dom.window.close();
});
