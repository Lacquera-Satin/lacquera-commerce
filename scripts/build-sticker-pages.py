#!/usr/bin/env python3
"""Add catalogue-linked sticker artwork to the existing regional pages."""
import html
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / 'public'
REGIONS = ('', 'en-us', 'en-gb', 'en-au', 'en-ca')
STYLE = '<link rel="stylesheet" href="/sticker-artwork.css?v=1" data-sticker-artwork-style>'
START, END = '<!-- sticker-artwork:start -->', '<!-- sticker-artwork:end -->'
E = html.escape

# These are illustrations, not claims about specific orders or manufacturing options.
GROUPS = [
    ('product', 'Product packaging', 'paper', (1, 2, 3, 4, 5, 6)),
    ('waterproof', 'Waterproof label ideas', 'waterproof-labels', (1, 2, 3, 4, 5, 6)),
    ('jar', 'Jars and pantry', 'waterproof-labels', (1, 2, 3, 4, 5, 6)),
    ('bottle', 'Bottles', 'clear-labels', (1, 2, 3, 4, 5, 6)),
    ('soap', 'Soap and body care', 'waterproof-labels', (1, 2, 3, 4, 5, 6)),
    ('cosmetic', 'Cosmetics', 'clear-labels', (1, 2, 3, 4, 5, 6)),
    ('coffee', 'Coffee bags', 'paper', (1, 2, 3, 4, 5, 6)),
    ('candle', 'Candles', 'candle-wine-labels', (1, 2, 3, 4, 5, 6)),
    ('chocolate', 'Chocolate packaging', 'paper', (1, 2, 3, 4, 5, 6)),
    ('envelope', 'Envelope seals', 'envelope-seals', (1, 2, 3, 5)),
    ('skincare', 'Skincare', 'clear-labels', (1, 2, 3, 4, 5, 6)),
    ('wedding', 'Wedding stationery', 'envelope-seals', (2, 3, 4, 5)),
    ('wine', 'Wine bottles', 'candle-wine-labels', (1, 2, 3, 4, 5, 6)),
]
PRODUCTS = {
    'paper': ('Paper stickers', ['material-0', 'product-1', 'product-2', 'coffee-1', 'coffee-2', 'chocolate-3']),
    'fine-paper': ('Fine paper stickers', ['material-6', 'material-10', 'material-11', 'wine-1', 'candle-3', 'wedding-2']),
    'clear-waterproof': ('Clear and waterproof stickers', ['material-17', 'material-18', 'waterproof-1', 'bottle-2', 'cosmetic-2', 'waterproof-5']),
    'logo-stickers': ('Logo stickers', ['logo', 'packaging', 'seal', 'product-1', 'coffee-2', 'product-5']),
    'circle-stickers': ('Circle stickers', ['material-0', 'product-2', 'product-6', 'envelope-1', 'coffee-3', 'seal']),
    'custom-sticker-sheets': ('Custom sticker sheets', ['sheet', 'waterproof-4', 'logo', 'material-1']),
    'thank-you-stickers': ('Thank you stickers', ['gift', 'gift2', 'envelope-1', 'packaging', 'seal']),
    'envelope-seals': ('Envelope seals', ['seal', 'weddingSeal', 'envelope-1', 'envelope-2', 'wedding-2', 'wedding-4']),
    'return-address-labels': ('Return address labels', ['address', 'address2', 'address3', 'address4']),
    'candle-wine-labels': ('Candle and wine labels', ['candle-1', 'candle-2', 'candle-3', 'wine-1', 'wine-3', 'candleSet']),
    'clear-labels': ('Clear labels', ['clearBottle', 'clearEnvelope', 'bottle-2', 'bottle-4', 'cosmetic-2', 'skincare-2']),
    'waterproof-labels': ('Waterproof labels', ['material-17', 'waterproof-1', 'waterproof-2', 'waterproof-3', 'soap-1', 'cosmetic-1']),
}
MATERIALS = [
    ('Coated paper 128 gsm', 'material-0'), ('Coated paper 157 gsm', 'material-1'),
    ('White label paper', 'material-2'), ('Light kraft', 'material-3'),
    ('Brown kraft', 'material-4'), ('Writable paper', 'material-5'),
]
FINE_MATERIALS = [
    ('Off-white grass fiber', 'material-6'), ('Dark yellow grass fiber', 'material-8'),
    ('Woodgrain', 'material-9'), ('Linen, bright white', 'material-10'),
    ('Pearl shimmer, bright white', 'material-11'), ('Laid, bright white', 'material-12'),
    ('Washi', 'material-13'), ('Red with gold flakes', 'material-14'),
    ('Washi with gold flakes', 'material-15'), ('Gold shimmer', 'material-16'),
]
FILMS = [('White waterproof PP', 'material-17'), ('Clear film', 'material-18'),
         ('Matte silver film', 'material-19')]
