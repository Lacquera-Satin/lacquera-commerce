#!/usr/bin/env python3
"""Add contextual visual guides without rebuilding commerce or pricing markup."""
import html
import importlib.util
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'scripts'))
spec = importlib.util.spec_from_file_location('details', ROOT / 'scripts' / 'build-product-details.py')
details = importlib.util.module_from_spec(spec)
spec.loader.exec_module(details)
shop, PUBLIC, E = details.shop, details.PUBLIC, html.escape
START, END = '<!-- product-scroll:start -->', '<!-- product-scroll:end -->'
STYLE = '<link rel="stylesheet" href="/product-scroll.css?v=2" data-product-scroll-style>'
SCRIPT = '<script src="/product-scroll.js?v=1" defer data-product-scroll-script></script>'
STANDARD_PRODUCTS = {'bc-cotton', 'bc-fine', 'bc-laminated'}
STICKER_IMAGES = {
    'paper-stickers': 'material-0', 'fine-paper-stickers': 'material-6',
    'clear-waterproof-stickers': 'material-17', 'logo-stickers': 'logo',
    'circle-stickers': 'material-0', 'sticker-sheets': 'sheet',
    'thank-you-stickers': 'gift', 'envelope-seals': 'seal',
    'return-address-labels': 'address', 'candle-wine-labels': 'candle-1',
    'clear-labels': 'clearBottle', 'waterproof-labels': 'material-17',
}
CRAFTS = [
    ('Letterpress', 'letterpress', 'cotton-deboss.webp', 'Ink and impression on paper.'),
    ('Hot foil', 'foil', 'foil-multiple-colors.webp', 'Metallic detail applied with heat and pressure.'),
    ('Blind deboss', 'deboss', 'deboss-window-designs.webp', 'A recessed impression without ink.'),
    ('Emboss', 'emboss', 'emboss-arlington.webp', 'A raised detail on the surface.'),
    ('Painted edges', 'edge', 'edge-blue-fred.webp', 'Colour along the edge of a card.'),
    ('Duplexing', 'duplex', 'layered-suede.webp', 'Two layers joined together.'),
    ('Die cutting', 'diecut', 'diecut-utopia.jpg', 'An outline shaped for the design.'),
    ('Raised spot UV', 'raiseduv', 'raiseduv-bliss.jpg', 'A raised gloss detail on compatible stock.'),
]


def section(title, intro, content, ident, cotton=False):
    gate = ' data-cotton-scroll hidden' if cotton else ''
    return (f'<section class="pdx-section" id="{ident}"{gate}><div class="pdx-wrap">'
            f'<h2>{E(title)}</h2><p>{E(intro)}</p>{content}</div></section>')


def img(src, alt):
    if not (PUBLIC / src.lstrip('/')).is_file():
        raise FileNotFoundError(src)
    return f'<img src="{E(src)}" alt="{E(alt)}" loading="lazy" width="600" height="400" decoding="async">'


def craft_section(cotton=False):
    cards = ''.join(
        f'<a class="pdx-card" href="/finishes/{slug}/">{img("/reference-finishes/" + picture, name)}'
        f'<div><h3>{E(name)}</h3><p>{E(description)}</p><span>Explore &rarr;</span></div></a>'
        for name, slug, picture, description in CRAFTS
    )
    return section('Explore printing and finishing',
                   'Compare techniques. Availability depends on your chosen material and artwork; some examples use other stocks.',
                   f'<div class="pdx-grid">{cards}</div>', 'pdx-finishes', cotton)


