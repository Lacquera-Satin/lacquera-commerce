"""Final customer-only presentation/copy stage. Business data and API contracts stay untouched."""
from pathlib import Path
from html.parser import HTMLParser
import html,json,re,hashlib
ROOT=Path(__file__).resolve().parent.parent
PUBLIC=ROOT/'public'
VERSION='35'
coverage=json.loads((ROOT/'docs/redesign/route-coverage.json').read_text())
copy=json.loads((ROOT/'scripts/redesign-content.json').read_text())
changes=[]

def revise(text):
    # Exact reviewed phrases only: technical uses of 'impression' are retained.
    return copy['phrases'].get(text,text)

class RewriteCopy(HTMLParser):
    def __init__(self):super().__init__(convert_charrefs=False);self.out=[];self.protected=0
    def handle_starttag(self,tag,attrs):
        self.out.append(self.get_starttag_text())
        if tag in ['script','style','option']:self.protected+=1
    def handle_startendtag(self,tag,attrs):self.out.append(self.get_starttag_text())
    def handle_endtag(self,tag):
        self.out.append('</'+tag+'>')
        if tag in ['script','style','option']:self.protected=max(0,self.protected-1)
    def handle_data(self,data):
        key=data.strip();new=key if self.protected else revise(key)
        if new!=key:
            changes.append({'before':key,'after':new,'newFact':False})
            data=data[:len(data)-len(data.lstrip())]+new+data[len(data.rstrip()):]
        self.out.append(data)
    def handle_entityref(self,name):self.out.append('&'+name+';')
    def handle_charref(self,name):self.out.append('&#'+name+';')
    def handle_comment(self,data):self.out.append('<!--'+data+'-->')
    def handle_decl(self,decl):self.out.append('<!'+decl+'>')

def json_copy(value):
    if isinstance(value,str):return revise(value)
    if isinstance(value,list):return [json_copy(v) for v in value]
    if isinstance(value,dict):return {k:json_copy(v) for k,v in value.items()}
    return value

for row in coverage:
    path=ROOT/row['path'];source=path.read_text();route=row['route']
    if row['template']=='policy':
        # Preserve the v34 legal/delivery content, with a descriptive H1 only.
        original=(ROOT/'snippets/policies'/f'{route.strip("/")}.html').read_text()
        source=re.sub(r'(<main\b[^>]*>).*?(</main>)',lambda m:m[1]+original+m[2],source,count=1,flags=re.S)
    else:
        parser=RewriteCopy();parser.feed(source);source=''.join(parser.out)
        for old,new in copy['html'].items():
            if old in source:
                changes.append({'route':route,'before':old,'after':new,'newFact':False});source=source.replace(old,new)
    if route=='/':
        # The owner explicitly restored this original scene, including its invitation.
        opening=(ROOT/'snippets/opening-crane.html').read_text().strip()
        source=re.sub(r'<div class="intro[^"]*"[^>]*id="intro".*?(?=\s*<div[^>]*id="site-content")',lambda _:opening,source,count=1,flags=re.S)
    heading=copy['headings'].get(route)
    if heading:
        source=re.sub(r'(<h1\b[^>]*>).*?(</h1>)',lambda m:m[1]+html.escape(heading)+m[2],source,count=1,flags=re.S)
    # Decorative category labels use readable case; preserve acronyms and brand spelling.
    def readable_label(match):
        label=match[2]
        if any(c.isalpha() for c in label) and label.upper()==label:
            label=label.lower().capitalize()
            for word in ['USD','NFC','PVC','UV','Lacquera']:
                label=re.sub(r'\b'+word.lower()+r'\b',word,label,flags=re.I)
        return match[1]+label+match[3]
    if row['template']!='policy':source=re.sub(r'(<(?:p|span)\b[^>]*class="[^"<>]*(?:sc-eyebrow|kicker|sc-image-note)[^"<>]*"[^>]*>)([^<>]+)(</(?:p|span)>)',readable_label,source)
    # Keep original metadata/canonical/routes. Refresh reviewed phrases in JSON-LD too.
    source=re.sub(r'(<script type="application/ld\+json">)(.*?)(</script>)',lambda m:m[1]+json.dumps(json_copy(json.loads(m[2])),ensure_ascii=False,separators=(',',':'))+m[3],source,flags=re.S)
    for name in ['description','og:description','twitter:description']:
        source=re.sub(r'(<meta\b[^>]*(?:name|property)="'+re.escape(name)+r'"[^>]*content=")([^"]*)(")',lambda m:m[1]+html.escape(revise(html.unescape(m[2])),quote=True)+m[3],source)
    source=re.sub(r'\sdata-redesign="[^"]*"|\sdata-page-family="[^"]*"','',source)
    source=re.sub(r'<body\b',f'<body data-redesign="{VERSION}" data-page-family="{row["template"]}"',source,count=1)
    source=re.sub(r'<link[^>]*href="/redesign\.css[^>]*>','',source)
    source=source.replace('</head>',f'<link rel="stylesheet" href="/redesign.css?v={VERSION}"></head>')
    source=re.sub(r'(<head\b[^>]*>)(.*?)(</head>)',lambda m:m[1]+re.sub(r'>\s+<','><',m[2])+m[3],source,count=1,flags=re.S)
    # Shared account entry and brand refinement survive every content rebuild.
    source=re.sub(r'<link[^>]*href="/brand-refinement\.css[^>]*>','',source)
    source=source.replace('</head>','<link rel="stylesheet" href="/brand-refinement.css?v=36"></head>')
    if 'class="account-entry"' not in source:
        icon='<a class="account-entry" href="/account/" aria-label="Your account"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/></svg></a>'
        source=source.replace('<div class="header-actions">','<div class="header-actions">'+icon,1)
        source=source.replace('<a href="/admin/">Studio login</a>','<a href="/account/">Your account</a><a href="/admin/">Studio login</a>')
    # Refresh motion assets without altering shared business scripts.
    source=re.sub(r'(/(?:intro-motion|original-crane|crane-rig)\.(?:js|css))\?v=\d+',r'\1?v=40',source)
    path.write_text(source)
    row['status']='implemented-local'
