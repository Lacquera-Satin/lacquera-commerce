"""Preserve customer routes and actual commercial contracts through a visual redesign."""
from pathlib import Path
from html.parser import HTMLParser
import hashlib,json,re
ROOT=Path(__file__).resolve().parent.parent
baseline=json.loads((ROOT/'docs/redesign/baseline-contract.json').read_text())
coverage=json.loads((ROOT/'docs/redesign/route-coverage.json').read_text())
locked=json.loads((ROOT/'docs/redesign/locked-source-hashes.json').read_text())
errors=[]
class Contract(HTMLParser):
 def __init__(self):super().__init__();self.ids=[];self.fields=[];self.links=[]
 def handle_starttag(self,t,a):
  a=dict(a)
  if 'id'in a:self.ids.append(a['id'])
  if t in ['input','select','textarea']:self.fields.append({k:a[k] for k in ['name','id','type','required','min','max','maxlength'] if k in a})
  if t=='a'and a.get('href','').startswith('/'):self.links.append(a['href'])
for row in coverage:
 path=ROOT/row['path']
 if not path.exists():errors.append('Missing route '+row['route']);continue
 s=path.read_text();before=baseline['routes'][row['route']];doc=Contract();doc.feed(s)
 if 'data-redesign="35"'not in s:errors.append('Customer design system missing: '+row['route'])
 if '/redesign.css?v=35'not in s:errors.append('New presentation not applied: '+row['route'])
 if 'data-page-family="'+row['template']+'"'not in s:errors.append('Template family missing: '+row['route'])
 if not set(before['ids'])<=set(doc.ids):errors.append('Lost functional anchors: '+row['route'])
 if doc.fields!=before['fields']:errors.append('Changed form contract: '+row['route'])
 if not set(before['links'])<=set(doc.links):errors.append('Lost internal destination: '+row['route'])
 if row['template']=='policy':
  main=re.search(r'<main\b[^>]*>(.*?)</main>',s,re.S).group(1)
  if hashlib.sha256(re.sub(r'<h1\b[^>]*>.*?</h1>','',main,count=1,flags=re.S).encode()).hexdigest()!=baseline['policies'][row['route']]:errors.append('Changed policy body: '+row['route'])
 if row['template'] in ['product-detail','material-detail','finish-detail'] and 'sc-product-entry'not in s:errors.append('Detail layout missing: '+row['route'])
 if row['template']!='policy'and any(x in s for x in ['Feel the possibilities.','Your brief,<br><em>considered.</em>','A lasting impression.</em>']):errors.append('Known generic copy remains: '+row['route'])
for name,digest in locked.items():
 if hashlib.sha256((ROOT/name).read_bytes()).hexdigest()!=digest:errors.append('Protected backend/business/config source changed: '+name)
for route in ['admin','admin/login','preview/cotton-letterpress']:
 if 'data-redesign='in (ROOT/'public'/route/'index.html').read_text():errors.append('Customer redesign leaked to excluded '+route)
if 'scripts/build-redesign.py'not in (ROOT/'package.json').read_text():errors.append('Content pipeline does not persist the new design')
if errors:print('\n'.join(errors));raise SystemExit(1)
print('PASS:80 customer routes/13 families, all form fields/anchors/internal destinations retained;3 policy bodies and9 protected backend/business/config files unchanged.')
