#!/usr/bin/env python3
"""Build sticker category routes and configurator galleries from reviewed artwork.

Run after shop/product-detail generation and before build-regions.py.
Existing pricing product IDs and presets are preserved; new routes are views,
not new price books. audit-sticker-source.py records all originals separately.
"""
import html
import json
import re
from pathlib import Path
from site_navigation import NAV_VERSION, visitor_header

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / 'public'
DATA = json.loads((PUBLIC / 'shop/sticker-experience.json').read_text())
ASSETS = json.loads((PUBLIC / 'shop/sticker-artwork.json').read_text())
PROFILES = DATA['profiles']
E = html.escape
START, END = '<!-- sticker-artwork:start -->', '<!-- sticker-artwork:end -->'
STYLE = '<link rel="stylesheet" href="/sticker-artwork.css?v=2" data-sticker-artwork-style>'
BASE = '/stickers-and-labels/'


def image(name, alt, eager=False):
    a = ASSETS[name]
    if not (PUBLIC / 'sticker-artwork' / (name + '.webp')).is_file():
        raise FileNotFoundError(name)
    loading = 'fetchpriority="high"' if eager else 'loading="lazy"'
    scale = min(1, 1200 / max(a['width'], a['height']))
    return (f'<img src="/sticker-artwork/{name}.webp" alt="{E(alt)}" '
            f'width="{round(a["width"] * scale)}" height="{round(a["height"] * scale)}" '
            f'{loading} decoding="async">')


def scenes(profile):
    names = [name for name, a in ASSETS.items() if a['group'] in profile['groups']]
    material = profile.get('defaults', {}).get('material')
    if material:
        names.sort(key=lambda name: ASSETS[name].get('material') != material)
    return names


def gallery(slug):
    p = PROFILES[slug]
    names = scenes(p)
    first = names[0]
    buttons = ''.join(
        f'<button type="button" data-scene="{name}" data-material="{E(ASSETS[name].get("material") or "")}" '
        f'aria-pressed="{str(i == 0).lower()}" aria-label="View {E(ASSETS[name]["label"])}">'
        + image(name, '') + f'<span>{E(ASSETS[name]["label"])}</span></button>'
        for i, name in enumerate(names))
    return (f'<div class="lqx-gallery sticker-viewer" data-sticker-gallery>'
            f'<button class="sticker-zoom" type="button" aria-label="Enlarge selected label image">'
            + image(first, ASSETS[first]['label'], True) + '<span>A closer look +</span></button>'
            f'<p data-scene-caption aria-live="polite">{E(ASSETS[first]["label"])}</p>'
            '<p class="sticker-gallery-note">Illustrative scenes, not a specification. Browsing images does not change your order.</p>'
            f'<div class="sticker-thumbnails" role="group" aria-label="Label application images">{buttons}</div>'
            '<dialog class="sticker-lightbox" aria-label="Label image detail"><button type="button" data-close>Close</button>'
            '<img alt=""><p></p></dialog></div>')


def category_links():
    return '<div class="sticker-category-groups">' + ''.join(
        f'<section><h2>{E(title)}</h2>' + ''.join(
            f'<a href="{BASE}{slug}/">{E(PROFILES[slug]["title"])}</a>' for slug in slugs
        ) + '</section>' for title, slugs in DATA['navigation']) + '</div>'


def extras(slug):
    p = PROFILES[slug]
    # Keep every accepted sample in use, including the shape outlines, without
    # presenting them as dimensions or making scene browsing change the order.
    shapes = ''.join('<figure>' + image(name, a['label']) + f'<figcaption>{E(a["label"])}</figcaption></figure>'
                     for name, a in ASSETS.items() if a['group'] == 'shape')
    consultation = ('<section class="sticker-section"><div class="sticker-wrap"><h2>Another material?</h2>'
                    '<div class="sticker-consultation">' + image('kraft-gold', 'Kraft with gold flakes printed sample') +
                    '<div><h3>Kraft with gold flakes</h3><p>This sample is not in the priced material list. '
                    'Ask the studio for availability and a quotation; it cannot be purchased at a substitute price.</p>'
                    '<a href="/contact/?subject=kraft-gold-stickers">Ask about this material</a></div></div></div></section>')
    return (START + '<section class="sticker-section" id="sticker-gallery"><div class="sticker-wrap">'
            f'<h2>Explore {E(p["title"].lower())}</h2><p>{E(p["intro"])}</p>'
            '<p>Choose a material above to see its printed sample or a matching scene. '
            'Material samples are references; their printed graphics are not your artwork.</p>'
            f'<div class="sticker-outline-grid">{shapes}</div></div></section>' + consultation +
            '<section class="sticker-section"><div class="sticker-wrap"><h2>All sticker categories</h2>' +
            category_links() + '</div></section>' + END)


def style(text):
    text = re.sub(r'<link[^>]*data-sticker-artwork-style[^>]*>', '', text)
    head, tail = text.split('</head>', 1)
    return re.sub(r'\n{3,}', '\n\n', head) + STYLE + '</head>' + tail


