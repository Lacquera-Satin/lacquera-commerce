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
console.log('Verified the 31 modules in v183.');
const v183=JSON.parse(fs.readFileSync(join(here,'evidence/v183-preflight.json')));
const finalDir=join(here,'../../dist/lacquera-v184/modules');
fs.mkdirSync(finalDir,{recursive:true});
for(const [file,hash] of Object.entries(v183.moduleHash)){
 assert.equal(hashes[file],hash,file);
 fs.copyFileSync(join(current,file),join(finalDir,file));
}
for(const file of ['responsive-entry.mjs','guide-images.mjs']){
 const src=fs.readFileSync(join(here,'source',file),'utf8').replaceAll('\r\n','\n');
 hashes[file]=sha(src);fs.writeFileSync(join(finalDir,file),src);
}
assert.equal(Object.keys(hashes).length,33);
fs.writeFileSync(join(here,'evidence/v184-build.json'),JSON.stringify(hashes,null,2)+'\n');
const v184=JSON.parse(fs.readFileSync(join(here,'evidence/v184-preflight.json')));
const releaseDir=join(here,'../../dist/lacquera-v185/modules');
fs.mkdirSync(releaseDir,{recursive:true});
for(const [file,hash] of Object.entries(v184.moduleHash)){
 assert.equal(hashes[file],hash,file);
 fs.copyFileSync(join(finalDir,file),join(releaseDir,file));
}
const finalEntry=fs.readFileSync(join(here,'source/guide-entry.mjs'),'utf8').replaceAll('\r\n','\n');
fs.writeFileSync(join(releaseDir,'guide-entry.mjs'),finalEntry);
hashes['guide-entry.mjs']=sha(finalEntry);
assert.equal(Object.keys(hashes).length,34);
fs.writeFileSync(join(here,'evidence/v185-build.json'),JSON.stringify(hashes,null,2)+'\n');
console.log('Final build contains 34 modules. Use guide-entry.mjs.');
