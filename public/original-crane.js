/* Recovered from the original Lacquera v14 source (paper-engine.js?v=10).
   Original silhouette, UV mesh, paper material and overall sway retained alongside local crease transforms.
   Mounting is scoped to the opening instead of the retired material theatre. */
(() => {
  'use strict';
  const canvas=document.getElementById('opening-crane-canvas');
  const stage=document.getElementById('intro');
  if(!canvas||!stage)return;
  const Rig=window.LacqueraCraneRig;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function fallback(){stage.classList.add('no-webgl');stage.classList.remove('has-origami');}
  let gl;try{gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:false});}catch{fallback();return;}
  if(!gl||!Rig){fallback();return;}
  const vert = `
    attribute vec2 aUV;
    attribute vec3 aFold; attribute vec3 aJoined; attribute vec3 aFoldNormal; attribute float aPanel;
    uniform float uOrigami; uniform float uUnfold;
    uniform mat4 uPartMatrices[7];
    uniform vec3 uRotation; uniform vec3 uPosition;
    uniform float uCurl; uniform float uScale; uniform float uAspect; uniform float uEdge;
    varying vec2 vUV; varying vec3 vNormal; varying vec3 vWorld; varying float vFoldShade;
    mat3 rx(float a){float c=cos(a),s=sin(a);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);}
    mat3 ry(float a){float c=cos(a),s=sin(a);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}
    mat3 rz(float a){float c=cos(a),s=sin(a);return mat3(c,s,0.,-s,c,0.,0.,0.,1.);}
    void main(){
      vec2 q=aUV-.5;
      float bend=uCurl*(q.x*q.x*1.7+q.y*q.y*.45);
      vec3 p=vec3(q.x*3.55,q.y*2.12,bend);
      vec3 normal=normalize(vec3(-uCurl*q.x*.96,-uCurl*q.y*.42,1.));
      vFoldShade=1.;
      if(uOrigami>.5){
        float delay=aUV.x*.055+aUV.y*.065;
        float s=smoothstep(delay,.86+delay,uUnfold);
        mat4 crease=uPartMatrices[0];
        if(aPanel>.5)crease=uPartMatrices[1];
        if(aPanel>1.5)crease=uPartMatrices[2];
        if(aPanel>2.5)crease=uPartMatrices[3];
        if(aPanel>3.5)crease=uPartMatrices[4];
        if(aPanel>4.5)crease=uPartMatrices[5];
        if(aPanel>5.5)crease=uPartMatrices[6];
        vec3 folded=(crease*vec4(aFold,1.)).xyz;
        vec3 foldedNormal=mat3(crease)*aFoldNormal;
        // Close the logo's fine cut lines before enlarging it into a shared surface.
        folded=mix(folded,aJoined,smoothstep(0.,.32,uUnfold));
        p=mix(folded,p,s);
        p.z+=sin(s*3.14159265)*(.30+.12*sin(q.x*3.+q.y*2.));
        normal=normalize(mix(foldedNormal,normal,s));
        vFoldShade=mix(.88+.12*sin(aPanel*1.8+1.),1.,s);
      }
      p.z+=uEdge;
      mat3 r=rz(uRotation.z)*ry(uRotation.y)*rx(uRotation.x);
      vNormal=r*normal;
      p=r*p*uScale+uPosition;vWorld=p;vUV=vec2(aUV.x,1.-aUV.y);
      float depth=7.8-p.z;float f=2.7;
      gl_Position=vec4(p.x*f/uAspect,p.y*f,(depth-1.)*.94,depth);
    }`;
  const frag = `
    precision highp float;
    uniform sampler2D uPaper; uniform sampler2D uMark;
    uniform vec3 uTint; uniform vec3 uLight;
    uniform float uFoil; uniform float uMarkAmount; uniform float uRim;
    varying vec2 vUV; varying vec3 vNormal; varying vec3 vWorld; varying float vFoldShade;
    void main(){
      vec2 uv=vUV;
      float grain=texture2D(uPaper,uv).r;
      float mark=texture2D(uMark,uv).r*uMarkAmount;
      float dx=texture2D(uMark,uv+vec2(.0018,0.)).r-texture2D(uMark,uv-vec2(.0018,0.)).r;
      float dy=texture2D(uMark,uv+vec2(0.,.0026)).r-texture2D(uMark,uv-vec2(0.,.0026)).r;
      vec3 n=normalize(vNormal+vec3(dx*.82,dy*.82,0.)*uMarkAmount*(1.-uFoil*.6));
      vec3 l=normalize(uLight-vWorld);vec3 view=normalize(vec3(0.,0.,7.8)-vWorld);
      float diff=max(0.,dot(n,l));float spec=pow(max(0.,dot(n,normalize(l+view))),48.);
      vec3 paper=uTint*(.65+.35*diff)*(0.94+grain*.12)*vFoldShade;
      paper-=mark*.032*(1.-uFoil);
      vec3 gold=mix(vec3(.39,.24,.10),vec3(.91,.72,.38),diff);
      gold+=vec3(1.,.94,.71)*spec*.55;
      gold+=vec3(.20,.13,.04)*pow(max(0.,1.-abs(dot(n,view))),2.);
      vec3 colour=mix(paper,gold,mark*uFoil);
      colour+=vec3(spec*.035)*(1.-mark);
      if(uRim>.5)colour*=.65;
      gl_FragColor=vec4(colour,1.);
    }`;
  function shader(type, code) { const s=gl.createShader(type);gl.shaderSource(s,code);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s; }
  let program;
  try { program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vert));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,frag));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Paper renderer could not link'); }
  catch(error) { stage.classList.add('no-webgl');console.warn(error.message);return; }
  gl.useProgram(program);
  const uniforms={};['uRotation','uPosition','uCurl','uScale','uAspect','uEdge','uTint','uLight','uFoil','uMarkAmount','uRim','uPaper','uMark','uOrigami','uUnfold'].forEach(n=>uniforms[n]=gl.getUniformLocation(program,n));
  uniforms.uPartMatrices=gl.getUniformLocation(program,'uPartMatrices[0]');
  const vertices=[];const nx=64,ny=32;
  for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){const a=x/nx,b=y/ny,c=(x+1)/nx,d=(y+1)/ny;vertices.push(a,b,c,b,c,d,a,b,c,d,a,d);}
  const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
  const attr=gl.getAttribLocation(program,'aUV');gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0);
  // Seven facets of the supplied crane map to seven adjoining regions of one sheet.
  // UV subdivision keeps the unfolded surface identical to the curved hero card.
  const centre=[.52,.48];
  const facets=[
    {fold:[[138,40,-.18],[291,257,.11],[207,289,.02]],uv:[[0,1],[.38,1],centre]},
    {fold:[[48,290,-.09],[265,290,.07],[400,416,.1],[252,405,-.01]],uv:[[0,.5],[0,0],centre,[.58,0]]},
    {fold:[[276,286,.1],[306,252,.23],[398,414,.11]],uv:[[.38,1],[.72,1],centre]},
    {fold:[[316,259,.05],[345,279,-.07],[402,416,.08]],uv:[[.72,1],[1,1],centre]},
    {fold:[[349,272,-.02],[421,138,.01],[456,131,.11],[403,416,.08]],uv:[[1,1],[1,.52],[1,0],centre]},
    {fold:[[466,132,.10],[521,196,.04],[456,168,.08]],uv:[[1,0],[.58,0],centre]},
    {fold:[[430,289,.02],[618,272,-.20],[406,416,.10]],uv:[[0,.5],[0,1],centre]}
  ];
  // The left wing's four UV corners are ordered to form a convex fan segment.
  facets[1].uv=[[0,.5],[0,0],[.58,0],centre];
  const joined=new Map();
  const key=uv=>uv.join(',');
  facets.forEach(face=>face.uv.forEach((uv,i)=>{const k=key(uv);if(!joined.has(k))joined.set(k,[]);joined.get(k).push(face.fold[i]);}));
  for(const [k,points] of joined){const average=[0,1,2].map(axis=>points.reduce((sum,p)=>sum+p[axis],0)/points.length);joined.set(k,[(average[0]-345)*.00195,(275-average[1])*.00195,average[2]]);}
  joined.set(key(centre),[(400-345)*.00195,(275-416)*.00195,.10]);
  const origami=[];
  function blend3(points,w){return points[0].map((_,k)=>points[0][k]*w[0]+points[1][k]*w[1]+points[2][k]*w[2]);}
  facets.forEach((face,index)=>{
    const points=face.fold.map(v=>[(v[0]-345)*.00195,(275-v[1])*.00195,v[2]]);
    const edgeA=points[1].map((v,k)=>v-points[0][k]),edgeB=points[2].map((v,k)=>v-points[0][k]);
    let normal=[edgeA[1]*edgeB[2]-edgeA[2]*edgeB[1],edgeA[2]*edgeB[0]-edgeA[0]*edgeB[2],edgeA[0]*edgeB[1]-edgeA[1]*edgeB[0]];
    const length=Math.hypot(...normal)*(normal[2]<0?-1:1);normal=normal.map(v=>v/length);
    const triangles=points.length===4?[[0,1,2],[0,2,3]]:[[0,1,2]];
    triangles.forEach(indices=>{
      const pos=indices.map(i=>points[i]),uv=indices.map(i=>face.uv[i]),shared=indices.map(i=>joined.get(key(face.uv[i]))),steps=24;
      const add=(x,y)=>{const w=[1-x/steps-y/steps,x/steps,y/steps];origami.push(...blend3(uv,w),...blend3(pos,w),...normal,index,...blend3(shared,w));};
      for(let y=0;y<steps;y++)for(let x=0;x<steps-y;x++){
        add(x,y);add(x+1,y);add(x,y+1);
        if(x+y<steps-1){add(x+1,y);add(x+1,y+1);add(x,y+1);}
      }
    });
  });
  const foldBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,foldBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(origami),gl.STATIC_DRAW);
  const foldAttributes=[['aFold',3,8],['aFoldNormal',3,20],['aPanel',1,32],['aJoined',3,36]].map(([name,size,offset])=>({location:gl.getAttribLocation(program,name),size,offset}));
  function geometry(folded){
    gl.bindBuffer(gl.ARRAY_BUFFER,folded?foldBuffer:buffer);gl.vertexAttribPointer(attr,2,gl.FLOAT,false,folded?48:0,0);
    foldAttributes.forEach(a=>{if(folded){gl.enableVertexAttribArray(a.location);gl.vertexAttribPointer(a.location,a.size,gl.FLOAT,false,48,a.offset);}else gl.disableVertexAttribArray(a.location);});
    gl.uniform1f(uniforms.uOrigami,folded?1:0);
    return folded?origami.length/12:vertices.length/2;
  }
  function texture(source,unit){const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t;}
  const paper=document.createElement('canvas');paper.width=1024;paper.height=1024;const pc=paper.getContext('2d');
  const pixels=pc.createImageData(1024,1024);let seed=31;const random=()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646;};
  for(let i=0;i<pixels.data.length;i+=4){const v=165+random()*70;pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=v;pixels.data[i+3]=255;}pc.putImageData(pixels,0,0);pc.lineWidth=.6;
  for(let i=0;i<5500;i++){const x=random()*1024,y=random()*1024;pc.strokeStyle=random()>.5?'#fff2':'#473d2c16';pc.beginPath();pc.moveTo(x,y);pc.lineTo(x+random()*9-4,y+random()*3);pc.stroke();}texture(paper,0);gl.uniform1i(uniforms.uPaper,0);
  const mark=document.createElement('canvas');mark.width=1536;mark.height=920;const mc=mark.getContext('2d');const markTexture=texture(mark,1);gl.uniform1i(uniforms.uMark,1);
  const craneImage=new Image();craneImage.src='/crane-mark.svg';
  async function drawMark(){await document.fonts.ready;await craneImage.decode().catch(()=>{});mc.fillStyle='#000';mc.fillRect(0,0,1536,920);mc.fillStyle='#fff';mc.textAlign='center';
    if(craneImage.complete&&craneImage.naturalWidth){const logo=document.createElement('canvas');logo.width=230;logo.height=160;const lc=logo.getContext('2d');lc.drawImage(craneImage,0,0,230,150);lc.globalCompositeOperation='source-in';lc.fillStyle='#fff';lc.fillRect(0,0,230,160);mc.drawImage(logo,653,170);}
    mc.font='500 140px "Cormorant Garamond", Georgia';mc.fillText('Lacquera',768,489);mc.font='400 19px "DM Sans",Arial';mc.letterSpacing='6px';mc.fillText('P A P E R   &   I M P R E S S I O N',768,566);mc.strokeStyle='#fff';mc.lineWidth=1;mc.beginPath();mc.moveTo(685,638);mc.lineTo(851,638);mc.stroke();
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,markTexture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,mark);invalidate();
  }drawMark();
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,0);
  let target=0,current=0,raf=0,last=0,turnX=0,turnY=0,dragX=0,dragY=0,pointerX=0,pointerY=0,lightX=0,lightY=0,width=1,height=1;
  let opening=true,openingProgress=0,active=false,visible=false;
  const intro=stage;
  const clamp=v=>Math.max(0,Math.min(1,v));const smooth=v=>{v=clamp(v);return v*v*(3-2*v);};const lerp=(a,b,t)=>a+(b-a)*t;
  function resize(){const r=intro.getBoundingClientRect();width=Math.max(1,r.width);height=Math.max(1,r.height);const d=Math.min(devicePixelRatio||1,width<700?1.4:1.75);canvas.width=Math.round(width*d);canvas.height=Math.round(height*d);gl.viewport(0,0,canvas.width,canvas.height);invalidate();}
  function invalidate(){if(active&&visible&&!intro.hidden&&!document.hidden&&!raf)raf=requestAnimationFrame(render);}
  function drawCard(position,rotation,curl,scale,tint,foil,amount,folded=false){const count=geometry(folded);gl.clear(gl.DEPTH_BUFFER_BIT);gl.uniform3fv(uniforms.uPosition,position);gl.uniform3fv(uniforms.uRotation,rotation);gl.uniform1f(uniforms.uCurl,curl);gl.uniform1f(uniforms.uScale,scale);gl.uniform3fv(uniforms.uTint,tint);gl.uniform1f(uniforms.uFoil,foil);gl.uniform1f(uniforms.uMarkAmount,amount);
    gl.uniform1f(uniforms.uRim,1);gl.uniform1f(uniforms.uEdge,folded?-.005-.020*smooth(openingProgress):-.025);gl.drawArrays(gl.TRIANGLES,0,count);
    gl.uniform1f(uniforms.uRim,0);gl.uniform1f(uniforms.uEdge,0);gl.drawArrays(gl.TRIANGLES,0,count);
  }
  function render(time){raf=0;if(!active||!visible||intro.hidden||document.hidden)return;const dt=Math.min(50,time-(last||time));last=time;const damping=1-Math.exp(-dt/95);current=lerp(current,target,reduced.matches?1:damping);turnX=lerp(turnX,dragX,damping);turnY=lerp(turnY,dragY,damping);lightX=lerp(lightX,pointerX,damping);lightY=lerp(lightY,pointerY,damping);
    const p=current,split=smooth((p-.13)/.22)*(1-smooth((p-.48)/.20)),finish=smooth((p-.68)/.18),mobile=width<700;
    const float=reduced.matches?0:Math.sin(time*.00065)*.025;
    const curl=lerp(1.1,.035,smooth(p/.30))+.17*Math.sin(p*Math.PI*2);
    const rot=[-.20-split*.38+turnY*.7+lightY*.035, -.48+Math.sin(p*Math.PI*2)*.55+turnX+lightX*.055,-.12+Math.sin(p*Math.PI)*.20];
    const x=mobile?0:1.10,y=(mobile?-.86:-.02)+float;const scale=mobile?(.51+finish*.025):(1.04+finish*.05);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform1f(uniforms.uAspect,width/height);gl.uniform3f(uniforms.uLight,-2.4+lightX*5,3.2-lightY*3,6.);
    if(opening){
      const o=openingProgress,unfold=smooth((o-.08)/.62),arrive=smooth((o-.56)/.44),lift=Math.sin(Math.PI*smooth(o/.7))*(1-arrive);
      const still=reduced.matches?0:Math.sin(time*.0011);
      const startScale=mobile?.80:Math.min(1.10,Math.max(.85,840/height));
      const objectScale=lerp(startScale,scale,arrive)+Math.sin(Math.PI*unfold)*.26*(mobile?.55:1);
      const entryRot=[lerp(-.10+lightY*.13,-.20,arrive)-lift*.40,lerp(-.20+lightX*.22,-.48,arrive)+lift*.58,lerp(.015+still*.012,-.12,arrive)-lift*.24];
      gl.uniform1f(uniforms.uUnfold,unfold);
      const pose=Rig.poseCrane(lightX/.55,lightY/.45,time,reduced.matches,unfold);
      gl.uniformMatrix4fv(uniforms.uPartMatrices,false,pose.matrices);
      if(arrive>.72){
        const stack=smooth((arrive-.72)/.28);
        const colours=[[.91,.89,.83],[.81,.77,.68],[.43,.49,.54],[.19,.24,.34]];
        for(let i=3;i>=1;i--)drawCard([x,y-.015*i,-.035*i],entryRot,1.1*(1-i*.15),scale*stack,colours[i],0,0);
      }
      drawCard([lerp(0,x,arrive),lerp(.23+still*.022,y,arrive)+lift*.23,.06],entryRot,lerp(.07,1.1,arrive),objectScale,[.96,.94,.88],0,smooth((unfold-.68)/.32),true);
      canvas.dataset.opening=o.toFixed(3);canvas.dataset.renderer='webgl';
      if(!reduced.matches)invalidate();
      return;
    }
  }
  function stop(){active=false;visible=false;cancelAnimationFrame(raf);raf=0;last=0;}
  window.LacqueraOriginalCrane={
    hasOrigami:true,
    setOpening(p){openingProgress=clamp(p);pointerX*=.88;pointerY*=.88;invalidate();},
    lookAt(x,y){if(reduced.matches)return;pointerX=x*.55;pointerY=y*.45;invalidate();},
    finishOpening(){stop();},
    restartOpening(){if(!window.LacqueraOriginalCrane.hasOrigami){fallback();return;}active=visible=true;openingProgress=0;current=target=0;dragX=dragY=turnX=turnY=pointerX=pointerY=lightX=lightY=0;last=0;stage.classList.add('has-origami');resize();},
    setVisible(value){visible=Boolean(value);if(!visible){cancelAnimationFrame(raf);raf=0;last=0;}else{resize();}}
  };
  new ResizeObserver(()=>{if(active&&visible)resize();}).observe(intro);
  addEventListener('resize',()=>{if(active&&visible)resize();});
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();stop();fallback();window.LacqueraOriginalCrane.hasOrigami=false;});
  reduced.addEventListener('change',()=>{if(reduced.matches)pointerX=pointerY=lightX=lightY=0;last=0;invalidate();});
})();
