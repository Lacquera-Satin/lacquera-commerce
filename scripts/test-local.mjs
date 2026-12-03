import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomBytes, createHash} from 'node:crypto';
import {spawn} from 'node:child_process';
import {unstable_dev} from 'wrangler';

const state=await mkdtemp(join(tmpdir(),'lacquera-site-test-'));
const config='scripts/wrangler-site-test.jsonc';
const activation=randomBytes(32).toString('hex');
function run(args,env=process.env) {
  return new Promise((resolve,reject)=>{
    const child=spawn(process.execPath,args,{stdio:'inherit',env});
    child.on('error',reject);
    child.on('exit',(code,signal)=>code===0?resolve():reject(new Error(`Local verification failed (${signal||code}).`)));
  });
}
let worker;
try {
  await run(['node_modules/wrangler/bin/wrangler.js','d1','migrations','apply','lacquera-site-local-test','--local','--persist-to',state,'--config',config]);
  worker=await unstable_dev('server/worker.ts',{
    config,local:true,ip:'127.0.0.1',port:0,inspectorPort:0,persistTo:state,envFiles:[],
    vars:{
      ADMIN_EMAIL:'wanggan1028@gmail.com',
      ADMIN_SETUP_HASH:createHash('sha256').update(activation).digest('hex'),
      ADMIN_SETUP_EXPIRES:String(Date.now()+3600000),
    },
    experimental:{disableExperimentalWarning:true,watch:false},
  });
  await run(['scripts/verify.mjs',`http://127.0.0.1:${worker.port}`],{...process.env,LOCAL_TEST_ACTIVATION:activation});
} finally {
  try { await worker?.stop(); }
  finally { await rm(state,{recursive:true,force:true}); }
}
