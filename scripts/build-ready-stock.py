#!/usr/bin/env python3
"""Build an enquiry-only preview from the supplied, unconfirmed product list."""
from html import escape
from pathlib import Path
import re
from urllib.parse import quote
from site_navigation import NAV_VERSION

PUBLIC = Path(__file__).resolve().parent.parent / 'public'

# The supplied spreadsheet is a proposal: prices, sizes, images and stock are
# unconfirmed. Keep only the proposed names and categories, not its claims.
GROUPS = [
    ('Business cards', 'Cartes de visite', [
        ('BC-001', 'Blank Business Cards', 'Cartes de visite vierges'),
        ('BC-002', 'Write-In Business Cards', 'Cartes de visite à compléter'),
        ('BC-003', 'QR Frame Cards', 'Cartes à cadre QR'),
        ('BC-004', 'Appointment Cards', 'Cartes de rendez-vous'),
        ('BC-005', 'Painted Edge Blank Cards', 'Cartes vierges à tranches colorées'),
    ]),
    ('Vouchers & gifts', 'Bons et cadeaux', [
        ('VG-001', 'Cash Voucher', 'Bon cadeau à montant libre'),
        ('VG-002', 'Discount Coupon', 'Coupon de réduction'),
        ('VG-003', 'Gift Card with Envelope', 'Carte cadeau avec enveloppe'),
        ('VG-004', 'Loyalty Stamp Card', 'Carte de fidélité à tampons'),
        ('VG-005', 'Raffle Ticket Set', 'Lot de billets de tombola'),
        ('VG-006', 'Gift Certificate', 'Certificat cadeau'),
    ]),
    ('Stickers & labels', 'Autocollants et étiquettes', [
        ('ST-001', 'Signature Stickers', 'Autocollants à signer'),
        ('ST-002', 'Thank-You Seal Stickers', 'Sceaux de remerciement'),
        ('ST-003', 'Price Labels', 'Étiquettes de prix'),
        ('ST-004', 'Address Labels', 'Étiquettes d’adresse'),
        ('ST-005', 'Gift Tags with String', 'Étiquettes cadeau avec ficelle'),
    ]),
    ('Cards & postcards', 'Cartes et cartes postales', [
        ('CP-001', 'Blank Postcards', 'Cartes postales vierges'),
        ('CP-002', 'Thank-You Cards', 'Cartes de remerciement'),
        ('CP-003', 'Invitation Set with Envelope', 'Invitations avec enveloppe'),
        ('CP-004', 'Birthday Card', 'Carte d’anniversaire'),
        ('CP-005', 'Table Place Cards', 'Marque-places'),
        ('CP-006', 'Holiday Greeting Card', 'Carte de vœux'),
    ]),
    ('Paper goods', 'Articles de papeterie', [
        ('PG-001', '2027 Wall Calendar', 'Calendrier mural 2027'),
        ('PG-002', '2027 Desk Calendar', 'Calendrier de bureau 2027'),
        ('PG-003', 'Letterpress Bookmark', 'Marque-page typographique'),
        ('PG-004', 'Mini Notebook', 'Mini carnet'),
        ('PG-005', 'Weekly Planner Pad', 'Bloc de planning hebdomadaire'),
    ]),
    ('Shop supplies', 'Articles pour boutiques', [
        ('SS-001', 'Order Thank-You Insert', 'Carte de remerciement pour commande'),
        ('SS-002', 'Care Instruction Card', 'Carte de conseils d’entretien'),
        ('SS-003', 'Card Paper Sleeve', 'Pochette papier pour cartes'),
        ('SS-004', 'Wi-Fi & Table Card', 'Carte de table Wi-Fi'),
        ('SS-005', 'Gift Wrap Band', 'Bandeau pour emballage cadeau'),
    ]),
]