def design_section(config=False, standard=False, legacy=False):
    links = []
    if standard:
        links.append('<a href="/design/"><strong>Design online</strong><span>Choose an existing business-card design or start blank.</span></a>')
    if config:
        links.append('<a href="#cfg-file"><strong>Upload artwork</strong><span>Add your artwork to the configuration above.</span></a>')
    elif legacy:
        links.append('<a href="/configure/?material=cotton"><strong>Upload artwork</strong><span>Open the cotton configurator to add your artwork.</span></a>')
    else:
        links.append('<a href="#lqx-config"><strong>Upload artwork</strong><span>Choose your product and add artwork at checkout.</span></a>')
    links.extend([
        '<a href="/guide/"><strong>Artwork guide</strong><span>Prepare your file before printing.</span></a>',
        '<a href="/contact/"><strong>Ask the studio</strong><span>Discuss your project with our team.</span></a>',
    ])
    previews = ''
    if standard:
        previews = '<div class="pdx-grid pdx-previews">' + ''.join(
            f'<a class="pdx-card" href="/design/">{img("/templates/preview-" + slug + ".webp", name + " business card template")}'
            f'<div><h3>{E(name)}</h3><span>Browse templates &rarr;</span></div></a>'
            for name, slug in [('Classic', 'classic'), ('Midnight', 'midnight'), ('Colour band', 'band'), ('Minimal', 'minimal')]
        ) + '</div><p>Online designer templates use the standard business-card size.</p>'
    difference = '<p>The online designer uses 0.125 in bleed per side; the guides below use 3 mm per side.</p>' if standard else ''
    return section('Prepare your design', 'Choose how to prepare and share your artwork.',
                   '<div class="pdx-actions">' + ''.join(links) + '</div>' + previews + difference,
                   'pdx-design', config)


def template_section(config=False):
    entries = [
        ('standard', 'Standard', '88.9 × 50.8 mm', '94.9 × 56.8 mm', '82.9 × 44.8 mm'),
        ('square', 'Square', '65 × 65 mm', '71 × 71 mm', '59 × 59 mm'),
    ]
    panels = []
    for i, (slug, label, trim, bleed, safe) in enumerate(entries):
        panels.append(
            f'<details class="pdx-size" name="pdx-size"{" open" if i == 0 else ""}>'
            f'<summary>{E(label)} · {E(trim)}</summary><div class="pdx-size-body">'
            f'<div><p>Bleed: {E(bleed)}<br>Trim: {E(trim)}<br>Safe area: {E(safe)}</p>'
            f'{img("/templates/" + slug + ".svg", label + " bleed, trim and safe-area guide")}</div>'
            '<div><h3>Download the guide</h3><p>Extend backgrounds to the outer edge, keep important content inside the safe area, and remove guides before exporting artwork.</p>'
            f'<p><a download href="/templates/{slug}.svg">Download SVG guide</a></p>'
            f'<p><a download href="/templates/{slug}-guide-300dpi.png">Download PNG guide · 300 dpi</a></p></div></div></details>'
        )
    return section('Size and artwork guides',
                   'For these business-card sizes, the guides allow 3 mm bleed and 3 mm safety inside the trim on each side. The square guide is 65 mm; confirm exact dimensions with the studio.',
                   ''.join(panels), 'pdx-templates', config)


def related_section(pid, region):
    category = shop.D[pid]['category']
    candidates = [p for p, item in shop.D.items() if item['category'] == category and p != pid][:4]
    cards = []
    for other in candidates:
        product = shop.D[other]
        picture = '/sticker-artwork/' + STICKER_IMAGES[other] + '.webp' if other in STICKER_IMAGES else shop.img(other)
        cards.append(f'<a class="pdx-card" href="{details.product_link(other, region)}">'
                     f'{img(picture, product["name"])}<div><h3>{E(product["name"])}</h3>'
                     f'<p>{E(shop.COPY[other]["use"])}</p><span>Explore product &rarr;</span></div></a>')
    return section('Explore related products', 'Compare other formats and materials in this category.',
                   '<div class="pdx-grid">' + ''.join(cards) + '</div>', 'pdx-related')


def configurator_faq():
    rows = [
        ('How should I prepare my artwork?', 'Review the artwork guide and use the size guide that matches your card.'),
        ('Are all finishes available on every paper?', 'Availability depends on the selected material and your artwork.'),
        ('What if my selection needs a quotation?', 'Ask the studio to confirm the full price before ordering.'),
        ('Are shipping and tax included in the configured price?', 'Shipping and applicable tax are shown separately at checkout.'),
    ]
    content = ''.join(f'<details class="pdx-size"><summary>{E(q)}</summary><p class="pdx-answer">{E(a)}</p></details>' for q, a in rows)
    return section('Questions about your cards', 'Find more information in our artwork guide or ask the studio.',
                   content, 'pdx-faq', True)