# Dynamic client copy: exact display strings only; no logic, values or API paths change.
for name,replacements in copy.get('clientPhrases',{}).items():
    path=PUBLIC/name;source=path.read_text()
    for old,new in replacements.items():source=source.replace(old,new)
    source=re.sub(r'(<head\b[^>]*>)(.*?)(</head>)',lambda m:m[1]+re.sub(r'>\s+<','><',m[2])+m[3],source,count=1,flags=re.S)
    path.write_text(source)
(ROOT/'docs/redesign/route-coverage.json').write_text(json.dumps(coverage,indent=2))
unique={json.dumps(x,sort_keys=True):x for x in changes}
print(f'Applied Lacquera customer design v{VERSION}: {len(coverage)} routes, {len(unique)} copy replacements in this run; policies retain original text apart from descriptive headings.')

# Preview pages intentionally stay out of sitemap and have no authentication backend.
base=(PUBLIC/'contact/index.html').read_text()
for route,template,title in [('account/login','login','Sign in preview'),('account','dashboard','Your account preview')]:
    page=base
    page=re.sub(r'(<main\b[^>]*>).*?(</main>)',(ROOT/'snippets/account'/f'{template}.html').read_text(),page,count=1,flags=re.S)
    page=re.sub(r'<title>.*?</title>',f'<title>{title} | Lacquera</title>',page,count=1)
    page=re.sub(r'(<meta name="robots" content=")[^"]*',r'\1noindex,nofollow',page,count=1)
    page=re.sub(r'(<meta name="description" content=")[^"]*',r'\1Interactive preview of the Lacquera customer account interface. No account is created.',page,count=1)
    page=re.sub(r'<script type="application/ld\+json">.*?</script>','',page,flags=re.S)
    page=page.replace('https://lacqueras.com/contact/',f'https://lacqueras.com/{route}/')
    page=page.replace('data-page-family="service-form"','data-page-family="account-preview"')
    page=page.replace('</head>','<link rel="stylesheet" href="/account-preview.css?v=36"></head>')
    page=page.replace('</body>','<script src="/account-preview.js?v=36" defer></script></body>')
    target=PUBLIC/route/'index.html';target.parent.mkdir(parents=True,exist_ok=True);target.write_text(page)
print('Built two noindex customer account interface previews; no real identity or customer data integration.')
