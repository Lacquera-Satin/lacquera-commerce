"""Verify the published HTML contract, English interfaces and crawlable links."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit,unquote
import json,re,xml.etree.ElementTree as ET

ROOT=Path(__file__).resolve().parent.parent
P=ROOT/'public';errors=[];titles={};descriptions={};canonicals=set();documents={}
class Document(HTMLParser):
    def __init__(self):super().__init__();self.ids=[];self.links=[];self.h1=0;self.images=[];self.meta={};self.canonical=[];self.lang=None
    def handle_starttag(self,tag,attrs):
        d=dict(attrs)
        if tag=='html':self.lang=d.get('lang')
        if 'id'in d:self.ids.append(d['id'])
        if tag=='h1':self.h1+=1
        if tag=='img':self.images.append(d)
        if tag=='meta':self.meta[d.get('name',d.get('property',''))]=d.get('content')
        if tag=='link' and d.get('rel')=='canonical':self.canonical.append(d.get('href'))
        for key in ['href','src','poster']:
            if key in d:self.links.append(d[key])

for p in P.rglob('*.html'):
    s=p.read_text();doc=Document();doc.feed(s);documents[p]=doc
    if doc.lang!='en':errors.append(f'{p}: document language must be en')
    if len(doc.ids)!=len(set(doc.ids)):errors.append(f'{p}: duplicate IDs')
    for image in doc.images:
        if 'alt'not in image:errors.append(f'{p}: missing image alt')
    if 'noindex'in (doc.meta.get('robots') or ''):continue
    if doc.h1!=1:errors.append(f'{p}: expected one H1; found {doc.h1}')
    expected='https://lacqueras.com/'+p.relative_to(P).as_posix().removesuffix('index.html')
    if doc.canonical!=[expected]:errors.append(f'{p}: canonical differs from public route')
    canonicals.add(expected)
    for name,pattern,seen in [('title',r'<title>(.*?)</title>',titles),('description',r'<meta name="description" content="([^"]+)"',descriptions)]:
        m=re.search(pattern,s,re.S)
        if not m:errors.append(f'{p}: missing {name}')
        elif m[1] in seen:errors.append(f'{p}: duplicate {name} with {seen[m[1]]}')
        else:seen[m[1]]=p
    for key in ['og:title','og:description','og:url','og:image','twitter:card']:
        if not doc.meta.get(key):errors.append(f'{p}: missing {key}')
    graphs=re.findall(r'<script type="application/ld\+json">(.*?)</script>',s,re.S)
    if len(graphs)!=1:errors.append(f'{p}: expected one structured data graph')
    for value in graphs:
        graph=json.loads(value)
        for item in graph['@graph']:
            if item['@type']=='FAQPage':
                for q in item['mainEntity']:
                    if not q['name'] or not q['acceptedAnswer']['text']:errors.append(f'{p}: incomplete FAQ schema')
            if 'aggregateRating'in item:errors.append(f'{p}: unverified review rating')
for p,doc in documents.items():
    for value in doc.links:
        if not value.startswith('/') or value.startswith('//'):continue
        url=urlsplit(value);target=P/unquote(url.path).lstrip('/')
        if url.path.startswith(('/api/','/auth/')):continue
        if target.is_dir():target/='index.html'
        if not target.is_file():errors.append(f'{p}: missing local reference {value}')
        elif url.fragment and target.suffix=='.html' and target in documents and unquote(url.fragment)not in documents[target].ids:errors.append(f'{p}: missing target fragment {value}')
for p in P.rglob('*'):
    if p.suffix in ['.html','.js','.json','.svg','.txt','.xml','.css'] and re.search(r'[\u3400-\u9fff]',p.read_text()):errors.append(f'{p}: Chinese text remains in served asset')
sitemap=ET.fromstring((P/'sitemap.xml').read_text());urls={x.text for x in sitemap.findall('.//{http://www.sitemaps.org/schemas/sitemap/0.9}loc')}
if urls!=canonicals:errors.append('Sitemap URLs must exactly match indexable canonical pages')
for excluded in ['/admin/','/preview/','/api/','/account/']:
    if any(excluded in url for url in urls):errors.append('Private or draft route in sitemap')
home=(P/'index.html').read_text()
sections=[re.search(r'\bid="([^"]+)"',tag)[1] for tag in re.findall(r'<section\b[^>]+>',home) if re.search(r'class="sc-(?:section|hero)\b',tag)]
expected=['top','products','build','proof','finishes','samples','design-help','moments','how-it-works','trust','learn','start']
if sections!=expected:errors.append('Homepage sections differ from the reference sequence')
letterpress_card=re.search(r'<a class="sc-card[^>]*href="/finishes/letterpress/".*?</a>',home,re.S)
if not letterpress_card or 'Cotton deboss reference' not in letterpress_card[0]:errors.append('Letterpress reference card must distinguish cotton deboss photography from our printing process')
config=(P/'configure/index.html').read_text()
if '<optgroup label="Other Materials">'not in config:errors.append('Other material choices must be grouped in the configurator')
for id in ['paper-range','cotton-combinations','compare','pairings','faq']:
    if id not in documents[P/'materials/cotton/index.html'].ids:errors.append('Cotton detail is missing '+id)
if errors:
    print('\n'.join(sorted(set(errors))));raise SystemExit(1)
print(f'PASS: {len(documents)} HTML pages, {len(urls)} indexable canonical URLs, unique metadata, schema, local links, English-only served text, homepage sequence and cotton priority.')
