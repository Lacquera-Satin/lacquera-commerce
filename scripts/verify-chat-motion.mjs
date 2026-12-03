import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';

const chatSource = readFileSync(new URL('../public/chat-motion.js', import.meta.url), 'utf8');
const exports = { exports: {} };
vm.runInNewContext(chatSource, { module: exports });
const { clampPosition, normalizePosition, restorePosition, panelPosition } = exports.exports;
const plain = value => JSON.parse(JSON.stringify(value));
const desktop = { left: 0, top: 0, width: 1440, height: 900 }, dockSize = { width: 62, height: 54 };
assert.deepEqual(plain(clampPosition({ x: -500, y: 9000 }, desktop, dockSize)), { x: 12, y: 834 });
assert.deepEqual(plain(restorePosition(null, desktop, dockSize)), { x: 1366, y: 834 });
assert.deepEqual(plain(restorePosition({ x: -40, y: 15 }, desktop, dockSize)), { x: 12, y: 834 });
assert.deepEqual(plain(restorePosition({ x: NaN, y: 1 }, desktop, dockSize)), { x: 1366, y: 834 });
const mobile = { left: 0, top: 0, width: 375, height: 667 };
const saved = normalizePosition({ x: 900, y: 500 }, desktop, dockSize);
const restored = restorePosition(saved, mobile, dockSize);
assert(restored.x >= 12 && restored.x + dockSize.width <= 363);
assert(restored.y >= 12 && restored.y + dockSize.height <= 655);
for (let i = 0; i < 500; i++) {
  const view = { left: i % 19, top: i % 47, width: 240 + (i * 37) % 1700, height: 250 + (i * 59) % 900 };
  const point = { x: Math.sin(i) * 3000, y: Math.cos(i) * 3000 };
  const bounded = clampPosition(point, view, dockSize), normalized = normalizePosition(point, view, dockSize);
  const roundTrip = restorePosition(normalized, view, dockSize);
  assert(bounded.x >= view.left + 12 && bounded.x + dockSize.width <= view.left + view.width - 12 + .001);
  assert(bounded.y >= view.top + 12 && bounded.y + dockSize.height <= view.top + view.height - 12 + .001);
  assert(normalized.x >= 0 && normalized.x <= 1 && normalized.y >= 0 && normalized.y <= 1);
  assert(Math.abs(roundTrip.x - bounded.x) < .0001 && Math.abs(roundTrip.y - bounded.y) < .0001);
  const panelSize = { width: Math.min(385, view.width - 24), height: Math.min(500, view.height - 24) };
  const p = panelPosition(bounded, view, dockSize, panelSize);
  assert(p.x >= view.left + 12 && p.x + panelSize.width <= view.left + view.width - 12 + .001);
  assert(p.y >= view.top + 12 && p.y + panelSize.height <= view.top + view.height - 12 + .001);
}

