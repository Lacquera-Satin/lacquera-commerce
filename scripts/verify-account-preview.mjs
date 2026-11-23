import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import vm from 'node:vm';
const file=new URL('../public/account-preview.js',import.meta.url);
const context={module:{exports:{}}};
if(existsSync(file))vm.runInNewContext(readFileSync(file,'utf8'),context);
const api=context.module.exports;
const plain=x=>JSON.parse(JSON.stringify(x));
test('saved reference IDs are deduplicated and restricted to the real catalogue',()=>{
 assert.equal(typeof api.sanitizeSelection,'function','account preview must safely read the existing browser reference list');
 assert.deepEqual(plain(api.sanitizeSelection('["a","a","b","<img src=x>",null,{}]',new Set(['a','b']))),['a','b']);
 assert.deepEqual(plain(api.sanitizeSelection('broken',new Set(['a']))),[]);
 assert.deepEqual(plain(api.sanitizeSelection('{"a":1}',new Set(['a']))),[]);
 assert.equal(api.sanitizeSelection(JSON.stringify(Array.from({length:80},(_,i)=>String(i))),new Set(Array.from({length:80},(_,i)=>String(i)))).length,50);
});
test('preview session never accepts passwords, email or arbitrary stored markup',()=>{
 assert.equal(typeof api.readPreviewSession,'function','account UI needs an isolated demo session');
 assert.equal(api.readPreviewSession('invalid'),null);
 assert.equal(api.readPreviewSession('{"active":true}'),null);
 const value=plain(api.readPreviewSession(JSON.stringify({version:1,active:true,name:'  Ada  ',company:'Paper Studio',country:'GB',email:'private@example.com',password:'secret'})));
 assert.deepEqual(value,{version:1,active:true,name:'Ada',company:'Paper Studio',country:'GB'});
 assert.equal(api.readPreviewSession('{"version":1,"active":false}'),null);
});
test('missing JavaScript cannot send preview email or profile fields by native form submission',()=>{
 for(const template of ['login','dashboard']){
  const html=readFileSync(new URL('../snippets/account/'+template+'.html',import.meta.url),'utf8');
  for(const form of html.matchAll(/<form\b[^>]*>([\s\S]*?)<\/form>/g)){
   const disabled=form[1].match(/<fieldset\b[^>]*\bdisabled(?:\s|>)[\s\S]*?<\/fieldset>/);
   assert.ok(disabled,template+': all preview fields must be inert until the local handler initializes');
   assert.equal((form[1].match(/<(?:input|button)\b/g)||[]).length,(disabled[0].match(/<(?:input|button)\b/g)||[]).length,'every input and submit control must be inside the inert fieldset');
  }
 }
});
