"""Shared visitor navigation, used before regional translation and link rewriting."""
from pathlib import Path
import html, json, re

E=html.escape
NAV_VERSION='12'
REGION_DIRS={'en-us','en-gb','en-au','en-ca','fr'}

HOME_PRODUCT_NAV=[
    ('Business cards','/business-cards/',[
        ('By material',[('Cotton cardstock','/materials/cotton/'),('Cotton letterpress cards','/business-cards/cotton-letterpress/'),('Fine paper','/business-cards/fine-paper/'),('Laminated paper','/business-cards/laminated-paper/'),('PVC cards','/business-cards/pvc/'),('Metal cards','/business-cards/metal/')]),
        ('Cotton techniques',[('Letterpress cards','/business-cards/letterpress/'),('Foil cards','/business-cards/foil/'),('Blind deboss cards','/business-cards/blind-deboss/'),('Painted edge cards','/business-cards/painted-edge/'),('Duplex cards','/business-cards/duplex/')]),
        ('Explore',[('All business cards','/business-cards/'),('Printing techniques','/craft/'),('Sample collections','/samples/')]),
    ],'/images/home-cotton-cardstock.jpg','White business card with black and debossed lettering.'),
    ('Cards & invitations','/cards-and-postcards/',[
        ('Cards',[('Postcards','/cards-and-postcards/postcards/'),('Thank-you cards','/cards-and-postcards/thank-you-cards/'),('Fine paper cards','/cards-and-postcards/fine-paper/'),('Laminated cards','/cards-and-postcards/laminated-paper/')]),
        ('Invitations',[('Invitations','/cards-and-postcards/invitations/'),('Wedding invitations','/sleeves-envelopes-invitations/wedding-invitations/'),('Invitation suites','/sleeves-envelopes-invitations/invitation-suites/'),('Wedding programs','/flyers-and-brochures/wedding-programs/')]),
        ('Explore',[('All cards & invitations','/cards-and-postcards/'),('Custom envelopes','/sleeves-envelopes-invitations/custom-envelopes/'),('Paper sleeves','/print/paper-sleeves/')]),
    ],'/shop/img/postcards.webp','A stack of printed postcards.'),
    ('Flyers & brochures','/flyers-and-brochures/',[
        ('Flyers',[('Flyers','/flyers-and-brochures/flyers/'),('Fine paper flyers','/flyers-and-brochures/fine-paper-flyers/'),('Real estate flyers','/flyers-and-brochures/real-estate-flyers/'),('Rack cards','/flyers-and-brochures/rack-cards/')]),
        ('Brochures',[('Brochures','/flyers-and-brochures/brochures/'),('Bi-fold brochures','/flyers-and-brochures/bi-fold-brochures/'),('Tri-fold brochures','/flyers-and-brochures/tri-fold-brochures/')]),
        ('More formats',[('Menus','/flyers-and-brochures/menu-printing/'),('Wedding programs','/flyers-and-brochures/wedding-programs/'),('All flyers & brochures','/flyers-and-brochures/')]),
    ],'/shop/img/flyers.webp','Printed flyers arranged in a flat lay.'),
    ('Stickers & labels','/stickers-and-labels/',[
        ('By material',[('Paper stickers','/stickers-and-labels/paper/'),('Fine paper stickers','/stickers-and-labels/fine-paper/'),('Clear waterproof stickers','/stickers-and-labels/clear-waterproof/'),('Waterproof labels','/stickers-and-labels/waterproof-labels/'),('Clear labels','/stickers-and-labels/clear-labels/')]),
        ('By format',[('Circle stickers','/stickers-and-labels/circle-stickers/'),('Custom sticker sheets','/stickers-and-labels/custom-sticker-sheets/'),('Envelope seals','/stickers-and-labels/envelope-seals/')]),
        ('By use',[('Logo stickers','/stickers-and-labels/logo-stickers/'),('Thank-you stickers','/stickers-and-labels/thank-you-stickers/'),('Return address labels','/stickers-and-labels/return-address-labels/'),('Candle & wine labels','/stickers-and-labels/candle-wine-labels/'),('All stickers & labels','/stickers-and-labels/')]),
    ],'/images/navigation-stickers-honey.jpg','Oh Honey stickers on a yellow background.'),
    ('Sleeves & envelopes','/sleeves-envelopes-invitations/',[
        ('Sleeves',[('Card sleeves','/sleeves-envelopes-invitations/card-sleeves/'),('Gift card sleeves','/sleeves-envelopes-invitations/gift-card-sleeves/'),('Embossed foil sleeves','/sleeves-envelopes-invitations/embossed-foil-sleeves/'),('Paper sleeves','/print/paper-sleeves/')]),
        ('Envelopes & folders',[('Custom envelopes','/sleeves-envelopes-invitations/custom-envelopes/'),('Pocket folders','/sleeves-envelopes-invitations/pocket-folders/')]),
        ('Invitation sets',[('Invitation suites','/sleeves-envelopes-invitations/invitation-suites/'),('Wedding invitations','/sleeves-envelopes-invitations/wedding-invitations/'),('All sleeves & envelopes','/sleeves-envelopes-invitations/')]),
    ],'/shop/img/card-sleeves.png','Printed card sleeves.'),
]