def guides_section(category, region='', cotton=False, pid=None):
    choices = {
        'business-cards': [
            ('business-card-thickness', 'Business card thickness'),
            ('letterpress-business-cards', 'Letterpress business cards'),
            ('foil-colours', 'Foil colours'),
        ],
        'cards-and-postcards': [
            ('postcard-sizes', 'Postcard sizes'),
            ('coated-vs-uncoated-paper', 'Coated and uncoated paper'),
            ('paper-weight-gsm-lb', 'Paper weight'),
        ],
        'stickers-and-labels': [('sticker-materials', 'Sticker materials')],
        'flyers-and-brochures': [
            ('flyer-sizes', 'Flyer sizes'),
            ('brochure-folds', 'Brochure folds'),
            ('coated-vs-uncoated-paper', 'Coated and uncoated paper'),
        ],
        'sleeves-envelopes-invitations': [
            ('paper-weight-gsm-lb', 'Paper weight'),
            ('coated-vs-uncoated-paper', 'Coated and uncoated paper'),
        ],
    }
    selected = choices[category]
    if pid in ('bc-pvc', 'bc-metal'):
        selected = [('pvc-and-metal-cards', 'PVC and metal cards')]
    selected = [('artwork-setup', 'Preparing print-ready artwork'), *selected]
    prefix = '/' + region if region else ''
    links = ''.join(f'<li><a href="{prefix}/guides/{slug}/">{E(label)} &rarr;</a></li>' for slug, label in selected)
    return section('Helpful guides', 'Read practical information for your project.',
                   f'<ul class="pdx-guides">{links}</ul>', 'pdx-guides', cotton)


def services_section(region='', cotton=False):
    prefix = '/' + region if region else ''
    services = [
        ('/sample-kit/', 'Explore samples', 'See the available sample options.'),
        ('/contact/', 'Design assistance', 'Discuss your design needs with the studio.'),
        ('/contact/', 'Larger orders', 'Ask the studio about larger quantities.'),
        ('/contact/', 'Time-sensitive projects', 'Discuss your required date with the studio.'),
    ]
    cards = ''.join(f'<a href="{prefix}{url}"><strong>{E(title)}</strong><span>{E(description)}</span></a>'
                    for url, title, description in services)
    return section('Support for your project', 'Choose the help that fits your project.',
                   f'<div class="pdx-actions">{cards}</div>', 'pdx-services', cotton)


def update(path, content, config=False):
    text = path.read_text()
    text = re.sub(re.escape(START) + r'.*?' + re.escape(END), '', text, flags=re.S)
    text = re.sub(r'<link rel="stylesheet" href="/product-scroll\.css\?v=\d+" data-product-scroll-style>', '', text)
    text = text.replace(SCRIPT, '')
    marker = '<!-- product-details:start --><section class="pd-section pd-more-products"'
    if marker not in text:
        marker = '<!-- product-details:start --><section class="pd-section" id="pd-related"'
    if marker not in text:
        raise ValueError(f'Missing final product section: {path}')
    text = text.replace(marker, START + content + END + marker, 1)
    for before in ('<link rel="stylesheet" href="/sticker-artwork.css?v=1" data-sticker-artwork-style>',
                   '<link rel="stylesheet" href="/product-details.css?v=2" data-product-details-style>'):
        if before in text:
            text = text.replace(before, STYLE + before, 1)
            break
    else:
        raise ValueError(f'Missing existing detail style: {path}')
    if config:
        text = text.replace('</body>', SCRIPT + '</body>', 1)
    path.write_text(text)


def main():
    for region in details.REGIONS:
        for pid, product in shop.D.items():
            path = PUBLIC / region / product['path'].strip('/') / 'index.html'
            standard = pid in STANDARD_PRODUCTS
            content = (craft_section() if pid == 'bc-cotton' else '')
            content += design_section(standard=standard)
            if standard:
                content += template_section()
            content += related_section(pid, region)
            content += guides_section(product['category'], region, pid=pid) + services_section(region)
            update(path, content)
        for slug in details.LEGACY:
            path = PUBLIC / region / 'business-cards' / slug / 'index.html'
            # Technique pages cover several stocks; guides are explicitly for standard business cards.
            update(path, craft_section() + design_section(standard=True, legacy=True) + template_section() +
                   related_section('bc-cotton', region) + guides_section('business-cards', region) + services_section(region))
    path = PUBLIC / 'configure' / 'index.html'
    update(path, craft_section(True) + design_section(config=True, standard=True) + template_section(True) +
           guides_section('business-cards', cotton=True) + services_section(cotton=True) + configurator_faq(), config=True)
    print('Updated 215 product pages and the shared configurator.')


if __name__ == '__main__':
    main()
