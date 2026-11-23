"""Apply the shared, unnumbered Lacquera presentation after content generation."""
from pathlib import Path
from html.parser import HTMLParser
import html
import re

root=Path(__file__).resolve().parent.parent
public=root/'public'

def clean_label(value):
    if re.fullmatch(r'\s*0[1-9](?:\s*[/—–-]\s*0[1-9])?\s*',value):return ''
    value=re.sub(r'^(\s*)0[1-9]\s*[/—–-]\s*',r'\1',value)
    value=re.sub(r'\s*[/—–]\s*0[1-9](?:\s*[/—–-]\s*0[1-9])?\s*$', '',value)
    value=re.sub(r'\b(FINISH|PRODUCT STUDY|PRINT STUDY)\s+0[1-9]\b',r'\1',value)
    return re.sub(r'\b0([1-9])(?=\s+(?:FAMILIES|STOCK|OPTIONS|REFERENCES))',r'\1',value)

class Cleaner(HTMLParser):
    def __init__(self):super().__init__(convert_charrefs=False);self.out=[];self.skip=0
    def tag(self):
        raw=self.get_starttag_text()
        return re.sub(r'(data-(?:en|zh))="([^"]*)"',lambda m:m[1]+'="'+html.escape(clean_label(html.unescape(m[2])),quote=True)+'"',raw)
    def handle_starttag(self,tag,attrs):
        self.out.append(self.tag())
        if tag in ('script','style'):self.skip+=1
    def handle_startendtag(self,tag,attrs):self.out.append(self.tag())
    def handle_endtag(self,tag):
        self.out.append('</'+tag+'>')
        if tag in ('script','style'):self.skip=max(0,self.skip-1)
    def handle_data(self,value):self.out.append(value if self.skip else clean_label(value))
    def handle_entityref(self,name):self.out.append('&'+name+';')
    def handle_charref(self,name):self.out.append('&#'+name+';')
    def handle_comment(self,value):self.out.append('<!--'+value+'-->')
    def handle_decl(self,value):self.out.append('<!'+value+'>')

def clean(text):
    p=Cleaner();p.feed(text);s=''.join(p.out)
    s=re.sub(r'<span class="finish-number">\s*</span>','',s)
    s=re.sub(r'<span>\s*</span>','',s)
    return s

def section(s,cls):
    return re.search(r'<section class="'+re.escape(cls)+r'\b[^>]*>.*?</section>',s,re.S)

def shell(s,slug):
    # Keep the full print catalogue in the footer, with four focused top-level groups.
    s=re.sub(r'<div class="nav-group"><button[^>]*aria-controls="mega-print".*?(?=<div class="nav-group">|</nav>)','',s,flags=re.S)
    s=re.sub(r'<details><summary>Other print.*?</details>','',s,flags=re.S)
    s=s.replace('Paper &amp; craft','Materials &amp; craft').replace('Paper & craft','Materials & craft').replace('Studio &amp; help','The studio').replace('Studio & help','The studio')
    s=s.replace('>Build & price <span>','>Configure & quote <span>')
    a=s.find('<header ');b=s.find('</header>',a)
    if a>=0 and b>=0:
        h=s[a:b].replace('/icons/crane-blue.svg','/icons/crane-light.svg').replace(' aria-current="true"','')
        group='cards' if slug.startswith('business-cards') else 'materials' if slug.startswith(('materials','craft','paper-finder','pricing','papers')) else 'inspiration' if slug.startswith(('work','cases','samples')) else 'studio'
        if slug!='index.html':h=h.replace('aria-controls="mega-'+group+'"','aria-controls="mega-'+group+'" aria-current="true"')
        h=h.replace('<span class="kicker">BY MATERIAL</span>','<span class="kicker">THE COLLECTION</span><a href="/business-cards/">Explore all business cards<span aria-hidden="true">↗</span></a>')
        s=s[:a]+h+s[b:]
    s=s.replace('<span class="kicker">BY MATERIAL</span>','<span class="kicker">THE COLLECTION</span><a href="/business-cards/">Explore all business cards<span aria-hidden="true">↗</span></a>')
    s=s.replace('breakdown,<br>then','breakdown,<br> then')
    def body(m):
        tag=m[0]
        if 'studio-shell' in tag:return tag
        return re.sub(r'class="([^"]*)"',lambda x:'class="'+x[1]+' studio-shell"',tag) if 'class=' in tag else tag[:-1]+' class="studio-shell">'
    s=re.sub(r'<body\b[^>]*>',body,s,count=1)
    s=re.sub(r'<link rel="stylesheet" href="/studio-refinement.css\?v=\d+">','',s)
    s=re.sub(r'<script src="/studio-refinement.js\?v=\d+" defer></script>','',s)
    s=s.replace('</head>','<link rel="stylesheet" href="/studio-refinement.css?v=19"></head>')
    s=s.replace('</body>','<script src="/studio-refinement.js?v=19" defer></script></body>')
    for name in ['site.js','experience.js','editorial.js','theatre-story.js','configure.js','interiors.js']:
        s=re.sub(re.escape(name)+r'\?v=\d+',name+'?v=19',s)
    return clean(s)