_stickers=json.loads((Path(__file__).resolve().parent.parent/'public/shop/sticker-experience.json').read_text())
HOME_PRODUCT_NAV[3]=(HOME_PRODUCT_NAV[3][0],HOME_PRODUCT_NAV[3][1],[
    (heading,[(_stickers['profiles'][slug]['title'],f'/stickers-and-labels/{slug}/') for slug in slugs])
    for heading,slugs in _stickers['navigation'] if heading not in {'By paper','By use'}
],HOME_PRODUCT_NAV[3][3],HOME_PRODUCT_NAV[3][4])

HOME_HELP_NAV=[
    ('Printing techniques','/craft/'),('Design online','/design/'),
    ('Our studio','/studio/'),('Selected work','/cases/'),('Photo archive','/work/'),
    ('Sample collections','/samples/'),('Artwork & FAQs','/guide/'),('Guides','/guides/'),
    ('Frequently asked questions','/faq/'),('Journal','/blog/'),('Prices','/pricing/'),
    ('Delivery','/delivery/'),('Contact','/contact/'),
]
def compact_home_header(s):
    def links(items):
        return ''.join(f'<a href="{E(url)}">{E(label)}</a>' for label,url in items)
    groups=''.join(
        f'<div class="compact-nav-group compact-category-nav"><button class="compact-nav-trigger compact-products-trigger" type="button" aria-expanded="false" aria-controls="product-category-{i}">{E(label)}<span aria-hidden="true">⌄</span></button><div id="product-category-{i}" class="compact-nav-panel compact-products-panel" hidden><div class="compact-products-grid"><section class="compact-product-group"><div class="compact-category-columns">'+''.join(f'<div class="compact-product-column"><h2 class="compact-category-title">{E(heading)}</h2>'+links(items)+'</div>' for heading,items in sections)+f'</div><a class="compact-product-image" href="{E("/products/" if i == 0 else hub)}"><img src="{E(image)}" alt="{E(alt)}" loading="lazy"><span>{E("View all products" if i == 0 else "View all "+label.lower())} <span aria-hidden="true">{"→" if i == 0 else "↗"}</span></span></a>'+('' if i == 0 else '<a class="compact-all-products" href="/products/">View all products <span aria-hidden="true">→</span></a>')+'</section></div></div></div>'
        for i,(label,hub,sections,image,alt) in enumerate(HOME_PRODUCT_NAV))
    desktop='<nav class="desktop-nav" aria-label="Main navigation">'+groups+'<div class="compact-nav-group"><button class="compact-nav-trigger" type="button" aria-expanded="false" aria-controls="home-help">Studio &amp; help<span aria-hidden="true">⌄</span></button><div id="home-help" class="compact-nav-panel compact-help-panel" hidden>'+links(HOME_HELP_NAV)+'</div></div></nav>'
    s,count=re.subn(r'<nav class="desktop-nav"[^>]*>.*?</nav>',lambda _:desktop,s,count=1,flags=re.S)
    if count!=1:raise ValueError('Expected one homepage desktop navigation')
    mobile='<nav id="home-menu" class="compact-mobile-menu" aria-label="Mobile navigation" hidden><p class="compact-mobile-label">Products</p>'
    for i,(label,hub,sections,_,_) in enumerate(HOME_PRODUCT_NAV):
        extra=([('View all '+label.lower(),hub)] if i else [])+[('View all products','/products/')]
        mobile+=f'<details class="compact-product-category" name="home-navigation"><summary>{E(label)}<span aria-hidden="true">+</span></summary><div>'+''.join(f'<h3 class="compact-mobile-subheading">{E(heading)}</h3>'+links(items) for heading,items in sections)+links(extra)+'</div></details>'
    mobile+='<div class="compact-mobile-utilities">'+links([('Free sample kit','/sample-kit/')])+'</div><details class="compact-mobile-help" name="home-navigation"><summary>Studio &amp; help<span aria-hidden="true">+</span></summary><div>'+links(HOME_HELP_NAV)+'</div></details></nav>'
    s,count=re.subn(r'<nav id="(?:site-menu|home-menu)"[^>]*>.*?</nav>',lambda _:mobile,s,count=1,flags=re.S)
    if count!=1:raise ValueError('Expected one homepage mobile navigation')
    s,count=re.subn(r'<button class="(?:menu-toggle|compact-menu-toggle)"[^>]*>.*?</button>',
        '<button class="compact-menu-toggle" type="button" aria-expanded="false" aria-controls="home-menu">Menu<span aria-hidden="true">+</span></button>',s,count=1,flags=re.S)
    if count!=1:raise ValueError('Expected one homepage menu toggle')
    if 'data-home-navigation' not in s:s=s.replace('<header ', '<header data-home-navigation ',1)
    if 'class="account-entry"' not in s:
        s=s.replace('<div class="header-actions">','<div class="header-actions"><a class="account-entry" href="/account/" aria-label="Your account"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/></svg></a>',1)
    if '/home-navigation.js' not in s:
        s=s.replace('</body>',f'<script src="/home-navigation.js?v={NAV_VERSION}" defer></script></body>',1)
    else:
        s=re.sub(r'/home-navigation\.js(?:\?[^"]*)?(?=")',f'/home-navigation.js?v={NAV_VERSION}',s)
    stylesheet=f'<link rel="stylesheet" href="/site-navigation.css?v={NAV_VERSION}">'
    if '/site-navigation.css' not in s:
        s=s.replace('</head>',stylesheet+'</head>',1)
    else:
        s=re.sub(r'<link rel="stylesheet" href="/site-navigation\.css(?:\?[^"]*)?">',stylesheet,s)
    return s