# The source spreadsheet proposes these materials; they are not confirmed
# specifications. Do not treat them as availability or production claims.
MATERIALS = {
    'BC-001': 'cotton', 'BC-002': 'cotton', 'BC-003': 'uncoated',
    'BC-004': 'uncoated', 'BC-005': 'cotton', 'VG-001': 'cotton',
    'VG-002': 'uncoated', 'VG-003': 'cotton', 'VG-004': 'uncoated',
    'VG-005': 'uncoated', 'VG-006': 'cotton', 'ST-001': 'sticker',
    'ST-002': 'sticker', 'ST-003': 'sticker', 'ST-004': 'sticker',
    'ST-005': 'cotton', 'CP-001': 'cotton', 'CP-002': 'cotton',
    'CP-003': 'cotton', 'CP-004': 'cotton', 'CP-005': 'cotton',
    'CP-006': 'cotton', 'PG-001': 'cotton', 'PG-002': 'cotton',
    'PG-003': 'cotton', 'PG-004': 'uncoated', 'PG-005': 'uncoated',
    'SS-001': 'uncoated', 'SS-002': 'uncoated', 'SS-003': 'cotton',
    'SS-004': 'uncoated', 'SS-005': 'cotton',
}

def build(region):
    french = region == 'fr'
    prefix = f'/{region}' if region else ''
    template = (PUBLIC / region / 'products/index.html').read_text()
    def fragment(pattern):
        found = re.search(pattern, template, re.S)
        if not found:
            raise ValueError(f'Missing page fragment: {pattern}')
        return found.group()
    header = fragment(r'<header\b.*?</header>')
    menu = fragment(r'<nav id="home-menu".*?</nav>')
    footer = fragment(r'<footer\b.*?</footer>')
    # Keep the existing region selector on the same product preview in both languages.
    header = re.sub(r'(<a href=")([^"]*/products/)(" hreflang=")', lambda m: m[1] + m[2].replace('/products/', '/ready-stock/') + m[3], header)
    lang = 'fr' if french else 'en'
    title = 'Collection à découvrir' if french else 'Explore the collection'
    intro = ('Découvrez les articles proposés. Les modèles, formats, disponibilité et prix restent à confirmer auprès du studio. Aucune commande ni paiement en ligne pour le moment.'
             if french else 'Explore the proposed collection. Designs, sizes, availability and pricing are subject to confirmation with the studio. Online ordering and payment are not available yet.')
    pending = 'Prix à confirmer' if french else 'Price to be confirmed'
    image = 'Photo à confirmer' if french else 'Photo to be confirmed'
    enquiry = 'Demander au studio' if french else 'Ask the studio'
    entries = []
    categories = []
    for index, (english, french_name, items) in enumerate(GROUPS):
        category = french_name if french else english
        categories.append(f'<li><button type="button" data-category="{index}" aria-pressed="false">'
                          f'<span>{escape(category)}</span><span>{len(items)}</span></button></li>')
        for sku, name_en, name_fr in items:
            name = name_fr if french else name_en
            subject = quote(f'Ready Stock enquiry: {sku} — {name_en}', safe='')
            body = quote(f'Hello, I would like to ask about {sku} — {name_en}.\n\n', safe='')
            entries.append(f'<article class="ready-card" data-category="{index}" data-material="{MATERIALS[sku]}"><div class="ready-image" aria-label="{escape(image)}"><span>{escape(image)}</span></div>'
                           f'<p class="ready-sku">{sku}</p><h3>{escape(name)}</h3><p class="ready-price">{escape(pending)}</p>'
                           f'<a href="mailto:lacqueras@gmail.com?subject={subject}&amp;body={body}">{escape(enquiry)} <span aria-hidden="true">↗</span></a></article>')
    total = len(entries)
    if set(MATERIALS) != {item[0] for _, _, items in GROUPS for item in items}:
        raise ValueError('Proposed material data must match the product list')
    labels = {
        'filters': 'Filtres' if french else 'Filters',
        'category': 'Catégorie' if french else 'Category',
        'all': 'Tous les articles' if french else 'All products',
        'material': 'Papier proposé' if french else 'Proposed paper',
        'note': 'Matières à confirmer auprès du studio.' if french else 'Materials to be confirmed with the studio.',
        'clear': 'Effacer les filtres' if french else 'Clear filters',
        'empty': 'Aucun article ne correspond à ces filtres. Modifiez ou effacez les filtres.' if french else 'No products match these filters. Change or clear the filters.',
        'count': f'{total} articles' if french else f'{total} products',
    }
    materials = [('cotton', 'Coton' if french else 'Cotton'),
                 ('uncoated', 'Papier non couché' if french else 'Uncoated paper'),
                 ('sticker', 'Papier autocollant' if french else 'Sticker paper')]
    material_options = ''.join(f'<label class="ready-check"><input type="checkbox" value="{key}" data-material-filter> {escape(label)}</label>'
                               for key, label in materials)
    sidebar = f'''<aside id="ready-filters" class="ready-side" aria-label="{labels['filters']}" hidden>
<div class="ready-filter-group"><h2>{labels['category']}</h2><ul class="ready-category">
<li><button type="button" data-category="all" aria-pressed="true"><span>{labels['all']}</span><span>{total}</span></button></li>{"".join(categories)}</ul></div>
<fieldset class="ready-filter-group"><legend>{labels['material']}</legend><p class="ready-filter-note">{labels['note']}</p>{material_options}</fieldset>
<button type="button" class="ready-reset" data-ready-reset>{labels['clear']}</button></aside>'''
    path = prefix + '/ready-stock/'
    html = f'''<!doctype html><html lang="{lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{escape(title)} | Lacquera</title><meta name="description" content="{escape(intro)}">
<link rel="canonical" href="https://lacqueras.com{path}"><link rel="alternate" hreflang="en" href="https://lacqueras.com/ready-stock/"><link rel="alternate" hreflang="fr" href="https://lacqueras.com/fr/ready-stock/">
<link rel="icon" type="image/svg+xml" href="/icons/crane-blue.svg?v=13">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500&family=Manrope:wght@400;500;600;700&display=swap">
<link rel="stylesheet" href="/shop/shop.css?v=43"><link rel="stylesheet" href="/site-navigation.css?v={NAV_VERSION}"><link rel="stylesheet" href="/lang.css?v=9"><link rel="stylesheet" href="/ready-stock.css?v=2"></head>
<body class="lqx"><a class="lqx-skip" href="#main">{'Aller au contenu' if french else 'Skip to content'}</a>{header}{menu}
<main id="main" class="ready-page"><div class="ready-intro"><p>Ready Stock</p><h1>{escape(title)}</h1><p>{escape(intro)}</p></div>
<button type="button" class="ready-toggle" aria-expanded="false" aria-controls="ready-filters" hidden>{labels['filters']}</button>
<div class="ready-layout">{sidebar}<section class="ready-results" aria-label="{labels['all']}"><p class="ready-count" aria-live="polite">{labels['count']}</p>
<div class="ready-grid">{"".join(entries)}</div><p class="ready-empty" hidden>{labels['empty']}</p></section></div></main>
{footer}<script src="/home-navigation.js?v={NAV_VERSION}" defer></script><script src="/ready-stock.js?v=1" defer></script></body></html>'''
    output = PUBLIC / region / 'ready-stock/index.html'
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(html)

def update_home(region):
    home = PUBLIC / region / 'index.html'
    text = home.read_text()
    section = re.search(r'<section id="ready-stock".*?</section>', text, re.S)
    if not section:
        raise ValueError(f'Missing ready-stock section: {home}')
    path = '/' + (region + '/' if region else '') + 'ready-stock/'
    label = 'Découvrir la collection proposée' if region == 'fr' else 'Explore the proposed collection'
    content = section.group()
    link = f'<a class="sc-button secondary" href="{path}">{label}<span aria-hidden="true">↗</span></a>'
    content = re.sub(r'<a class="sc-button secondary" href="[^"]*ready-stock/">.*?</a>', '', content)
    content = content.replace('</div></section>', link + '</div></section>')
    home.write_text(text[:section.start()] + content + text[section.end():])

for region in ('', 'fr', 'en-us', 'en-gb', 'en-au', 'en-ca'):
    build(region)
    update_home(region)
