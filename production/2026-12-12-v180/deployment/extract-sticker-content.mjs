import fs from 'node:fs';
import {JSDOM} from 'jsdom';
const root=new URL('../',import.meta.url),data={};
for(const slug of ['paper','fine-paper','clear-waterproof','candle-wine-labels']){
 const dom=new JSDOM(fs.readFileSync(new URL('baseline/original-'+slug+'.html',root),'utf8')),d=dom.window.document,main=d.querySelector('main');
 const price=d.querySelector('#price');price.innerHTML='__LIVE_PRICE_SECTION__';
 const faq=d.querySelector('#faq details');faq.querySelector('summary').textContent='How are the prices for this product calculated?';faq.querySelector('div').innerHTML='__LIVE_PRICE_FAQ__';
 const overview=d.querySelector('#pd-overview h2');if(overview)overview.textContent='__PRODUCT_NAME__';
 const options=d.querySelector('#options .lqx-wrap');if(options)options.insertAdjacentHTML('afterbegin','__AVAILABLE_MATERIALS__');
 data[slug]=[...main.children].slice(1).map(n=>n.outerHTML).join('\n');dom.window.close();
}
const original=fs.readFileSync(new URL('baseline/storefront-base.mjs',root),'utf8'),base=JSON.parse(original.slice(original.indexOf('=')+1).trim().replace(/;$/,'')),dom=new JSDOM(base.category),d=dom.window.document;
const faq=[...d.querySelectorAll('main details')].map(n=>n.outerHTML);faq[0]='<details><summary>How are stickers priced?</summary><div><p>Prices depend on the selected material, total printed area and order quantity. The minimum billable area is 1.5 × 1.5 in; a physical 1 × 1 in label uses the same minimum price. Larger labels use their actual area. Live whole-order starting prices are shown above and in the comparison below.</p></div></details>';
data.categoryFaq=faq.join('');dom.window.close();
fs.writeFileSync(new URL('src/sticker-details.mjs',root),fs.readFileSync(new URL('content/sticker-details-functions.mjs',root),'utf8')+'\nconst ORIGINALS='+JSON.stringify(data)+';\n');
console.log('Prepared original information blocks for four sticker collections.');