# Bring the factual cotton product study into the main product route.
cotton=public/'materials/cotton/index.html'
s=cotton.read_text();study=(public/'preview/cotton-letterpress/index.html').read_text()
main=re.search(r'<main\b.*?</main>',study,re.S).group()
start=main.find('<section class="study-hero')
main='<main id="main" class="cotton-study">'+main[start:]
main=main.replace('<section class="study-hero','<section class="study-hero',1)
stockdata=re.search(r'<script id="cotton-stock-data".*?</script>',study,re.S).group()
s=re.sub(r'<main\b.*?</main>',lambda _:main,s,count=1,flags=re.S)
s=re.sub(r'<title>.*?</title>','<title>Cotton Letterpress Business Cards — Lacquera · 漆域</title>',s,count=1)
s=s.replace('class="interior-page"','class="interior-page cotton-product-page"')
if '/studies/cotton-review.css' not in s:s=s.replace('</head>','<link rel="stylesheet" href="/studies/cotton-review.css?v=1"></head>')
s=re.sub(r'<script id="cotton-stock-data".*?</script>','',s,flags=re.S)
s=re.sub(r'<script src="/studies/cotton-review.js[^>]*></script>','',s)
s=s.replace('</body>',stockdata+'<script src="/studies/cotton-review.js?v=19" defer></script></body>')
cotton.write_text(s)

# A deliberate homepage route: product, craft, real work, making, quotation.
p=public/'index.html';s=p.read_text()
if 'home-card-collection' not in s and 'data-hero-carousel' not in s:
    product='''<section class="home-card-collection" id="choose-card"><div class="refined-wrap"><div class="refined-section-head"><div><p class="refined-label">BUSINESS CARDS</p><h2>Start with<br><em>the paper.</em></h2></div><p>Find a surface that fits your design. Explore the paper, see the finish, then build a quotation around your artwork.</p></div><div class="home-card-grid"><a href="/materials/cotton/"><figure><img src="/library/quiet-relief.jpg" alt="Real cotton paper cards with a recessed mark" loading="lazy"></figure><span>COTTON LETTERPRESS</span><h3>Soft paper.<br>A tactile impression.</h3><p>Ink mixed by hand. Each colour printed separately.</p><i aria-hidden="true">↗</i></a><a href="/materials/uncoated/"><figure><img src="/library/citron-fibre.jpg" alt="Natural fine paper with visible fibres" loading="lazy"></figure><span>UNCOATED FINE PAPER</span><h3>Colour, with<br>a natural surface.</h3><p>Compare texture, paper tone and printed colour.</p><i aria-hidden="true">↗</i></a><a href="/materials/laminated/"><figure><img src="/library/editorial-type.jpg" alt="White cards with strong black typography" loading="lazy"></figure><span>COATED & LAMINATED</span><h3>A smooth<br>first impression.</h3><p>Explore matte, gloss and selected soft-touch surfaces.</p><i aria-hidden="true">↗</i></a></div><div class="refined-onward"><a href="/business-cards/">Explore the collection ↗</a><a href="/paper-finder/">Help me choose a paper ↗</a></div></div></section>'''
    theatre=section(s,'paper-theatre')
    s=s[:theatre.end()]+product+s[theatre.end():]
# Remove the repeated sample strip and link directory, keeping these pages in navigation.
for cls in ['home-library-preview','home-commerce-links']:
    s=re.sub(r'<section class="'+cls+r'\b[^>]*>.*?</section>','',s,flags=re.S)
# Put the photo carousel alongside the case gallery, after material and craft.
carousel=section(s,'editorial-carousel');finish=section(s,'finish-section')
if carousel and finish and carousel.start()<finish.start():
    value=carousel[0];s=s[:carousel.start()]+s[carousel.end():];finish=section(s,'finish-section');s=s[:finish.end()]+value+s[finish.end():]
story=section(s,'press-story')
if story:
    value=(root/'snippets/letterpress-story.html').read_text().strip()
    a=value.find('<div class="press-sequence"');b=value.find('<div class="press-story-end"',a)
    if a>=0 and b>=0:value=value[:a]+value[b:]
    value=re.sub(r'<div class="press-story-end">.*?</div>','<div class="press-story-end"><p>Ink mixed by hand.<br>One colour at a time.</p><a href="/process/">See how it is made ↗</a></div>',value,flags=re.S)
    s=s[:story.start()]+value+s[story.end():]
