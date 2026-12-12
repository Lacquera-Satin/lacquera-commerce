import fs from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {join,dirname} from 'node:path';
const here=dirname(fileURLToPath(import.meta.url));
const base=join(here,'../../dist/lacquera-v181/modules'),dest=join(here,'../../dist/lacquera-v182/modules');
const old=JSON.parse(fs.readFileSync(join(here,'evidence/preflight.json')));
const sha=s=>createHash('sha256').update(s).digest('hex');
const hashes={};fs.mkdirSync(dest,{recursive:true});
for(const [folder,list] of [[base,Object.keys(old.moduleHash)],[join(here,'source'),['search-entry.mjs','label-articles.mjs','label-questions.mjs','label-search.mjs']]]){
 for(const name of list){
 const data=fs.readFileSync(join(folder,name),'utf8').replaceAll('\r\n','\n');
 hashes[name]=sha(data);
 if(old.moduleHash[name])assert.equal(hashes[name],old.moduleHash[name],name);
 fs.writeFileSync(join(dest,name),data)}
}
assert.equal(Object.keys(hashes).length,30);
fs.writeFileSync(join(here,'evidence/build.json'),JSON.stringify(hashes,null,2)+'\n');
console.log('30 modules including 26 verified prior modules. Entry search-entry.mjs');
const v182=JSON.parse(fs.readFileSync(join(here,'evidence/v182-preflight.json')));
const current=join(here,'../../dist/lacquera-v183/modules');
fs.mkdirSync(current,{recursive:true});
for(const [file,hash] of Object.entries(v182.moduleHash)){
 assert.equal(hashes[file],hash,file);
 fs.copyFileSync(join(dest,file),join(current,file));
}
const entry=fs.readFileSync(join(here,'source/faq-entry.mjs'),'utf8').replaceAll('\r\n','\n');
fs.writeFileSync(join(current,'faq-entry.mjs'),entry);
hashes['faq-entry.mjs']=sha(entry);
assert.equal(Object.keys(hashes).length,31);
fs.writeFileSync(join(here,'evidence/v183-build.json'),JSON.stringify(hashes,null,2)+'\n');
console.log('Final release contains 31 modules. Use faq-entry.mjs.');
