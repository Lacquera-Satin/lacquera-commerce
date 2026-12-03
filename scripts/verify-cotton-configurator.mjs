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
async function checkPreviewFit(page){
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  const failure=await page.evaluate(async()=>{
    const scene=document.querySelector('#preview-scene'),card=document.querySelector('#preview-card');
    const scale=Number(document.querySelector('.cfg-preview-plane').style.getPropertyValue('--cfg-preview-scale'));
    if(!(scale>0&&scale<=1))return `Invalid preview scale: ${scale}`;
    let failure;
    const sample=()=>{
      const bounds=scene.getBoundingClientRect(),label=scene.querySelector('.preview-label').getBoundingClientRect();
      const controls=scene.querySelector('.preview-controls').getBoundingClientRect();
      const faces=[card,...card.children].map(e=>e.getBoundingClientRect()),shadow=24*scale;
      const rect={
        left:Math.min(...faces.map(r=>r.left))-shadow,right:Math.max(...faces.map(r=>r.right))+shadow,
        top:Math.min(...faces.map(r=>r.top))-shadow,bottom:Math.max(...faces.map(r=>r.bottom))+shadow,
      };
      if(rect.left<bounds.left||rect.right>bounds.right||rect.top<label.bottom||rect.bottom>controls.top)
        failure||=JSON.stringify({rect,scene:bounds.toJSON(),labelBottom:label.bottom,controlsTop:controls.top});
    };
    for(const [x,y] of [[0,0],[1,1]]){
      const bounds=scene.getBoundingClientRect();
      scene.dispatchEvent(new PointerEvent('pointermove',{clientX:bounds.left+x*bounds.width,clientY:bounds.top+y*bounds.height}));
      document.querySelector('#flip-card').click();
      const start=performance.now();
      do{sample();await new Promise(requestAnimationFrame);}while(performance.now()-start<800);
    }
    return failure;
  });
  assert.equal(failure,undefined,`Card faces and shadow must stay clear of labels/controls throughout both flips: ${failure}`);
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
    const fifth=workspace.querySelector('[data-cfg-panel=finishes]');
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
  const start=geometry.start-geometry.top;
  assert(release>=start-2,'Left controls must not extend past the fifth panel');
  if(release-start>8){
    for(const fraction of [.25,.75]){
      await scrollTo(page,start+(release-start)*fraction);
      assert(Math.abs((await page.locator('.config-preview').boundingBox()).y-geometry.top)<2);
    }
  }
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
    assert.equal(await page.locator('.cfg-cotton-number').count(),0);
    assert.equal(await page.locator('.cfg-cotton-options .is-required').count(),4);
    assert.equal(await page.locator('[data-cfg-panel=finishes] .cfg-requirement').innerText(),'Optional');
    assert.equal(await page.locator('.config-preview #live-price').count(),1);
    assert.equal(await page.locator('.config-preview .cfg-cotton-design #cfg-file').count(),1);
    if(viewport.width>900){
      for(const [panel,baseline] of Object.entries({size:204,paper:578,corners:184,printing:225,finishes:145})){
        const height=(await page.locator(`[data-cfg-panel=${panel}]`).boundingBox()).height;
        assert(height<=baseline*.82,`${panel} should be about 20% shorter: ${height}px vs ${baseline}px`);
      }
      assert((await page.locator('[data-cfg-panel=printing]').boundingBox()).y<viewport.height-100,'Most primary options should be visible on entry');
    }
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    if(viewport.width<900){
      assert.equal(await page.locator('.config-preview').evaluate(e=>getComputedStyle(e).position),'static');
      const preview=await page.locator('.preview-scene').boundingBox();
      const first=await page.locator('[data-cfg-panel=size]').boundingBox();
      assert(preview.y+preview.height<=first.y,'Mobile preview must not cover the options');
      const options=await page.locator('.cfg-cotton-options').boundingBox();
      const price=await page.locator('#live-price').boundingBox();
      assert(options.y+options.height<=price.y,'Mobile must show the choices before the full quotation');
      const action=await page.locator('.cfg-mobile-bar button').boundingBox();
      const chat=await page.locator('.chat-dock').boundingBox();
      assert(action.x+action.width<=chat.x || action.y+action.height<=chat.y || chat.y+chat.height<=action.y);
    }
    const more=page.locator('#pd-more-products');
    assert.equal(await more.locator('.pd-product-card').count(),4,'Configurator must include visible lower-page product cards');
    assert(await more.evaluate(e=>e===document.querySelector('main').lastElementChild));
    for(const image of await more.locator('img').all()){
      await image.scrollIntoViewIfNeeded();
      await page.waitForFunction(image=>image.complete&&image.naturalWidth>0,await image.elementHandle());
    }
    await page.locator('[name=size][value=custom]').check();
    assert(await page.locator('#custom-size').isVisible());
    await page.locator('[name=size][value=standard]').check();
    await page.locator('[name=cfg-front][value="2"]').check();
    assert.equal(await page.locator('[name=front]').inputValue(),'2');
    await page.locator('[name=cfg-corners][value=square]').focus();
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.locator('[name=corners]').inputValue(),'rounded','Keyboard choices must update real pricing fields');
    await page.locator('[name=back]').selectOption('3');
    assert(await page.locator('[name=cfg-back][value="3"]').isChecked(),'Real selects must also update visual choices');
    await page.locator('.cfg-cotton-finishes summary').click();
    assert.deepEqual(await page.locator('.finish-choice:visible input').evaluateAll(es=>es.map(e=>e.value).sort()),
      await page.evaluate(()=>window.LacqueraCatalog.papers.find(p=>p.id===document.querySelector('[name=paper]').value).finishes.toSorted()),
      'Finish cards must show exactly the supported catalogue options');
    if(viewport.width>900)await checkPreviewScroll(page);
    await page.locator('[name=finishes][value=foil]').check();
    assert(await page.locator('#foil-colour-field').isVisible());
    await page.locator('.cfg-cotton-finishes summary').click();
    await page.locator('.cfg-cotton-finishes summary').focus();
    await page.keyboard.press('Enter');
    assert(await page.locator('[name=finishes][value=foil]').isChecked(),'Collapsing finishes must retain the selection');
    await page.locator('#price-quantity').selectOption({index:1});
    assert.equal(await page.locator('#price-quantity').inputValue(),await page.locator('[name=quantity]').inputValue());
    await page.locator('#price-quantity').selectOption('custom');
    assert(await page.locator('.config-preview #custom-quantity').isVisible());
    await page.locator('[name=customQuantity]').fill('250');
    await page.locator('[name=designs]').fill('3');
    assert.match(await page.locator('#quantity-note').innerText(),/250 cards × 3 designs = 750 cards total/);
    assert.equal(await page.evaluate(()=>window.LacqueraPricing.calculate(window.LacqueraPricing.snapshot(document.querySelector('#config-form'))).complete),false);
    await page.locator('.cfg-add').click();
    assert.match(await page.locator('.cfg-action-status').innerText(),/needs a quotation/);
    await page.locator('.cfg-cotton-design .cfg-paper-details summary').click();
    assert(await page.locator('.cfg-cotton-design [name=artworkLink]').isVisible());
    await page.locator('.cfg-ask').click();
    assert(await page.locator('#cfg-project').evaluate(e=>e.open));
    await page.locator('[name=material]').selectOption('laminated');
    assert.equal(await page.locator('.cfg-cotton-card').count(),0);
    assert.equal(await page.locator('.cfg-preview-stage,.cfg-preview-plane').count(),0);
    assert.equal(await page.locator('#preview-card').evaluate(e=>e.parentElement.id),'preview-scene');
    assert.equal(await page.locator('.cfg-native-control,.cfg-choice-group,.cfg-cotton-design').count(),0);
    assert.equal(await page.locator('#custom-quantity').evaluate(e=>e.closest('[data-step]').dataset.step),'2');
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
    assert(await page.locator('[name=cfg-front][value="1"]').isChecked());
    assert(await page.locator('[name=cfg-corners][value=square]').isChecked());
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
  assert.equal(await fr.locator('.is-required').first().innerText(),'Obligatoire');
  assert.equal(await fr.locator('[data-cfg-panel=finishes] .cfg-requirement').innerText(),'Facultatif');
  assert.match(await fr.locator('.cfg-cotton-design').innerText(),/Importer une création/);
  assert.match(await fr.locator('#pd-more-products h2').innerText(),/D’autres idées à imprimer/);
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
  const fit=await browser.newPage({reducedMotion:'no-preference'});
  const fitErrors=[];fit.on('pageerror',error=>fitErrors.push(error.message));
  await fit.goto(base+'/configure/?material=cotton&lang=fr',{waitUntil:'networkidle'});
  for(const viewport of [{width:1440,height:900},{width:901,height:768},{width:390,height:700},{width:320,height:640}]){
    await fit.setViewportSize(viewport);
    for(const [size,width,height] of [['standard'],['square'],['custom',65,100],['custom',130,50]]){
      await fit.locator(`[name=size][value=${size}]`).check();
      if(size==='custom'){
        await fit.locator('[name=width]').fill(String(width));
        await fit.locator('[name=height]').fill(String(height));
      }
      await fit.evaluate(()=>{window.scrollTo(0,0);document.querySelector('.config-preview').scrollTop=0;});
      await checkPreviewFit(fit);
    }
  }
  assert.deepEqual(fitErrors,[]);
  await fit.close();
} finally {await browser.close();}
console.log('Cotton configurator checks passed');
