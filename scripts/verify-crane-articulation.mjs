import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {existsSync,readFileSync} from 'node:fs';
const file=new URL('../public/crane-rig.js',import.meta.url),ctx={module:{exports:{}}};
if(existsSync(file))vm.runInNewContext(readFileSync(file,'utf8'),ctx);
const rig=ctx.module.exports;
function pose(x,y,time=0,reduced=false,unfold=0){assert.equal(typeof rig.poseCrane,'function','each paper part needs a real crease transform');return rig.poseCrane(x,y,time,reduced,unfold);}
function point(m,p,w=1){return [0,1,2].map(r=>m[r]*p[0]+m[4+r]*p[1]+m[8+r]*p[2]+m[12+r]*w);}
const matrix=(p,i)=>Array.from(p.matrices).slice(i*16,(i+1)*16);
const near=(a,b,epsilon=1e-7)=>a.every((v,i)=>Math.abs(v-b[i])<epsilon);
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
test('pointer changes seven distinct panel rotations, including the body and head',()=>{const a=pose(-1,-.5,800),b=pose(1,.5,800);assert.equal(a.matrices.length,112);for(let i=0;i<7;i++)assert.ok(!near(matrix(a,i),matrix(b,i)),'part '+i+' must articulate');assert.ok(new Set(b.angles.map(v=>v.toFixed(5))).size>=6);});
test('each local crease stays fixed and rigid panels preserve edge lengths',()=>{const p=pose(.9,-.8,1400);rig.parts.forEach((part,i)=>{if(i===5)return;const m=matrix(p,i);assert.ok(near(point(m,part.a),part.a),'crease start '+i);assert.ok(near(point(m,part.b),part.b),'crease end '+i);const v=[part.a[0]+.14,part.a[1]+.27,part.a[2]-.04];assert.ok(Math.abs(distance(point(m,v),point(m,part.a))-distance(v,part.a))<1e-7);});});
test('head crease follows neck motion without detaching',()=>{const p=pose(1,-1,900),head=rig.parts[5];for(const v of [head.a,head.b])assert.ok(near(point(matrix(p,5),v),point(matrix(p,4),v)),'head must remain attached to its parent crease');});
test('idle movement changes every local pose at a different phase',()=>{const a=pose(0,0,300),b=pose(0,0,1500);for(let i=0;i<7;i++)assert.ok(!near(matrix(a,i),matrix(b,i)),'idle part '+i);const tip=[.4,.35,0];assert.notEqual(distance(point(matrix(a,0),tip),point(matrix(a,6),tip)),distance(point(matrix(b,0),tip),point(matrix(b,6),tip)),'relative geometry must change, not translate rigidly');});
test('rotated surface normals change direction while retaining unit length',()=>{const p=pose(.8,.6,1000);const n=point(matrix(p,1),[0,0,1],0);assert.ok(Math.abs(Math.hypot(...n)-1)<1e-7);assert.ok(!near(n,[0,0,1]));assert.ok(!near(n,point(matrix(p,6),[0,0,1],0)));});
test('reduced motion and unfolded sheet use identity matrices',()=>{for(const p of [pose(1,1,5000,true),pose(1,1,5000,false,1)])for(let i=0;i<7;i++)assert.ok(near(matrix(p,i),[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]));});
test('extreme inputs stay finite, bounded and continuous',()=>{const a=pose(100,-100,200),b=pose(1,-1,200);assert.ok(near(Array.from(a.matrices),Array.from(b.matrices)));assert.ok(Array.from(pose(NaN,Infinity,0).matrices).every(Number.isFinite));const c=pose(.5001,.2,900),d=pose(.5,.2,900);assert.ok(Math.max(...Array.from(c.matrices).map((v,i)=>Math.abs(v-d.matrices[i])))<.001);});
