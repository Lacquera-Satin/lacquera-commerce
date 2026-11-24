#!/usr/bin/env python3
"""Merge runs of 4+ local stylesheet links into one hashed bundle (order preserved).
Run before build-regions.py. Source CSS files stay in public/."""
import glob, hashlib, re
from pathlib import Path

P = Path(__file__).resolve().parent.parent / 'public'
LINK = re.compile(r'<link rel="stylesheet" href="(/?[a-z][^"]*\.css)(\?[^"]*)?">')
(P / 'bundles').mkdir(exist_ok=True)
cache, changed = {}, 0
files = [f for f in glob.glob(str(P / '**/index.html'), recursive=True) + glob.glob(str(P / '*.html'))
         if '/admin' not in f and not re.search(r'/(fr|en-us|en-gb|en-au|en-ca)/', f)]
for f in files:
    s = Path(f).read_text()
    head_end = s.find('</head>')
    links = [m for m in LINK.finditer(s) if m.start() < head_end and not m.group(1).startswith('/bundles/')]
    links = [m for m in links if (P / m.group(1).lstrip('/')).exists()]
    if len(links) < 4:
        continue
    if '<style' in s[links[0].start():links[-1].end()]:
        continue
    key = tuple(m.group(1) for m in links)
    if key not in cache:
        css = '\n'.join((P / k.lstrip('/')).read_text() for k in key)
        name = hashlib.sha1(css.encode()).hexdigest()[:10]
        (P / 'bundles' / f'{name}.css').write_text(css)
        cache[key] = name
    out, last = [], 0
    for i, m in enumerate(links):
        out.append(s[last:m.start()])
        if i == 0:
            out.append(f'<link rel="stylesheet" href="/bundles/{cache[key]}.css">')
        last = m.end()
    out.append(s[last:])
    Path(f).write_text(''.join(out))
    changed += 1
print(changed, 'pages bundled,', len(set(cache.values())), 'bundles')
