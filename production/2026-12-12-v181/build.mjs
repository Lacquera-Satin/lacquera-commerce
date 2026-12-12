// Build a clean, versioned release from the last verified production source, without changing any deployment.
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { join, dirname, basename } from 'node:path';
import assert from 'node:assert/strict';
const here=dirname(fileURLToPath(import.meta.url));
const previous=existsSync(join(here,'../2026-12-12-v180/generated'))?join(here,'../2026-12-12-v180/generated'):join(here,'../lacquera-cotton-payment/source/generated');
const json=path=>JSON.parse(readFileSync(join(here,path),'utf8'));
const sha=b=>createHash('sha256').update(b).digest('hex');
const expected=json('evidence/main-stage.json').hashes,images=json('evidence/images.json'),manifest=json('asset-manifest.json');
const root=join(here,'../../dist/lacquera-v181');
const output=new Map();
for(const [name,expectedHash] of Object.entries(expected)){
  const dir=existsSync(join(here,'source',name))?join(here,'source'):previous;
  const content=readFileSync(join(dir,name),'utf8').replaceAll('\r\n','\n');
  assert.equal(sha(content),expectedHash,name);
  output.set('modules/'+name,content);
}
assert.equal(output.size,26);assert.equal(images.length,52);
assert.equal(Object.keys(manifest).length,116);
for(const img of images){
  const bytes=readFileSync(join(here,'site',basename(img.path)));
  assert.equal(sha(bytes),img.sha256,img.path);
  assert.equal(bytes.length,manifest[img.path].size);
  assert.equal(sha(bytes.toString('base64')+'webp').slice(0,32),manifest[img.path].hash);
  output.set('additional-assets'+img.path,bytes);
}
for(const [name,content] of output){const dest=join(root,name);mkdirSync(dirname(dest),{recursive:true});writeFileSync(dest,content)}
writeFileSync(join(root,'asset-manifest.json'),JSON.stringify(manifest,null,2));
console.log('Verified all 26 production modules and 52 additional assets. Entry is modules/entry.mjs. Retain the 64 earlier assets and all existing bindings. No deployment was made.');
