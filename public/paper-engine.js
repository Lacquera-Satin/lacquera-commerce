/* Original Lacquera cotton artwork, rendered as lit, textured, separable paper sheets. */
(() => {
  const canvas = document.getElementById('paper-canvas');
  const stage = document.querySelector('.material-showcase .theatre-stage');
  if (!canvas || !stage) return;
  const visual = canvas.parentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const reset = document.getElementById('reset-paper');
  let gl;
  function fallback() {
    stage.classList.add('no-webgl'); stage.classList.remove('has-webgl');
    canvas.setAttribute('aria-hidden', 'true');
    if (reset) reset.disabled = true;
  }
  try { gl = canvas.getContext('webgl', {alpha:true,antialias:true,premultipliedAlpha:false}); }
  catch { fallback(); return; }
  if (!gl) { fallback(); return; }

  const vertexSource = `
    attribute vec2 aUV;
    attribute float aDepth;
    attribute float aSurface;
    attribute vec3 aNormal;
    uniform vec3 uRotation;
    uniform vec3 uPosition;
    uniform float uScale;
    uniform float uAspect;
    uniform float uCurl;
    uniform float uThickness;
    varying vec2 vUV;
    varying vec3 vNormal;
    varying vec3 vWorld;
    varying float vSurface;
    mat3 rx(float a){float c=cos(a),s=sin(a);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);}
    mat3 ry(float a){float c=cos(a),s=sin(a);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}
    mat3 rz(float a){float c=cos(a),s=sin(a);return mat3(c,s,0.,-s,c,0.,0.,0.,1.);}
    void main(){
      vec2 q=aUV-.5;
      float bend=uCurl*(q.x*q.x*1.5+q.y*q.y*.45);
      vec3 p=vec3(q.x*3.55,q.y*2.12,bend-aDepth*uThickness);
      vec3 normal=aNormal;
      if(aSurface>.5)normal=normalize(vec3(-uCurl*q.x*.85,-uCurl*q.y*.42,1.));
      mat3 r=rz(uRotation.z)*ry(uRotation.y)*rx(uRotation.x);
      vNormal=r*normal;
      p=r*p*uScale+uPosition;
      vWorld=p;vUV=vec2(aUV.x,1.-aUV.y);vSurface=aSurface;
      float depth=7.8-p.z;
      gl_Position=vec4(p.x*2.7/uAspect,p.y*2.7,(depth-1.)*.94,depth);
    }`;
  const fragmentSource = `
    precision highp float;
    uniform sampler2D uPaper;
    uniform sampler2D uInk;
    uniform sampler2D uMark;
    uniform sampler2D uFoil;
    uniform vec3 uTint;
    uniform vec3 uLight;
    uniform float uArtwork;
    uniform float uInkAmount;
    uniform float uDebossAmount;
    uniform float uFoilAmount;
    uniform float uEdgePaint;
    varying vec2 vUV;
    varying vec3 vNormal;
    varying vec3 vWorld;
    varying float vSurface;
    void main(){
      vec2 uv=vUV;
      float grain=texture2D(uPaper,uv*2.).r;
      float fibreX=texture2D(uPaper,uv*2.+vec2(.002,0.)).r-grain;
      float fibreY=texture2D(uPaper,uv*2.+vec2(0.,.002)).r-grain;
      float face=step(.5,vSurface)*uArtwork;
      float mark=texture2D(uMark,uv).r;
      float dx=texture2D(uMark,uv+vec2(.001,0.)).r-texture2D(uMark,uv-vec2(.001,0.)).r;
      float dy=texture2D(uMark,uv+vec2(0.,.0017)).r-texture2D(uMark,uv-vec2(0.,.0017)).r;
      vec3 n=normalize(vNormal+vec3(fibreX*.14,fibreY*.14,0.));
      n=normalize(n-vec3(dx*.85,dy*.85,0.)*uDebossAmount*face);
      vec3 light=normalize(uLight-vWorld);
      vec3 view=normalize(vec3(0.,0.,7.8)-vWorld);
      float diffuse=.72+.28*max(0.,dot(n,light));
      float spec=pow(max(0.,dot(n,normalize(light+view))),66.);
      vec3 paper=uTint*diffuse*(.96+grain*.065);
      float ink=texture2D(uInk,uv).r*uInkAmount*face;
      vec3 navy=vec3(.055,.105,.177)*(.80+.20*diffuse)*(1.+grain*.12);
      vec3 colour=mix(paper,navy,ink);
      colour-=mark*.045*uDebossAmount*face;
      colour+=max(0.,dx-dy)*vec3(.16,.15,.13)*uDebossAmount*face;
      float foil=texture2D(uFoil,uv).r*uFoilAmount*face;
      vec3 metal=mix(vec3(.40,.27,.12),vec3(.90,.76,.50),max(0.,dot(n,light)));
      metal+=vec3(1.,.95,.78)*spec*.75;
      metal+=vec3(.20,.14,.06)*pow(1.-abs(dot(n,view)),2.);
      colour=mix(colour,metal,foil);
      if(vSurface<-.5){
        colour=mix(uTint*.66,vec3(.06,.14,.24),uEdgePaint);
        colour*=.83+.17*diffuse;
        colour+=sin(vUV.x*460.)*.009;
      }
      gl_FragColor=vec4(colour,1.);
    }`;
  function shader(type, source) {
    const result=gl.createShader(type);gl.shaderSource(result,source);gl.compileShader(result);
    if(!gl.getShaderParameter(result,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(result));
    return result;
  }
  let program;
  try {
    program=gl.createProgram();
    gl.attachShader(program,shader(gl.VERTEX_SHADER,vertexSource));
    gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragmentSource));gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error('Material program did not link');
  } catch(error) { console.warn('Lacquera material illustration:',error.message);fallback();return; }
  gl.useProgram(program);
  const uniforms={};
  ['uRotation','uPosition','uScale','uAspect','uCurl','uThickness','uTint','uLight','uArtwork','uInkAmount','uDebossAmount','uFoilAmount','uEdgePaint','uPaper','uInk','uMark','uFoil'].forEach(name=>uniforms[name]=gl.getUniformLocation(program,name));

  // A curved face and real side walls keep the edge visible at grazing angles.
  const vertices=[];
  function point(x,y,depth,surface,normal){vertices.push(x,y,depth,surface,...normal);}
  const nx=48,ny=24;
  for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
    const a=x/nx,b=y/ny,c=(x+1)/nx,d=(y+1)/ny;
    for(const uv of [[a,b],[c,b],[c,d],[a,b],[c,d],[a,d]])point(...uv,0,1,[0,0,1]);
  }
  for(const uv of [[0,0],[1,1],[1,0],[0,0],[0,1],[1,1]])point(...uv,1,0,[0,0,-1]);
  function side(a,b,normal,steps){for(let i=0;i<steps;i++){
    const t=i/steps,s=(i+1)/steps;
    const p=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
    const q=[a[0]+(b[0]-a[0])*s,a[1]+(b[1]-a[1])*s];
    point(...p,0,-1,normal);point(...q,0,-1,normal);point(...q,1,-1,normal);
    point(...p,0,-1,normal);point(...q,1,-1,normal);point(...p,1,-1,normal);
  }}
  side([0,0],[1,0],[0,-1,0],nx);side([1,0],[1,1],[1,0,0],ny);side([1,1],[0,1],[0,1,0],nx);side([0,1],[0,0],[-1,0,0],ny);
  const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
  for(const [name,size,offset] of [['aUV',2,0],['aDepth',1,8],['aSurface',1,12],['aNormal',3,16]]){
    const attr=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,size,gl.FLOAT,false,28,offset);
  }
  function texture(source,unit,repeat=false){
    const result=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,result);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE);
    return result;
  }
  function makeCanvas(width,height){const result=document.createElement('canvas');result.width=width;result.height=height;return result;}
  const paper=makeCanvas(512,512),pc=paper.getContext('2d');
  const pixels=pc.createImageData(512,512);let seed=391;
  const random=()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646;};
  for(let i=0;i<pixels.data.length;i+=4){const v=155+random()*91;pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=v;pixels.data[i+3]=255;}
  pc.putImageData(pixels,0,0);pc.lineWidth=.7;
  for(let i=0;i<1800;i++){const x=random()*512,y=random()*512;pc.strokeStyle=random()>.5?'#ffffff2e':'#40382720';pc.beginPath();pc.moveTo(x,y);pc.quadraticCurveTo(x+4,y-1,x+random()*12-6,y+random()*3-1.5);pc.stroke();}
  texture(paper,0,true);gl.uniform1i(uniforms.uPaper,0);
  const ink=makeCanvas(1536,920),ic=ink.getContext('2d');
  const mark=makeCanvas(1536,920),mc=mark.getContext('2d');
  const foil=makeCanvas(1536,920),fc=foil.getContext('2d');
  const inkTexture=texture(ink,1),markTexture=texture(mark,2),foilTexture=texture(foil,3);
  gl.uniform1i(uniforms.uInk,1);gl.uniform1i(uniforms.uMark,2);gl.uniform1i(uniforms.uFoil,3);
  function path(context,data,fill,stroke,width=1){context.beginPath();const shape=new Path2D(data);if(fill){context.fillStyle=fill;context.fill(shape);}if(stroke){context.strokeStyle=stroke;context.lineWidth=width;context.stroke(shape);}}
  const crane='M138 40 291 257 207 289ZM48 290H265L400 416 252 405ZM276 286 306 252 398 414ZM316 259 345 279 402 416ZM349 272 421 138 456 131 403 416ZM466 132 521 196 456 168ZM430 289 618 272 406 416Z';
  const wordmark=new Image();
  function recolour(context,image,x,y,width,height,colour){
    const mask=makeCanvas(Math.ceil(width),Math.ceil(height)),ctx=mask.getContext('2d');
    const fit=Math.min(width/image.naturalWidth,height/image.naturalHeight),w=image.naturalWidth*fit,h=image.naturalHeight*fit;
    ctx.drawImage(image,0,(height-h)/2,w,h);ctx.globalCompositeOperation='source-in';ctx.fillStyle=colour;ctx.fillRect(0,0,width,height);context.drawImage(mask,x,y);
  }
  function artwork(){
    for(const context of [ic,mc,fc]){context.fillStyle='#000';context.fillRect(0,0,1536,920);}
    path(ic,'M0 0H590L905 920H0Z','#fff');
    for(let i=0;i<3;i++)path(ic,`M${15+i*28} 0 ${330+i*28} 920`,null,'#ddd',1.3);
    ic.save();ic.translate(610,144);ic.scale(1.29,1.29);path(ic,crane,null,'#fff',2.4);path(ic,'M138 40 400 416M48 290 400 416M291 257 400 416M456 131 400 416M618 272 400 416',null,'#aaa',1);ic.restore();
    for(let i=0;i<3;i++){path(ic,`M1005 ${102+i*17}H1426M1035 ${772+i*17}H1426`,null,'#777',1);}
    if(wordmark.naturalWidth){recolour(ic,wordmark,100,238,538,122,'#000');recolour(mc,wordmark,100,238,538,122,'#fff');}
    ic.fillStyle='#000';ic.font='400 17px Arial';ic.letterSpacing='5px';ic.fillText('PAPER. FORM. FEEL.',105,409);
    path(ic,'M105 461H194',null,'#000',2);
    ic.fillStyle='#222';ic.font='400 16px Arial';ic.letterSpacing='3px';ic.fillText('COTTON / AN ORIGINAL STUDY',109,804);
    ic.fillStyle='#fff';ic.font='400 14px Arial';ic.fillText('LACQUERA',1197,858);
    path(fc,'M626 0 941 920M927 195 1011 356 1177 280 1040 592Z',null,'#fff',4);
    fc.strokeStyle='#fff';fc.lineWidth=2;fc.beginPath();fc.arc(1397,105,24,0,Math.PI*2);fc.stroke();
    for(const [source,unit,result] of [[ink,1,inkTexture],[mark,2,markTexture],[foil,3,foilTexture]]){
      gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,result);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
    }
  }
  artwork();
  wordmark.onload=()=>{if(!lost){artwork();invalidate();}};
  wordmark.src='/brand/lacquera-wordmark-paper.svg?v=32';

  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,0);
  let width=1,height=1,target=0,current=0,inView=false,raf=0,last=0,lost=false,floatOffset=0;
  let dragging=false,dragX=0,dragY=0,turnX=0,turnY=0,lastX=0,lastY=0,pointerX=0,pointerY=0,lightX=0,lightY=0;
  const clamp=value=>Math.max(0,Math.min(1,value));
  const smooth=value=>{const t=clamp(value);return t*t*(3-2*t);};
  const lerp=(a,b,t)=>a+(b-a)*t;
  function invalidate(){if(!raf&&!lost&&!document.hidden)raf=requestAnimationFrame(render);}
  function resize(){
    const rect=visual.getBoundingClientRect();width=Math.max(1,rect.width);height=Math.max(1,rect.height);
    const d=Math.min(devicePixelRatio||1,width<700?1.5:1.75);
    canvas.width=Math.round(width*d);canvas.height=Math.round(height*d);gl.viewport(0,0,canvas.width,canvas.height);invalidate();
  }
  function drawCard(position,rotation,scale,tint,artworkAmount,curl,edgePaint){
    gl.uniform3fv(uniforms.uPosition,position);gl.uniform3fv(uniforms.uRotation,rotation);gl.uniform1f(uniforms.uScale,scale);
    gl.uniform3fv(uniforms.uTint,tint);gl.uniform1f(uniforms.uArtwork,artworkAmount);gl.uniform1f(uniforms.uCurl,curl);
    gl.uniform1f(uniforms.uThickness,.043);gl.uniform1f(uniforms.uEdgePaint,edgePaint);gl.drawArrays(gl.TRIANGLES,0,vertices.length/7);
  }
  function render(time){
    raf=0;if(document.hidden||lost)return;
    const dt=Math.min(50,last?time-last:16);last=time;const damping=reduced.matches?1:1-Math.exp(-dt/100);
    current=lerp(current,target,damping);turnX=lerp(turnX,dragX,damping);turnY=lerp(turnY,dragY,damping);
    lightX=lerp(lightX,pointerX,damping);lightY=lerp(lightY,pointerY,damping);
    const p=current*6;
    const printed=smooth(p),deboss=smooth(p-1),foiled=smooth(p-2);
    const split=smooth(p-3)*(1-smooth(p-4));
    const edge=smooth(p-4),finished=smooth(p-5);
    const mobile=width<560;
    const scale=Math.min(width/(height*.61)*.89,mobile?1.30:1.30);
    const playing=stage.classList.contains('is-playing')&&!reduced.matches;
    if(playing)floatOffset=Math.sin(time*.00055)*.015;
    const drift=reduced.matches?0:floatOffset;
    const rot=[-.35-split*.18+turnY*.46,-.22+Math.sin(current*Math.PI)*.15+turnX*.65,-.15+finished*.045];
    const centreY=mobile?.55:.42;
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform1f(uniforms.uAspect,width/height);
    gl.uniform3f(uniforms.uLight,-1.8+lightX*4,3.2-lightY*2,5.2);
    gl.uniform1f(uniforms.uInkAmount,.10+.90*printed);
    gl.uniform1f(uniforms.uDebossAmount,deboss);gl.uniform1f(uniforms.uFoilAmount,foiled);
    // Three bonded sheets, with a deliberately contrasting navy reverse.
    drawCard([-.045-split*.16,centreY-.095-split*.62+drift,-.115-split*.30],[rot[0]-.025*split,rot[1]-.035*split,rot[2]-.065*split],scale,[.11,.18,.28],0,.035,edge);
    drawCard([-.022,centreY-.046+drift,-.057],[rot[0],rot[1],rot[2]],scale,[.85,.85,.80],0,.045,edge);
    drawCard([split*.17,centreY+split*.63+drift,.035+split*.31],[rot[0]+.04*split,rot[1]+.04*split,rot[2]+.025*split],scale,[.975,.962,.916],1,.07*(1-finished*.65),edge);
    canvas.dataset.phase=current.toFixed(3);canvas.dataset.renderer='webgl';
    if(inView&&playing)invalidate();
    else if(Math.abs(current-target)>.0005||Math.abs(turnX-dragX)>.001||Math.abs(turnY-dragY)>.001||Math.abs(lightX-pointerX)>.001||Math.abs(lightY-pointerY)>.001)invalidate();
  }
  if('ResizeObserver' in window)new ResizeObserver(resize).observe(visual);
  addEventListener('resize',resize);
  if('IntersectionObserver' in window)new IntersectionObserver(entries=>{inView=entries[0].isIntersecting;if(inView){last=0;invalidate();}else if(raf){cancelAnimationFrame(raf);raf=0;}},{threshold:.01}).observe(visual);
  else inView=true;
  canvas.addEventListener('pointerdown',event=>{dragging=true;lastX=event.clientX;lastY=event.clientY;canvas.setPointerCapture?.(event.pointerId);});
  canvas.addEventListener('pointermove',event=>{
    const rect=canvas.getBoundingClientRect();pointerX=(event.clientX-rect.left)/rect.width*2-1;pointerY=(event.clientY-rect.top)/rect.height*2-1;
    if(dragging){dragX=Math.max(-1.3,Math.min(1.3,dragX+(event.clientX-lastX)*.008));dragY=Math.max(-.8,Math.min(.8,dragY+(event.pointerType==='touch'?0:(event.clientY-lastY)*.005)));lastX=event.clientX;lastY=event.clientY;}
    if(!reduced.matches||dragging)invalidate();
  });
  function endDrag(){dragging=false;}
  canvas.addEventListener('pointerup',endDrag);canvas.addEventListener('pointercancel',endDrag);canvas.addEventListener('lostpointercapture',endDrag);
  canvas.addEventListener('pointerleave',()=>{pointerX=pointerY=0;if(!reduced.matches)invalidate();});
  reset?.addEventListener('click',()=>{dragX=dragY=pointerX=pointerY=0;invalidate();});
  document.addEventListener('visibilitychange',()=>{last=0;if(document.hidden){cancelAnimationFrame(raf);raf=0;}else if(inView)invalidate();});
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();lost=true;cancelAnimationFrame(raf);raf=0;fallback();});
  window.lacqueraPaper={
    hasOrigami:false,
    setProgress(value){target=clamp(Number(value)||0);if(reduced.matches)current=target;invalidate();},
    lookAt(x,y){if(!reduced.matches){pointerX=x*.55;pointerY=y*.45;invalidate();}},
    setOpening(){},finishOpening(){},restartOpening(){}
  };
  reduced.addEventListener('change',()=>{current=target;last=0;invalidate();});
  stage.classList.add('has-webgl');stage.classList.remove('no-webgl');canvas.removeAttribute('aria-hidden');if(reset)reset.disabled=false;resize();
})();