def visitor_header(home=False,brand=None):
    brand=brand or '<a class="inner-brand" href="/" aria-label="Lacquera home"><span class="brand-lockup"><img src="/brand/lacquera-lockup.svg?v=42" alt="Lacquera" width="139" height="26"></span></a>'
    classes='inner-header commerce-header sc-header'+(' site-header home-header' if home else '')
    scaffold=f'<header class="{classes}">{brand}<nav class="desktop-nav"></nav><div class="header-actions"><a class="header-quote" href="/sample-kit/">Free sample kit ↗</a><button class="menu-toggle" type="button"></button></div></header><nav id="site-menu"></nav>'
    return compact_home_header(scaffold)


def refresh_navigation(text,path='/'):
    path='/'+str(path).replace('\\','/').lstrip('/')
    if path.startswith(('/admin','/checkout/','/order/')):
        return text
    text=re.sub(r'(<footer\b.*?</footer>)',lambda m:re.sub(
        r'(<a\b[^>]*href="/craft/"[^>]*>)(?:Finishes|Print finishes)(?=<|$)',
        r'\1Printing techniques',m[0]),text,flags=re.S)
    if '<header class="lqx-header">' in text:
        start=text.index('<header class="lqx-header">')
        content=re.search(r'<main\b|<div class="main">',text[start:])
        if not content:raise ValueError(f'Missing main after shop header: {path}')
        end=start+content.start()
        old=text[start:end]
        def required(pattern):
            match=re.search(pattern,old,re.S)
            if not match:raise ValueError(f'Missing shop header control in {path}: {pattern}')
            return match[0]
        brand=required(r'<a class="lqx-brand".*?</a>').replace('class="lqx-brand"','class="inner-brand"',1)
        search=required(r'<div class="lqx-search"[^>]*>.*?</div></div>')
        cart=required(r'<a class="lqx-icon" href="/checkout/".*?</a>')
        tools='<div class="compact-shop-tools"><div class="compact-shop-tools-inner">'+search+cart+'</div></div>'
        text=text[:start]+visitor_header(brand=brand)+tools+text[end:]
    if not re.search(r'<header\b[^>]*\bsc-header\b',text):
        return text
    return compact_home_header(text)


