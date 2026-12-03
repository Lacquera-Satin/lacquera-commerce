import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const base=process.env.PRODUCT_TEST_URL || 'http://127.0.0.1:19246';
const paths=[
  '/business-cards/cotton-letterpress/',
  '/business-cards/letterpress/',
  '/cards-and-postcards/invitations/',
  '/flyers-and-brochures/brochures/',
  '/stickers-and-labels/logo-stickers/',
  '/sleeves-envelopes-invitations/custom-envelopes/',
  '/en-gb/business-cards/metal/',
];
const browser=await chromium.launch({channel:'chromium'});
try {
  for(const width of [1440,390]){
    const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    for(const path of paths){
      const response=await page.goto(base+path,{waitUntil:'networkidle'});
      assert.equal(response.status(),200,path);
      assert.equal(await page.locator('.pd-nav').count(),1,path);
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),path+' overflows');
      await page.evaluate(()=>document.documentElement.style.scrollBehavior='auto');
      for(const anchor of await page.locator('.pd-nav a').all()){
        const href=await anchor.getAttribute('href');
        await anchor.click();
        await page.locator(href).waitFor({state:'visible'});
        const position=await page.locator(href).evaluate(element=>({
          targetTop:element.getBoundingClientRect().top,
          headerBottom:Math.max(0,...[...document.querySelectorAll('header')]
            .filter(header=>['sticky','fixed'].includes(getComputedStyle(header).position))
            .map(header=>header.getBoundingClientRect().bottom)),
        }));
        assert(position.targetTop>=position.headerBottom-2,JSON.stringify({path,width,href,...position}));
      }
      for(const image of await page.locator('.pd-section img').all()){
        await image.scrollIntoViewIfNeeded();
        await page.waitForFunction(image=>image.complete&&image.naturalWidth>0,await image.elementHandle());
      }
      const faq=page.locator('#faq details,#finish-faq details').first();
      if(await faq.count()){
        const open=await faq.evaluate(element=>element.open);
        await faq.locator('summary').click();
        assert.equal(await faq.evaluate(element=>element.open),!open,path+' FAQ does not toggle');
      }
      assert.deepEqual(errors,[],path);
      console.log(`PASS ${width}px ${path}`);
    }
    await page.close();
  }
} finally {
  await browser.close();
}
console.log('Product detail browser checks passed');
