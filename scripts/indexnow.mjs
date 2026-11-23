// Ping Bing/Yandex/Seznam (IndexNow) with every URL in sitemap-shop.xml after a deploy.
// Usage: node scripts/indexnow.mjs     (key file public/1e1f6ab1a93d83bbdf5506efca0802ca.txt must be deployed first)
import {readFileSync} from 'node:fs';
const key = '1e1f6ab1a93d83bbdf5506efca0802ca';
const urls = [...readFileSync(new URL('../public/sitemap-shop.xml', import.meta.url), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
const r = await fetch('https://api.indexnow.org/indexnow', {method: 'POST', headers: {'Content-Type': 'application/json; charset=utf-8'},
  body: JSON.stringify({host: 'lacqueras.com', key, keyLocation: 'https://lacqueras.com/' + key + '.txt', urlList: urls})});
console.log('IndexNow', r.status, urls.length, 'urls');