function harness(kind, options = {}) {
  const rafs = new Map(), timers = new Map(), observers = [], animations = [], events = [];
  let nextId = 1, now = 0;
  const nodes = new Map(), storage = new Map();
  const document = { hidden: false, activeElement: null, elementsFromPoint: () => [], getElementById: id => nodes.get(id) || null, querySelector: selector => nodes.get(selector) || null, addEventListener(type, fn) { this.listeners[type] = fn; }, listeners: {} };
  class Element {
    constructor(tag = 'div', cls = '') {
      this.tagName = tag.toUpperCase(); this.className = cls; this.children = []; this.listeners = {}; this.attributes = new Map(); this.queries = new Map(); this.dataset = {}; this.hidden = false; this.disabled = false;
      this.style = { setProperty(name, value) { this[name] = value; } };
      const classes = new Set(cls.split(' ').filter(Boolean));
      this.classList = { add: (...values) => values.forEach(v => classes.add(v)), remove: (...values) => values.forEach(v => classes.delete(v)), contains: value => classes.has(value), toggle: (value, force) => { if (force ?? !classes.has(value)) classes.add(value); else classes.delete(value); } };
    }
    set innerHTML(value) {
      this.html = value;
    }
    get firstElementChild() { return this.children[0]; }
    get offsetWidth() { return this.className === 'chat-dock' ? dockSize.width : parseFloat(this.style.width) || (this.className === 'chat-panel' ? 385 : 174); }
    get offsetHeight() { return this.className === 'chat-dock' ? dockSize.height : parseFloat(this.style.height) || (this.className === 'chat-panel' ? 690 : 54); }
    append(...elements) { elements.forEach(element => { element.parent = this; this.children.push(element); }); }
    prepend(...elements) { elements.forEach(element => { element.parent = this; }); this.children.unshift(...elements); }
    before(element) { this.parent?.append(element); }
    insertBefore(element) { this.append(element); }
    replaceWith(element) { if (this.parent) { this.parent.queries.set('.chat-crane', null); this.parent.queries.set('.chat-crane-art', element); } }
    setAttribute(name, value) { this.attributes.set(name, String(value)); }
    hasAttribute(name) { return this.attributes.has(name); }
    removeAttribute(name) { this.attributes.delete(name); }
    querySelector(selector) { return this.queries.get(selector) || null; }
    querySelectorAll(selector) { return this.queries.get(selector) || []; }
    addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
    emit(type, info = {}) {
      const event = { key: '', button: 0, isPrimary: true, pointerId: 1, clientX: 10, clientY: 10, preventDefault() { this.prevented = true; }, stopPropagation() { this.stopped = true; }, stopImmediatePropagation() { this.immediateStopped = true; }, ...info };
      for (const fn of this.listeners[type] || []) { fn(event); if (event.immediateStopped) break; }
      return event;
    }
    focus() { document.activeElement = this; }
    contains(element) { return element === this || this.children.some(child => child.contains(element)); }
    setPointerCapture(id) { this.capture = id; }
    hasPointerCapture(id) { return this.capture === id; }
    releasePointerCapture() { this.capture = null; }
    getBoundingClientRect() { return { x: 0, y: 0, left: 0, top: 0, right: this.offsetWidth, bottom: this.offsetHeight, width: this.offsetWidth, height: this.offsetHeight }; }
    animate(frames, timing) { let complete; const finished = new Promise(resolve => { complete = resolve; }); const animation = { element: this, frames, timing, finished, complete, cancel() { this.cancelled = true; } }; animations.push(animation); return animation; }
  }
  document.createElement = tag => new Element(tag);
  document.body = new Element('body', 'intro-active'); document.documentElement = new Element();
  document.documentElement.lang = 'en';
  const media = { matches: Boolean(options.reduced), listeners: [], addEventListener(type, fn) { this.listeners.push(fn); } };
  const windowEvents={};
  const context = { windowEvents, document, console, innerWidth: 1440, innerHeight: 900, matchMedia: () => media, localStorage: { getItem: key => storage.get(key) || null, setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) }, performance: { now: () => now }, requestAnimationFrame(fn) { const id = nextId++; rafs.set(id, fn); return id; }, cancelAnimationFrame: id => rafs.delete(id), setTimeout(fn) { const id = nextId++; timers.set(id, fn); return id; }, clearTimeout: id => timers.delete(id), Event: class { constructor(type) { this.type = type; } }, CustomEvent: class { constructor(type) { this.type = type; } }, dispatchEvent: event => events.push(event.type), addEventListener(type,fn) { windowEvents[type]=fn; }, scrollTo() {}, MutationObserver: class { constructor(fn) { this.fn = fn; observers.push(this); } observe() {} disconnect() {} }, ResizeObserver: class { observe() {} } };
  context.window = context;
  if (kind === 'chat') {
    const studio = new Element('div', 'studio-chat'), launch = new Element('button', 'chat-launch'), panel = new Element('section', 'chat-panel'), toolbar = new Element(), oldIcon = new Element('img'), close = new Element('button');
    panel.hidden = true; studio.append(launch, panel); launch.append(oldIcon); studio.queries.set('.chat-launch', launch); launch.queries.set('.chat-crane', oldIcon); panel.queries.set('.chat-toolbar', toolbar); panel.queries.set('.chat-close', close);
    nodes.set('.studio-chat', studio); nodes.set('studio-chat-panel', panel);
    context.parts = { studio, launch, panel, toolbar, close };
    vm.runInNewContext(chatSource, context);
  }
  return { ...context, rafs, timers, animations, events, observers, storage, media, flush(time = 16) { now = time; const pending = [...rafs.values()]; rafs.clear(); pending.forEach(fn => fn(time)); } };
}