SHAPES = [('Square corners', 'square'), ('Rounded corners', 'rounded'),
          ('Circle', 'circle'), ('Custom shape', 'custom')]


def image(name, alt, eager=False):
    path = f'/sticker-artwork/{name}.webp'
    if not (PUBLIC / path.lstrip('/')).is_file():
        raise FileNotFoundError(path)
    loading = 'fetchpriority="high"' if eager else 'loading="lazy"'
    return (f'<img src="{path}" alt="{E(alt)}" width="1200" height="900" '
            f'{loading} decoding="async">')


def wrap(content):
    return START + content + END


def card(label, name, href):
    return (f'<a class="sticker-card" href="{E(href)}">{image(name, label)}'
            f'<span>{E(label)} <span aria-hidden="true">&rarr;</span></span></a>')


def section(title, text, content, ident=''):
    attr = f' id="{ident}"' if ident else ''
    return (f'<section class="sticker-section"{attr}><div class="sticker-wrap">'
            f'<h2>{E(title)}</h2><p>{E(text)}</p>{content}</div></section>')


def gallery(slug):
    title, pictures = PRODUCTS[slug]
    cards = ''.join(f'<figure>{image(p, title + " illustration " + str(i + 1))}'
                    f'<figcaption>{E(title)} &middot; {i + 1}</figcaption></figure>'
                    for i, p in enumerate(pictures))
    return section('Explore ' + title.lower(),
                   'Illustrative designs and applications. Check the configurator for the options available for your order.',
                   f'<div class="sticker-photo-grid">{cards}</div>', 'sticker-gallery')


def paper_options(region):
    material = ''.join(card(label, name, '#lqx-config') for label, name in MATERIALS)
    shapes = ''.join(card(label, name, '#lqx-config') for label, name in SHAPES)
    sizes = ''.join(f'<div class="sticker-size"><span aria-hidden="true"></span><strong>{size} in</strong></div>'
                    for size in ('1 × 1', '1.5 × 1.5', '2 × 2', '2.5 × 2.5', '3 × 3'))
    return (section('Explore paper materials', 'See the six paper choices available in the configurator.',
                    f'<div class="sticker-option-grid">{material}</div>') +
            section('Explore shapes', 'Choose the shape in the configurator above.',
                    f'<div class="sticker-option-grid">{shapes}</div>') +
            section('Explore sizes', 'Illustrative diagrams, not shown to scale. Select a size in the configurator above.',
                    f'<div class="sticker-size-grid">{sizes}</div>'))


def material_options(title, entries, note):
    cards = ''.join(card(label, name, '#lqx-config') for label, name in entries)
    return section(title, note, f'<div class="sticker-option-grid">{cards}</div>')