def update_existing(path, slug):
    p = PROFILES[slug]
    text = path.read_text()
    text = re.sub(re.escape(START) + r'.*?' + re.escape(END), '', text, flags=re.S)
    text, count = re.subn(r'<div class="lqx-gallery">.*?</div>', lambda _: gallery(slug), text, count=1, flags=re.S)
    # Idempotently replace the whole viewer, including its nested elements.
    if not count:
        text, count = re.subn(r'<div class="lqx-gallery sticker-viewer".*?</dialog></div>',
                              lambda _: gallery(slug), text, count=1, flags=re.S)
    if count != 1:
        raise ValueError(f'Missing gallery: {path}')
    text = re.sub(r'(<div class="lqx-config"[^>]*)(>)',
                  lambda m: re.sub(r' data-sticker-profile="[^"]*"', '', m[1]) +
                  f' data-sticker-profile="{slug}">', text, count=1)
    marker = '<!-- product-details:start -->'
    if marker not in text:
        raise ValueError(f'Missing product details marker: {path}')
    text = text.replace(marker, extras(slug) + marker, 1)
    text = re.sub(r'/shop/shop\.js\?v=\d+', '/shop/shop.js?v=56', text)
    path.write_text(style(text))


def new_page(slug):
    p = PROFILES[slug]
    title = E(p['title'])
    first = scenes(p)[0]
    url = 'https://lacqueras.com' + BASE + slug + '/'
    schema = {'@context': 'https://schema.org', '@type': 'WebPage', 'name': p['title'],
              'description': p['intro'], 'url': url, 'image': 'https://lacqueras.com/sticker-artwork/' + first + '.webp'}
    footer = re.search(r'<footer\b.*?</footer>', (PUBLIC / BASE.lstrip('/') / 'paper/index.html').read_text(), re.S)
    if not footer:
        raise ValueError('Missing shared product footer')
    text = f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title} | Lacquera</title><meta name="description" content="{E(p['intro'])}"><link rel="canonical" href="{url}">
<meta name="theme-color" content="#121831"><link rel="icon" type="image/svg+xml" href="/icons/crane-blue.svg?v=13">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500&family=Manrope:wght@400;500;600;700&display=swap">
<link rel="stylesheet" href="/shop/shop.css?v=43"><link rel="stylesheet" href="/site-navigation.css?v={NAV_VERSION}"><script type="application/ld+json">{json.dumps(schema)}</script></head>
<body class="lqx"><a class="lqx-skip" href="#main">Skip to content</a>{visitor_header()}<main id="main"><div class="lqx-wrap">
<nav class="lqx-crumbs" aria-label="Breadcrumb"><ol><li><a href="/">Home</a></li><li><a href="{BASE}">Stickers &amp; labels</a></li><li aria-current="page">{title}</li></ol></nav>
<div class="lqx-product">{gallery(slug)}<div><h1>{title}</h1><p class="lqx-sum">{E(p['intro'])}</p>
<div class="lqx-config" id="lqx-config" data-product="{p['product']}" data-sticker-profile="{slug}" data-image="/sticker-artwork/{first}.webp"><p>Loading available options and prices...</p></div></div></div></div>
{extras(slug)}</main>{footer[0]}
<script type="module" src="/shop/shop.js?v=56"></script><script src="/home-navigation.js?v={NAV_VERSION}" defer></script></body></html>'''
    path = PUBLIC / BASE.lstrip('/') / slug / 'index.html'
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(style(text))


def main():
    # Existing products keep their authored detail pages, price tables and SEO.
    original = {'paper', 'fine-paper', 'clear-waterproof', 'logo-stickers', 'circle-stickers',
                'custom-sticker-sheets', 'thank-you-stickers', 'envelope-seals',
                'return-address-labels', 'candle-wine-labels', 'clear-labels', 'waterproof-labels'}
    for slug in PROFILES:
        if slug in original:
            update_existing(PUBLIC / BASE.lstrip('/') / slug / 'index.html', slug)
        else:
            new_page(slug)
    category = PUBLIC / BASE.lstrip('/') / 'index.html'
    text = category.read_text()
    text = re.sub(re.escape(START) + r'.*?' + re.escape(END), '', text, flags=re.S)
    marker = '<section class="lqx-section" style="border-top:0;padding-top:36px">'
    if marker not in text:
        raise ValueError('Missing category insertion marker')
    block = START + '<section class="sticker-section"><div class="sticker-wrap"><h2>Find your sticker</h2>' + category_links() + '</div></section>' + END
    category.write_text(style(text.replace(marker, block + marker, 1)))
    # Keep discovery sources complete; regional generation consumes sitemap.xml.
    for filename in ['sitemap.xml', 'sitemap-shop.xml']:
        path = PUBLIC / filename
        text = path.read_text()
        for slug in PROFILES:
            url = 'https://lacqueras.com' + BASE + slug + '/'
            if '<loc>' + url + '</loc>' not in text:
                text = text.replace('</urlset>', f'<url><loc>{url}</loc></url></urlset>')
        path.write_text(text)
    index = PUBLIC / 'shop/search-index.json'
    entries = json.loads(index.read_text())
    paths = {BASE + slug + '/' for slug in PROFILES}
    entries = [e for e in entries if e['u'] not in paths]
    entries += [{'t': p['title'], 'u': BASE + slug + '/', 'c': 'Stickers & Labels', 'k': p['title'].lower(),
                 'image': '/sticker-artwork/' + scenes(p)[0] + '.webp', 'alt': p['title'] + ' illustration'}
                for slug, p in PROFILES.items()]
    index.write_text(json.dumps(entries, ensure_ascii=False))
    print(f'Built {len(PROFILES)} canonical sticker routes; follow the scoped regional build in README.md.')


if __name__ == '__main__':
    main()
