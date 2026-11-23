/* Rigid paper facets rotate around their own creases; head inherits the neck. */
(()=>{
 'use strict';
 const world=p=>[(p[0]-345)*.00195,(275-p[1])*.00195,p[2]];
 const definitions=[
  ['tail',[291,257,.11],[207,289,.02],-.30,.12,.055,.1,.40],
  ['left-wing',[265,290,.07],[400,416,.10],.42,.26,.10,0,.55],
  ['body-left',[398,414,.11],[306,252,.23],.12,-.10,.025,.7,.18],
  ['body-right',[402,416,.08],[345,279,-.07],-.13,-.08,.030,1.8,.18],
  ['neck',[349,272,-.02],[403,416,.08],-.22,.18,.045,1.1,.40],
  ['head',[456,168,.08],[466,132,.10],.32,.22,.065,2.4,.50],
  ['right-wing',[430,289,.02],[406,416,.10],-.45,.22,.11,2.2,.55]
 ];
 const parts=definitions.map(([name,a,b,x,y,breath,phase,limit])=>({name,a:world(a),b:world(b),x,y,breath,phase,limit}));
 const finite=v=>Number.isFinite(Number(v))?Number(v):0;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const smooth=v=>{v=clamp(v,0,1);return v*v*(3-2*v);};
 function hingeMatrix(a,b,angle){
  const axis=b.map((v,i)=>v-a[i]),length=Math.hypot(...axis),[x,y,z]=axis.map(v=>v/length),c=Math.cos(angle),s=Math.sin(angle),t=1-c;
  const r00=c+x*x*t,r01=x*y*t-z*s,r02=x*z*t+y*s;
  const r10=y*x*t+z*s,r11=c+y*y*t,r12=y*z*t-x*s;
  const r20=z*x*t-y*s,r21=z*y*t+x*s,r22=c+z*z*t;
  return [r00,r10,r20,0,r01,r11,r21,0,r02,r12,r22,0,a[0]-r00*a[0]-r01*a[1]-r02*a[2],a[1]-r10*a[0]-r11*a[1]-r12*a[2],a[2]-r20*a[0]-r21*a[1]-r22*a[2],1];
 }
 function multiply(a,b){const out=Array(16).fill(0);for(let col=0;col<4;col++)for(let row=0;row<4;row++)for(let k=0;k<4;k++)out[col*4+row]+=a[k*4+row]*b[col*4+k];return out;}
 function poseCrane(x,y,time=0,reduced=false,unfold=0){
  x=clamp(finite(x),-1,1);y=clamp(finite(y),-1,1);time=finite(time);
  const envelope=reduced?0:1-smooth(clamp(finite(unfold),0,1)/.24);
  const angles=parts.map(part=>envelope*clamp(part.x*x+part.y*y+Math.sin(time*.0011+part.phase)*part.breath,-part.limit,part.limit));
  const matrices=parts.map((part,i)=>hingeMatrix(part.a,part.b,angles[i]));
  matrices[5]=multiply(matrices[4],matrices[5]);
  return {angles,matrices:new Float32Array(matrices.flat())};
 }
 const api={parts,poseCrane};
 if(typeof module==='object'&&module.exports)module.exports=api;else window.LacqueraCraneRig=api;
})();
