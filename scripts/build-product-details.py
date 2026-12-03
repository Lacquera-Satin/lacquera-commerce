#!/usr/bin/env python3
"""Add evidence-based product detail sections to the published product pages."""
import html
import importlib.util
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / 'public'
sys.path.insert(0, str(ROOT / 'scripts'))
spec = importlib.util.spec_from_file_location('build_shop', ROOT / 'scripts' / 'build-shop.py')
shop = importlib.util.module_from_spec(spec)
spec.loader.exec_module(shop)
E = html.escape
REGIONS = ('', 'en-us', 'en-gb', 'en-au', 'en-ca')
LEGACY = ('letterpress', 'foil', 'blind-deboss', 'painted-edge', 'duplex')
STYLE = '<link rel="stylesheet" href="/product-details.css?v=1" data-product-details-style>'


def nav(items):
    links = ''.join(f'<a href="#{anchor}">{E(label)}</a>' for anchor, label in items)
    return f'<nav class="pd-nav" aria-label="On this page"><div class="pd-wrap">{links}</div></nav>'


def artwork():
    return '''<section class="pd-section" id="pd-artwork"><div class="pd-wrap pd-columns">
<div><p class="pd-kicker">Your design</p><h2>Preparing your artwork</h2>
<p>Check the finished dimensions before setting up your file. Keep important content inside the trim and extend backgrounds into the bleed.</p></div>
<div><h3>Before you send it</h3><ul><li>Review the exported artwork for text, images and the correct size.</li>
<li>Identify any special finishes in your artwork and confirm their compatibility with your chosen material.</li>
<li>For custom dimensions, confirm the file and bleed requirements with the studio.</li></ul>
<a class="pd-link" href="/guide/">Read the artwork guide &rarr;</a></div></div></section>'''


def cases():
    entries = [
        ('copper-edge', 'An edge that catches light', '/library/copper-edge-columns.jpg', 'White card stacks with copper-coloured edges'),
        ('dark-map', 'Pattern and repetition', '/library/dark-ornament.jpg', 'Dark cards with ornamental graphics and pale type'),
        ('illustrated-colour', 'Illustration in vivid colour', '/library/orange-illustration-closeup.jpg', 'Orange cards with black illustration and lettering'),
    ]
    cards = ''.join(
        f'<a class="pd-case" href="/cases/{slug}/"><img src="{src}" alt="{E(alt)}" loading="lazy" width="600" height="400"><span>{E(title)} &rarr;</span></a>'
        for slug, title, src, alt in entries
    )
    return ('<section class="pd-section" id="pd-inspiration"><div class="pd-wrap">'
            '<p class="pd-kicker">From the archive</p><h2>Ideas in print</h2>'
            '<p>Explore photographed business card projects for ideas about colour, detail and presentation. '
            'These examples are not necessarily made with the options selected above.</p>'
            f'<div class="pd-cases">{cards}</div><a class="pd-link" href="/cases/">Explore the showcase &rarr;</a></div></section>')


def clean(text):
    text = re.sub(r'<!-- product-details:start -->.*?<!-- product-details:end -->', '', text, flags=re.S)
    text = text.replace(STYLE, '')
    return text.replace(' id="pd-related"', '')


def inject(text, marker, content):
    if marker not in text:
        raise ValueError(f'Missing expected product page marker: {marker}')
    return text.replace(marker, '<!-- product-details:start -->' + content + '<!-- product-details:end -->' + marker, 1)


def product_page(text, pid):
    p = shop.D[pid]
    copy = shop.COPY[pid]
    text = clean(text)
    related = '<section class="lqx-section"><div class="lqx-wrap"><h2>Related products</h2>'
    if related not in text:
        raise ValueError(f'Missing related products for {pid}')
    text = text.replace(related, related.replace('class="lqx-section"', 'class="lqx-section" id="pd-related"'), 1)
    items = [('pd-overview', 'Overview'), ('price', 'Prices'), ('specs', 'Specifications'),
             ('options', 'Options'), ('pd-artwork', 'File setup')]
    if p['engine'] == 'bc':
        items.append(('pd-inspiration', 'Inspiration'))
    items.extend([('faq', 'FAQ'), ('pd-related', 'Related products')])
    overview = (nav(items) + '<section class="pd-section" id="pd-overview"><div class="pd-wrap pd-columns">'
                f'<img class="pd-overview-image" src="{shop.img(pid)}" alt="{E(shop.image_alt(pid))}" '
                'loading="lazy" width="600" height="450"><div>'
                f'<p class="pd-kicker">Product overview</p><h2>{E(copy["h1"])}</h2>'
                f'<p>{E(copy["intro"])}</p><h3>Made for</h3><p>{E(copy["use"])}</p>'
                '<a class="pd-link" href="#options">Explore the options &rarr;</a></div></div></section>')
    text = text.replace('<h2>Options explained</h2></div></section>',
                        '<h2>Options explained</h2><p>Explore the available choices in the configurator above, '
                        'and see the specifications for this product.</p></div></section>')
    text = inject(text, '<section class="lqx-section" id="price">', overview)
    text = inject(text, '<section class="lqx-section" id="faq">',
                  artwork() + (cases() if p['engine'] == 'bc' else ''))
    return text.replace('</head>', STYLE + '</head>', 1)


def legacy_page(text):
    text = clean(text)
    items = [('finish-details', 'Overview'), ('finish-combinations', 'Options'),
             ('pd-artwork', 'File setup'), ('pd-inspiration', 'Inspiration'),
             ('finish-faq', 'FAQ'), ('pd-related', 'Related products')]
    text = inject(text, '<section id="finish-details"', nav(items))
    text = inject(text, '<section id="finish-faq"', artwork() + cases())
    cards = ''.join(
        f'<a class="pd-related-card" href="{shop.D[pid]["path"]}">'
        f'<img src="{shop.img(pid)}" alt="{E(shop.image_alt(pid))}" loading="lazy" width="600" height="450">'
        f'<h3>{E(shop.D[pid]["name"])}</h3><p>{E(shop.COPY[pid]["use"])}</p></a>'
        for pid in ('bc-cotton', 'bc-fine', 'bc-laminated', 'bc-pvc')
    )
    related = ('<section class="pd-section" id="pd-related"><div class="pd-wrap">'
               '<p class="pd-kicker">Explore more</p><h2>Compare business cards</h2>'
               f'<div class="pd-related-grid">{cards}</div></div></section>')
    text = inject(text, '</main>', related)
    return text.replace('</head>', STYLE + '</head>', 1)


def main():
    count = 0
    for pid, product in shop.D.items():
        for region in REGIONS:
            path = PUBLIC / region / product['path'].strip('/') / 'index.html'
            if not path.is_file():
                raise FileNotFoundError(path)
            original = path.read_text()
            updated = product_page(original, pid)
            if updated != original:
                path.write_text(updated)
            count += 1
    for slug in LEGACY:
        for region in REGIONS:
            path = PUBLIC / region / 'business-cards' / slug / 'index.html'
            if not path.is_file():
                raise FileNotFoundError(path)
            original = path.read_text()
            updated = legacy_page(original)
            if updated != original:
                path.write_text(updated)
            count += 1
    print(f'Updated {count} product pages.')


if __name__ == '__main__':
    main()
