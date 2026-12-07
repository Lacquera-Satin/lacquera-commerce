// Browser requests are intercepted; no email is sent.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const base='http://127.0.0.1:19246',browser=await chromium.launch({channel:'chromium'});
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR8sAAAAASUVORK5CYII=','base64');
const ids=['mail-aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa','mail-bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb','chat-example'];
const threads=ids.map((id,i)=>({id,name:'Example '+i,email:'test@example.invalid',subject:'Subject '+i,context:'',status:'open',updated_at:Date.now()}));
try{
 for(const width of [1440,390]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[],requests=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>new URL(route.request().url()).origin===base?route.continue():route.abort());
  let release,hold=false,fail=false;
  await page.route('**/api/studio/**',async route=>{
   const path=new URL(route.request().url()).pathname;
   let data={};
   if(path.endsWith('/auth'))data={admin:true,email:'admin@example.invalid'};
   else if(path.endsWith('/admin/settings'))data={available:false,socials:{},awayMessage:''};
   else if(path.endsWith('/admin/threads'))data={threads,totals:{unread:0,open:3,total:3}};
   else if(path.endsWith('/admin/compose-email')||path.endsWith('/messages')){
    requests.push({path,body:route.request().postDataJSON()});
    if(hold){hold=false;await new Promise(r=>release=r);}
    if(fail){fail=false;return route.fulfill({status:502,contentType:'application/json',body:JSON.stringify({error:'Test failure'})});}
    data={id:ids[0]};
   }else{
    const id=ids.find(i=>path.endsWith('/threads/'+i));
    if(id)data={thread:threads.find(t=>t.id===id),messages:[]};
   }
   await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(data)});
  });
  await page.goto(base+'/admin/',{waitUntil:'domcontentloaded'});
  await page.locator('[data-view=inbox]').click();
  await page.getByRole('button',{name:'New email'}).click();
  const dialog=page.locator('dialog.mail-compose');
  await dialog.locator('[name=to]').fill('test@example.invalid');
  await dialog.locator('[name=subject]').fill('Subject');
  await dialog.locator('[name=message]').fill('Message');
  const input=dialog.locator('input[type=file]');
  assert.match(await dialog.locator('.mail-images small').innerText(),/8 MB total/);
  const large=Buffer.concat([png,Buffer.alloc(3*1024*1024-png.length)]);
  await input.setInputFiles({name:'large.png',mimeType:'image/png',buffer:large});
  assert.equal(await dialog.locator('.mail-image-item').count(),1);
  await dialog.getByRole('button',{name:'Remove large.png'}).click();
  await input.setInputFiles({name:'over.png',mimeType:'image/png',buffer:Buffer.alloc(8*1024*1024+1)});
  assert.match(await dialog.locator('.mail-image-error').innerText(),/8 MB total/);
  assert.equal(await dialog.locator('.mail-image-item').count(),0);
  await input.setInputFiles({name:'one.png',mimeType:'image/png',buffer:png});
  assert.equal(await dialog.locator('.mail-image-item').count(),1);
  await dialog.getByRole('button',{name:'Remove one.png'}).click();
  assert.equal(await dialog.locator('.mail-image-item').count(),0);
  await input.setInputFiles({name:'one.png',mimeType:'image/png',buffer:png});
  fail=true;await dialog.getByRole('button',{name:'Send email'}).click();
  await dialog.getByText('Test failure').waitFor();
  assert.equal(await dialog.locator('.mail-image-item').count(),1);
  await dialog.getByRole('button',{name:'Send email'}).click();
  await page.locator('#conversation-title').getByText('Subject 0').waitFor();
  assert.equal(requests[0].body.clientId,requests[1].body.clientId);
  assert.deepEqual(Buffer.from(requests[1].body.attachments[0].content,'base64'),png);
  await page.locator('#reply-text').fill('Thread one');
  await page.locator('#admin-reply input[type=file]').setInputFiles({name:'one.png',mimeType:'image/png',buffer:png});
  hold=true;await page.locator('#admin-reply button[type=submit]').click();
  if(width<600)await page.locator('#back-to-inbox').click();
  await page.locator('.thread-row').nth(1).click();
  await page.locator('#conversation-title').getByText('Subject 1').waitFor();
  await page.locator('#reply-text').fill('Thread two');
  release();
  await page.getByText('Reply sent.').waitFor();
  assert.equal(await page.locator('#reply-text').inputValue(),'Thread two');
  assert(requests.at(-1).path.includes(ids[0]));
  if(width<600)await page.locator('#back-to-inbox').click();
  await page.locator('.thread-row').nth(2).click();
  assert.equal(await page.locator('#admin-reply .mail-images').isHidden(),true);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(errors,[]);
  await page.close();
 }
}finally{await browser.close();}
console.log('Email compose, image removal, retry and cross-thread draft isolation verified on desktop/mobile.');
