"""English, cotton-first showroom. Run after the existing content generators."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit
import html, json, re, sys

ROOT=Path(__file__).resolve().parent.parent
P=ROOT/'public'; E=html.escape; ORIGIN='https://lacqueras.com'; VERSION='36'
CHAT_VERSION='37'
catalog=json.loads((ROOT/'catalog.json').read_text())
raw=(P/'library-data.js').read_text(); photos,_=json.JSONDecoder().raw_decode(raw[raw.index('=')+1:]); photo_map={p['id']:p for p in photos}
photos=json.loads((P/'library/library.json').read_text());photo_map={p['id']:p for p in photos}
curation=json.loads((ROOT/'image-curation.json').read_text());safe_ids=set(curation['safePhotoIds'])
image_sizes=json.loads((ROOT/'image-dimensions.json').read_text())
finish_refs=json.loads((ROOT/'finish-references.json').read_text())['finishes']
reference_images={im['path']:im for finish in finish_refs.values() for im in finish['images']}
for path,im in reference_images.items():image_sizes[path]=[im['width'],im['height']]
image_sizes['/images/scenes/sample-kit-hands.jpg']=[1104,736]
for name in ['lacquera-wordmark','lacquera-wordmark-light','lacquera-wordmark-paper']:image_sizes['/brand/'+name+'.svg']=[1969,351]
replacement={p['id']:curation['replacementIds'].get(p['id'],'quiet-relief') for p in photos if p['id'] not in safe_ids}
def safe_id(id):return replacement.get(id,id)
def image(pic,alt=None,cls='',eager=False,srcset=None):
    pic=safe_id(pic)
    if pic in photo_map:
        p=photo_map[pic];src='/library/'+p['filename'];alt=alt or p['description']
    else:
        src=pic
        if pic in reference_images:alt=alt or reference_images[pic]['alt']
    srcset_attr=f' srcset="{E(srcset)}"' if srcset else ''
    return f'<img src="{src}"{srcset_attr} alt="{E(alt or "Lacquera cotton cardstock material visualization")}" class="{cls}" loading="{"eager" if eager else "lazy"}" decoding="async"'+(' fetchpriority="high"' if eager else '')+'>'
def button(url,label,secondary=False):return f'<a class="sc-button'+(' secondary' if secondary else '')+f'" href="{url}">{label}<span aria-hidden="true">↗</span></a>'
def head(eyebrow,title,desc=''):
    return f'<div class="sc-heading"><p class="sc-eyebrow">{eyebrow}</p><h2>{title}</h2>'+('<p>'+desc+'</p>' if desc else '')+'</div>'
def section(id,body,cls=''):return f'<section id="{id}" class="sc-section {cls}"><div class="sc-wrap">{body}</div></section>'
def card(pic,title,desc,url,cls=''):
    return f'<a class="sc-card {cls}" href="{url}"><div class="sc-card-photo">{image(pic)}</div><div class="sc-card-copy"><h3>{title}</h3><p>{desc}</p><span class="sc-card-link">Explore <span aria-hidden="true">↗</span></span></div></a>'
def faq(items):return '<div class="sc-faq">'+''.join(f'<details><summary>{q}<span aria-hidden="true">＋</span></summary><p>{a}</p></details>' for q,a in items)+'</div>'

FINISHES=[
    ('letterpress','Letterpress','quiet-relief','Ink is mixed by hand and printed one colour at a time, leaving a recessed impression.','Cotton cardstock','Supply each spot colour as a separate artwork layer.'),
    ('foil','Hot foil stamping','gold-crest-closeup','Heat and pressure transfer a metallic foil to selected areas of the design.','Cotton and selected paper stocks','Supply foil artwork on a separate vector layer.'),
    ('deboss','Blind deboss','white-relief-symbols','An uninked mark sits below the paper surface and becomes visible as the light changes.','Cotton cardstock','Consider the reverse side and the chosen paper thickness.'),
    ('emboss','Embossing','botanical-relief','A raised detail adds another direction of depth, with a corresponding shape on the reverse.','Selected cotton stocks','Raised and recessed layers need to be considered together.'),
    ('edge','Painted edges','copper-edge-columns','A band of colour follows the cut edge, most visible in a substantial card or a stack.','Selected thicker stocks; excludes Wilde','Confirm the named stock and edge colour before ordering.'),
    ('duplex','Duplexing','blue-white-pair','Two sheets are bonded to combine paper colours, surfaces or thickness.','Selected cotton combinations','The final sheet pairing and resulting thickness need confirmation.'),
    ('diecut','Die cutting','pill-shaped-cards','A custom outline changes the silhouette. Shape and fine detail are reviewed with the stock.','Suitable stocks after artwork review','Supply a separate vector cutting path; fine shapes need assessment.'),
    ('raiseduv','Raised spot UV','gold-field','A selective clear coating brings gloss and dimension to compatible laminated stock.','Selected laminated stocks; not cotton','This photograph is a finish reference. Final coating and artwork are confirmed separately.'),
    ('flatuv','Flat spot UV','editorial-type','A selective gloss contrasts with the rest of a compatible laminated card.','Selected laminated stocks; not cotton','Supply a separate varnish mask. Coverage and price need confirmation.'),
    ('coldfoil','Cold foil','iridescent-wordmark','A metallic layer can be combined with printed colour on compatible laminated stocks.','Selected laminated stocks; not cotton','Photographed metallic effect is a visual reference; the exact process is confirmed in the quote.'),
    ('laser','Laser cutting','playful-silhouette','A fine cut can introduce an opening or a detailed silhouette.','Suitable stocks after artwork review','Share an outline so we can assess strength, detail and finish.'),
    ('doming','Domed detail','gold-monogram','A clear dimensional finish is applied to a selected part of the artwork.','Selected compatible stocks','Finish area, shape and surface need an individual assessment.'),
    ('nfc','NFC integration','rounded-monogram','A selected card construction can include an NFC chip for a digital destination.','Selected cotton, PVC and metal constructions','Chip type, placement, destination and compatibility need confirmation.'),
    ('engraving','Laser engraving','silver-on-charcoal','A laser-marked detail is planned around the selected metal and surface treatment.','Selected metal stocks','Supply vector artwork and discuss the final mark colour and contrast.'),
    ('etching','Etching','navy-silver-line','A recessed metal detail creates a different relationship between the mark and surface.','Selected metal stocks','Depth, line weight, surface and any colour infill need confirmation.'),
    ('metalprint','Printing on metal','white-type-charcoal','Printed artwork can introduce colour and information to a metal card.','Selected metal stocks','Share the colour artwork and identify any areas intended to remain exposed metal.'),
    ('screen','Screen printing','dark-type-contrast','A screen-printed colour direction is prepared for the selected card surface.','Selected metal stocks','Colour references, coverage and fine detail are reviewed with your artwork.'),
    ('inkcoat','Ink coating','silver-on-charcoal','A surface colour treatment is considered together with the metal and printed detail.','Selected metal stocks','Confirm the desired surface colour, coverage and finishing sequence.'),
    ('lasernumber','Laser numbering','silver-edge-stack','Variable laser-marked numbers can identify individual cards within a production run.','Selected PVC and metal stocks','Provide the numbering format, sequence and placement for review.'),
    ('numbering','Printed numbering','rounded-monogram','Individual printed numbers can be included on suitable cards.','Selected PVC and metal stocks','Provide a checked data sequence and confirm the character format and position.')
]
fm={x[0]:x for x in FINISHES}
def finish_placeholder(name):
    return '<div class="sc-finish-placeholder"><img src="/icons/crane-blue.svg" alt=""><span>'+E(name)+'</span><small>Sample photography to follow</small></div>'
def finish_grid(ids=None):
    items=[fm[x] for x in (ids or [x[0] for x in FINISHES[:8]])]
    cards=[]
    for id,name,pic,desc,stock,note in items:
        ref=finish_refs.get(id)
        if ref:
            item=card(ref['images'][0]['path'],name,desc,'/finishes/'+id+'/')
            if id=='letterpress':item=item.replace('<div class="sc-card-copy">','<div class="sc-card-copy"><p class="sc-photo-caption">Cotton deboss reference · surface illustration</p>')
            cards.append(item)
        else:
            cards.append('<a class="sc-card" href="/finishes/'+id+'/"><div class="sc-card-photo">'+finish_placeholder(name)+'</div><div class="sc-card-copy"><h3>'+name+'</h3><p>'+desc+'</p><span class="sc-card-link">Explore ↗</span></div></a>')
    return '<div class="sc-grid sc-four sc-finish-grid">'+''.join(cards)+'</div>'

NAV=[
 ('cotton','Cotton Cardstock',[
  ('COTTON CARDSTOCK',[('Explore cotton cardstock','/materials/cotton/'),('300–700 gsm paper range','/materials/cotton/#paper-range'),('Letterpress cotton cards','/business-cards/letterpress/')]),
  ('COTTON COMBINATIONS',[('Cotton + hot foil','/business-cards/foil/'),('Cotton + blind deboss','/business-cards/blind-deboss/'),('Cotton + painted edges','/business-cards/painted-edge/'),('Layered cotton','/business-cards/duplex/')]),
  ('GET STARTED',[('Configure your cotton card','/configure/?material=cotton'),('Cotton sample references','/samples/paper-and-impression/'),('Cotton card prices','/pricing/')])],'quiet-relief','/materials/cotton/'),
 ('other','Other Materials',[
  ('OTHER MATERIALS',[('Explore other materials','/other-materials/'),('Uncoated fine paper','/materials/uncoated/'),('Coated & laminated','/materials/laminated/'),('PVC cards','/materials/pvc/'),('Metal cards','/materials/metal/')]),
  ('OTHER PRINT',[('Postcards & invitations','/print/postcards/'),('Stickers & labels','/print/stickers/'),('Brochures & flyers','/print/brochures/'),('Paper sleeves','/print/paper-sleeves/')]),
  ('COMPARE & CHOOSE',[('Material comparison','/materials/'),('Paper finder','/paper-finder/'),('Prices & quotations','/pricing/')])],'editorial-type','/other-materials/'),
 ('finishes','Finishes',[
  ('FOR COTTON',[(fm[x][1],'/finishes/'+x+'/') for x in ['letterpress','foil','deboss','emboss']]),
  ('SHAPE & STRUCTURE',[(fm[x][1],'/finishes/'+x+'/') for x in ['edge','duplex','diecut','laser']]),
  ('MORE FINISHES',[('All finishing options','/craft/'),('Raised spot UV','/finishes/raiseduv/'),('Flat spot UV','/finishes/flatuv/'),('Cold foil','/finishes/coldfoil/')])],'gold-crest-closeup','/craft/'),
 ('work','Samples & Work',[
  ('FEEL & COMPARE',[('Free Sample Kit','/sample-kit/'),('Sample collections','/samples/'),('Cotton impressions','/samples/paper-and-impression/'),('Saved sample selection','/configure/?request=samples')]),
  ('PHOTOGRAPHED WORK',[('Selected cases','/cases/'),('Full photo archive','/work/'),('Foil & metallic details','/samples/dark-metallic-gallery/')]),
  ('MAKE IT YOURS',[('Prepare your artwork','/guide/'),('Online designer','/design/'),('Discuss a project','/contact/')])],'gold-crest-pair','/cases/'),
 ('studio','Studio',[
  ('LACQUERA',[('Our story','/studio/'),('Letterpress in motion','/process/'),('Design help','/design/'),('Contact','/contact/')]),
  ('USEFUL INFORMATION',[('Artwork & FAQs','/guide/'),('Delivery & ordering','/delivery/'),('Pricing guide','/pricing/')]),
  ('YOUR PROJECT',[('Request a quote','/configure/'),('Free Sample Kit','/sample-kit/'),('Talk to the studio','/contact/')])],'navy-linework','/studio/')]
def navlinks(items):return ''.join(f'<a href="{url}">{label}<span aria-hidden="true">↗</span></a>' for label,url in items)
HOME_PRODUCT_NAV=[
    ('Business cards','/business-cards/',[
        ('Cotton cardstock','/materials/cotton/'),('Fine paper','/materials/uncoated/'),
        ('Laminated paper','/materials/laminated/'),('PVC cards','/materials/pvc/'),('Metal cards','/materials/metal/')]),
    ('Cards & invitations','/cards-and-postcards/',[
        ('Postcards','/print/postcards/'),('Invitations','/print/invitations/'),('Thank-you cards','/print/thank-you-cards/')]),
    ('Flyers & brochures','/flyers-and-brochures/',[
        ('Flyers','/print/flyers/'),('Brochures','/print/brochures/')]),
    ('Stickers & labels','/stickers-and-labels/',[
        ('Sticker printing','/print/stickers/')]),
    ('Sleeves & envelopes','/sleeves-envelopes-invitations/',[
        ('Paper sleeves','/print/paper-sleeves/'),('Custom envelopes','/sleeves-envelopes-invitations/custom-envelopes/'),
        ('Pocket folders','/sleeves-envelopes-invitations/pocket-folders/')]),
]
HOME_HELP_NAV=[
    ('Our studio','/studio/'),('Selected work','/cases/'),('Photo archive','/work/'),
    ('Sample collections','/samples/'),('Artwork & FAQs','/guide/'),('Prices','/pricing/'),
    ('Delivery','/delivery/'),('Contact','/contact/'),
]
def compact_home_header(s):
    def links(items):
        return ''.join(f'<a href="{E(url)}">{E(label)}</a>' for label,url in items)
    groups=''.join(
        f'<section class="compact-product-group"><h2><a class="compact-category-title" href="{hub}">{E(label)}<span aria-hidden="true">↗</span></a></h2>'+links(items)+'</section>'
        for label,hub,items in HOME_PRODUCT_NAV)
    desktop='<nav class="desktop-nav" aria-label="Main navigation"><div class="compact-nav-group"><button class="compact-nav-trigger compact-products-trigger" type="button" aria-expanded="false" aria-controls="home-products">Products<span aria-hidden="true">⌄</span></button><div id="home-products" class="compact-nav-panel compact-products-panel" hidden><div class="compact-products-grid">'+groups+'</div></div></div><a class="compact-nav-link" href="/craft/">Finishes</a><a class="compact-nav-link" href="/design/">Design online</a><div class="compact-nav-group"><button class="compact-nav-trigger" type="button" aria-expanded="false" aria-controls="home-help">Studio &amp; help<span aria-hidden="true">⌄</span></button><div id="home-help" class="compact-nav-panel compact-help-panel" hidden>'+links(HOME_HELP_NAV)+'</div></div></nav>'
    s,count=re.subn(r'<nav class="desktop-nav"[^>]*>.*?</nav>',lambda _:desktop,s,count=1,flags=re.S)
    if count!=1:raise ValueError('Expected one homepage desktop navigation')
    mobile='<nav id="home-menu" class="compact-mobile-menu" aria-label="Mobile navigation" hidden><p class="compact-mobile-label">Products</p>'
    for label,hub,items in HOME_PRODUCT_NAV:
        mobile+=f'<details class="compact-product-category" name="home-navigation"><summary>{E(label)}<span aria-hidden="true">+</span></summary><div>'+links([('View all '+label.lower(),hub)]+items)+'</div></details>'
    mobile+='<div class="compact-mobile-utilities">'+links([('Finishes','/craft/'),('Design online','/design/'),('Free sample kit','/sample-kit/')])+'</div><details class="compact-mobile-help" name="home-navigation"><summary>Studio &amp; help<span aria-hidden="true">+</span></summary><div>'+links(HOME_HELP_NAV)+'</div></details></nav>'
    s,count=re.subn(r'<nav id="(?:site-menu|home-menu)"[^>]*>.*?</nav>',lambda _:mobile,s,count=1,flags=re.S)
    if count!=1:raise ValueError('Expected one homepage mobile navigation')
    s,count=re.subn(r'<button class="(?:menu-toggle|compact-menu-toggle)"[^>]*>.*?</button>',
        '<button class="compact-menu-toggle" type="button" aria-expanded="false" aria-controls="home-menu">Menu<span aria-hidden="true">+</span></button>',s,count=1,flags=re.S)
    if count!=1:raise ValueError('Expected one homepage menu toggle')
    if 'data-home-navigation' not in s:s=s.replace('<header ', '<header data-home-navigation ',1)
    if 'class="account-entry"' not in s:
        s=s.replace('<div class="header-actions">','<div class="header-actions"><a class="account-entry" href="/account/" aria-label="Your account"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/></svg></a>',1)
    if '/home-navigation.js' not in s:s=s.replace('</body>','<script src="/home-navigation.js?v=1" defer></script></body>',1)
    return s

def header(home=False):
    s='<div class="sc-announcement">Cotton cardstock. Hand-mixed ink. Letterpress, one colour at a time.</div><a class="skip-link" href="#main">Skip to content</a><header class="inner-header commerce-header sc-header'+(' site-header home-header' if home else '')+'"><a class="inner-brand" href="/" aria-label="Lacquera home"><span class="brand-lockup"><img src="/brand/lacquera-lockup.svg?v=42" alt="Lacquera" width="139" height="26"></span></a><nav class="desktop-nav" aria-label="Main navigation">'
    for id,label,cols,pic,url in NAV:
        s+=f'<div class="nav-group"><button class="nav-trigger" aria-expanded="false" aria-controls="mega-{id}">{label}<span aria-hidden="true">⌄</span></button><section class="mega-panel" id="mega-{id}" aria-label="{label}" hidden><div class="mega-inner">'
        s+=''.join('<div class="mega-column"><span class="kicker">'+title+'</span>'+navlinks(items)+'</div>' for title,items in cols)
        s+=f'<a class="mega-feature" href="{url}">'+image(pic)+'<span>Explore '+label+' ↗</span></a></div><div class="mega-bottom"><span>CHOOSE THE PAPER. MAKE IT YOURS.</span><a href="/configure/?material=cotton">Configure & quote ↗</a><a href="/sample-kit/">Free sample kit ↗</a></div></section></div>'
    s+='</nav><div class="header-actions"><a class="header-quote" href="/sample-kit/">Free sample kit ↗</a><button class="menu-toggle" type="button" aria-expanded="false" aria-controls="site-menu">Menu <span>＋</span></button></div></header><nav id="site-menu" class="site-menu commerce-mobile" aria-label="All pages" hidden>'
    for _,label,cols,_,_ in NAV:s+='<details><summary>'+label+'<span>＋</span></summary>'+''.join('<div><span class="kicker">'+title+'</span>'+navlinks(items)+'</div>' for title,items in cols)+'</details>'
    return s+'<a class="solid-link" href="/configure/?material=cotton">Configure & request a quote ↗</a></nav>'
def footer(home=False):
    cols=[('COTTON CARDSTOCK',[('Cotton paper range','/materials/cotton/'),('Letterpress cotton cards','/business-cards/letterpress/'),('Cotton + foil','/business-cards/foil/'),('Cotton + blind deboss','/business-cards/blind-deboss/'),('Cotton sample collection','/samples/paper-and-impression/')]),('EXPLORE',[('Other Materials','/other-materials/'),('Finishes','/craft/'),('Photo archive','/work/'),('Other printed pieces','/print/')]),('GET STARTED',[('Configure & quote','/configure/?material=cotton'),('Free Sample Kit','/sample-kit/'),('Online designer','/design/'),('Artwork guide','/guide/')]),('THE STUDIO',[('About Lacquera','/studio/'),('Making & ordering','/process/'),('Delivery','/delivery/'),('Contact','/contact/')])]
    socials={'instagram':'Instagram','facebook':'Facebook','xiaohongshu':'RED','x':'X','telegram':'Telegram'}
    replay='<div class="opening-replay-row"><button id="replay-intro" type="button">Replay the opening ↗</button></div>' if home else ''
    return '<footer class="commerce-footer sc-footer"><div class="sc-wrap"><div class="sc-footer-main"><div class="sc-footer-brand"><a href="/" class="inner-brand"><span class="brand-lockup"><img src="/brand/lacquera-lockup-light.svg?v=42" alt="Lacquera" width="139" height="26"></span></a><p>Cotton cardstock & letterpress.<br>Made with care since 2021.</p><a href="mailto:lacqueras@gmail.com">lacqueras@gmail.com</a><div class="social-icons">'+''.join(f'<a href="{E(url)}" data-social="{id}" target="_blank" rel="noopener noreferrer" aria-label="Lacquera on {socials[id]}" title="{socials[id]}"><span class="social-glyph" style="--icon:url(/icons/{id}.svg)" aria-hidden="true"></span></a>' for id,url in catalog['socials'].items())+'<a href="https://wa.me/8615729216219" data-social="whatsapp" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" title="WhatsApp"><span class="social-glyph" style="--icon:url(/icons/whatsapp.svg)" aria-hidden="true"></span></a></div><button class="crane-play" aria-label="Let the paper crane fly"><img src="/icons/crane-light.svg" alt=""></button></div><div class="commerce-footer-columns">'+''.join('<section><h3>'+title+'</h3>'+navlinks(items)+'</section>' for title,items in cols)+'</div></div>'+replay+'<div class="footer-small"><span>© 2021–2026 Lacquera</span><a href="/privacy/">Privacy</a><a href="/terms/">Ordering terms</a><a href="/admin/">Studio login</a>'+'</div></div></footer>'

COMMON_FAQ=[
 ('How do I order custom cotton business cards?','Choose a cotton stock, size, ink colours and finishes in the configurator. Send your request to the studio. We confirm the artwork, written specification, price and delivery before production.'),
 ('Why does a second colour change the price?','Our letterpress colours are mixed and adjusted by hand. Each colour is printed separately, adding another press setup and printing pass.'),
 ('Can I see physical samples?','Our standard sample kit is free. Tell us your delivery destination so we can confirm shipping costs and available contents. You can also save photographed references to discuss with the studio.'),
 ('Can I combine foil, debossing and painted edges?','Selected combinations are available. The paper, thickness, artwork and reverse-side treatment are considered together. Painted edges are not offered on Wilde stocks.'),
 ('Will the printed colour match my screen?','A screen emits light; ink and paper reflect it. Share a Pantone reference or colour direction. The paper shade and surface also affect the appearance of the printed colour.'),
 ('How long will my order take?','Timing depends on the material, artwork, finishing and destination. Share your deadline so production and shipping can be confirmed in your quotation.'),
 ('Do I need finished artwork?','You can begin with a finished file, a logo or a starting idea. Tell us what you have and use design assistance if the layout or finishing artwork needs development.'),
 ('What do the website prices include?','Published prices are in USD and exclude tax and shipping. Clear configurations show the documented price; conflicting or unconfirmed options need a personal quotation.')]

def gallery(pics,caption='PHOTOGRAPHED WORK / MOVE TO INSPECT'):
    pics=list(dict.fromkeys(safe_id(x) for x in pics))
    first=pics[0]
    def src(pic):return '/library/'+photo_map[pic]['filename'] if pic in photo_map else pic
    return '<div class="sc-product-gallery" data-gallery><div class="sc-gallery-thumbs" role="group" aria-label="Choose a product photograph">'+''.join(f'<button type="button" data-gallery-image="{src(p)}" data-gallery-alt="{E(photo_map[p]["description"] if p in photo_map else reference_images[p]["alt"] if p in reference_images else "Lacquera cotton cardstock visualization")}" aria-label="View photograph {i+1}" aria-pressed="{str(i==0).lower()}">'+image(p)+'</button>' for i,p in enumerate(pics))+'</div><div><div class="sc-gallery-stage" data-inspect>'+image(first,eager=True)+'<span class="sc-lens" aria-hidden="true"></span><div class="sc-gallery-arrows"><button type="button" data-gallery-prev aria-label="Previous photograph">‹</button><button type="button" data-gallery-next aria-label="Next photograph">›</button></div></div><p class="sc-image-note">'+caption+'</p></div></div>'
def film():
    return '<div class="sc-film"><video controls muted playsinline preload="none" poster="/letterpress/press-motion-horizontal-poster.webp" aria-label="A working letterpress machine"><source src="/letterpress/press-motion-horizontal.mp4" type="video/mp4"></video><p>Letterpress in motion · silent studio footage</p></div>'
def proof_section():
    return section('proof',head('FROM THE STUDIO','See the making.<br>Look closer at the result.','A working press and photographed print details. Explore the complete design as well as the surface.')+'<div class="sc-proof-grid">'+film()+'<article class="sc-case-feature">'+image('gold-crest-pair')+'<div><p class="sc-eyebrow">PHOTOGRAPHED PROJECT</p><h3>A small mark.<br>A considered surface.</h3><p>Compare the complete composition with the metallic line, texture and reflected light in the close view.</p>'+button('/cases/gold-crest/','View this case',True)+'</div></article></div>')
def sample_section():
    return section('samples','<div class="sc-split sc-kit-promo"><figure class="sc-kit-visual"><img class="sample-kit-photo" src="/images/scenes/sample-kit-hands.jpg" alt="Hands holding colorful printed sample cards over a warm paper surface" loading="lazy" decoding="async" width="1104" height="736"><figcaption>Photographed sample cards · kit contents vary with availability.</figcaption></figure><div><p class="sc-eyebrow">PAPER, IN YOUR HAND</p><h2>The Free Sample Kit.</h2><p>A screen can show the design. Your hand can tell you about the paper. Compare cotton surfaces, print impressions and finishing details before choosing your card.</p><ul class="sc-checks"><li>Cotton paper and material references</li><li>Ink, foil, impression and edge examples</li><li>A starting point for your own specification</li></ul><p class="sc-kit-shipping"><strong>Kit: $0.</strong> Shipping is confirmed for your delivery address.</p>'+button('/sample-kit/','Request your free kit')+'<a class="sc-text-link" href="/samples/">Browse photographed references ↗</a></div></div>','sc-warm')
def design_section():
    return section('design-help','<div class="sc-split"><div><p class="sc-eyebrow">DESIGN ASSISTANCE</p><h2>A logo is<br>a good beginning.</h2><p>Have a logo or an idea, but need a card layout? Design it yourself in our free online designer, then send it straight to print. No account and no design fee.</p>'+button('/design/','Open the designer')+'</div><div class="sc-design-steps"><article><h3>Share the direction.</h3><p>A logo, a reference, a rough layout or a simple brief.</p></article><article><h3>Shape the details.</h3><p>Choose the stock, spacing, colours and finish placement.</p></article><article><h3>Confirm the artwork.</h3><p>Review wording, layout and separate process layers before production.</p></article></div></div>')
def final_paths():
    return section('start',head('YOUR NEXT STEP','Choose where to begin.','Build a specification, compare existing samples, or talk through your design.')+'<div class="sc-grid sc-three sc-paths">'+''.join(f'<a href="{url}"><span class="sc-eyebrow">{label}</span><h3>{title}</h3><p>{text}</p><span aria-hidden="true">↗</span></a>' for label,title,text,url in [('CONFIGURE','Build your cotton card.','Paper, colour and finishing, in one quote request.','/configure/?material=cotton'),('FREE SAMPLE KIT','Feel the possibilities.','The kit is free. Shipping is confirmed for your address.','/sample-kit/'),('ONLINE DESIGNER / FREE','Make the idea clearer.','Design your own business card online, with the print in mind.','/design/')])+'</div>','sc-warm')
def hero_photographs():
    pictures=[
        ('/hero-grey-deboss.jpg','Grey business cards with large blind-debossed lettering on a textured surface.','hero-grey-deboss',1200,1499),
        ('/hero-embossed-green.jpg','Green cotton business card with blind-embossed lettering','hero-embossed-green',564,564),
        ('/library/quiet-relief.jpg','A close view of pale cards with a recessed letterform and a softly textured surface.','',1600,1066),
        ('/library/gold-arc.jpg','A light card pair with a thin gold arc and quiet typographic composition.','',1600,1066),
        ('/library/copper-edge-overlap.jpg','Overlapping business cards showing copper-coloured edges.','',1600,1068),
        ('/library/peach-surface.jpg','Peach-coloured cards with a visible irregular surface and fine pale lettering.','',1600,1066),
    ]
    images=[]
    for i,(src,alt,cls,width,height) in enumerate(pictures):
        tag=image(src,alt,cls=('is-active '+cls).strip() if i==0 else cls,eager=i==0)
        images.append(tag[:-1]+f' width="{width}" height="{height}">')
    dots=''.join(f'<button type="button" data-hero-slide="{i}" aria-label="Show photograph {i+1}" aria-pressed="{str(i==0).lower()}"></button>' for i in range(len(pictures)))
    return '<div class="sc-hero-slides">'+''.join(images)+'</div>', '<div class="sc-hero-dots" role="group" aria-label="Homepage photographs">'+dots+'</div>'

def refresh_home_hero():
    path=P/'index.html'
    s=path.read_text()
    slides,dots=hero_photographs()
    for cls,markup in [('sc-hero-slides',slides),('sc-hero-dots',dots)]:
        s,count=re.subn(r'<div class="'+cls+r'"[^>]*>.*?</div>',lambda _:markup,s,count=1,flags=re.S)
        if count!=1:raise ValueError('Expected one homepage '+cls)
    s=re.sub(r'/showroom.js\?v=\d+','/showroom.js?v=36',s)
    path.write_text(s)

def home_product_photographs(text):
    section=re.search(r'<section id="products"[^>]*>.*?</section>',text,re.S)
    if not section:raise ValueError('Expected the homepage products section')
    content=section[0]
    pictures=[
        ('/materials/cotton/','/images/home-cotton-cardstock.jpg','White cotton business card with black typography and large blind-debossed lettering.',1200,1200),
        ('/business-cards/letterpress/','/images/home-letterpress.jpg','Grey business cards with black typography and orange painted edges.',1080,1080),
        ('/business-cards/foil/','/images/home-foil.jpg','Grey business card with reflective gold lettering and a recessed ornamental crest.',1200,900),
        ('/business-cards/blind-deboss/','/images/home-blind-deboss.jpg','Pale cotton cards with a recessed mountain illustration and small printed lettering.',564,564),
        ('/samples/paper-and-impression/','/images/home-cotton-samples.jpg','Stacked white cards with bold black typography, blind-debossed lettering and visible layered edges.',1199,795),
        ('/other-materials/','/images/home-other-materials.jpg','Textured white business cards with a black wordmark resting on a stone surface.',736,981),
    ]
    for url,src,alt,width,height in pictures:
        tag=image(src,alt)[:-1]+f' width="{width}" height="{height}">'
        pattern=r'(<a class="sc-card[^"]*" href="'+re.escape(url)+r'"><div class="sc-card-photo">)<img\b[^>]*>'
        content,count=re.subn(pattern,lambda m:m[1]+tag,content)
        if count!=1:raise ValueError('Expected one homepage product card for '+url)
    return text[:section.start()]+content+text[section.end():]

def home():
    old=(P/'index.html').read_text()
    intro=(ROOT/'snippets/intro-v41.html').read_text().strip()
    pending=("<script>try{if(sessionStorage.getItem('lacquera-intro-seen')!=='1'&&!matchMedia('(prefers-reduced-motion: reduce)').matches)"
             "document.documentElement.classList.add('intro-pending')}catch(e){document.documentElement.classList.add('intro-pending')}</script>"
             "<noscript><style>.intro-v41{display:none!important}</style></noscript>")
    slides,dots=hero_photographs()
    hero='<section class="sc-hero" id="top" data-hero-carousel>'+slides+'<div class="sc-wrap"><div class="sc-hero-copy"><p class="sc-eyebrow">COTTON CARDSTOCK / LACQUERA</p><h1 id="hero-title">Soft cotton.<br>Precise colour.<br><em>A lasting impression.</em></h1><p>Custom cotton business cards, printed one colour at a time. Discover tactile paper, hand-mixed ink and finishing that brings your design into focus.</p><div class="sc-actions">'+button('/materials/cotton/','Explore Cotton Cardstock')+button('/design/','Design help',True)+'</div><div class="sc-hero-facts"><span>300–700 gsm cotton range</span><span>Hand-mixed ink</span><span>Since 2021</span></div></div></div>'+dots+'</section>'
    products=[('quiet-relief','Cotton Cardstock','Our core collection. Compare five cotton weights and a naturally tactile surface.','/materials/cotton/'),('blue-print-stack','Cotton + Letterpress','Individually mixed ink. Each colour printed in its own pass.','/business-cards/letterpress/'),('gold-crest-closeup','Cotton + Foil','A metallic detail against the quiet texture of cotton.','/business-cards/foil/'),('white-relief-symbols','Cotton + Blind Deboss','An uninked mark, shaped by pressure and revealed by light.','/business-cards/blind-deboss/'),('warm-ivory','Cotton Sample Collection','Start with paper, weight and finishing references you can compare.','/samples/paper-and-impression/'),('editorial-type','Other Materials','Uncoated fine paper, laminated cards, PVC and metal.','/other-materials/')]
    product=section('products',head('THE CORE COLLECTION','Cotton comes first.','Choose your foundation, then build the impression around your design.')+'<div class="sc-grid sc-three">'+''.join(card(*x) for x in products)+'</div><div class="sc-centered">'+button('/business-cards/','Explore all cotton combinations',True)+'</div>')
    build=''
    finishes=section('finishes',head('COTTON FIRST. EACH FINISH IN ITS PLACE.','Explore the finishing details.','Choose a quiet impression, a change in light or a considered edge. Stock compatibility is shown on each finish page.')+finish_grid()+'<div class="sc-material-panel"><div><p class="sc-eyebrow">OTHER MATERIALS</p><h3>A different surface<br>for a different brief.</h3><p>When cotton is not the right fit, compare natural paper, laminated surfaces, PVC and metal in one place.</p>'+button('/other-materials/','Explore Other Materials',True)+'</div><div class="sc-material-strip">'+''.join(f'<a href="/materials/{id}/">'+image(pic)+f'<span>{label}</span></a>' for id,label,pic in [('uncoated','Fine paper','citron-fibre'),('laminated','Laminated','editorial-type'),('pvc','PVC cards','rounded-black'),('metal','Metal cards','silver-on-charcoal')])+'</div></div>')
    moments=section('moments',head('MADE FOR YOUR NEXT INTRODUCTION','The card has a place in the story.','Explore photographed directions for different identities and ways of presenting your work.')+'<div class="sc-grid sc-three sc-moment-grid">'+''.join(card(*x) for x in [('fine-black-identity','The personal introduction','Typography and a tactile surface, made for a direct handover.','/business-cards/letterpress/'),('gold-line-emblem','The boutique identity','A focused emblem, considered spacing and a small reflective detail.','/business-cards/foil/'),('navy-linework','The design practice','Linework, paper tone and proportion bring an identity together.','/cases/'),('ivory-sleeve-monogram','The complete presentation','Pair a cotton card with a carefully fitted paper sleeve.','/print/paper-sleeves/'),('natural-green-pair','The natural palette','Let paper texture and a limited colour palette carry the design.','/materials/cotton/'),('copper-edge-overlap','The lasting detail','A side profile with colour gives the card another surface to explore.','/business-cards/painted-edge/')])+'</div>')
    steps=[('Choose the paper.','Compare the cotton range and the available paper tones.'),('Select the details.','Choose size, print colours and compatible finishes.'),('Share your artwork.','Send a ready file or tell us what design help you need.'),('Confirm the specification.','Agree the artwork, price, production and delivery details.'),('Print & deliver.','We print to the agreed specification and prepare your order for delivery.')]
    journey=section('how-it-works',head('HOW IT WORKS','From your idea to a cotton card.','A clear specification keeps the artwork, material and quotation together.')+'<div class="sc-journey">'+''.join('<article><span class="sc-step-dot" aria-hidden="true"></span><h3>'+a+'</h3><p>'+b+'</p></article>' for a,b in steps)+'</div>','sc-soft')
    trust=section('trust','<div class="sc-split"><div><p class="sc-eyebrow">LACQUERA / SINCE 2021</p><h2>The craft behind<br>the first impression.</h2><p>Lacquera began in 2021 with a focus on considered paper goods. Cotton letterpress brings that focus into the hand: ink adjusted by hand, each colour printed separately, and finishing chosen around the design.</p>'+button('/process/','Watch the making',True)+'</div><div class="sc-fact-grid"><article><strong>2021</strong><span>The beginning of Lacquera</span></article><article><strong>5 stocks</strong><span>Current cotton paper options</span></article><article><strong>One colour</strong><span>Printed in each letterpress pass</span></article><article><strong>Your design</strong><span>A specification prepared around your artwork</span></article></div></div>','sc-dark')
    body=hero+product+build+proof_section()+finishes+sample_section()+design_section()+moments+journey+trust+section('learn',head('BEFORE YOU CHOOSE','A few useful answers.','Understand the paper and process before you build your quotation.')+faq(COMMON_FAQ))+final_paths()
    body=home_product_photographs(body)
    scripts=['/catalog.js','/library-data.js','/interiors.js','/expansion.js','/studio-chat.js','/chat-motion.js','/project-start.js','/commerce.js','/reference-film.js','/intro-v41.js','/showroom.js']
    s=re.sub(r'<body\b.*',lambda _:'<body class="studio-shell showroom-page showroom-home">'+pending+intro+'<div id="site-content" class="site-content">'+header(True)+'<main id="main">'+body+'</main>'+footer(True)+'</div>'+''.join(f'<script src="{x}?v={VERSION}" defer></script>' for x in scripts)+'</body></html>',old,flags=re.S)
    if '/intro-v41.css' not in s:
        s=s.replace('</head>',f'<link rel="stylesheet" href="/intro-v41.css?v={VERSION}"></head>',1)
    if 'family=Cormorant+Garamond' not in s:s=s.replace('</head>','<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@300;400;500&amp;display=swap"></head>')
    (P/'index.html').write_text(refresh_chat_assets(compact_home_header(s)))

def put(slug,body,title,cls=''):
    if '<h1' not in body:body=re.sub(r'<h2>(.*?)</h2>',r'<h1>\1</h1>',body,count=1,flags=re.S)
    template=(P/'materials/uncoated/index.html').read_text();s=re.sub(r'<main\b.*?</main>',lambda _:'<main id="main">'+body+'</main>',template,count=1,flags=re.S)
    s=re.sub(r'<title>.*?</title>','<title>'+E(title)+' | Lacquera</title>',s,count=1)
    s=re.sub(r'<body\b[^>]*>','<body class="interior-page studio-shell showroom-page '+cls+'">',s,count=1)
    out=P/slug/'index.html';out.parent.mkdir(parents=True,exist_ok=True);out.write_text(s)
def combination_grid():
    return '<div class="sc-grid sc-three">'+''.join(card(*x) for x in [('blue-print-stack','Cotton + Letterpress','Ink mixed by hand; colour pressed into the surface.','/business-cards/letterpress/'),('gold-crest-pair','Cotton + Foil','A reflective mark on an uncoated surface.','/business-cards/foil/'),('white-relief-symbols','Cotton + Blind Deboss','A mark without ink, seen through light and shadow.','/business-cards/blind-deboss/'),('botanical-relief','Cotton + Emboss','A raised detail, with both sides considered.','/finishes/emboss/'),('copper-edge-columns','Cotton + Painted Edges','A band of colour on a compatible thicker stock.','/business-cards/painted-edge/'),('blue-white-pair','Layered Cotton','Two surfaces brought into one card.','/business-cards/duplex/')])+'</div>'
def stock_table():
    return '<div class="sc-table-scroll"><table class="sc-table"><caption>Current cotton cardstock specifications</caption><thead><tr><th>Stock</th><th>Weight</th><th>Approx. thickness</th><th>Painted edges</th><th>Next step</th></tr></thead><tbody>'+''.join(f'<tr><th>{p["name"]}</th><td>{p["weight"]} gsm</td><td>'+('To confirm' if p['thickness']=='TBC' else p['thickness']+' mm')+'</td><td>'+('Available' if p['edge'] else 'Not offered')+f'</td><td><a href="/configure/?material=cotton&amp;paper={p["id"]}">Configure ↗</a></td></tr>' for p in catalog['papers'] if p['family']=='cotton')+'</tbody></table></div>'
def detail_hero(title,desc,pics,material='cotton',note='PHOTOGRAPHED WORK / HOVER TO INSPECT'):
    crumbs='<nav class="sc-breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><a href="/materials/cotton/">Cotton Cardstock</a><span>/</span><span>'+title+'</span></nav>'
    description='<div class="sc-product-description"><h1>'+title+'</h1><div class="sc-product-intro"><p>'+desc+'</p><div class="sc-actions">'+button('/configure/?material='+material,'Configure & request a quote')+button('/design/','Design help',True)+'</div><p class="sc-small">USD pricing follows your configuration. Tax and shipping excluded.</p></div><div class="sc-highlights"><span>Custom artwork</span><span>Written specification</span><span>Sample references</span><span>Since 2021</span></div></div>'
    return '<section class="sc-product-top"><div class="sc-wrap">'+crumbs+'<div class="sc-product-entry">'+gallery(pics,note)+description+'</div></div></section>'

def benefits():
    return section('why-cotton',head('THE MATERIAL','Cotton gives the design a different surface.','The paper is part of the printed result.')+'<div class="sc-grid sc-four sc-benefits">'+''.join('<article><h3>'+a+'</h3><p>'+b+'</p></article>' for a,b in [('Natural texture.','A soft, uncoated surface allows the paper itself to remain visible.'),('A tactile impression.','Printing pressure brings the design into the cotton surface.'),('A considered contrast.','Foil and ink create a different relationship with a matte, textured sheet.'),('A choice of weight.','Compare named stocks from 300 to 700 gsm rather than choosing by weight alone.')])+'</div>')
def audiences():
    cases=[('Design studios','fine-black-identity','A clear typographic layout with room for the cotton texture.'),('Boutique brands','gold-crest-pair','A small emblem and a controlled foil detail on a quiet surface.'),('Creative practices','navy-linework','Linework, paper tone and a deliberately limited colour palette.'),('Personal identities','teal-mark-closeup','A compact mark and considered spacing for an individual introduction.')]
    return section('best-for',head('A DIRECTION FOR YOUR IDENTITY','Find a starting point for your design.','Tap a direction to explore a photographed reference.')+'<div class="sc-audience" data-audience><div class="sc-audience-photo">'+image(cases[0][1])+'<p data-audience-note>'+cases[0][2]+'</p></div><div>'+''.join(f'<button type="button" data-audience-image="/library/{photo_map[pic]["filename"]}" data-audience-alt="{E(photo_map[pic]["description"])}" data-audience-note="{E(note)}" aria-pressed="{str(i==0).lower()}"><strong>{name}</strong><span>{note}</span><i aria-hidden="true">↗</i></button>' for i,(name,pic,note) in enumerate(cases))+'</div></div>','sc-soft')
def comparison():
    return section('compare',head('MATERIAL COMPARISON','Cotton, fine paper or a laminated surface?','Choose the surface around the way you want the card to feel.')+'<div class="sc-table-scroll"><table class="sc-table"><thead><tr><th>Consideration</th><th>Cotton Cardstock</th><th>Uncoated fine paper</th><th>Coated & laminated</th></tr></thead><tbody><tr><th>Surface</th><td>Soft, natural and uncoated</td><td>Natural paper in selected textures</td><td>Smooth, matte, gloss or selected soft-touch surfaces</td></tr><tr><th>Print direction</th><td>Spot-colour letterpress</td><td>Full-colour printing</td><td>Full-colour printing with a surface finish</td></tr><tr><th>Finishing</th><td>Selected foil, impression, edges and layers</td><td>Foil and selected edge options by stock</td><td>Foil and selected UV coatings by stock</td></tr><tr><th>Explore</th><td><a href="/materials/cotton/">Cotton range ↗</a></td><td><a href="/materials/uncoated/">Fine paper ↗</a></td><td><a href="/materials/laminated/">Laminated cards ↗</a></td></tr></tbody></table></div>')
def cotton_page():
    body=detail_hero('Cotton Cardstock Business Cards','A soft, substantial surface for custom letterpress. Explore hand-mixed colour, a pressed impression and finishing chosen around your artwork.',['quiet-relief','gold-crest-pair','copper-edge-columns','teal-mark-closeup','white-relief-symbols'])
    body+=section('cotton-combinations',head('BUILD ON COTTON','Cotton combinations.','Begin with the surface. Add a finish where it gives your design a clear purpose.')+combination_grid())
    body+=section('studio-facts','<div class="sc-grid sc-four sc-benefits">'+''.join('<article><h3>'+a+'</h3><p>'+b+'</p></article>' for a,b in [('Since 2021','Lacquera, focused on paper and impression.'),('Hand-mixed colour','Ink is adjusted by hand for the job.'),('Separate passes','Each colour is printed in its own pass.'),('Sample references','Compare available papers and finishing examples.')])+'</div>','sc-soft')
    body+=proof_section()+audiences()+benefits()+sample_section()+design_section()
    body+=section('other-materials',head('KEEP EXPLORING','Other Materials.','Compare another surface when your brief calls for a different feel.')+'<div class="sc-grid sc-three">'+''.join(card(*x) for x in [('citron-fibre','Uncoated fine paper','Natural texture with a full-colour print direction.','/materials/uncoated/'),('editorial-type','Coated & laminated','A smoother surface with selected protective finishes.','/materials/laminated/'),('silver-on-charcoal','PVC & metal','Alternative materials for a different kind of card.','/other-materials/')])+'</div>')
    body+=section('paper-range',head('THE COTTON RANGE','Five stocks. Your choice of weight.','Gsm is paper weight; it is not a thickness measurement. Compare the named stock, paper tone and intended impression together.')+stock_table()+'<p class="sc-small">Wilde is not offered with painted edges or full-bleed solid ink. Final paper shades and finishing combinations are confirmed in your quotation.</p>')
    body+=comparison()+section('pairings',head('COTTON FINISHES','Build on the surface.','Explore suitable finishing options, with stock and artwork requirements explained.')+finish_grid(['letterpress','foil','deboss','emboss','edge','duplex','diecut','laser']))
    body+=section('quick-answers',head('AT A GLANCE','The essentials, before you choose.')+'<div class="sc-grid sc-four sc-benefits">'+''.join('<article><h3>'+a+'</h3><p>'+b+'</p></article>' for a,b in [('Paper weights','300, 360, 450, 530 and 700 gsm in the current cotton range.'),('Printing','Spot colours mixed by hand, printed one colour at a time.'),('Your artwork','Custom size and separate ink or finishing layers to discuss.'),('Quotation','Based on stock, quantity, size, colours, sides and finishing.')])+'</div>','sc-soft')
    body+=section('faq',head('COTTON CARDSTOCK FAQ','Useful answers before your order.')+faq(COMMON_FAQ))
    body+=section('worth-knowing',head('KEEP LEARNING','Plan the details together.')+'<div class="sc-grid sc-three sc-paths">'+''.join(f'<a href="{u}"><h3>{a}</h3><p>{b}</p><span aria-hidden="true">↗</span></a>' for a,b,u in [('Letterpress in motion','Watch the working press and understand one-colour printing.','/process/'),('Prepare your artwork','Bleed, spacing and separate finishing layers.','/guide/'),('Choose a paper','Compare the surface and compatible details.','/paper-finder/')])+'</div>')
    put('materials/cotton',body,'Cotton Cardstock Business Cards & Letterpress','sc-cotton-product')
def other_materials():
    rows=[('uncoated','Uncoated Fine Paper','citron-fibre','A natural surface for expressive typography, full-colour printing and selected paper textures.'),('laminated','Coated & Laminated Cards','editorial-type','A smooth printed card with gloss, matte or selected soft-touch surfaces.'),('pvc','PVC Cards','rounded-black','A durable plastic format with selected matte, gloss or frosted surfaces.'),('metal','Metal Cards','silver-on-charcoal','A rigid card with selected brushed, matte, mirror or sandblasted surfaces.')]
    body=section('other-materials-intro',head('OTHER MATERIALS','Another surface for your brief.','Cotton cardstock leads our collection. When your design needs a different surface, explore the alternatives below.')+'<div class="sc-grid sc-two">'+''.join(card(pic,title,desc,'/materials/'+id+'/') for id,title,pic,desc in rows)+'</div><div class="sc-centered">'+button('/materials/cotton/','Return to Cotton Cardstock',True)+'</div>')
    put('other-materials',body,'Other Materials — Fine Paper, Laminated, PVC & Metal')
    for id,title,pic,desc in rows:
        stocks=[x for x in catalog['papers'] if x['family']==id]
        extra={'uncoated':['citron-fibre','mountain-ink','warm-ivory'],'laminated':['editorial-type','orange-letterform','iridescent-wordmark'],'pvc':['rounded-black','soft-grey-corners'],'metal':['silver-on-charcoal','navy-silver-line']}[id]
        caption='DESIGN REFERENCES PHOTOGRAPHED ON PAPER / '+id.upper()+' SAMPLES TO CONFIRM' if id in ['pvc','metal'] else 'PHOTOGRAPHED SURFACE REFERENCES / FINAL MATERIAL CONFIRMED WITH YOUR QUOTE'
        b=detail_hero(title,desc,extra,id,caption)
        b+=section('specifications',head('MATERIAL SPECIFICATION','Choose the named stock.','Compare thickness, available surfaces and compatible finishing before sending a quote request.')+'<div class="sc-grid sc-three sc-stock-cards">'+''.join('<article><p class="sc-eyebrow">'+x['name']+'</p><h3>'+x['thickness']+' mm</h3><p>'+', '.join(x['surfaces'])+'</p>'+button('/configure/?material='+id+'&amp;paper='+x['id'],'Configure this stock',True)+'</article>' for x in stocks)+'</div>')
        eligible={f for x in stocks for f in x['finishes']};eligible=[x[0] for x in FINISHES if x[0] in eligible]
        if eligible:b+=section('compatible-finishes',head('COMPATIBLE DIRECTIONS','Explore finishing for this material.','Availability follows the selected stock and artwork.')+finish_grid(eligible))
        b+=sample_section()+section('material-faq',head('BEFORE YOU ORDER','A few practical details.')+faq([('Are these photographs an exact stock specification?','Photographs are visual references for a surface or print direction. The named material, thickness, artwork and finishing are confirmed in your written quotation.'),('How do I compare this with cotton?','Cotton has a soft uncoated surface suited to letterpress. Compare material references and request samples to help choose the surface that fits your design.'),('Can I see the price?','Open the configurator and choose the material, quantity and finishes. Documented configurations show USD amounts; unconfirmed combinations need a personal quotation.')]))+final_paths()
        put('materials/'+id,b,title)
def finish_pages():
    for id,name,pic,desc,stock,note in FINISHES:
        mat='laminated' if id in ['raiseduv','flatuv','coldfoil'] else 'metal' if id in ['engraving','etching','metalprint','screen','inkcoat'] else 'pvc' if id in ['nfc','lasernumber','numbering'] else 'cotton'
        cotton=mat=='cotton'
        caption='DESIGN REFERENCE ON PAPER / '+mat.upper()+' PROCESS AND SAMPLES TO CONFIRM' if mat in ['pvc','metal'] else 'PHOTOGRAPHED FINISH REFERENCE / EXACT STOCK AND PROCESS CONFIRMED IN YOUR QUOTE'
        ref=finish_refs.get(id)
        if ref:
            detail_images=sorted(ref['images'],key=lambda im:im['width']*im['height'],reverse=True)
            caption=''
            if id=='letterpress':caption+=' Source photograph shows a cotton debossed impression; it is not a photograph of our letterpress production.'
            if id=='duplex':caption+=' Multi-board construction reference; the final cotton sheet pairing is confirmed separately.'
            b=detail_hero(name+' Business Cards',desc,[x['path'] for x in detail_images],mat,caption)
        else:
            b=section('finish-intro','<div class="sc-split sc-product-entry"><div>'+finish_placeholder(name)+'</div><div><p class="sc-eyebrow">FINISHES / LACQUERA</p><h1>'+name+' Business Cards</h1><p>'+desc+'</p><p>Sample photographs for this process will be added. Ask the studio to confirm a suitable reference for your project.</p>'+button('/configure/?material='+mat,'Configure & request a quote')+'</div></div>')
        b=b.replace('href="/configure/?material='+mat+'"','href="/configure/?material='+mat+'&amp;finish='+id+'"')
        b+=section('finish-details',head('THE FINISH','How '+name.lower()+' works.',desc)+'<div class="sc-grid sc-two sc-stock-cards"><article><p class="sc-eyebrow">SUITABLE MATERIALS</p><h3>'+stock+'</h3><p>Choose the named material and consider the design on both sides before confirming this finish.</p>'+button('/materials/'+mat+'/','Explore the material',True)+'</article><article><p class="sc-eyebrow">ARTWORK & PLANNING</p><h3>Plan the process in your artwork.</h3><p>'+note+'</p>'+button('/guide/','Artwork preparation',True)+'</article></div>')
        b+=section('finish-combinations',head('KEEP THE DESIGN TOGETHER','One detail, in context.','The card, paper and finishing are assessed as one specification.')+finish_grid(['letterpress','foil','deboss','edge'] if cotton else ['foil','coldfoil','flatuv','raiseduv']))
        b+=section('finish-faq',head('BEFORE YOU CHOOSE','Finishing questions.')+faq([('Can this finish be used on every material?',stock+'. Availability follows the exact stock, artwork and finishing combination. Include your preference in the quote request so we can confirm suitability.'),('What artwork should I provide?',note),('What affects the price?','The finish area, number of sides, quantity, stock and combination of processes affect the quotation. Tax and shipping are excluded from published USD prices.')]))+sample_section()+final_paths()
        put('finishes/'+id,b,name+' Business Cards — Process & Materials')
    body=section('all-finishes',head('PRINT FINISHES','See the detail.<br>Understand the process.','Start with letterpress on cotton, then compare the finishing options. Each page explains the effect, stock compatibility and artwork needs.')+finish_grid([x[0] for x in FINISHES]))+section('finish-planning',head('PLAN THE SPECIFICATION','Choose cotton first. Then choose the details.')+button('/materials/cotton/','Explore Cotton Cardstock')+button('/other-materials/','Compare Other Materials',True))+final_paths()
    put('craft',body,'Business Card Finishes — Letterpress, Foil, Deboss & Edges')
    combinations={'letterpress':'letterpress','foil':'foil','blind-deboss':'deboss','painted-edge':'edge','duplex':'duplex'}
    for slug,id in combinations.items():
        s=(P/'finishes'/id/'index.html').read_text().replace('<h1>'+fm[id][1]+' Business Cards</h1>','<h1>Cotton Cardstock + '+fm[id][1]+'</h1>')
        (P/'business-cards'/slug/'index.html').write_text(s)
    put('business-cards',section('cotton-collection',head('COTTON CARDSTOCK / BUSINESS CARDS','The cotton collection.','Explore the core paper range and the details you can build on it.')+'<div class="sc-cotton-feature">'+image('quiet-relief')+'<div><p class="sc-eyebrow">OUR SIGNATURE MATERIAL</p><h2>Cotton Cardstock</h2><p>Five named stocks, from 300 to 700 gsm. Ink mixed by hand and printed one colour at a time.</p>'+button('/materials/cotton/','Explore the cotton range')+'</div></div>'+combination_grid())+section('other-materials',head('LOOKING FOR ANOTHER SURFACE?','Other Materials.')+button('/other-materials/','Explore Other Materials',True))+final_paths(),'Cotton Cardstock Business Cards — The Collection')
    put('materials',section('material-library',head('THE MATERIAL LIBRARY','Cotton at the centre.','Our core collection is cotton cardstock. Explore it first, or compare another material for a different brief.')+'<div class="sc-cotton-feature">'+image('quiet-relief')+'<div><p class="sc-eyebrow">COTTON CARDSTOCK</p><h2>Soft paper.<br>Precise impression.</h2><p>Compare the named cotton stocks, surfaces and compatible finishes.</p>'+button('/materials/cotton/','Explore Cotton Cardstock')+'</div></div><div class="sc-centered">'+button('/other-materials/','Compare Other Materials',True)+'</div>')+comparison(),'Cotton Cardstock & Other Materials — Paper Library')

def case_pages():
    studies=[
     ('spectrum-lettering','Iridescent lettering',['iridescent-wordmark'],'Reflective lettering changes with the light on a quiet, pale surface. Consider the size of the wordmark and the space around it.'),
     ('gold-crest','Gold on ivory',['gold-arc'],'An ivory card with a fine metallic arc. The reflective line is kept separate from the main information, leaving room for the surface.'),
     ('dark-map','Ornament after dark',['dark-ornament'],'An ornamental dark card with bold lettering. Contrast comes from the printed pattern, the letterforms and the areas left quiet.'),
     ('blue-white-emblem','A blue and white pairing',['blue-white-pair','blue-white-emblem-detail'],'The complete pairing and the closer emblem view show the same identity. Compare the fine outlined mark against the dark and light surfaces.'),
     ('copper-edge','Colour in the profile',['copper-edge-columns','copper-edge-overlap'],'Upright stacks and overlapping cards show the same copper-coloured edge direction. The side profile becomes another part of the design.'),
     ('teal-mark','A natural green direction',['sage-impression'],'A pale and green pairing, with a quiet recessed mark on the green face. Consider paper tone and impression as a single design decision.'),
     ('rounded-contrast','Rounded contrast',['rounded-contrast-closeup'],'A close view of a navy and white card pairing. Rounded corners repeat across the identity while the text remains deliberately restrained.'),
     ('illustrated-colour','An illustrated identity',['orange-illustration-closeup'],'Orange colour and black linework give this card a distinctive graphic direction. The layout keeps the contact information separate from the illustration.')]
    for slug,title,pics,desc in studies:
        b='<section class="sc-product-top"><div class="sc-wrap"><nav class="sc-breadcrumbs" aria-label="Breadcrumb"><a href="/cases/">Photographed work</a><span>/</span><span>'+title+'</span></nav><h1>'+title+'</h1>'+gallery(pics)+'<div class="sc-product-intro"><p>'+desc+'</p><p class="sc-small">Photographed print references. Your own stock, artwork and finishing are confirmed separately.</p>'+button('/configure/?material=cotton','Build your own direction')+'</div></div></section>'
        b+=section('consider-the-details',head('FROM REFERENCE TO YOUR CARD','Take a detail. Make it your own.','Use the photograph to discuss the colour, composition or finishing you have in mind. We prepare the specification around your own artwork.')+finish_grid(['letterpress','foil','deboss','edge']))+sample_section()
        put('cases/'+slug,b,title+' — Photographed Print Study')
    put('cases',section('case-studies',head('PHOTOGRAPHED PRINT WORK','Different designs. A closer look.','Explore complete designs and selected details from our photo archive. Each study is a starting point for a conversation about your own print.')+'<div class="sc-grid sc-three">'+''.join(card(pics[0],title,desc,'/cases/'+slug+'/') for slug,title,pics,desc in studies)+'</div>')+final_paths(),'Business Card Cases — Cotton, Foil & Print Details')

def commercial_pages():
    pics=['/images/scenes/sample-kit-hands.jpg','quiet-relief','gold-crest-closeup','copper-edge-columns','blue-white-pair']
    intro='<section class="sc-product-top sc-kit-page"><div class="sc-wrap"><nav class="sc-breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><span>Free Sample Kit</span></nav><div class="sc-kit-heading"><p class="sc-eyebrow">BEFORE YOU CHOOSE YOUR CARD</p><h1>The Free Sample Kit.</h1><p>Paper has a feel. Finishing has a depth. Start with something you can hold.</p></div><div class="sc-kit-overview"><div>'+gallery(pics,'Branded kit illustration and photographed material references. Available kit contents vary.')+'</div><div class="sc-kit-contents"><h2>From the screen<br>to your hand.</h2><p>Explore selected cotton paper and finishing references, then use what you discover to plan your own card.</p><article><h3>Cotton & paper.</h3><p>Compare surfaces, weight and how the stock feels.</p></article><article><h3>Ink & impression.</h3><p>See the relationship between colour, recessed detail and the paper.</p></article><article><h3>Foil, edges & layers.</h3><p>Look at reflected light, the cut edge and the construction of a card.</p></article><p class="sc-kit-shipping"><strong>The kit is free.</strong> Shipping is quoted for your delivery address before we arrange dispatch.</p>'+button('#request-kit','Request your free kit')+'</div></div></div></section>'
    form='<div class="sc-split sc-kit-request"><div><p class="sc-eyebrow">YOUR FREE SAMPLE KIT</p><h2>Tell us where<br>it is going.</h2><p>We will confirm available contents and the shipping cost with you. Sending this request does not place a paid order.</p><p class="sc-kit-shipping"><strong>Kit: $0.</strong><br>Shipping: confirmed by destination.</p></div><form id="sample-kit-form"><input type="hidden" name="request" value="free-sample-kit"><div class="sc-form-pair"><label>Your name<input name="name" autocomplete="name" maxlength="100" required></label><label>Email<input name="email" type="email" autocomplete="email" maxlength="160" required></label></div><div class="sc-form-pair"><label>Country / region<input name="country" autocomplete="country-name" maxlength="100" required></label><label>City<input name="city" autocomplete="address-level2" maxlength="100"></label></div><div class="sc-form-pair"><label>Postal code <span>(optional)</span><input name="postal" autocomplete="postal-code" maxlength="30"></label><label>Interested in<select name="interest"><option>Cotton & letterpress</option><option>Foil & impression</option><option>Edges & layered cards</option><option>A selection of materials</option></select></label></div><label>Anything to include? <span>(optional)</span><textarea name="message" rows="4" maxlength="1500" placeholder="A finish, a paper direction or a project you have in mind."></textarea></label><button type="submit" class="sc-button" data-kit-submit>Request the free kit <span aria-hidden="true">↗</span></button><p class="sc-small">We use these details to respond about your sample request and shipping. <a href="/privacy/">Privacy</a></p><p data-kit-status role="status" aria-live="polite"></p></form></div>'
    kitfaq=[('Is the sample kit free?','Yes. The standard kit is free. Shipping is confirmed separately for your delivery address before dispatch.'),('What is included?','A selection of available material and finishing references. Contents vary; photographs illustrate directions rather than a guaranteed list of pieces.'),('Can I request a particular finish?','Add the finish to your request. We confirm whether a suitable sample is available.'),('Do I need to order cards first?','No. You can begin with a sample request and discuss your specification afterwards.')]
    put('sample-kit',intro+section('request-kit',form,'sc-warm')+section('sample-kit-faq',head('BEFORE IT ARRIVES','A few sample questions.')+faq(kitfaq)),'Free Sample Kit — Cotton Paper & Print Finishes','sc-kit-page')
    design=section('design-service',head('BUSINESS CARD DESIGN ASSISTANCE','Your identity.<br>Ready for the card.','Bring a logo or a direction. We can help shape a business card layout with the paper and printing process in mind.')+'<div class="sc-split sc-design-offer"><div>'+image('/brand-study/original-cotton-card.svg','Lacquera branded cotton card artwork, a design illustration.')+'</div><div><p class="sc-eyebrow">LACQUERA DESIGN ASSISTANCE</p><p class="sc-service-price">$49.99 <span>USD</span></p><h2>A considered card layout.</h2><p>Typography, spacing and the placement of your logo and details, planned around the chosen material and finishing.</p><ul class="sc-checks"><li>Share your logo, wording and design direction</li><li>Develop the business card layout</li><li>Prepare printing and finishing artwork together</li></ul><p class="sc-small">The fee covers one business card layout. Printing, tax and shipping are separate. Additional layouts or other design scope are confirmed before work begins.</p>'+button('/configure/?material=cotton&amp;artwork=help','Start with design help')+'<a class="sc-text-link" href="/guide/">Already have artwork? See the file guide ↗</a></div></div>')
    put('design',design+sample_section()+final_paths(),'Free Online Business Card Designer')
    archive=P/'samples/index.html';s=archive.read_text();s=re.sub(r'<section class="sc-archive-kit".*?</section>','',s,flags=re.S);s=s.replace('<main id="main">','<main id="main"><section class="sc-archive-kit"><div class="sc-wrap"><div><p class="sc-eyebrow">THE FREE SAMPLE KIT</p><h2>Make paper part of the decision.</h2><p>Request the free kit, then browse individual photographed references below. Shipping is confirmed for your address.</p></div>'+button('/sample-kit/','Get the free sample kit')+'</div></section>',1);archive.write_text(s)

def english(text):
    # Attribute translations are discarded; the English source remains authoritative.
    text=re.sub(r'\sdata-zh="[^"]*"','',text)
    text=re.sub(r'<(?:span|i)>\s*(?:漆域|轻触展开)\s*</(?:span|i)>','',text)
    text=text.replace('Lacquera 漆域','Lacquera').replace('Lacquera · 漆域','Lacquera').replace('Lacquera<span>漆域</span>','Lacquera')
    text=text.replace('小红书','RED').replace('千纸鹤','paper crane').replace('漆域','')
    text=re.sub(r'lang="zh(?:-CN)?"','lang="en"',text)
    return text
def curate_photos(text):
    # Archive cards are curated; older reference routes keep a nearby English-facing direction.
    text=re.sub(r'<article class="sample-photo-card"[^>]*data-photo-id="([^"]+)".*?</article>',lambda m:m[0] if m[1] in safe_ids else '',text,flags=re.S)
    for old,new in replacement.items():
        a=photo_map[old];b=photo_map[new]
        for key in ['filename','thumbnail']:text=text.replace('/library/'+a[key],'/library/'+b[key])
    for name,new in [('letterpress.jpg','quiet-relief'),('impression.jpg','white-on-white'),('blush.jpg','peach-surface')]:text=text.replace('/photos/'+name,'/library/'+photo_map[new]['filename'])
    def alt(m):
        tag=m[0];src=re.search(r'src="/library/(?:thumbs/)?([^"/]+)"',tag)
        if not src:return tag
        p=next((x for x in photos if x['filename']==src[1]),None)
        if not p:return tag
        return re.sub(r'alt="[^"]*"','alt="'+E(p['description'],quote=True)+'"',tag)
    text=re.sub(r'<img\b[^>]*>',alt,text)
    def dimensions(m):
        tag=m[0];src=re.search(r'src="([^"]+)"',tag)
        if not src:return tag
        size=image_sizes.get('/'+src[1].lstrip('/').split('?')[0])
        if not size:return tag
        tag=re.sub(r'\s(?:width|height)="[^"]*"','',tag)
        return tag[:-1]+f' width="{size[0]}" height="{size[1]}">'
    text=re.sub(r'<img\b[^>]*>',dimensions,text)
    text=re.sub(r'98 (?=REFERENCES|STUDIES|PHOTOGRAPHS|photographs|photographed)',str(len(safe_ids))+' ',text)
    by_collection={c['id']:c for c in collections}
    text=re.sub(r'(<button\b[^>]*data-add-collection="([^"]+)"[^>]*>).*?(</button>)',lambda m:m[1]+'Add all '+str(len(by_collection[m[2]]['photos']))+' references ＋'+m[3] if m[2] in by_collection else m[0],text,flags=re.S)
    return text
def refresh_chat_assets(s):
    if not all(re.search(r'<script\b[^>]*src="/'+name+r'\.js(?:\?[^"]*)?"',s) for name in ('studio-chat','chat-motion')):
        return s
    s=re.sub(r'(/chat-motion\.js)(?:\?[^"]*)?(?=")',r'\1?v='+CHAT_VERSION,s)
    stylesheet=f'<link rel="stylesheet" href="/chat-motion.css?v={CHAT_VERSION}">'
    pattern=r'<link rel="stylesheet" href="/chat-motion\.css(?:\?[^"]*)?">'
    if re.search(pattern,s):
        s=re.sub(pattern,stylesheet,s)
    else:
        s=s.replace('</head>',stylesheet+'</head>',1)
    return s

def shared_shell(s,home_page=False):
    # Replace the existing header + mobile nav as one unit, preserving every main page.
    a=s.find('<div class="sc-announcement"')
    if a<0:a=s.find('<a class="skip-link"')
    b=s.find('<main',a)
    if a>=0 and b>=0:s=s[:a]+header(home_page)+s[b:]
    a=s.find('<footer');b=s.find('</footer>',a)
    if a>=0 and b>=0:s=s[:a]+footer(home_page)+s[b+9:]
    s=re.sub(r'<body\b([^>]*)>',lambda m:'<body'+m[1]+('' if 'showroom-page' in m[1] or 'data-showroom' in m[1] else ' data-showroom="true"')+'>',s,count=1)
    if '/showroom.css' not in s:s=s.replace('</head>',f'<link rel="stylesheet" href="/showroom.css?v={VERSION}"></head>')
    if '/showroom.js' not in s:s=s.replace('</body>',f'<script src="/showroom.js?v={VERSION}" defer></script></body>')
    s=re.sub(r'(href|src)="(styles.css|photos/[^\"]+|crane-mark.svg|site.js[^\"]*)"',lambda m:m[1]+'="/'+m[2]+'"',s)
    s=s.replace('family=Cormorant+Garamond:wght@300;400;500;600&family=DM+Sans:wght@300;400;500;600','family=Manrope:wght@400;500;600;700;800')
    if 'family=Manrope' not in s:s=s.replace('</head>','<link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet"></head>')
    s=re.sub(r'(/(?:admin/admin|admin/login/login|studies/cotton-review)\.js)\?v=\d+',r'\1?v='+VERSION,s)
    s=re.sub(r'(/library-data\.js)\?v=\d+',r'\1?v='+VERSION,s)
    s=re.sub(r'(/(?:showroom|intro-v41)\.(?:css|js))\?v=\d+',r'\1?v='+VERSION,s)
    s=re.sub(r'href="/craft/#(foil|deboss|emboss|edge|diecut|duplex)"',r'href="/finishes/\1/"',s)
    s=s.replace('href="/brand-crane.png"','href="/icons/crane-blue.svg"')
    s=s.replace('<option value="cotton">Cotton paper</option>','<option value="cotton">Cotton Cardstock</option>')
    s=re.sub(r'(<select[^>]*name="material"[^>]*>)(<option value="cotton">.*?</option>)(.*?)(</select>)',lambda m:m[1]+m[2]+'<optgroup label="Other Materials">'+re.sub(r'</?optgroup[^>]*>','',m[3])+'</optgroup>'+m[4],s,flags=re.S)
    if not home_page:s=s.replace('id="samples" class="sc-section sc-warm"','id="samples" class="sc-section sc-dark"')
    if '<form id="config-form"' in s:
        s=re.sub(r'<select name="artwork">.*?</select>','<select name="artwork"><option>Print-ready artwork</option><option>Designed online (free)</option><option>I am exploring materials first</option></select>',s,flags=re.S)
    for asset in ['/studio-chat.js','/pricing.js','/configure.js']:
        s=re.sub(re.escape(asset)+r'\?v=\d+',asset+'?v='+VERSION,s)
    for asset in ['/chat-motion.js','/project-start.js']:
        s=re.sub(r'<script src="'+re.escape(asset)+r'[^\"]*" defer></script>','',s)
    s=s.replace('</body>',f'<script src="/chat-motion.js?v={VERSION}" defer></script><script src="/project-start.js?v={VERSION}" defer></script></body>')
    s=re.sub(r'<link rel="stylesheet" href="/material-showcase.css[^\"]*">','',s)
    for asset in ['/reference-film.css','/project-start.css','/brand-journey.css','/chat-motion.css']:
        s=re.sub(r'<link rel="stylesheet" href="'+re.escape(asset)+r'[^\"]*">','',s)
        s=s.replace('</head>',f'<link rel="stylesheet" href="{asset}?v={VERSION}"></head>')
    s=s.replace('We confirm available pieces, sample charges and shipping before preparing your selection.','The standard kit is free. We confirm available contents and shipping; specific photographed examples are not guaranteed.')
    s=s.replace('Sample availability, charges and delivery are confirmed by the studio.','The standard sample kit is free. Shipping is confirmed for your delivery address.')
    s=s.replace('Sample contents, costs and shipping are confirmed personally.','The standard sample kit is free. Contents depend on availability; shipping is confirmed personally.')
    for name in ['lacquera-wordmark','lacquera-wordmark-light','lacquera-wordmark-paper']:
        s=re.sub(r'(src="/brand/'+name+r'\.svg)(?:\?v=\d+)?(")',r'\1?v='+VERSION+r'\2',s)
    if home_page:s=compact_home_header(s)
    return refresh_chat_assets(curate_photos(english(s)))

DESCRIPTIONS={
 '/':'Custom cotton cardstock business cards by Lacquera. Explore 300–700 gsm stocks, hand-mixed letterpress, foil, debossing and painted edges. Configure a quote.',
 '/materials/cotton/':'Explore Lacquera cotton cardstock business cards: five stocks from 300–700 gsm, hand-mixed spot-colour letterpress, finishing combinations, samples and quotations.',
 '/business-cards/':'Explore Lacquera cotton cardstock business cards and combinations: letterpress, foil, blind deboss, painted edges and layered cotton. Build a personal quotation.',
 '/other-materials/':'Compare Other Materials at Lacquera: uncoated fine paper, coated and laminated cards, PVC and metal. Explore specifications, surfaces and compatible finishing.',
 '/process/':'See letterpress in motion at Lacquera. Learn how hand-mixed ink and one-colour printing passes shape cotton cards, then follow the quotation and ordering journey.',
 '/craft/':'Explore Lacquera business card finishes: letterpress, hot foil, debossing, embossing, painted edges, duplexing, die cutting and stock-specific UV options.',
 '/samples/':'Build a Lacquera sample selection from photographed cotton cardstock, paper textures, print impressions and finishing details. Availability and shipping confirmed personally.',
 '/configure/':'Configure your Lacquera business cards. Choose cotton cardstock or other materials, size, quantity, ink and finishes, then send a complete quotation request.',
 '/guide/':'Prepare artwork for Lacquera business cards: bleed, safe areas, vector finishing layers and useful answers about custom cotton letterpress and quotations.',
 '/pricing/':'Explore documented Lacquera business card prices in USD. Compare paper stocks, quantities and finishing, with tax and shipping confirmed separately.',
 '/studio/':'Meet Lacquera, a paper and letterpress studio established in 2021. Explore cotton cardstock, hand-mixed ink and considered business card finishing.',
 '/design/':'Design your business card online for free at Lacquera: templates, your logo, print-ready bleed and PDF download.',
 '/sample-kit/':'Request a free Lacquera sample kit with cotton paper and finishing references. Kit contents depend on availability; shipping is confirmed for your delivery address.',
 '/contact/':'Contact Lacquera about custom cotton cardstock business cards, paper samples, artwork and quotations by studio chat, email or WhatsApp.'}
class TextReader(HTMLParser):
    def __init__(self):super().__init__();self.text=[];self.skip=0
    def handle_starttag(self,t,a):
        if t in ['script','style']:self.skip+=1
    def handle_endtag(self,t):
        if t in ['script','style']:self.skip=max(0,self.skip-1)
    def handle_data(self,d):
        if not self.skip:self.text.append(d)
def plain(s):
    r=TextReader();r.feed(s);return re.sub(r'\s+',' ',' '.join(r.text)).strip()
def seo(path,s):
    slug='/'+path.relative_to(P).as_posix().removesuffix('index.html')
    if slug=='/404.html' or slug.startswith(('/admin/','/preview/','/account/')):
        if '<meta name="robots"' not in s:s=s.replace('</head>','<meta name="robots" content="noindex,nofollow"></head>')
        return s
    title=plain(re.search(r'<title>(.*?)</title>',s,re.S)[1]).replace(' ·  —',' —')
    title=title.replace('Lacquera ·  ·','Lacquera').replace(' ·  —',' —')
    if slug=='/':title='Custom Cotton Cardstock Business Cards | Lacquera'
    if slug=='/materials/cotton/':title='Cotton Cardstock & Letterpress — 300–700 gsm | Lacquera'
    if slug.startswith('/samples/'):title=title.replace(' Sample Collection | Lacquera','').replace(' | Lacquera','').replace(' — Lacquera','')+' Sample Collection | Lacquera'
    if slug.startswith('/business-cards/') and len(slug.strip('/').split('/'))==2:
        card_id=slug.strip('/').split('/')[-1]
        finish_id={'blind-deboss':'deboss','painted-edge':'edge'}.get(card_id,card_id)
        title='Cotton Cardstock + '+(fm[finish_id][1] if finish_id in fm else card_id.replace('-',' ').title())+' | Lacquera'
    desc=DESCRIPTIONS.get(slug)
    if slug.startswith('/finishes/'):
        f=fm.get(slug.strip('/').split('/')[-1]);desc=(f[1]+' at Lacquera. '+f[3]+' Stock compatibility, artwork and quotation explained.') if f else None
    if slug.startswith('/business-cards/') and len(slug.strip('/').split('/'))==2:
        id=slug.strip('/').split('/')[-1]
        finish_id={'blind-deboss':'deboss','painted-edge':'edge'}.get(id,id)
        finish_label=fm[finish_id][1].lower() if finish_id in fm else id.replace('-',' ')
        desc='Custom cotton cardstock cards with '+finish_label+'. Compare paper weights, see photographed references and configure this combination with Lacquera.'
    if slug.startswith('/materials/') and len(slug.strip('/').split('/'))==2 and 'cotton' not in slug:
        names={'uncoated':'uncoated fine paper','laminated':'coated and laminated business cards','pvc':'PVC business cards','metal':'metal business cards'}
        id=slug.strip('/').split('/')[-1];desc='Explore '+names[id]+' in Lacquera Other Materials. Compare thickness, available surfaces and compatible finishing, then configure a quotation.'
    main=re.search(r'<main\b.*?</main>',s,re.S)
    if not desc:
        text=main[0] if main else s;paragraphs=re.findall(r'<p(?:\s[^>]*)?>(.*?)</p>',text,re.S)
        candidates=[plain(x) for x in paragraphs if len(plain(x))>65]
        desc=(candidates[0] if candidates else 'Explore '+title.split('|')[0].split('—')[0].strip()+' at Lacquera. Compare paper, artwork and finishing, then request a personal quotation.')
        if len(desc)>165:desc=desc[:162].rsplit(' ',1)[0]+'.'
    if len(desc)>165:desc=desc[:162].rsplit(' ',1)[0]+'.'
    canonical=ORIGIN+slug
    if slug=='/':hero='/library/gold-arc.jpg'
    else:
        m=re.search(r'<img[^>]+src="([^"]+)"',main[0] if main else '')
        hero=m[1] if m else '/library/quiet-relief.jpg'
        if not hero.startswith('/'):hero='/'+hero
    for name in ['description','robots','keywords','twitter:card','twitter:title','twitter:description','twitter:image']:
        s=re.sub(r'<meta\b(?=[^>]*name="'+re.escape(name)+r'")[^>]*>','',s)
    s=re.sub(r'<meta\b(?=[^>]*property="og:[^"]+")[^>]*>','',s)
    s=re.sub(r'<link\b(?=[^>]*rel="(?:canonical|alternate)")[^>]*>','',s)
    s=re.sub(r'<script\b(?=[^>]*type="application/ld\+json")[^>]*>.*?</script>','',s,flags=re.S)
    s=re.sub(r'<title>.*?</title>','<title>'+E(title)+'</title>',s,count=1,flags=re.S)
    graph=[{'@type':'Organization','@id':ORIGIN+'/#organization','name':'Lacquera','url':ORIGIN+'/','logo':ORIGIN+'/brand/lacquera-wordmark.svg','email':catalog['email'],'telephone':'+8615729216219','foundingDate':'2021','sameAs':list(catalog['socials'].values())},{'@type':'WebSite','@id':ORIGIN+'/#website','url':ORIGIN+'/','name':'Lacquera','inLanguage':'en','publisher':{'@id':ORIGIN+'/#organization'}},{'@type':'WebPage','@id':canonical+'#webpage','url':canonical,'name':title,'description':desc,'inLanguage':'en','isPartOf':{'@id':ORIGIN+'/#website'},'primaryImageOfPage':{'@type':'ImageObject','url':ORIGIN+hero}}]
    if slug!='/':
        parts=slug.strip('/').split('/');crumbs=[{'@type':'ListItem','position':1,'name':'Home','item':ORIGIN+'/'}]
        for i,part in enumerate(parts):crumbs.append({'@type':'ListItem','position':i+2,'name':part.replace('-',' ').title(),'item':ORIGIN+'/'+'/'.join(parts[:i+1])+'/'})
        graph.append({'@type':'BreadcrumbList','@id':canonical+'#breadcrumbs','itemListElement':crumbs});graph[-2]['breadcrumb']={'@id':canonical+'#breadcrumbs'}
    if re.match(r'^/(?:materials/[^/]+|business-cards/[^/]+|finishes/[^/]+)/$',slug):
        graph.append({'@type':'Service','@id':canonical+'#printing-service','name':title.split('|')[0].strip(),'description':desc,'url':canonical,'image':ORIGIN+hero,'brand':{'@type':'Brand','name':'Lacquera'},'provider':{'@id':ORIGIN+'/#organization'},'category':'Cotton Cardstock Business Cards' if ('cotton' in slug or slug.startswith('/business-cards/')) else 'Custom Business Cards'})
    if main:
        faqs=[]
        for d in re.findall(r'<details\b[^>]*>(.*?)</details>',main[0],re.S):
            q=re.search(r'<summary[^>]*>(.*?)</summary>',d,re.S);a=re.search(r'<p[^>]*>(.*?)</p>',d,re.S)
            if q and a:faqs.append({'@type':'Question','name':plain(q[1]).rstrip('＋+ '),'acceptedAnswer':{'@type':'Answer','text':plain(a[1])}})
        if faqs:graph.append({'@type':'FAQPage','@id':canonical+'#faq','mainEntity':faqs})
    if slug=='/design/':graph.append({'@type':'WebApplication','name':'Lacquera online business card designer','applicationCategory':'DesignApplication','offers':{'@type':'Offer','price':'0','priceCurrency':'USD'}})
    metadata=f'<meta name="description" content="{E(desc,quote=True)}"><meta name="robots" content="index,follow,max-image-preview:large"><link rel="canonical" href="{canonical}"><meta property="og:type" content="website"><meta property="og:site_name" content="Lacquera"><meta property="og:locale" content="en_US"><meta property="og:url" content="{canonical}"><meta property="og:title" content="{E(title,quote=True)}"><meta property="og:description" content="{E(desc,quote=True)}"><meta property="og:image" content="{ORIGIN+hero}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{E(title,quote=True)}"><meta name="twitter:description" content="{E(desc,quote=True)}"><meta name="twitter:image" content="{ORIGIN+hero}"><script type="application/ld+json">'+json.dumps({'@context':'https://schema.org','@graph':graph},ensure_ascii=False,separators=(',',':'))+'</script>'
    return s.replace('</head>',metadata+'</head>')

if '--home-hero-only' in sys.argv:
    refresh_home_hero()
    print('Updated homepage photographs and controls only.')
    raise SystemExit

if '--home-products-only' in sys.argv:
    path=P/'index.html'
    path.write_text(home_product_photographs(path.read_text()))
    print('Updated the six homepage product photographs only.')
    raise SystemExit

if '--chat-only' in sys.argv:
    count=0
    for path in P.rglob('*.html'):
        original=path.read_text()
        updated=refresh_chat_assets(original)
        if updated!=original:
            path.write_text(updated)
            count+=1
    print(f'Updated shared chat assets on {count} existing chat pages only.')
    raise SystemExit

if '--home-nav-only' in sys.argv:
    path=P/'index.html'
    path.write_text(compact_home_header(path.read_text()))
    print('Updated homepage desktop and mobile navigation only.')
    raise SystemExit

home();cotton_page();other_materials();finish_pages();case_pages();commercial_pages()
# Keep the archive interactive while publishing only the English-facing photograph selection.
public_photos=[p for p in photos if p['id'] in safe_ids]
collections=json.loads((P/'library/collections.json').read_text())
for c in collections:c['photos']=list(dict.fromkeys(safe_id(id) for id in c['photos']))
(P/'library-data.js').write_text('window.LacqueraPhotos='+json.dumps(public_photos,separators=(',',':'))+';\nwindow.LacqueraCollections='+json.dumps(collections,separators=(',',':'))+';\n')
urls=[]
for path in P.rglob('*.html'):
    s=path.read_text()
    if 'admin' not in path.relative_to(P).parts:
        s=shared_shell(s,path==P/'index.html')
        # Pages written before this layer sometimes include an unused review controller.
        if 'cotton-study' not in s:s=re.sub(r'<script src="/studies/cotton-review.js[^>]*></script>','',s)
    s=seo(path,english(s))
    path.write_text(s)
    url='/'+path.relative_to(P).as_posix().removesuffix('index.html')
    if not url.startswith(('/admin/','/preview/','/account/')) and url not in ('/404.html','/admin-dashboard.html','/checkout/'):urls.append(ORIGIN+url)
(P/'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join('<url><loc>'+u+'</loc></url>\n' for u in sorted(urls))+'</urlset>\n')
(P/'robots.txt').write_text('User-agent: *\nUser-agent: GPTBot\nUser-agent: ClaudeBot\nUser-agent: PerplexityBot\nUser-agent: Google-Extended\nAllow: /\nDisallow: /admin/\nDisallow: /admin-dashboard.html\nDisallow: /api/\nDisallow: /preview/\n\nSitemap: /sitemap.xml\nSitemap: /sitemap-regions.xml\n'.replace('Sitemap: ','Sitemap: '+ORIGIN))
print(f'Built cotton-first showroom, {len(FINISHES)} finish pages, English shell and SEO for {len(urls)} indexable pages.')
