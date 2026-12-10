import assert from 'node:assert/strict';
import path from 'node:path';
import {readFile,writeFile} from 'node:fs/promises';
import {defaults} from '../server/private-pricing/pricing.mjs';
import {sampleDestinations,SAMPLE_GRAMS} from '../public/shop/sample-destinations.mjs';
import {pvcFreightCny,freightUsd} from '../public/shop/pvc-freight.mjs';
import settings from '../public/shop/settings.json' with {type:'json'};
import catalog from '../server/private-pricing/catalog.json' with {type:'json'};

export async function verifySamplePayment({browser,origin,sql,output,paymentAmount,paperMass,siteFreightCny}){
  const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));await page.route('https://**/*',route=>route.abort());
  await page.route('https://www.paypal.com/sdk/js?**',route=>route.fulfill({contentType:'text/javascript',body:`window.paypal={Buttons(config){return{render(root){const button=document.createElement('button');button.type='button';button.textContent='Local PayPal';button.onclick=async()=>{let allowed=false;config.onClick({}, {resolve(){allowed=true},reject(){}});if(allowed)await config.createOrder();};root.append(button);}}}};`}));
  const sample=qty=>({id:'sample-kit',sel:{qty}}),post=(route,data)=>page.request.post(origin+route,{headers:{origin},data});
  const destinations=sampleDestinations(settings.countries);assert.equal(destinations.length,249);
  assert.equal(new Set(destinations.map(country=>country.code)).size,249);assert.equal(SAMPLE_GRAMS,300);
  const freight=(items,country='US')=>post('/api/shop/freight',{items,country}),cases=[];
  for(const country of ['US','CA','GB','JP','KE','CN','IS','FJ','CL'])for(const qty of [1,2,20]){
    const response=await freight([sample(qty)],country);assert.equal(response.status(),200,await response.text());
    const result=(await response.json()).quote,expected=pvcFreightCny(300*qty,country,destinations);
    assert.equal(result.weight,300*qty);assert.equal(result.cny,expected.cny);assert.equal(result.usd,freightUsd(expected.cny,7));
    cases.push({country,qty,grams:result.weight,usd:result.usd});
  }
  for(const country of ['OTHER','ZZ','','USA'])assert.equal((await freight([sample(1)],country)).status(),422);
  for(const qty of [0,-1,1.5,21])assert.equal((await freight([sample(qty)])).status(),422);
  const paper={id:'bc-laminated',sel:defaults(catalog,'bc-laminated')},pvc={id:'bc-pvc',sel:defaults(catalog,'bc-pvc')};
  for(const regular of [paper,pvc]){
    const mixed=await freight([sample(2),regular],'CA');assert.equal(mixed.status(),200,await mixed.text());
    const expected=pvcFreightCny(600+paperMass(regular),'CA',settings.countries);
    assert.equal((await mixed.json()).quote.usd,freightUsd(expected.cny,7));
    assert.equal((await freight([sample(1),regular],'KE')).status(),422,'Samples must not expand normal product destinations');
    assert.equal((await freight([regular],'KE')).status(),422);
  }
  const regular=await freight([paper],'US');assert.equal(regular.status(),200);
  const expected=siteFreightCny(300+paperMass(paper),'US',true);
  assert.equal((await regular.json()).quote.usd,freightUsd(expected.cny,7));
  assert.equal(paperMass(sample(3)),900);
  for(const locale of ['','en-us/','en-ca/','en-gb/','en-au/']){
    const html=await readFile('public\\'+locale.replaceAll('/','\\')+'sample-kit\\index.html','utf8');
    assert.ok(html.includes('/checkout/?sample-kit=1'));assert.ok(!html.includes('sample-kit-form'));assert.ok(!html.includes('href="#request-kit"'));
  }
  await page.goto(origin+'/sample-kit/');await page.locator('[data-sample-buy]:enabled').waitFor();
  assert.equal(await page.locator('[name=sample-country] option').count(),249);
  assert.equal(await page.locator('[data-design-quantity]').count(),0);
  await page.locator('[name=sample-country]').selectOption('KE');await page.locator('[name=sample-quantity]').fill('2');
  await page.locator('[data-sample-buy]:enabled').waitFor();
  await page.screenshot({path:path.join(output,'sample-order-now.png'),fullPage:true});
  await page.locator('[data-sample-add]').click();
  assert.equal((await page.evaluate(()=>JSON.parse(localStorage.getItem('lqx-cart-v1'))))[0].sel.qty,2);
  const unrelated=[{...paper,key:'unrelated-existing-cart'}];
  await page.evaluate(items=>localStorage.setItem('lqx-cart-v1',JSON.stringify(items)),unrelated);
  await page.locator('[data-sample-buy]').click();await page.waitForURL('**/checkout/?sample-kit=2&country=KE');
  await page.getByRole('button',{name:'Local PayPal',exact:true}).waitFor();
  await page.waitForFunction(()=>!document.querySelector('#lqx-co-submit').disabled);
  const shipping=cases.find(row=>row.country==='KE'&&row.qty===2).usd;
  assert.equal(await page.locator('[data-ship]').textContent(),'$'+shipping.toFixed(2));
  assert.equal(await page.locator('[data-due]').textContent(),'$'+shipping.toFixed(2));
  assert.equal(await page.locator('[name=country]').inputValue(),'KE');
  assert.equal(await page.locator('[name=country] option:checked').textContent(),'Kenya');
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('lqx-cart-v1'))),unrelated);
  for(const [name,value]of Object.entries({email:'samples-local@example.invalid',name:'Local sample buyer',address:'Local street',city:'Local city',postcode:'00100'}))await page.locator(`[name="${name}"]`).fill(value);
  const customer={email:'samples-local@example.invalid',name:'Local sample buyer',country:'KE',address:'Local street',city:'Local city',postcode:'00100'};
  const body={clientId:crypto.randomUUID(),customer,items:[sample(2)],mode:'pay',provider:'paypal',expectedShipping:shipping,expectedTotal:shipping};
  for(const forged of [{expectedShipping:0},{expectedTotal:0}])assert.equal((await post('/api/shop/order',{...body,...forged})).status(),409);
  assert.equal((await post('/api/shop/order',{...body,customer:{...customer,country:'OTHER'}})).status(),422);
  const sent=page.waitForResponse(response=>new URL(response.url()).pathname==='/api/shop/order'&&response.request().method()==='POST');
  await page.getByRole('button',{name:'Local PayPal',exact:true}).click();
  const response=await sent,data=await response.json();assert.equal(response.status(),201,JSON.stringify(data));
  assert.equal(Number(paymentAmount()),shipping);
  const order=sql.prepare('SELECT * FROM shop_orders WHERE order_no=?').get(data.order);
  assert.equal(order.country,'KE');assert.equal(order.subtotal,0);assert.equal(order.shipping,shipping);assert.equal(order.total,shipping);
  assert.deepEqual(JSON.parse(order.items)[0].sel,{qty:2});assert.equal(order.paid_at,null,'Creating payment is not a paid order');
  const request=JSON.parse(response.request().postData()),retry=await post('/api/shop/order',request);
  assert.equal(retry.status(),200);assert.equal((await retry.json()).order,data.order);
  assert.equal(sql.prepare('SELECT count(*) n FROM shop_orders WHERE order_no=?').get(data.order).n,1);
  await page.screenshot({path:path.join(output,'sample-checkout-kenya.png'),fullPage:true});
  await page.goto(origin+'/admin/#orders/'+order.order_no);await page.locator('.panel-item:not(.panel-total)').waitFor();
  assert.ok((await page.locator('#panel-content').textContent()).includes(shipping.toFixed(2)));
  await page.reload();await page.locator('.panel-item:not(.panel-total)').waitFor();
  await page.screenshot({path:path.join(output,'sample-order-admin.png'),fullPage:true});
  await page.goto(origin+'/checkout/?sample-kit=21');await page.getByText('Choose between 1 and 20 sample kits and open their separate checkout.').waitFor();
  await page.goto(origin+'/sample-kit/');await page.locator('[data-sample-buy]:enabled').waitFor();await page.setViewportSize({width:390,height:900});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Sample purchase controls overflow');
  const enabled=sql.prepare("SELECT value FROM studio_settings WHERE key='samples_enabled'").get();
  sql.prepare("INSERT OR REPLACE INTO studio_settings (key,value) VALUES ('samples_enabled','false')").run();
  try{
    assert.equal((await freight([sample(1)])).status(),403);
    assert.equal((await post('/api/shop/order',{...body,clientId:crypto.randomUUID()})).status(),403);
    await page.reload();await page.getByText('Sample kits are currently unavailable. Please contact the studio.').waitFor();
    assert.equal(await page.locator('[data-sample-buy]').isDisabled(),true);
  }finally{
    if(enabled)sql.prepare("UPDATE studio_settings SET value=? WHERE key='samples_enabled'").run(enabled.value);
    else sql.exec("DELETE FROM studio_settings WHERE key='samples_enabled'");
  }
  assert.deepEqual(errors,[]);
  await writeFile(path.join(output,'sample-payment-evidence.json'),JSON.stringify({cases,countries:249,shareURL:'/checkout/?sample-kit=1',weightPerKit:300,order:{order:order.order_no,subtotal:order.subtotal,shipping:order.shipping,total:order.total,country:order.country,quantity:2},backgroundCartPreserved:true,actualPayPalMockAmount:Number(paymentAmount()),mixedDestinationsUnchanged:true,otherRejected:true},null,2));
  await page.close();
  console.log('Samples: 300g per kit; 249 real destinations; quantity/mixed/normal freight; direct isolated checkout; PayPal mock/server order/admin/retry/tampering passed.');
}
