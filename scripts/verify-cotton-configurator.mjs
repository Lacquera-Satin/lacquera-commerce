import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const base=process.env.CONFIG_TEST_URL || 'http://127.0.0.1:19246';
const browser=await chromium.launch({channel:'chromium'});
async function checkCompactHeading(page){
  const heading=await page.locator('.config-heading').boundingBox();
  assert(heading.height<=190,`Heading should remain compact: ${heading.height}px`);
}
async function scrollTo(page,y){
  await page.evaluate(async y=>{
    window.scrollTo({top:y,behavior:'instant'});
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  },y);
}
async function checkPreviewScroll(page){
  await scrollTo(page,0);
  await page.waitForFunction(()=>{
    const preview=document.querySelector('.cfg-cotton-workspace .config-preview');
    return parseFloat(getComputedStyle(preview).top)>=document.querySelector('header.commerce-header').getBoundingClientRect().height+12;
  });
  const geometry=await page.evaluate(()=>{
    const workspace=document.querySelector('.cfg-cotton-workspace');
    const preview=workspace.querySelector('.config-preview');
    const fifth=workspace.querySelectorAll('.cfg-cotton-card')[4];
    return {
      start:workspace.getBoundingClientRect().top+scrollY,
      end:workspace.getBoundingClientRect().bottom+scrollY,
      fifthEnd:fifth.getBoundingClientRect().bottom+scrollY,
      height:preview.getBoundingClientRect().height,
      top:parseFloat(getComputedStyle(preview).top),
    };
  });
  assert(Math.abs(geometry.end-geometry.fifthEnd)<=16,'Sticky workspace must end at step five');
  const release=geometry.end-geometry.height-geometry.top;
  assert(release>geometry.start-geometry.top+100,'Preview needs room to stay pinned');
  const pinned=geometry.start-geometry.top+50;
  await scrollTo(page,pinned);
  assert(Math.abs((await page.locator('.config-preview').boundingBox()).y-geometry.top)<2);
  await scrollTo(page,pinned+40);
  assert(Math.abs((await page.locator('.config-preview').boundingBox()).y-geometry.top)<2);
  await scrollTo(page,release+80);
  const preview=await page.locator('.config-preview').boundingBox();
  const workspace=await page.locator('.cfg-cotton-workspace').boundingBox();
  assert(preview.y<geometry.top-60,'Preview should move up after step five');
  assert(Math.abs(preview.y+preview.height-workspace.y-workspace.height)<2,'Preview must release at step five, not at the end of the form');
  await scrollTo(page,0);
}
try {
  for(const viewport of [{width:1440,height:900},{width:320,height:640}]){
    const page=await browser.newPage({viewport,reducedMotion:'reduce'});
    const errors=[];page.on('pageerror',error=>errors.push(error.message));
    await page.goto(base+'/configure/?material=cotton',{waitUntil:'networkidle'});
    await checkCompactHeading(page);
    assert.equal(await page.locator('.cfg-cotton-card').count(),6);
    assert.equal(await page.locator('[name=material]').inputValue(),'cotton');
    assert.equal(await page.locator('[data-price-total]').innerText(),'Let’s confirm');
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    if(viewport.width<900){
      assert.equal(await page.locator('.config-preview').evaluate(e=>getComputedStyle(e).position),'static');
      const preview=await page.locator('.config-preview').boundingBox();
      const first=await page.locator('.cfg-cotton-card').first().boundingBox();
      assert(preview.y+preview.height<=first.y,'Mobile preview must not cover the options');
      const action=await page.locator('.cfg-mobile-bar button').boundingBox();
      const chat=await page.locator('.chat-dock').boundingBox();
      assert(action.x+action.width<=chat.x || action.y+action.height<=chat.y || chat.y+chat.height<=action.y);
    }
    await page.locator('[name=size][value=custom]').check();
    assert(await page.locator('#custom-size').isVisible());
    await page.locator('[name=size][value=standard]').check();
    await page.locator('[name=front]').selectOption('2');
    await page.locator('.cfg-cotton-finishes summary').click();
    if(viewport.width>900)await checkPreviewScroll(page);
    await page.locator('[name=finishes][value=foil]').check();
    assert(await page.locator('#foil-colour-field').isVisible());
    await page.locator('#price-quantity').selectOption({index:1});
    assert.equal(await page.locator('#price-quantity').inputValue(),await page.locator('[name=quantity]').inputValue());
    await page.locator('.cfg-ask').click();
    assert(await page.locator('#cfg-project').evaluate(e=>e.open));
    await page.locator('[name=material]').selectOption('laminated');
    assert.equal(await page.locator('.cfg-cotton-card').count(),0);
    assert.equal(await page.locator('#live-price').evaluate(e=>e.parentElement.className),'config-preview');
    await page.locator('#cfg-paper').evaluate(e=>{e.open=true;});
    await page.locator('[name=material]').selectOption('cotton');
    assert.equal(await page.locator('.cfg-cotton-card').count(),6);
    assert.equal(await page.locator('[name=material]').inputValue(),'cotton');
    assert.equal(await page.locator('.cfg-cotton-workspace').count(),1);
    await page.route('**/api/studio/artwork?*',route=>route.fulfill({json:{id:'reset-artwork-test'}}));
    await page.locator('#cfg-file').setInputFiles({name:'reset-test.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4\nreset test')});
    await page.waitForFunction(()=>document.querySelector('#cfg-file').dataset.uploaded==='true');
    await scrollTo(page,0);
    const reverse=await page.locator('#flip-card').getAttribute('aria-pressed');
    await page.locator('#flip-card').click();
    assert.equal(await page.locator('#flip-card').getAttribute('aria-pressed'),reverse==='true'?'false':'true',`Preview should flip at ${viewport.width}px`);
    await page.locator('#reset-config').click();
    assert.equal(await page.locator('[name=material]').inputValue(),'cotton');
    assert.equal(await page.locator('.cfg-cotton-workspace').count(),1);
    assert.equal(await page.locator('.cfg-cotton-card').count(),6);
    assert.equal(await page.locator('[name=front]').inputValue(),'1');
    assert.equal(await page.locator('[name=finishes]:checked').count(),0);
    assert.equal(await page.locator('#cfg-file').evaluate(e=>e.files.length),0);
    assert.equal(await page.locator('#cfg-file').getAttribute('data-uploaded'),null);
    assert.equal(await page.locator('[name=artworkLink]').inputValue(),'');
    assert.equal(await page.locator('#flip-card').getAttribute('aria-pressed'),'false');
    assert.equal(new URL(page.url()).searchParams.get('material'),'cotton');
    await page.reload({waitUntil:'networkidle'});
    assert.equal(await page.locator('.cfg-cotton-card').count(),6);
    await page.locator('[name=material]').selectOption('laminated');
    assert.equal(await page.locator('.cfg-cotton-workspace').count(),0);
    assert.equal(await page.locator('.config-preview').evaluate(e=>e.parentElement.className),'config-layout wrap');
    if(viewport.width>900){
      const families=await page.evaluate(()=>window.LacqueraCatalog.families.filter(f=>f.id!=='cotton').map(f=>f.id));
      for(const material of families){
        await page.locator('#cfg-paper').evaluate(e=>{e.open=true;});
        await page.locator('[name=material]').selectOption(material);
        await page.locator('#reset-config').click();
        assert.equal(await page.locator('[name=material]').inputValue(),material,'Reset should preserve every material family');
        assert.equal(await page.locator('.cfg-cotton-workspace').count(),0);
      }
    }
    assert.deepEqual(errors,[]);
    await page.close();
  }
  const fr=await browser.newPage({viewport:{width:390,height:700},reducedMotion:'reduce'});
  await fr.goto(base+'/configure/?material=cotton&lang=fr',{waitUntil:'networkidle'});
  assert.equal(await fr.locator('html').getAttribute('lang'),'fr');
  await checkCompactHeading(fr);
  assert.match(await fr.locator('.cfg-cotton-finishes summary').innerText(),/Ajouter une finition/);
  assert.match(await fr.locator('.cfg-add').innerText(),/Ajouter au panier/);
  assert(await fr.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await fr.locator('#reset-config').click();
  assert.equal(new URL(fr.url()).searchParams.get('lang'),'fr');
  assert.equal(await fr.locator('.cfg-cotton-card').count(),6);
  assert.match(await fr.locator('.cfg-cotton-finishes summary').innerText(),/Ajouter une finition/);
  await fr.close();
  for(const viewport of [{width:1440,height:720},{width:1024,height:768}]){
    const page=await browser.newPage({viewport,reducedMotion:'reduce'});
    await page.goto(base+'/configure/?material=cotton&lang=fr',{waitUntil:'networkidle'});
    await checkCompactHeading(page);
    await checkPreviewScroll(page);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.setViewportSize({width:390,height:700});
    assert.equal(await page.locator('.config-preview').evaluate(e=>getComputedStyle(e).position),'static');
    await page.setViewportSize(viewport);
    await checkPreviewScroll(page);
    await page.close();
  }
} finally {await browser.close();}
console.log('Cotton configurator checks passed');
