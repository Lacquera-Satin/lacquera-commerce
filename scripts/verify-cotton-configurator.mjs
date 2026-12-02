import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const base=process.env.CONFIG_TEST_URL || 'http://127.0.0.1:19246';
const browser=await chromium.launch({channel:'chromium'});
try {
  for(const viewport of [{width:1440,height:900},{width:320,height:640}]){
    const page=await browser.newPage({viewport});
    const errors=[];page.on('pageerror',error=>errors.push(error.message));
    await page.goto(base+'/configure/?material=cotton',{waitUntil:'networkidle'});
    assert.equal(await page.locator('.cfg-cotton-card').count(),6);
    assert.equal(await page.locator('[name=material]').inputValue(),'cotton');
    assert.equal(await page.locator('[data-price-total]').innerText(),'Let’s confirm');
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    if(viewport.width<900){
      const action=await page.locator('.cfg-mobile-bar button').boundingBox();
      const chat=await page.locator('.chat-dock').boundingBox();
      assert(action.x+action.width<=chat.x || action.y+action.height<=chat.y || chat.y+chat.height<=action.y);
    }
    await page.locator('[name=size][value=custom]').check();
    assert(await page.locator('#custom-size').isVisible());
    await page.locator('[name=size][value=standard]').check();
    await page.locator('[name=front]').selectOption('2');
    await page.locator('.cfg-cotton-finishes summary').click();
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
    assert.deepEqual(errors,[]);
    await page.close();
  }
  const fr=await browser.newPage({viewport:{width:390,height:700}});
  await fr.goto(base+'/configure/?material=cotton&lang=fr',{waitUntil:'networkidle'});
  assert.equal(await fr.locator('html').getAttribute('lang'),'fr');
  assert.match(await fr.locator('.cfg-cotton-finishes summary').innerText(),/Ajouter une finition/);
  assert.match(await fr.locator('.cfg-add').innerText(),/Ajouter au panier/);
  assert(await fr.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await fr.close();
} finally {await browser.close();}
console.log('Cotton configurator checks passed');
