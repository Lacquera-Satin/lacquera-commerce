import fs from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {join,dirname} from 'node:path';
const here=dirname(fileURLToPath(import.meta.url));
const base=join(here,'../../dist/lacquera-v185/modules'),dest=join(here,'../../dist/lacquera-v186/modules');
const read=(...p)=>fs.readFileSync(join(...p),'utf8').replaceAll('\r\n','\n');
const old=JSON.parse(read(here,'evidence/preflight.json'));
const sha=s=>createHash('sha256').update(s).digest('hex');
const hashes={};fs.mkdirSync(dest,{recursive:true});
const put=(name,src)=>{hashes[name]=sha(src);fs.writeFileSync(join(dest,name),src)};
const changes=JSON.parse(read(here,'source/deboss.json'));
assert.equal(Object.keys(old.moduleHash).length,34);
for (const [name,hash] of Object.entries(old.moduleHash)){
 let data=read(base,name);
 assert.equal(sha(data),hash,name);
 if(name==='worker.js')for(const [a,b] of changes){assert.equal(data.split(a).length,2,a);data=data.replace(a,b)}
 put(name,data);
}
for(const name of ['designer-entry.mjs','designer-patch.mjs'])put(name,read(here,'source',name));
const parts={};
for(const key of ['collection','gallery','layout','price']){
 parts[key]=read(here,'source',key+(key==='layout'?'.css':'.js'));
}
parts.priceStyle=read(here,'source','price.css');
put('designer-parts.mjs','export default '+JSON.stringify(parts)+';\n');
fs.writeFileSync(join(here,'evidence/build.json'),JSON.stringify(hashes,null,2)+'\n');
console.log('37 modules including 33 identical modules. Use designer-entry.mjs.');
