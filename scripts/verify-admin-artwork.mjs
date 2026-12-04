// Run only against the isolated scripts/wrangler-configurator-test.jsonc worker.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright';

const base=process.env.CONFIG_TEST_URL||'http://127.0.0.1:19246';
const persist=process.env.ARTWORK_TEST_PERSIST;
assert(persist, 'Set ARTWORK_TEST_PERSIST to the isolated local D1 directory.');
const admin={'x-test-admin':'true'};
const upload=async(name,bytes)=>{
 const response=await fetch(base+'/api/studio/artwork?'+new URLSearchParams({name}),{
  method:'POST',headers:{Origin:base,'x-test-ip':randomUUID()},body:bytes
 });
 assert.equal(response.status,201,await response.clone().text());
 return (await response.json()).id;
};
function syntheticPdf(){
 const objects=[
  '<< /Type /Catalog /Pages 2 0 R >>',
  '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
  '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] /Contents 4 0 R >>',
  '<< /Length 17 >>\nstream\n0 0 100 100 re S\nendstream',
 ];
 let content='%PDF-1.4\n', offsets=[0];
 objects.forEach((object,index)=>{offsets.push(Buffer.byteLength(content));content+=`${index+1} 0 obj\n${object}\nendobj\n`;});
 const xref=Buffer.byteLength(content);
 content+=`xref\n0 ${offsets.length}\n0000000000 65535 f \n`;
 for(const offset of offsets.slice(1))content+=`${String(offset).padStart(10,'0')} 00000 n \n`;
 return Buffer.from(content+`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
}
const pdf=syntheticPdf();
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR8sAAAAASUVORK5CYII=','base64');
const files=[
 {id:await upload("face d'été.pdf",pdf),name:"face d'été.pdf",bytes:pdf,type:'application/pdf'},
 {id:await upload('reverse.png',png),name:'reverse.png',bytes:png,type:'image/png'},
 {id:await upload('unsafe.svg',Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>')),name:'unsafe.svg',type:null},
];
for(const file of files){
 const url=base+'/api/studio/admin/media/'+file.id;
 assert.equal((await fetch(url)).status,401);
 assert.equal((await fetch(url+'?preview')).status,401);
 const response=await fetch(url,{headers:admin});
 assert.equal(response.status,200);
 assert.equal(response.headers.get('content-type'),'application/octet-stream');
 assert.match(response.headers.get('content-disposition'),/^attachment; filename\*=UTF-8''/);
 if(file.bytes)assert.deepEqual(Buffer.from(await response.arrayBuffer()),file.bytes);
 const preview=await fetch(url+'?preview',{headers:admin});
 if(file.type){
  assert.equal(preview.status,200);assert.equal(preview.headers.get('content-type'),file.type);
  assert.match(preview.headers.get('content-disposition'),/^inline;/);
  assert.equal(preview.headers.get('content-security-policy'),"sandbox; default-src 'none'");
  assert.equal(preview.headers.get('x-content-type-options'),'nosniff');
  assert.deepEqual(Buffer.from(await preview.arrayBuffer()),file.bytes);
 }else assert.equal(preview.status,415);
}
assert.match((await fetch(base+'/api/studio/admin/media/'+files[0].id,{headers:admin})).headers.get('content-disposition'),/d%27%C3%A9t%C3%A9\.pdf/);
const corrupted=await upload('missing.pdf',pdf);
execFileSync('npx',['wrangler','d1','execute','lacquera-configurator-local-test','--local','--persist-to',persist,'--config','scripts/wrangler-configurator-test.jsonc','--command',`DELETE FROM artwork_parts WHERE file_id='${corrupted}' AND part=0`],{stdio:'ignore'});
const missing=await fetch(base+'/api/studio/admin/media/'+corrupted,{headers:admin});
assert.equal(missing.status,500);assert.match(await missing.text(),/incomplete/i);
const distorted=await upload('distorted.bin',Buffer.alloc(262145,65));
execFileSync('npx',['wrangler','d1','execute','lacquera-configurator-local-test','--local','--persist-to',persist,'--config','scripts/wrangler-configurator-test.jsonc','--command',`UPDATE artwork_parts SET bytes=CASE WHEN part=0 THEN CAST(substr(bytes,1,length(bytes)-1) AS BLOB) ELSE CAST(bytes || x'41' AS BLOB) END WHERE file_id='${distorted}'`],{stdio:'ignore'});
assert.equal((await fetch(base+'/api/studio/admin/media/'+distorted,{headers:admin})).status,500);
assert.equal((await fetch(base+'/api/studio/admin/media/'+randomUUID(),{headers:admin})).status,404);

const browser=await chromium.launch({channel:'chromium'});
try{
 const page=await browser.newPage({extraHTTPHeaders:admin,acceptDownloads:true});
 await page.context().addCookies([{name:'artwork_test_admin',value:'1',url:base}]);
 let response=await page.goto(base+'/api/studio/admin/media/'+files[1].id+'?preview');
 assert.equal(response.status(),200);
 assert.equal(await page.locator('img').evaluate(img=>img.naturalWidth),1);
 response=await page.goto(base+'/api/studio/admin/media/'+files[0].id+'?preview');
 assert.equal(response.status(),200);
 const legacy='https://lacqueras.com/api/studio/admin/media/'+files[0].id;
 const context='Reference link: '+legacy+'\nUntrusted: https://evil.invalid/api/studio/admin/media/'+files[1].id;
 const thread={id:'fixture-thread',name:'Example',email:'fixture@example.invalid',subject:'Artwork',context,status:'open',updated_at:Date.now()};
 const order={order_no:'FAKE-1',thread_id:thread.id,name:thread.name,email:thread.email,created_at:Date.now(),total:1,status:'open',stage:'proofing',note:'',paid_at:null,
  items:JSON.stringify([{sel:{artworkLink:legacy},checkoutArtwork:[{id:files[0].id,side:'front',name:files[0].name},{id:files[1].id,side:'back',name:files[1].name}]}])};
 await page.route('**/api/studio/**',async route=>{
  const u=new URL(route.request().url()),path=u.pathname;
  if(path.includes('/admin/media/')){
   const response=await fetch(base+path+u.search,{headers:admin});
   return route.fulfill({status:response.status,headers:Object.fromEntries(response.headers),body:Buffer.from(await response.arrayBuffer())});
  }
  let data={};
  if(path.endsWith('/auth'))data={admin:true,email:'admin@example.invalid'};
  else if(path.endsWith('/admin/settings'))data={available:false,socials:{},awayMessage:''};
  else if(path.endsWith('/admin/threads'))data={threads:[thread],totals:{unread:0,open:1,total:1}};
  else if(path.endsWith('/admin/threads/fixture-thread'))data={thread,messages:[{id:1,sender:'visitor',body:'File: '+base+'/api/studio/admin/media/'+files[1].id,created_at:Date.now()}]};
  else if(path.endsWith('/admin/order-search'))data={orders:[order],hasMore:false};
  else if(path.endsWith('/admin/media'))data={files:files.map(f=>({...f,size:100,created:Date.now()}))};
  return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(data)});
 });
 await page.goto(base+'/admin/',{waitUntil:'domcontentloaded'});
 await page.locator('[data-view=inbox]').click();
 await page.locator('.thread-row').first().click();
 await page.locator('#project-context summary').click();
 assert.equal(await page.locator('#admin-artwork-references a').count(),2);
 assert.equal(await page.locator('#admin-messages a').count(),2);
 assert.equal(await page.locator('#admin-artwork-references a').first().getAttribute('href'),'/api/studio/admin/media/'+files[0].id+'?preview');
 await page.locator('[data-view=orders]').click();
 const entry=page.locator('.order-entry');
 await entry.waitFor();
 assert.equal(await entry.getByText('Open PDF/image preview').count(),3);
 assert.equal(await entry.getByText('Download original').count(),3);
 assert.equal(await entry.getByText('Back: reverse.png').count(),1);
 const downloadPromise=page.waitForEvent('download');
 await entry.getByText('Download original').last().click();
 const download=await downloadPromise;
 assert.equal(download.suggestedFilename(),files[1].name);
 const chunks=[];for await(const chunk of await download.createReadStream())chunks.push(chunk);
 assert.deepEqual(Buffer.concat(chunks),png);
 const pdfDownloadPromise=page.waitForEvent('download');
 await entry.getByText('Download original').nth(1).click();
 const pdfDownload=await pdfDownloadPromise;
 assert.equal(pdfDownload.suggestedFilename(),files[0].name);
 const pdfChunks=[];for await(const chunk of await pdfDownload.createReadStream())pdfChunks.push(chunk);
 assert.deepEqual(Buffer.concat(pdfChunks),pdf);
 await page.locator('[data-view=media]').click();
 const media=page.locator('[data-panel=media]');
 await media.getByText('Customer artwork').waitFor();
 assert.equal(await media.getByText('Open PDF/image preview').count(),3);
 assert.equal(await media.getByText('Download original').count(),3);
 const values=await page.evaluate(()=>[
  window.AdminArtwork.path('https://evil.invalid/api/studio/admin/media/aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  window.AdminArtwork.path('javascript:alert(1)'),
  window.AdminArtwork.path('/api/studio/admin/media/aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa?preview'),
  window.AdminArtwork.fromText('/api/studio/admin/media/aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa-extra').length,
 ]);
 assert.deepEqual(values,[null,null,null,0]);
 await page.close();
}finally{await browser.close();}
console.log('Synthetic artwork upload, secure preview, original download, missing data and admin links verified.');
