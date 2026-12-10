import assert from 'node:assert/strict';
import path from 'node:path';
import {writeFile} from 'node:fs/promises';
import {PRODUCTS,quote} from '../server/private-pricing/pricing.mjs';
import catalog from '../server/private-pricing/catalog.json' with {type:'json'};

export async function verifyDesignBrowser({browser,origin,sql,output,paymentAmount}){
  const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('https://**/*',route=>route.abort());
  await page.route('https://www.paypal.com/sdk/js?**',route=>route.fulfill({contentType:'text/javascript',body:`window.paypal={Buttons(config){return{render(root){const button=document.createElement('button');button.type='button';button.textContent='Local PayPal';button.onclick=async()=>{let allowed=false;config.onClick({}, {resolve(){allowed=true},reject(){}});if(allowed)await config.createOrder();};root.append(button);}}}};`}));
  const root=page.locator('#lqx-config'),row=index=>page.locator(`[data-design-quantity="${index}"]`);
  async function setRow(index,quantity){
    await row(index).fill(String(quantity));await row(index).press('Tab');
    await page.waitForFunction(()=>document.querySelector('#config-form')||document.querySelector('#lqx-config')?._quote!==undefined);
  }
  async function checkoutProduct(id,quantities,price){
    await page.goto(origin+'/checkout/');await page.getByRole('button',{name:'Local PayPal',exact:true}).waitFor();
    assert.ok((await page.locator('body').textContent()).includes('Design 2: '+quantities[1]));
    for(const [name,value] of Object.entries({email:'design-local@example.invalid',name:'Local design test',address:'Local street',city:'Local city',postcode:'12345'}))await page.locator(`[name="${name}"]`).fill(value);
    await page.locator('[name=country]').selectOption('US');
    await page.waitForFunction(()=>!document.querySelector('#lqx-co-submit').disabled);
    const orderResponse=page.waitForResponse(response=>new URL(response.url()).pathname==='/api/shop/order'&&response.request().method()==='POST');
    await page.getByRole('button',{name:'Local PayPal',exact:true}).click();const response=await orderResponse,data=await response.json();
    assert.equal(response.status(),201,JSON.stringify(data));
    const stored=sql.prepare('SELECT * FROM shop_orders WHERE order_no=?').get(data.order);
    assert.ok(stored);assert.deepEqual(JSON.parse(stored.items)[0].sel.designQuantities,quantities);
    assert.equal(JSON.parse(stored.items)[0].id,id);assert.equal(stored.subtotal,price);
    assert.equal(Number(paymentAmount()),stored.total);
    return stored;
  }
  async function verifyOrder(stored,quantities,enUnit,zhUnit,prefix){
    const detail=page.locator('.panel-item:not(.panel-total)');
    await page.goto(origin+'/admin/#orders/'+stored.order_no);await detail.waitFor();
    await page.locator('#panel-language').selectOption('en');await detail.waitFor();
    assert.ok((await detail.textContent()).includes(`Design 2: ${quantities[1]} ${enUnit}`));
    await page.reload();await detail.waitFor();
    assert.ok((await detail.textContent()).includes(`Design 1: ${quantities[0]} ${enUnit}`));
    await page.locator('#panel-language').selectOption('zh-CN');await detail.waitFor();
    assert.ok((await detail.textContent()).includes(`款式 2: ${quantities[1]} ${zhUnit}`));
    await page.screenshot({path:path.join(output,prefix+'-order-detail-zh.png'),fullPage:true});
    const exported=await page.request.post(origin+'/api/studio/admin/panel/orders/export?lang=zh-CN',{headers:{origin}});
    assert.equal(exported.status(),200);
    const workbook=await exported.body();assert.ok(workbook.toString('utf8').includes(`款式 2: ${quantities[1]} ${zhUnit}`));
    await writeFile(path.join(output,prefix+'-orders-zh.xlsx'),workbook);
  }
  await page.goto(origin+PRODUCTS['bc-pvc'].path);await row(0).waitFor();
  await root.locator('[data-add-design]').click();await row(1).waitFor();
  await setRow(1,200);
  await page.waitForFunction(()=>document.querySelector('#lqx-config')?._quote?.qty===300);
  assert.equal(await root.locator('[data-go=checkout]').isEnabled(),true);
  assert.ok((await root.locator('.lqx-designs').textContent()).includes('Total quantity: 300 cards'));
  await page.reload();await row(1).waitFor();assert.equal(await row(1).inputValue(),'200');
  const pvcSelection=await page.evaluate(()=>JSON.parse(localStorage.getItem('lqx-design-selection:bc-pvc')));
  const pvcPrice=quote(catalog,'bc-pvc',pvcSelection).total;
  assert.equal(pvcPrice,[100,200].reduce((sum,qty)=>sum+quote(catalog,'bc-pvc',{...pvcSelection,designQuantities:undefined,qty,designs:1}).total,0));
  await page.screenshot({path:path.join(output,'design-pvc-independent-price.png'),fullPage:true});
  await root.locator('[data-remove-design="1"]').click();
  await page.waitForFunction(()=>document.querySelector('#lqx-config [data-go=checkout]')?.disabled===false);
  assert.equal(await row(1).count(),0);
  await page.setViewportSize({width:390,height:900});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'PVC design editor overflows');
  await page.setViewportSize({width:1440,height:1000});
  await root.locator('[data-add-design]').click();await row(1).waitFor();await setRow(1,200);
  await page.waitForFunction(()=>document.querySelector('#lqx-config')?._quote?.qty===300);
  await root.locator('[data-go=cart]').click();
  const pvcOrder=await checkoutProduct('bc-pvc',[100,200],pvcPrice);
  const forgedPrice=await page.request.post(origin+'/api/shop/order',{headers:{origin},data:{clientId:crypto.randomUUID(),mode:'pay',provider:'paypal',expectedTotal:1,expectedShipping:pvcOrder.shipping,customer:{email:'design-local@example.invalid',name:'Local',country:'US',address:'Local',city:'Local'},items:[{id:'bc-pvc',sel:pvcSelection}]}});
  assert.equal(forgedPrice.status(),409,'PVC checkout must reject a forged total');
  await verifyOrder(pvcOrder,[100,200],'cards','张','design-pvc');
  await page.evaluate(()=>{localStorage.removeItem('lqx-cart-v1');sessionStorage.removeItem('lqxOrderKey');});

  await page.goto(origin+PRODUCTS['paper-stickers'].path);await row(0).waitFor();
  await setRow(0,1000);await root.locator('[data-add-design]').click();await row(1).waitFor();await setRow(1,2000);
  await page.waitForFunction(()=>document.querySelector('#lqx-config')?._quote?.qty===3000);
  assert.equal(await root.evaluate(node=>node._quote.ok),true,await root.textContent());
  const browserPrice=await root.evaluate(node=>node._quote.total);
  await root.locator('[data-go=cart]').click();
  const items=await page.evaluate(()=>JSON.parse(localStorage.getItem('lqx-cart-v1')));
  assert.equal(items.length,1);assert.deepEqual(items[0].sel.designQuantities,[1000,2000]);
  assert.equal(items[0].sel.qty,3000);assert.equal(items[0].sel.designs,2);
  assert.equal(browserPrice,quote(catalog,'paper-stickers',items[0].sel).total);
  await page.screenshot({path:path.join(output,'design-stickers-cart.png'),fullPage:true});
  await page.reload();await row(1).waitFor();assert.equal(await row(1).inputValue(),'2000');
  const stored=await checkoutProduct('paper-stickers',[1000,2000],browserPrice);
  const reject=await page.request.post(origin+'/api/shop/order',{headers:{origin},data:{clientId:crypto.randomUUID(),mode:'pay',provider:'paypal',expectedTotal:1,expectedShipping:0,customer:{email:'design-local@example.invalid',name:'Local',country:'US',address:'Local',city:'Local'},items:[{id:'paper-stickers',sel:{...items[0].sel,qty:301}}]}});
  assert.equal(reject.status(),400);
  await verifyOrder(stored,[1000,2000],'stickers','枚','design-stickers');

  await page.evaluate(()=>{localStorage.removeItem('lqx-cart-v1');localStorage.removeItem('lacquera-card-v2');});
  await page.goto(origin+'/configure/?paper=c320');await page.locator('[data-edit-designs]').waitFor();
  await page.locator('[data-edit-designs]').click();await row(0).waitFor();
  await page.locator('[data-add-design]').click();await row(1).waitFor();await setRow(1,200);
  await page.waitForFunction(()=>document.querySelector('#quantity-note')?.textContent.includes('Design 2: 200'));
  await page.locator('.cfg-add').click();await page.waitForFunction(()=>localStorage.getItem('lqx-cart-v1')!==null);
  const configured=await page.evaluate(()=>JSON.parse(localStorage.getItem('lqx-cart-v1'))[0]);
  assert.deepEqual(configured.sel.designQuantities,[100,200]);assert.equal(configured.sel.quantity,300);
  await page.reload();await row(1).waitFor();assert.equal(await row(1).inputValue(),'200');
  await page.screenshot({path:path.join(output,'design-configure-persisted.png'),fullPage:true});
  const sampleSnapshot=await page.evaluate(()=>{const form=document.querySelector('#config-form');form.elements.request.value='samples';return window.LacqueraPricing.snapshot(form);});
  assert.equal(sampleSnapshot.designQuantities,undefined,'Sample requests must not inherit design-row quantities');
  assert.deepEqual(errors,[]);
  await page.close();
  console.log('Design browser: PVC independent prices and sticker aggregate prices, add/remove/unequal quantities/reload, cart/checkout/PayPal/order/export, configure persisted split passed.');
}
