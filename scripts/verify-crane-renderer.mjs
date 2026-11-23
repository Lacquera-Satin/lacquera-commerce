import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../public/original-crane.js',import.meta.url),'utf8');
function renderHarness(reduced=false){
 const frames=new Map(),uniforms=new Map();let id=0,draws=0;
 const gl=new Proxy({getShaderParameter:()=>true,getProgramParameter:()=>true,getUniformLocation:(_,name)=>name,getAttribLocation:()=>0,uniform3f:(name,...values)=>uniforms.set(name,values),uniform3fv:(name,values)=>uniforms.set(name,[...values]),uniform1f:(name,value)=>uniforms.set(name,value),uniformMatrix4fv:(name,transpose,value)=>uniforms.set(name.replace('[0]',''),Array.from(value)),drawArrays:()=>draws++},{get:(obj,key)=>key in obj?obj[key]:/^[A-Z_0-9]+$/.test(key)?0:()=>({})});
 const classes=new Set(),intro={hidden:false,classList:{add:x=>classes.add(x),remove:x=>classes.delete(x)},getBoundingClientRect:()=>({width:1440,height:900})};
 const canvas={dataset:{},listeners:{},getContext:()=>gl,addEventListener(t,fn){this.listeners[t]=fn;}};
 const ctx=new Proxy({createImageData:()=>({data:new Uint8ClampedArray(4)})},{get:(obj,key)=>obj[key]||(()=>{})});
 const doc={hidden:false,fonts:{ready:Promise.resolve()},getElementById:id=>id==='intro'?intro:canvas,createElement:()=>({getContext:()=>ctx})};
 const media={matches:reduced,addEventListener:(t,fn)=>media.change=fn};
 const context={document:doc,matchMedia:()=>media,devicePixelRatio:1,ResizeObserver:class{observe(){}},addEventListener(){},Image:class{constructor(){this.complete=false;}decode(){return Promise.resolve();}},requestAnimationFrame:fn=>{frames.set(++id,fn);return id;},cancelAnimationFrame:id=>frames.delete(id),console};context.window=context;
 const rigFile=new URL('../public/crane-rig.js',import.meta.url);try{vm.runInNewContext(readFileSync(rigFile,'utf8'),context);}catch(error){if(error.code!=='ENOENT')throw error;}
 vm.runInNewContext(source,context);
 return {api:context.LacqueraOriginalCrane,canvas,intro,classes,uniforms,frames,draws:()=>draws,step(time){const pending=[...frames.values()];frames.clear();pending.forEach(fn=>fn(time));}};
}
test('pointer drives the overall crane, independent creases and light together',()=>{const h=renderHarness();h.api.restartOpening();h.step(1);const firstRotation=[...h.uniforms.get('uRotation')],firstLight=h.uniforms.get('uLight')[0],firstPose=[...h.uniforms.get('uPartMatrices')];h.api.lookAt(1,-1);h.step(100);h.step(200);assert.ok(h.uniforms.get('uLight')[0]>firstLight);assert.ok(h.uniforms.get('uRotation')[0]<firstRotation[0],'overall pitch must follow pointer');assert.ok(h.uniforms.get('uRotation')[1]>firstRotation[1],'overall yaw must follow pointer');assert.notDeepEqual(h.uniforms.get('uPartMatrices'),firstPose);assert.equal(h.canvas.dataset.renderer,'webgl');assert.ok(h.draws()>0);h.api.finishOpening();assert.equal(h.frames.size,0);});
test('reduced motion renders a static physical crane without an idle frame loop',()=>{const h=renderHarness(true);h.api.restartOpening();h.step(100);assert.ok(h.uniforms.get('uPartMatrices').every((v,i)=>v===([0,5,10,15].includes(i%16)?1:0)));assert.equal(h.frames.size,0);});
test('context loss keeps the SVG fallback visible when the scene is replayed',()=>{const h=renderHarness();h.api.restartOpening();h.step(100);h.canvas.listeners.webglcontextlost({preventDefault(){}});assert.equal(h.api.hasOrigami,false);assert.equal(h.frames.size,0);h.api.restartOpening();assert.equal(h.classes.has('has-origami'),false,'replay must not hide the fallback behind a lost WebGL context');assert.equal(h.frames.size,0);});

test('idle breathing changes both global pose and local folds without pointer input',()=>{const h=renderHarness();h.api.restartOpening();h.step(100);const rotation=[...h.uniforms.get('uRotation')],position=[...h.uniforms.get('uPosition')],pose=[...h.uniforms.get('uPartMatrices')];h.step(1500);assert.notDeepEqual(h.uniforms.get('uRotation'),rotation,'natural whole-crane sway must remain');assert.notDeepEqual(h.uniforms.get('uPosition'),position,'natural whole-crane float must remain');assert.notDeepEqual(h.uniforms.get('uPartMatrices'),pose,'local folds must continue underneath the global motion');assert.equal(h.uniforms.get('uPartMatrices').length,112);});

test('reduced motion suppresses global drift and local folds even if pointer input arrives',()=>{const h=renderHarness(true);h.api.restartOpening();h.step(100);const rotation=[...h.uniforms.get('uRotation')],position=[...h.uniforms.get('uPosition')],pose=[...h.uniforms.get('uPartMatrices')],light=[...h.uniforms.get('uLight')];h.api.lookAt(1,-1);h.step(1500);assert.deepEqual(h.uniforms.get('uRotation'),rotation);assert.deepEqual(h.uniforms.get('uPosition'),position);assert.deepEqual(h.uniforms.get('uPartMatrices').map(v=>v||0),pose.map(v=>v||0));assert.deepEqual(h.uniforms.get('uLight'),light);assert.equal(h.frames.size,0);});