const chat = harness('chat'), { studio, launch, panel, toolbar } = chat.parts;
assert.equal(chat.events.filter(event => event === 'lacquera:chat-ready').length, 1);
const dock = studio.children.find(child => child.className === 'chat-dock');
assert.equal(dock.children.some(child => child.className === 'chat-drag-handle'), false, 'no independent or invisible drag handle');
assert.equal(launch.attributes.get('aria-label'), 'Ask the studio');
let opened = 0; launch.addEventListener('click', () => opened++);
const originalTransform = dock.style.transform;
launch.emit('pointerdown'); launch.emit('pointermove', { clientX: -9000, clientY: -9000 }); launch.emit('pointerup');
launch.emit('click');
assert.equal(opened, 0, 'dragging the bubble must suppress the following click');
assert.match(dock.style.transform, /translate3d\(12\.00px,12\.00px,0\)/);
assert(chat.storage.has('lacquera.chat-position.v1'));
assert.equal(launch.attributes.get('aria-expanded'), undefined, 'the position layer must leave open state to studio-chat');
launch.emit('keydown', { key: 'ArrowRight' });
assert.match(dock.style.transform, /translate3d\(20\.00px,12\.00px,0\)/);
launch.emit('keydown', { key: 'Home' }); assert.equal(dock.style.transform, originalTransform); assert.equal(chat.storage.size, 0);
for (const timer of chat.timers.values()) timer();
chat.timers.clear();
launch.emit('pointerdown'); launch.emit('pointermove', { clientX: 10.5 }); launch.emit('pointerup');
assert.equal(dock.style.transform, originalTransform, 'a tap must not move the dock');
launch.emit('click'); assert.equal(opened, 1, 'a short tap keeps the original chat click');
launch.emit('pointerdown'); launch.emit('pointermove', { clientX: 8000 }); launch.emit('pointercancel');
assert.match(dock.style.transform, /translate3d\(1366\.00px,834\.00px,0\)/);
panel.hidden = false; launch.focus(); chat.observers[0].fn();
assert.equal(chat.document.activeElement, chat.parts.close, 'keyboard launcher activation exposes a usable close control');
assert(panel.style['--chat-panel-x'] && panel.style['--chat-panel-y']);
assert(toolbar.children.some(child => child.className === 'chat-reset-position'));
for (const timer of chat.timers.values()) timer();
launch.emit('click'); assert.equal(opened, 2, 'the original launcher click remains intact');

const publicRoot = new URL('../public/', import.meta.url);
const chatStyles = readFileSync(new URL('chat-motion.css', publicRoot), 'utf8');
let enabled = 0;
for (const file of readdirSync(publicRoot, {recursive: true}).filter(file => file.endsWith('.html'))) {
  const text = readFileSync(new URL(file, publicRoot), 'utf8');
  if (!text.includes('/studio-chat.js') || !text.includes('/chat-motion.js')) continue;
  enabled++;
  const stylesheets=[...text.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"?]+)(?:\?[^"]*)?"/g)]
    .map(match=>match[1]).filter(href=>href.startsWith('/'));
  assert.equal(stylesheets.filter(href=>readFileSync(new URL(href.slice(1),publicRoot),'utf8').includes(chatStyles)).length,1,file+' loads component styles once, directly or bundled');
  const scriptVersion=text.match(/src="\/chat-motion\.js\?v=(\d+)"/)?.[1];
  assert.ok(scriptVersion,file+' loads a versioned motion script');
  const styleVersion=text.match(/href="\/chat-motion\.css\?v=(\d+)"/)?.[1];
  if(styleVersion)assert.equal(scriptVersion,styleVersion,file+' uses matching component asset versions');
}
for (const file of ['products.html', 'admin-dashboard.html']) {
  const text = readFileSync(new URL(file, publicRoot), 'utf8');
  assert(!text.includes('/studio-chat.js'), file+' must not gain visitor chat');
  assert(!text.includes('class="studio-chat"'), file+' does not render a visitor chat launcher');
}
assert(!readFileSync(new URL('lang.css', publicRoot), 'utf8').includes('.chat-launch'), 'the bubble does not depend on region styles');
console.log(`Chat motion checks passed: 500 viewport/round-trip/panel cases, bubble drag/tap/cancel/keyboard reset, original launcher behavior and ${enabled} shared asset consumers.`);
