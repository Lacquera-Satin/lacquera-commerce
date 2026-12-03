import {readdirSync, readFileSync, statSync} from 'node:fs';
import {join, relative} from 'node:path';

const roots=['public','scripts','snippets','server'];
const forbidden=[
  ['intro','-motion'].join(''),
  ['original','-crane'].join(''),
  ['crane','-rig'].join(''),
  ['opening','-crane'].join(''),
  ['class="intro ','original','-crane"'].join(''),
];
const textExtensions=new Set(['.html','.css','.js','.mjs','.py','.ts']);
const failures=[];

function walk(dir) {
  for (const name of readdirSync(dir)) {
    const path=join(dir,name);
    const stat=statSync(path);
    if (stat.isDirectory()) walk(path);
    else if (path !== 'scripts/audit-current-version.mjs' && textExtensions.has(path.slice(path.lastIndexOf('.')))) {
      const source=readFileSync(path,'utf8');
      for (const marker of forbidden) {
        if (source.includes(marker)) failures.push(`${relative('.',path)} contains retired marker ${marker}`);
      }
    }
  }
}

for (const root of roots) walk(root);
const homepage=readFileSync('public/index.html','utf8');
for (const marker of ['class="intro-v41"','/intro-v41.js']) {
  if (!homepage.includes(marker)) failures.push(`public/index.html is missing current opening marker ${marker}`);
}
const openingStyles=readFileSync('public/intro-v41.css','utf8');
const stylesheets=[...homepage.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"?]+)(?:\?[^"]*)?"/g)]
  .map(match=>match[1]).filter(href=>href.startsWith('/'));
if (!stylesheets.some(href=>readFileSync(join('public',href.slice(1)),'utf8').includes(openingStyles))) {
  failures.push('public/index.html does not load the current opening styles directly or in a bundle');
}
if (failures.length) {
  console.error(failures.join('\n'));
  process.exit(1);
}
console.log('Current-version audit passed: v41 opening only; no retired opening markers found.');