def category(region):
    prefix = '/' + region if region else ''
    material = ''.join(card(label, name, prefix + '/stickers-and-labels/' + slug + '/') for label, name, slug in [
        ('Paper stickers', 'material-0', 'paper'), ('Fine paper stickers', 'material-6', 'fine-paper'),
        ('Clear and waterproof stickers', 'material-17', 'clear-waterproof')])
    shapes = ''.join(card(label, name, prefix + '/stickers-and-labels/' + slug + '/') for label, name, slug in [
        ('Square corners', 'square', 'paper'), ('Rounded corners', 'rounded', 'paper'),
        ('Circle', 'circle', 'circle-stickers'), ('Custom shape', 'custom', 'paper')])
    groups = []
    for group, title, slug, numbers in GROUPS:
        photos = ''.join(f'<figure>{image(f"{group}-{number}", title + " label illustration")}</figure>' for number in numbers)
        link = prefix + '/stickers-and-labels/' + slug + '/'
        groups.append(f'<details class="sticker-use"><summary>{E(title)}</summary>'
                      f'<div class="sticker-photo-grid">{photos}</div>'
                      f'<a class="sticker-link" href="{link}">Explore related stickers &rarr;</a></details>')
    return (section('Shop by material', 'Explore paper, textured papers and films.',
                    f'<div class="sticker-option-grid">{material}</div>', 'sticker-materials') +
            section('Browse by shape', 'Find a shape for your design.',
                    f'<div class="sticker-option-grid">{shapes}</div>', 'sticker-shapes') +
            section('Ideas by application', 'Illustrative examples. Material and product options vary; check the linked configurator.',
                    ''.join(groups), 'sticker-ideas'))


def update(path, content, hero=None):
    text = path.read_text()
    text = re.sub(re.escape(START) + r'.*?' + re.escape(END), '', text, flags=re.S)
    text = text.replace(STYLE, '')
    if hero:
        pattern = r'(<div class="lqx-gallery">)\s*<img [^>]+>'
        text, count = re.subn(pattern, lambda _: '<div class="lqx-gallery">' + image(hero[0], hero[1], eager=True), text, count=1)
        if count != 1:
            raise ValueError(f'Missing product hero: {path}')
        marker = '<!-- product-details:start --><nav class="pd-nav"'
    else:
        for slug, (title, pictures) in PRODUCTS.items():
            pattern = (r'(<a class="lqx-tile" href="/(?:en-(?:us|gb|au|ca)/)?'
                       + re.escape('stickers-and-labels/' + slug + '/')
                       + r'">)\s*<img [^>]+>')
            text, count = re.subn(pattern, lambda m: m.group(1) + image(pictures[0], title + ' illustration'), text, count=1)
            if count != 1:
                raise ValueError(f'Missing category tile for {slug}: {path}')
        marker = '<section class="lqx-section" style="border-top:0;padding-top:36px">'
    if marker not in text:
        raise ValueError(f'Missing insertion marker: {path}')
    text = text.replace(marker, wrap(content) + marker, 1)
    if '<link rel="stylesheet" href="/product-details.css?v=2" data-product-details-style>' in text:
        text = text.replace('<link rel="stylesheet" href="/product-details.css?v=2" data-product-details-style>',
                            STYLE + '<link rel="stylesheet" href="/product-details.css?v=2" data-product-details-style>', 1)
    else:
        text = text.replace('</head>', STYLE + '</head>', 1)
    path.write_text(text)


def main():
    for region in REGIONS:
        base = PUBLIC / region / 'stickers-and-labels'
        update(base / 'index.html', category(region))
        for slug, (title, pictures) in PRODUCTS.items():
            content = gallery(slug)
            if slug == 'paper':
                content = paper_options(region) + content
            elif slug == 'fine-paper':
                content = material_options('Explore fine papers', FINE_MATERIALS,
                    'Select a material in the configurator. Off-white cotton is also available; its sample image is not shown here.') + content
            elif slug == 'clear-waterproof':
                content = material_options('Explore films', FILMS,
                    'Select a material in the configurator above.') + content
            update(base / slug / 'index.html', content, (pictures[0], title + ' illustration'))
    print('Updated five category pages and 60 product pages.')


if __name__ == '__main__':
    main()
