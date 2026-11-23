import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

const source = await readFile(new URL('../public/theatre-story.js', import.meta.url), 'utf8');
function harness({reduced = false} = {}) {
  const frame = new Map(), events = new Map(); let clock = 0, nextFrame = 0, visibleCallback;
  class Element {
    constructor(dataset = {}) { this.dataset = dataset; this.attrs = {}; this.listeners = new Map(); this.textContent = ''; this.style = {setProperty(){}}; this.classes = new Set(); this.classList = {toggle:(name,on)=>on?this.classes.add(name):this.classes.delete(name),add:name=>this.classes.add(name),remove:name=>this.classes.delete(name)}; }
    addEventListener(name, fn) { this.listeners.set(name, fn); }
    setAttribute(name, value) { this.attrs[name] = value; }
    removeAttribute(name) { delete this.attrs[name]; }
    focus() { document.activeElement = this; }
    fire(name, extra = {}) { this.listeners.get(name)?.({target:this, preventDefault(){}, ...extra}); }
    getBoundingClientRect() { return {top:0,height:640,width:1100}; }
  }
  const stage = new Element(), root = new Element(), toggle = new Element(), status = new Element(), progress = new Element(), canvas = new Element();
  const buttons = Array.from({length:7}, (_,i) => new Element({phaseGo:String(i)}));
  const title = new Element(), detail = new Element();
  const selectors = {'#paper-canvas':canvas,'.theatre-stage':stage,'.theatre-word':new Element(),'.theatre-count':new Element(),'[data-material-toggle]':toggle,'[data-material-status]':status,'[data-material-progress]':progress,'[data-material-title]':title,'[data-material-detail]':detail};
  for (const item of [root,stage]) { item.querySelector = selector=>selectors[selector] || null; item.querySelectorAll = selector=>selector==='[data-phase-go]'?buttons:[]; }
  const document = {hidden:false,activeElement:null,querySelector:selector=>selector==='.paper-theatre'?root:null,addEventListener:(name,fn)=>events.set(name,fn)};
  const media = {matches:reduced,addEventListener:(name,fn)=>media.onchange=fn};
  const calls = [];
  const window = {lacqueraPaper:{setProgress:p=>calls.push(p)}};
  const context = {document,window,innerHeight:900,performance:{now:()=>clock},matchMedia:()=>media,addEventListener:(name,fn)=>events.set(name,fn),requestAnimationFrame:fn=>{frame.set(++nextFrame,fn);return nextFrame;},cancelAnimationFrame:id=>frame.delete(id),IntersectionObserver:class {constructor(fn){visibleCallback=fn;}observe(){}},console};
  window.IntersectionObserver = context.IntersectionObserver;
  vm.runInNewContext(source,context);
  return {stage,root,toggle,status,buttons,calls,media,document,events,canvas,window,visible(on){visibleCallback([{isIntersecting:on}]);},tick(ms){clock+=ms;const work=[...frame.values()];frame.clear();work.forEach(fn=>fn(clock));},pending:()=>frame.size};
}

// Removing the visibility gate would animate a study the visitor cannot see.
{
  const h = harness();
  h.tick(1000);
  assert.equal(h.stage.dataset.phase,'0');
  h.visible(true); h.tick(0);
  for(let i=0;i<12;i++) h.tick(500);
  assert.equal(h.stage.dataset.phase,'1','Visible study advances automatically to printed ink');
  h.visible(false); const p = h.calls.at(-1); h.tick(6000);
  assert.equal(h.calls.at(-1),p,'Offscreen study stays still');
  assert.equal(h.pending(),0);
}
// Missing user pause or keyboard handling would prevent inspection of one finish.
{
  const h = harness(); h.visible(true); h.tick(0);
  h.buttons[4].fire('click');
  assert.equal(h.stage.dataset.phase,'4');
  assert.equal(h.buttons[4].attrs['aria-current'],'step');
  assert.equal(h.toggle.attrs['aria-pressed'],'false');
  h.tick(8000); assert.equal(h.stage.dataset.phase,'4');
  h.buttons[4].fire('keydown',{key:'ArrowDown'});
  assert.equal(h.stage.dataset.phase,'5');
  assert.equal(h.document.activeElement,h.buttons[5]);
  h.toggle.fire('click'); h.tick(0);
  for(let i=0;i<12;i++) h.tick(500);
  assert.equal(h.stage.dataset.phase,'6');
}
// A hidden tab must stop requesting automatic frames and resume from its saved phase.
{
  const h = harness(); h.visible(true); h.tick(0); h.tick(500);
  h.document.hidden=true; h.events.get('visibilitychange')();
  const p=h.calls.at(-1);h.tick(10000);
  assert.equal(h.calls.at(-1),p);assert.equal(h.pending(),0);
  h.document.hidden=false;h.events.get('visibilitychange')();h.tick(0);for(let i=0;i<12;i++)h.tick(500);
  assert(h.calls.at(-1)>p);
}
// Reduced motion must remain controllable while never starting an automatic loop.
{
  const h = harness({reduced:true});h.visible(true);h.tick(20000);
  assert.equal(h.stage.dataset.phase,'6');assert.equal(h.pending(),0);
  h.buttons[6].fire('click');
  assert.equal(h.stage.dataset.phase,'6');assert.equal(h.calls.at(-1),1);
  h.toggle.fire('click');h.tick(20000);
  assert.equal(h.stage.dataset.phase,'6');assert.equal(h.pending(),0);
}
// A late lazy-loaded renderer must receive the chosen view rather than resetting it.
{
  const h=harness();h.buttons[3].fire('click');
  const received=[];h.window.lacqueraPaper={setProgress:value=>received.push(value)};
  h.events.get('lacquera:paper-ready')();assert.equal(received.at(-1),.5);
}
// Turning the card is inspection, so automatic phase changes must pause.
{
  const h=harness();h.visible(true);h.tick(0);h.canvas.fire('pointerdown');
  assert.equal(h.toggle.attrs['aria-pressed'],'false');assert.equal(h.pending(),0);
}
console.log('PASS material playback, visibility, pause, keyboard, lazy load and reduced-motion behavior');

// A missing or rejected WebGL context must expose the illustrated card and disable turning.
const renderer=await readFile(new URL('../public/paper-engine.js',import.meta.url),'utf8');
for(const throws of [false,true]){
  const classes=new Set(),attrs={},reset={disabled:false};
  const stage={classList:{add:name=>classes.add(name),remove:name=>classes.delete(name)}};
  const canvas={parentElement:{},setAttribute:(name,value)=>attrs[name]=value,getContext(){if(throws)throw Error('Context unavailable');return null;}};
  vm.runInNewContext(renderer,{document:{getElementById:id=>id==='paper-canvas'?canvas:reset,querySelector:()=>stage},matchMedia:()=>({matches:false})});
  assert(classes.has('no-webgl'));assert.equal(attrs['aria-hidden'],'true');assert.equal(reset.disabled,true);
}
console.log('PASS unavailable WebGL shows an honest static fallback');