s=s.replace('<h3>The proof</h3>','<h3>The artwork</h3>').replace('Check layout, colour, print layers and any foil or cutting artwork in a digital proof.','Review the digital artwork, wording and separate layers for printing and finishing.')
p.write_text(s)

# Separate a look at the craft from the customer ordering journey.
p=public/'process/index.html';s=p.read_text();story=(root/'snippets/letterpress-story.html').read_text()
intro='''<section class="page-intro wrap process-intro"><p class="kicker">THE STUDIO / THE MAKING</p><h1>From colour<br><em>to impression.</em></h1><p class="intro-description">Explore letterpress in motion, then follow the practical steps from your first brief to a finished card.</p><div class="refined-hero-actions"><a href="#letterpress">Watch the press <span>↓</span></a><a href="#your-project">Plan your project <span>↗</span></a></div></section>'''
steps=[('Share your direction.','Send your artwork or idea, quantity and destination. We discuss a suitable paper, printing and finishing combination and prepare a quotation.'),('Agree the details.','Review the written specification and digital artwork: names, wording, layout and the separate printing or finishing layers.'),('Print & finish.','For cotton letterpress, we mix the ink by hand and print each colour separately. Any selected finishing follows the agreed specification.'),('Pack & deliver.','Packing and delivery arrangements are confirmed for your project. Contact the studio with your project reference if you need help after delivery.')]
order='<section class="project-journey refined-wrap" id="your-project"><div class="refined-section-head"><div><p class="refined-label">YOUR PROJECT</p><h2>A clear path<br><em>to your card.</em></h2></div><p>Keep the artwork, material and quotation together, so the next step is clear.</p></div><div class="project-journey-grid">'+''.join('<article><h3>'+a+'</h3><p>'+b+'</p></article>' for a,b in steps)+'</div><div class="refined-onward"><a href="/configure/">Configure & request a quote ↗</a><a href="/guide/">Prepare your artwork ↗</a></div></section>'
nextstep='''<section class="studio-next"><div class="refined-wrap"><div><p class="refined-label">PAPER, BEFORE PRODUCTION</p><h2>Find the surface.<br><em>Then make it yours.</em></h2></div><div><p>Compare existing paper and finished samples, or send a specification for a personal quotation.</p><a href="/materials/cotton/">Explore cotton letterpress ↗</a><a href="/samples/">Choose sample references ↗</a></div></div></section>'''
s=re.sub(r'<main\b.*?</main>',lambda _: '<main id="main">'+intro+story+order+nextstep+'</main>',s,count=1,flags=re.S)
s=s.replace('class="interior-page"','class="interior-page process-page"')
p.write_text(s)

# Use the same concise entry and onward path on the main collection pages.
replacements={
 'business-cards':('Small format.<br><em>Endless character.</em>','A paper.<br><em>A point of view.</em>','Choose a material first, or follow a detail that speaks to you. Each direction can be shaped around your own design.','Start with the surface, explore the finishing, and bring the combination into your own design.'),
 'materials':('A different surface.<br><em>A different impression.</em>','Find your<br><em>paper.</em>','From soft cotton to precise metal. Compare the character, thickness and finishing of each material, then build your own direction.','Compare texture, thickness, colour and compatible finishes. Choose a surface to explore before building your quotation.'),
 'samples':('Before the card,<br><em>the feeling.</em>','Feel it<br><em>first.</em>','Build a selection around the papers and details you want to understand. Start with one of eleven studies or choose individual photographs from the archive.','Save photographed references to describe what you would like to feel. We confirm which physical samples are available before preparing your selection.'),
 'cases':('One design.<br><em>Another perspective.</em>','The work,<br><em>up close.</em>','Eight photographed print studies. Explore the composition, turn to the detail, and save what speaks to you.','See complete designs and their details. Save a direction you like, then discuss the paper and finishing for your own card.')}
for slug,(a,b,c,d) in replacements.items():
    p=public/slug/'index.html';s=p.read_text().replace(a,b).replace(c,d);p.write_text(s)

changed=0
for p in public.rglob('*.html'):
    if 'admin' in p.relative_to(public).parts:continue
    old=p.read_text();new=shell(old,p.relative_to(public).as_posix())
    if new!=old:p.write_text(new);changed+=1
for p in (root/'snippets').glob('*.html'):p.write_text(clean(p.read_text()))
print(f'Refined {changed} public pages; removed decorative numbering; updated cotton, homepage and making journey.')