def place_locale_switcher(text,current):
    if 'data-home-navigation' not in text:return text
    match=re.search(r'<div class="lang-switch" data-lq-i18n.*?</div>\s*',text,re.S)
    if not match:raise ValueError('Missing generated language switcher')
    original=match[0].rstrip()
    text=text[:match.start()]+text[match.end():]
    labels={'en':'EN','us':'US','gb':'UK','au':'AU','ca':'CA','fr':'FR'}
    selector='<div class="compact-locale compact-nav-group"><button class="compact-nav-trigger compact-locale-trigger" type="button" aria-label="Language and region" aria-expanded="false" aria-controls="navigation-locale">'+labels[current]+'<span aria-hidden="true">⌄</span></button><div class="compact-nav-panel compact-locale-panel" id="navigation-locale" hidden>'+original+'</div></div>'
    return text.replace('<a class="header-quote"',selector+'<a class="header-quote"',1)


if __name__=='__main__':
    import argparse, runpy
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--include-regions',action='store_true',help='Refresh existing regional navigation only, without regenerating product content or prices.')
    args=parser.parse_args()
    public=Path(__file__).resolve().parent.parent/'public'
    if args.include_regions:
        region=runpy.run_path(str(Path(__file__).with_name('build-regions.py')))
        fr=json.loads(Path(__file__).with_name('fr-map.json').read_text())
        regional_codes={d:code for code,(d,*_) in region['REGIONS'].items()}
        available={u for u in region['pages']() if all(region['src']('/'+d+u).is_file() for d in REGION_DIRS if d!='fr')}
        fr_set=set(region['FR_PAGES'])
    changed=0
    for path in public.rglob('*.html'):
        relative=path.relative_to(public)
        is_region=relative.parts[0] in REGION_DIRS
        if is_region and not args.include_regions:continue
        original=path.read_text()
        updated=refresh_navigation(original,relative)
        if is_region:
            code=regional_codes[relative.parts[0]]
            def localize_header(match):
                fragment=match[0]
                locale=re.search(r'<div class="compact-locale compact-nav-group">.*?</div></div></div>',fragment,re.S)
                if locale:fragment=fragment.replace(locale[0],'<!-- existing-locale -->',1)
                if code=='fr':fragment=region['translate'](fragment,fr)
                fragment=region['regionalize'](fragment,'/',code,available,fr_set)
                return fragment.replace('<!-- existing-locale -->',locale[0]) if locale else fragment
            updated=re.sub(r'<header\b.*?</header>|<nav id="home-menu".*?</nav>',localize_header,updated,flags=re.S)
        if updated!=original:
            path.write_text(updated)
            changed+=1
    print(f'Updated {changed} visitor headers.')

