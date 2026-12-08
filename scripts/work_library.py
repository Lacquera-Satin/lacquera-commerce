"""Update the existing archive without rebuilding unrelated pages."""
from pathlib import Path
import html
import json
import re

ROOT=Path(__file__).resolve().parent.parent
PUBLIC=ROOT/'public'
PHOTOS=json.loads((ROOT/'scripts/work-photos.json').read_text())

def refresh_assets(text):
    for name in ('expansion.js','library-data.js','configure.js','account-preview.js','admin/admin.js'):
        version='40' if name=='library-data.js' else '38'
        text=re.sub(r'/'+re.escape(name)+r'\?v=\d+','/'+name+'?v='+version,text)
    return text

def photo_card(p):
    e=html.escape
    title=e(p['title'],quote=True)
    desc=e(p['description'],quote=True)
    search=e(' '.join([p['title'],p['description']]+p['tags']).lower(),quote=True)
    return f'<article class="sample-photo-card" data-photo-id="{p["id"]}" data-photo-category="{p["category"]}" data-photo-search="{search}"><button class="library-zoom" type="button" data-library-photo="{p["id"]}" aria-label="View {title}"><img src="{p["src"]}" alt="{desc}" loading="lazy"><span>LOOK CLOSER ＋</span></button><div><span>{p["category"].upper()}</span><h3>{title}</h3><button type="button" class="add-sample" data-sample="{p["id"]}" aria-pressed="false">Add to selection ＋</button></div></article>'

def refresh_work(text):
    match=re.search(r'(<section class="photo-library-grid wrap">)(.*?)(</section>)',text,re.S)
    if not match:raise ValueError('Missing archive grid')
    cards=match[2]
    cards=re.sub(r'<article class="sample-photo-card" data-photo-id="supplied-[^"]+".*?</article>','',cards,flags=re.S)
    ids=re.findall(r'data-photo-id="([^"]+)"',cards)
    if len(ids)!=len(set(ids)):raise ValueError('Duplicate existing archive photo IDs')
    cards=''.join(photo_card(p) for p in PHOTOS if p['id'] not in ids)+cards
    text=text[:match.start()]+match[1]+cards+match[3]+text[match.end():]
    text=re.sub(r'The print archive / \d+ studies',f'The print archive / {len(ids)+len(PHOTOS)} studies',text,flags=re.I)
    text=re.sub(r'(<span id="library-count">)\d+ REFERENCES',rf'\g<1>{len(ids)+len(PHOTOS)} REFERENCES',text)
    text=text.replace('data-library-filter="edge"','data-library-filter="edges"')
    if 'id="library-pagination"' not in text:
        text=text.replace('<p id="library-empty"', '<nav id="library-pagination" class="library-pagination wrap" aria-label="Archive pages" hidden></nav><p id="library-empty"',1)
    if '/work-library.css' not in text:
        text=text.replace('</head>','<link rel="stylesheet" href="/work-library.css?v=1"></head>',1)
    return refresh_assets(text)

def refresh_data(text):
    prefix='window.LacqueraPhotos='
    if not text.startswith(prefix):raise ValueError('Unexpected library data')
    photos,end=json.JSONDecoder().raw_decode(text[len(prefix):])
    photos=[p for p in photos if p['id'] not in {x['id'] for x in PHOTOS}]+PHOTOS
    return prefix+json.dumps(photos,separators=(',',':'),ensure_ascii=False)+text[len(prefix)+end:]

if __name__=='__main__':
    data=PUBLIC/'library-data.js'
    data.write_text(refresh_data(data.read_text()))
    path=PUBLIC/'work/index.html'
    path.write_text(refresh_work(path.read_text()))
    for path in PUBLIC.rglob('*.html'):
        before=path.read_text()
        after=refresh_assets(before)
        if before!=after:path.write_text(after)
    print(f'Updated archive with {len(PHOTOS)} supplied photographic references.')
