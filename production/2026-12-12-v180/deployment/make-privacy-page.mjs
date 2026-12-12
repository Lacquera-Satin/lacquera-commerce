import fs from 'node:fs';import {JSDOM}from 'jsdom';
const root=new URL('../',import.meta.url),original=fs.readFileSync(new URL('baseline/privacy-original.html',root),'utf8'),dom=new JSDOM(original),d=dom.window.document,main=d.querySelector('main');
if(!main)throw Error('Privacy main content not found');const anchor=[...main.querySelectorAll('h2')].find(n=>n.textContent.includes('Access & deletion requests'));if(!anchor)throw Error('Privacy disclosure anchor not found');
anchor.insertAdjacentHTML('beforebegin',fs.readFileSync(new URL('content/google-privacy-section.html',root),'utf8'));fs.writeFileSync(new URL('public/privacy-updated.html',root),dom.serialize());dom.window.close();console.log('Retained original privacy content and added account/Google/service-message disclosure.');
