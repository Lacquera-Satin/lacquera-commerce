import fs from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {join,dirname} from 'node:path';
const here=dirname(fileURLToPath(import.meta.url));
const base=join(here,'../../dist/lacquera-v186/modules'),dest=join(here,'../../dist/lacquera-v187/modules');
const read=(...p)=>fs.readFileSync(join(...p),'utf8').replaceAll('\r\n','\n');
const old=JSON.parse(read(here,'evidence/v186-preflight.json'));
const sha=s=>createHash('sha256').update(s).digest('hex');
const hashes={};fs.mkdirSync(dest,{recursive:true});
const put=(name,src)=>{hashes[name]=sha(src);fs.writeFileSync(join(dest,name),src)};
const changes=JSON.parse(read(here,'source/material-edits.json'));
assert.equal(Object.keys(old.moduleHash).length,37);
for (const [name,hash] of Object.entries(old.moduleHash)){
 let data=read(base,name);assert.equal(sha(data),hash,name);
 if(name==='sticker-storefront.mjs')for(const [a,b] of changes){assert.equal(data.split(a).length,2,a);data=data.replace(a,()=>b)}
 put(name,data);
}
put('material-index.mjs',read(here,'source/material-index.mjs'));
fs.writeFileSync(join(here,'evidence/v187-build.json'),JSON.stringify(hashes,null,2)+'\n');
console.log('38 modules. Use designer-entry.mjs.');
