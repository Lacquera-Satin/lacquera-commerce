"""Shared visitor navigation, used before regional translation and link rewriting."""
from pathlib import Path
import html, re

E=html.escape
NAV_VERSION='2'
REGION_DIRS={'en-us','en-gb','en-au','en-ca','fr'}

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
HOME_PRODUCT_NOTES={
    'Business cards':'Start with a material, then choose the print and tactile details.',
    'Cards & invitations':'Printed pieces for correspondence, celebrations and a personal thank-you.',
    'Flyers & brochures':'From a single sheet to folded pages, find the right format for your message.',
    'Stickers & labels':'Explore paper, clear and waterproof options, with shapes and sheets in the full collection.',
    'Sleeves & envelopes':'Bring cards and printed pieces together with a considered presentation.',
}
HOME_LINK_NOTES={
    '/materials/cotton/':'Cotton paper with a tactile surface',
    '/materials/uncoated/':'Natural, uncoated paper stocks',
    '/materials/laminated/':'Smooth surfaces with protective lamination',
    '/materials/pvc/':'Plastic stocks for a different feel',
    '/materials/metal/':'Metal stocks and precision detail',
}
def compact_home_header(s):
    def links(items,notes=False):
        return ''.join(f'<a href="{E(url)}">{E(label)}'+(f'<small>{E(HOME_LINK_NOTES[url])}</small>' if notes and url in HOME_LINK_NOTES else '')+'</a>' for label,url in items)
    tabs=''.join(f'<button class="compact-category-tab" id="product-tab-{i}" type="button" role="tab" aria-selected="{str(i==0).lower()}" aria-controls="product-category-{i}" tabindex="{0 if i==0 else -1}">{E(label)}</button>' for i,(label,_,_) in enumerate(HOME_PRODUCT_NAV))
    groups=''.join(
        f'<section class="compact-product-group" id="product-category-{i}" role="tabpanel" aria-labelledby="product-tab-{i}"'+(' hidden' if i else '')+'><div class="compact-category-intro"><p class="compact-category-note">'+E(HOME_PRODUCT_NOTES[label])+f'</p><h2><a class="compact-category-title" href="{hub}">{E("View all "+label.lower())}<span aria-hidden="true">↗</span></a></h2></div><div class="compact-category-links">'+links(items,True)+'</div></section>'
        for i,(label,hub,items) in enumerate(HOME_PRODUCT_NAV))
    desktop='<nav class="desktop-nav" aria-label="Main navigation"><div class="compact-nav-group"><button class="compact-nav-trigger compact-products-trigger" type="button" aria-expanded="false" aria-controls="home-products">Products<span aria-hidden="true">⌄</span></button><div id="home-products" class="compact-nav-panel compact-products-panel" hidden><div class="compact-products-grid"><div class="compact-category-tabs" role="tablist" aria-label="Product categories">'+tabs+'</div>'+groups+'</div></div></div><a class="compact-nav-link" href="/craft/">Printing techniques</a><a class="compact-nav-link" href="/design/">Design online</a><div class="compact-nav-group"><button class="compact-nav-trigger" type="button" aria-expanded="false" aria-controls="home-help">Studio &amp; help<span aria-hidden="true">⌄</span></button><div id="home-help" class="compact-nav-panel compact-help-panel" hidden>'+links(HOME_HELP_NAV)+'</div></div></nav>'
    s,count=re.subn(r'<nav class="desktop-nav"[^>]*>.*?</nav>',lambda _:desktop,s,count=1,flags=re.S)
    if count!=1:raise ValueError('Expected one homepage desktop navigation')
    mobile='<nav id="home-menu" class="compact-mobile-menu" aria-label="Mobile navigation" hidden><p class="compact-mobile-label">Products</p>'
    for label,hub,items in HOME_PRODUCT_NAV:
        mobile+=f'<details class="compact-product-category" name="home-navigation"><summary>{E(label)}<span aria-hidden="true">+</span></summary><div><p class="compact-category-note">{E(HOME_PRODUCT_NOTES[label])}</p>'+links([('View all '+label.lower(),hub)]+items)+'</div></details>'
    mobile+='<div class="compact-mobile-utilities">'+links([('Printing techniques','/craft/'),('Design online','/design/'),('Free sample kit','/sample-kit/')])+'</div><details class="compact-mobile-help" name="home-navigation"><summary>Studio &amp; help<span aria-hidden="true">+</span></summary><div>'+links(HOME_HELP_NAV)+'</div></details></nav>'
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
    path='/'+str(path).lstrip('/')
    if path.startswith(('/admin','/checkout/','/order/')):
        return text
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
    public=Path(__file__).resolve().parent.parent/'public'
    changed=0
    for path in public.rglob('*.html'):
        relative=path.relative_to(public)
        if relative.parts[0] in REGION_DIRS:continue
        original=path.read_text()
        updated=refresh_navigation(original,relative)
        if updated!=original:
            path.write_text(updated)
            changed+=1
    print(f'Updated {changed} canonical visitor headers; run build-regions.py for regional pages.')

