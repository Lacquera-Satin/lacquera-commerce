#!/usr/bin/env python3
"""Generate the v42 shop pages, category hubs, guides, help, prices, checkout,
sitemap, llms.txt and search index from public/shop/catalog.json.

Run after build-catalog.py:  python3 scripts/build-shop.py
Needs Node 22 (used to run the same pricing engine as the cart).
"""
import json, subprocess, html, datetime, re
from pathlib import Path
from site_navigation import refresh_navigation
from laminated_gallery import STYLESHEET, gallery_markup

ROOT = Path(__file__).resolve().parent.parent
PUB = ROOT / 'public'
SITE = 'https://lacqueras.com'
TODAY = datetime.date.today().isoformat()
V = '42'
D = json.loads(subprocess.check_output(['node', str(ROOT / 'scripts' / 'price-dump.mjs')]))
C = json.loads((PUB / 'shop' / 'catalog.json').read_text())
E = html.escape
SITE_SCHEMA = json.loads((ROOT / 'content' / 'sitewide-schema.jsonld').read_text())
ORG = next(item for item in SITE_SCHEMA['@graph'] if item['@type'] == 'Organization')
WEBSITE = next(item for item in SITE_SCHEMA['@graph'] if item['@type'] == 'WebSite')


def money(v):
    return '—' if v is None else '${:,.2f}'.format(v)


def each(total, q):
    u = total / q
    return f'{u * 100:.1f}¢' if u < 1 else money(u)

# ------------------------------------------------------------------ categories & copy
CATS = {
    'business-cards': {
        'name': 'Business Cards', 'path': '/business-cards/', 'img': 'cat-business-cards',
        'title': 'Custom Business Cards: Letterpress, Cotton, Foil, Metal & PVC | Lacquera',
        'desc': 'Order custom business cards online with instant prices: laminated, fine paper, cotton letterpress, PVC and metal. From 50 cards, free digital proof, no account needed.',
        'h1': 'Business cards',
        'lead': 'Five materials, one simple order page. Pick a card, see the price straight away, and we send a free digital proof before anything is printed.',
        'products': ['bc-laminated', 'bc-fine', 'bc-cotton', 'bc-pvc', 'bc-metal'],
    },
    'cards-and-postcards': {
        'name': 'Cards & Postcards', 'path': '/cards-and-postcards/', 'img': 'cat-cards',
        'title': 'Custom Postcards, Invitations & Thank You Cards | Lacquera',
        'desc': 'Print postcards, invitations and thank-you cards in 4×6, 5×7, 6×9, A6, A5, DL and square sizes. Laminated or uncoated fine paper, from 50 cards with instant pricing.',
        'h1': 'Cards & postcards',
        'lead': 'Postcards on bright laminated card, invitations and thank-you cards on uncoated fine paper you can write on. Seven sizes, prices shown before you order.',
        'products': ['postcards', 'invitations', 'thank-you-cards', 'card-laminated', 'card-fine'],
    },
    'stickers-and-labels': {
        'name': 'Stickers & Labels', 'path': '/stickers-and-labels/', 'img': 'cat-stickers',
        'title': 'Custom Stickers & Labels: Logo, Clear, Waterproof & Kraft | Lacquera',
        'desc': 'Custom stickers and labels on 20 materials: coated paper, kraft, textured fine papers, gold-flake, clear and waterproof PP. Any shape, from 50 pieces, instant prices.',
        'h1': 'Stickers & labels',
        'lead': 'Logo stickers, envelope seals, product labels and sticker sheets on 20 materials. Every shape costs the same, and the price updates as you choose.',
        'products': ['logo-stickers', 'circle-stickers', 'sticker-sheets', 'thank-you-stickers', 'envelope-seals', 'return-address-labels', 'candle-wine-labels', 'clear-labels', 'waterproof-labels', 'paper-stickers', 'fine-paper-stickers', 'clear-waterproof-stickers'],
    },
    'flyers-and-brochures': {
        'name': 'Flyers & Brochures', 'path': '/flyers-and-brochures/', 'img': 'cat-flyers',
        'title': 'Flyer & Brochure Printing: Tri-Fold, Bi-Fold, Menus, Rack Cards | Lacquera',
        'desc': 'Print flyers and folded brochures on six papers: tri-fold, bi-fold, Z-fold, gate fold and accordion. Letter, legal, tabloid and custom sizes from 200 pieces.',
        'h1': 'Flyers & brochures',
        'lead': 'Flat flyers and folded brochures on six papers, from 4 × 6 in to 11 × 17 in or a size of your own. Full colour on both sides at the price of one.',
        'products': ['flyers', 'tri-fold-brochures', 'bi-fold-brochures', 'brochures', 'menu-printing', 'rack-cards', 'real-estate-flyers', 'wedding-programs', 'fine-paper-flyers'],
    },
    'sleeves-envelopes-invitations': {
        'name': 'Card Sleeves, Envelopes & Invitations', 'name_zh': '卡套信封邀请函',
        'path': '/sleeves-envelopes-invitations/', 'img': 'sleeves-category',
        'title': 'Card Sleeves, Envelopes & Invitations | Lacquera',
        'desc': 'Custom card sleeves, pocket folders, envelopes and invitation suites with custom shapes, liners, embossing and foil.',
        'h1': 'Card sleeves, envelopes & invitations',
        'lead': 'Custom presentation pieces made to your dimensions: card sleeves, pocket folders, envelopes, invitation suites and gift card sleeves. Every project is priced at proof / 校样时报价.',
        'products': ['card-sleeves', 'pocket-folders', 'custom-envelopes', 'invitation-suites', 'embossed-foil-sleeves', 'gift-card-sleeves', 'wedding-invitations'],
    },
}

COPY = {
    'bc-laminated': dict(
        title='Laminated Business Cards: Matte, Gloss, Soft-Touch & Sparkle | Lacquera',
        desc='Laminated business cards in 13pt, 15pt and 32pt with matte, gloss, soft-touch or sparkle film included. Full colour both sides, from 50 cards. Add foil or raised UV.',
        h1='Laminated paper business cards',
        intro='Smooth coated card with a protective film on both sides, so colour stays bright and the card resists scuffs. Choose 13pt for value, 15pt for most orders, or 32pt for a thick, rigid card.',
        keys='laminated business cards matte gloss soft touch sparkle spot uv foil thick 32pt',
        use='Everyday business cards, colourful logos, photo-heavy designs, and anyone who wants foil or raised UV at a sensible price.'),
    'bc-fine': dict(
        title='Uncoated Fine Paper Business Cards: Linen, Eggshell, Kraft | Lacquera',
        desc='Uncoated fine paper business cards on 14 papers including Ice White Smooth, linen, eggshell, kraft and pearl. 13pt to 32pt, from 50 cards, writable, with hot foil options.',
        h1='Fine paper business cards',
        intro='Uncoated papers with a natural feel that take a pen: smooth ice white, linen weave, eggshell, kraft, pearl and more. 16pt Ice White Smooth is our best seller.',
        keys='uncoated business cards linen eggshell kraft textured paper writable natural',
        use='Designers, consultants, stationers and anyone who wants a card that feels like good paper and can be written on.'),
    'bc-cotton': dict(
        title='Cotton Letterpress Business Cards, 300–700 gsm | Lacquera',
        desc='Letterpress business cards on thick cotton paper, 300 to 700 gsm. Hand-mixed Pantone inks, blind deboss, hot foil, painted edges and duplex. From 50 cards, instant price.',
        h1='Cotton letterpress business cards',
        intro='Thick, soft cotton card pressed with hand-mixed ink, so every letter sits slightly into the paper. Five stocks from 300 to 700 gsm, up to three ink colours a side, with deboss, foil and painted edges.',
        keys='letterpress business cards cotton paper thick luxury deboss painted edges duplex pantone',
        use='Studios, architects, wedding and hospitality brands, and anyone whose card should be remembered by touch.'),
    'bc-pvc': dict(
        title='Plastic PVC Business Cards & NFC Cards | Lacquera',
        desc='PVC plastic business cards in 15, 30 and 33 mil with frosted, matte or gloss surface. Credit-card size, full colour, numbering and NFC chips. From 10 cards.',
        h1='Plastic PVC business cards',
        intro='Waterproof plastic cards at credit-card size (85.5 × 54 mm) with rounded corners. 30 mil is the thickness of a bank card; 33 mil can carry an NFC chip and starts at just 10 cards.',
        keys='pvc business cards plastic frosted transparent nfc membership card credit card size waterproof',
        use='Membership and loyalty cards, gift cards, tap-to-share NFC cards, and cards that need to survive a wallet.'),
    'bc-metal': dict(
        title='Metal Business Cards: Engraved, Etched & NFC | Lacquera',
        desc='Metal business cards in 0.3 to 1 mm with brushed, frosted, matte or mirror surfaces. Laser engraving, etching, colour print and NFC. From 5 cards.',
        h1='Metal business cards',
        intro='Stainless metal cards decorated by laser engraving, etching or full-colour print. Four thicknesses from 0.3 mm to 1 mm, three sizes, and orders from just 5 cards.',
        keys='metal business cards stainless steel engraved etched black gold nfc luxury',
        use='Executives, VIP and membership programmes, and launches where the card is the gift.'),
    'card-laminated': dict(
        title='Laminated Cards & Postcards in 7 Sizes | Lacquera',
        desc='Laminated cards and postcards in 4×6, 5×7, 6×9, A6, A5, DL and square. 13pt, 15pt or 32pt with matte, gloss, sparkle or soft-touch film. From 50 cards.',
        h1='Laminated cards & postcards',
        intro='Smooth coated cards laminated as standard, so photos and colour stay bright. Seven sizes, three thicknesses, and foil or raised UV if you want a detail that catches the light.',
        keys='laminated cards postcards matte gloss soft touch 4x6 5x7 6x9 a6 a5 dl square',
        use='Marketing postcards, product inserts, menus cards, event and promo cards.'),
    'card-fine': dict(
        title='Uncoated Fine Paper Cards: Notecards & Stationery | Lacquera',
        desc='Fine paper cards on 14 uncoated papers in 4×6, 5×7, 6×9, A6, A5, DL and square. Writable, 13pt to 32pt, from 50 cards, with hot foil options.',
        h1='Fine paper cards',
        intro='Uncoated cards with a natural surface that takes a pen, on 14 papers from Ice White Smooth to kraft and linen. Ideal for notecards, stationery and anything handwritten.',
        keys='fine paper cards uncoated notecards stationery writable linen kraft eggshell',
        use='Notecards, stationery, gift tags, invitations and thank-you notes.'),
    'postcards': dict(
        title='Custom Postcard Printing: 4×6, 5×7 & 6×9 | Lacquera',
        desc='Print custom postcards in 4×6, 5×7 and 6×9 in on laminated 13pt, 15pt or 32pt card. Full colour both sides, matte or gloss, from 50 postcards with instant prices.',
        h1='Postcards',
        intro='Full-colour postcards on laminated card in the three US postcard sizes. 15pt with matte lamination is our default; add foil or raised UV for direct mail that stands out.',
        keys='postcard printing custom postcards 4x6 5x7 6x9 direct mail eddm marketing postcards',
        use='Direct mail, save-the-dates, shop inserts, real estate just-listed cards and artist prints.'),
    'invitations': dict(
        title='Custom Invitation Printing: 5×7, A5 & DL on Fine Paper | Lacquera',
        desc='Wedding, party and event invitations printed on uncoated fine paper in 5×7 in, A5 and DL. Hot foil in 12 colours, 13pt to 32pt, from 50 invitations.',
        h1='Invitations',
        intro='Invitations on uncoated fine paper in 5 × 7 in, A5 and DL. Add hot foil in one of 12 colours, choose a thick 32pt stock, and we proof every card before printing.',
        keys='invitation printing wedding invitations foil invitations 5x7 a5 dl party event',
        use='Weddings, birthdays, corporate events, launches and save-the-dates.'),
    'thank-you-cards': dict(
        title='Custom Thank You Cards for Small Business | Lacquera',
        desc='Custom thank-you cards in A6 and 4×6 in on uncoated paper you can write on. Perfect as package inserts. From 50 cards, foil optional, instant price.',
        h1='Thank-you cards',
        intro='A6 and 4 × 6 in thank-you cards on uncoated fine paper that takes a pen, the classic package insert for small shops and a lovely wedding thank-you.',
        keys='thank you cards small business package insert custom thank you notes wedding',
        use='Order inserts, wedding thank-yous, client gifts and handwritten notes.'),
    'wedding-invitations': dict(
        title='Wedding Invitations & Save the Dates | Lacquera',
        desc='Wedding invitations and Save the Date cards printed to your dimensions with coordinated envelopes, sleeves, foil, embossing and proofing.',
        h1='Wedding invitations & Save the Dates',
        intro='A considered wedding paper suite, from a single Save the Date to a complete invitation set. Choose the card size, paper, envelope, sleeve and finishing with the studio.',
        keys='wedding invitations save the date invitation suite custom wedding stationery envelopes foil',
        use='Wedding invitations, Save the Dates, RSVP cards, ceremony details and coordinated paper suites.'),
    'flyers': dict(
        title='Flyer Printing: 4×6 to 11×17 in on 6 Papers | Lacquera',
        desc='Flyer printing from 200 pieces on six papers, in 4×6, 5×7, 4×9, half letter, letter, legal, tabloid or custom sizes. Full colour both sides, matte, gloss or soft-touch.',
        h1='Flyers',
        intro='Flat flyers printed full colour on both sides at the price of one. Seven standard sizes from 4 × 6 to 11 × 17 in plus custom sizes, on coated, pearl, white card or fine ultra-white paper.',
        keys='flyer printing custom flyers cheap flyers letter size flyers 8.5x11 tabloid',
        use='Events, promotions, handouts, price lists and leaflets.'),
    'brochures': dict(
        title='Brochure Printing: Tri-Fold, Z-Fold, Gate & Accordion | Lacquera',
        desc='Brochure printing with six folds: half, tri-fold, Z-fold, gate fold, 4- and 5-panel accordion. Letter, legal, tabloid or custom, on six papers from 200 pieces.',
        h1='Brochures',
        intro='Folded brochures in six folds on six papers. Sizes are the flat sheet before folding: a letter-size tri-fold folds down to about 3.7 × 8.5 in.',
        keys='brochure printing folded brochures gate fold z fold accordion fold leaflets',
        use='Company and product brochures, programmes, price guides and menus.'),
    'tri-fold-brochures': dict(
        title='Tri-Fold Brochure Printing, 8.5×11 in | Lacquera',
        desc='Tri-fold brochures printed on 8.5×11 in letter paper, folded to about 3.7×8.5 in. Six papers, matte, gloss or soft-touch, from 200 brochures.',
        h1='Tri-fold brochures',
        intro='The classic three-panel brochure: an 8.5 × 11 in sheet letter-folded to about 3.7 × 8.5 in. 157 gsm coated paper with gloss varnish is the default.',
        keys='tri fold brochure printing trifold brochures letter fold 8.5x11 three panel',
        use='Company overviews, services, clinics, tourism and real estate.'),
    'bi-fold-brochures': dict(
        title='Bi-Fold Brochure Printing: Letter, Legal & Tabloid | Lacquera',
        desc='Bi-fold (half-fold) brochures in letter, legal, tabloid or custom sizes on six papers. Folded once to four panels, from 200 brochures.',
        h1='Bi-fold brochures',
        intro='Brochures folded once down the middle to make four panels. An 11 × 17 in tabloid sheet folds to a letter-size booklet cover.',
        keys='bi fold brochure printing half fold brochure 11x17 folded to 8.5x11',
        use='Catalogues, event programmes, menus and presentation folders.'),
    'menu-printing': dict(
        title='Menu Printing for Restaurants & Cafés | Lacquera',
        desc='Restaurant menu printing: folded menus in half fold, tri-fold or Z-fold on 200 gsm matte-laminated paper. Letter, legal or tabloid, from 200 menus.',
        h1='Menu printing',
        intro='Folded menus for restaurants, cafés and takeout. Matte lamination on 200 gsm coated paper is the default, so menus wipe clean and don’t glare under lights.',
        keys='menu printing restaurant menus takeout menus cafe menu folded laminated menu',
        use='Dine-in and takeout menus, drinks lists and event menus.'),
    'wedding-programs': dict(
        title='Wedding Program Printing on Fine Paper | Lacquera',
        desc='Wedding ceremony programs: 8.5×11 in folded in half to 5.5×8.5 in on fine ultra-white or pearl paper. From 200 programs with instant prices.',
        h1='Wedding programs',
        intro='Ceremony programs on an 8.5 × 11 in sheet folded in half to 5.5 × 8.5 in. Fine Ultra White 300 gsm uncoated paper is the default for a soft, elegant feel.',
        keys='wedding programs ceremony programs folded program printing',
        use='Wedding ceremonies, memorial services and formal events.'),
    'rack-cards': dict(
        title='Rack Card Printing, 4×9 in | Lacquera',
        desc='Rack cards printed on 4×9 in coated 300 gsm or white card 250 gsm. Gloss, matte or soft-touch, full colour both sides, from 200 cards.',
        h1='Rack cards',
        intro='Tall 4 × 9 in cards for brochure racks, front desks and counters, on stiff 300 gsm coated paper with gloss lamination by default.',
        keys='rack card printing 4x9 rack cards display rack brochure',
        use='Hotels, tourism, clinics, salons and reception desks.'),
    'real-estate-flyers': dict(
        title='Real Estate Flyer Printing, 8.5×11 in | Lacquera',
        desc='Letter-size real estate flyers for listings and open houses on six papers. Full colour both sides, gloss varnish or lamination, from 200 flyers.',
        h1='Real estate flyers',
        intro='Letter-size flyers for listings, feature sheets and open houses. Full colour on both sides, with a varnish or lamination finish at no extra cost.',
        keys='real estate flyers open house flyers listing flyer feature sheet printing',
        use='Listings, open houses, just-sold mailers and feature sheets.'),
    'fine-paper-flyers': dict(
        title='Fine Paper Flyers on Pearl & Ultra White | Lacquera',
        desc='Premium flyers on uncoated fine ultra-white 300 gsm, white card 250 gsm or pearl 240 gsm. Any standard or custom size, from 200 pieces.',
        h1='Fine paper flyers',
        intro='Flyers on uncoated pearl, white card or fine ultra-white paper, for when a leaflet should feel like stationery.',
        keys='premium flyers fine paper pearl paper uncoated flyers luxury leaflet',
        use='Galleries, boutiques, spas, menus of services and event cards.'),
    'paper-stickers': dict(
        title='Custom Paper Stickers & Kraft Labels | Lacquera',
        desc='Custom paper stickers on coated, white label, writable and kraft papers. Any shape, sizes from 18 mm to 430 mm, from 50 stickers with instant prices.',
        h1='Paper stickers',
        intro='Everyday sticker paper for packaging, seals, price tags and labels you can write on. Six papers at one price, including light and brown kraft.',
        keys='paper stickers kraft stickers labels custom stickers writable labels packaging',
        use='Packaging seals, product labels, price tags and jar labels.'),
    'fine-paper-stickers': dict(
        title='Textured & Gold-Flake Fine Paper Stickers | Lacquera',
        desc='Stickers on 11 fine papers: cotton, linen, laid, woodgrain, washi, pearl shimmer and gold-flake. Any shape from 50 pieces, ideal for weddings and gifts.',
        h1='Fine paper stickers',
        intro='Textured, gold-flake and shimmer papers that make a sticker feel like stationery, for weddings, candles, wine and gift packaging.',
        keys='textured stickers premium labels gold foil stickers washi wedding stickers luxury labels',
        use='Wedding favours, candle and wine labels, gift wrap and luxury packaging.'),
    'clear-waterproof-stickers': dict(
        title='Clear & Waterproof Stickers and Labels | Lacquera',
        desc='Clear, matte silver and white waterproof PP stickers for bottles, jars and cosmetics. Any shape and size, from 50 pieces with instant prices.',
        h1='Clear & waterproof stickers',
        intro='Plastic films that resist water and tearing: white waterproof PP, clear and matte silver. We print full colour without white ink, so on clear film light colours look see-through.',
        keys='clear stickers waterproof stickers transparent labels bottle labels pp labels cosmetics',
        use='Bottles, jars, cosmetics, bath products and fridge or freezer packaging.'),
    'sticker-sheets': dict(
        title='Custom Sticker Sheets, Kiss-Cut | Lacquera',
        desc='Custom kiss-cut sticker sheets in A6, 4×6, 5×7 and A5. Many designs on one sheet, coated, kraft or writable paper, from 50 sheets.',
        h1='Custom sticker sheets',
        intro='Several stickers on one small sheet, kiss-cut so each one peels off. Choose A6, 4 × 6, 5 × 7 in or A5 sheets and mix designs on a sheet.',
        keys='sticker sheets kiss cut sticker sheets custom sticker sheet planner stickers',
        use='Merch, planner stickers, kids’ packs and brand sticker sets.'),
    'return-address-labels': dict(
        title='Custom Return Address Labels | Lacquera',
        desc='Return address labels in 1×2 in with square or rounded corners on six papers, including kraft and writable. From 50 labels with instant prices.',
        h1='Return address labels',
        intro='Small rectangle labels with your name and return address, perfect for holiday cards and shop mailers.',
        keys='return address labels custom address labels holiday address stickers',
        use='Holiday cards, invitations, shop mailers and envelopes.'),
    'logo-stickers': dict(
        title='Custom Logo Stickers for Business & Packaging | Lacquera',
        desc='Round and square logo stickers from 1 to 3 in or custom, on coated, kraft or writable paper. From 50 stickers, any shape, instant prices.',
        h1='Logo stickers',
        intro='Round and square logo stickers for boxes, bags and envelopes. Circle, square, rounded or a custom outline all cost the same.',
        keys='logo stickers business stickers custom logo labels packaging stickers branded stickers',
        use='Packaging seals, bags, boxes, coffee cups and giveaways.'),
    'thank-you-stickers': dict(
        title='Thank You Stickers for Small Business Packaging | Lacquera',
        desc='Round thank-you stickers in 1 to 3 in on coated or kraft paper for packaging and mailers. From 50 stickers, instant prices.',
        h1='Thank-you stickers',
        intro='Round thank-you stickers to seal tissue paper, boxes and mailers. 1.5 in circles on coated paper are the default.',
        keys='thank you stickers small business stickers packaging seal stickers',
        use='Package seals, gift wrap and mailers.'),
    'circle-stickers': dict(
        title='Custom Circle Stickers 1–3 in | Lacquera',
        desc='Custom circle stickers in 1, 1.5, 2, 2.5 and 3 in or any diameter on six papers. From 50 stickers with instant prices.',
        h1='Circle stickers',
        intro='Round stickers in five standard diameters or your own size, on coated, kraft or writable paper.',
        keys='circle stickers round stickers round labels custom circle labels',
        use='Seals, logos, jar lids and giveaways.'),
    'clear-labels': dict(
        title='Clear Labels for Bottles & Jars | Lacquera',
        desc='Clear plastic labels for bottles, jars and cosmetics. Any shape, sizes from 18 mm, from 50 labels. Printed without white ink.',
        h1='Clear labels',
        intro='Transparent labels that let the bottle or product show through. We print full colour without white ink, so design with dark colours for the strongest result.',
        keys='clear labels transparent labels bottle labels jar labels no label look',
        use='Bottles, jars, candles, cosmetics and glass packaging.'),
    'envelope-seals': dict(
        title='Envelope Seal Stickers in Gold Flake & Washi | Lacquera',
        desc='Envelope seal stickers on red gold-flake, washi gold-flake and gold shimmer papers. Round 1 to 2 in, from 50 seals.',
        h1='Envelope seals',
        intro='Round seals on gold-flake and shimmer papers for invitations and letters. Washi with gold flakes in 1.5 in is the default.',
        keys='envelope seals wedding envelope stickers gold seal stickers wax seal alternative',
        use='Wedding invitations, holiday cards, letters and gift envelopes.'),
    'candle-wine-labels': dict(
        title='Candle & Wine Labels on Textured Paper | Lacquera',
        desc='Candle and wine labels on textured cotton, linen, laid, woodgrain and washi papers. 2×3 to 4×6 in or custom, from 50 labels.',
        h1='Candle & wine labels',
        intro='Textured fine papers for candle jars and wine bottles. Off-white cotton in 3 × 4 in is the default; all eight textured papers cost the same.',
        keys='candle labels wine labels custom candle jar labels bottle labels textured paper',
        use='Candles, wine, spirits, olive oil and preserves.'),
    'waterproof-labels': dict(
        title='Waterproof Labels on White PP Film | Lacquera',
        desc='Waterproof labels on thick white PP film that resists water and tearing. Any shape, 1 in to 4×6 in or custom, from 50 labels.',
        h1='Waterproof labels',
        intro='Thick white PP film labels for products that get wet: bath and body, drinks, sauces and anything kept cold.',
        keys='waterproof labels pp labels water resistant labels product labels bath body',
        use='Bath and body, drinks, sauces and chilled products.'),
}

for _pid, _title, _intro, _use, _keys in [
    ('card-sleeves', 'Custom Card Sleeves & Pocket Folders', 'Card sleeves and pocket folders cut to your card dimensions, with custom shapes or an arched notch and your choice of stock and finish.', 'Business cards, product cards, membership cards and presentation pieces.', 'card sleeves pocket folders custom shape arched notch'),
    ('pocket-folders', 'Custom Pocket Folders', 'Presentation folders with one or more pockets, custom die-cut shapes and a considered paper stock for proposals, cards and inserts.', 'Proposals, press kits, welcome packs and premium stationery.', 'pocket folders presentation folders custom die cut'),
    ('custom-envelopes', 'Custom Envelopes with Liners', 'Custom envelopes made to your dimensions, with printed or plain liners, custom flaps and optional seal details.', 'Invitations, stationery, announcements and premium mailers.', 'custom envelopes envelope liners printed envelopes'),
    ('invitation-suites', 'Invitation Suites: Card, Sleeve, Envelope & Seal', 'A coordinated invitation suite combining the invitation card, sleeve, envelope and seal, matched across paper and finish.', 'Weddings, launches, celebrations and formal events.', 'invitation suite card sleeve envelope seal'),
    ('embossed-foil-sleeves', 'Embossed & Foil Sleeves', 'Presentation sleeves with embossing, debossing or foil details for a tactile first impression.', 'Luxury stationery, product launches, gift packaging and premium cards.', 'embossed foil sleeves debossed presentation'),
    ('gift-card-sleeves', 'Gift Card Sleeves with Optional Ribbon', 'Gift card sleeves with a custom fit, printed detail and optional ribbon closure, finished to match your brand.', 'Gift cards, vouchers, hospitality and retail packaging.', 'gift card sleeves ribbon closure custom'),
    ('wedding-invitations', 'Wedding Invitations & Save the Dates', 'Wedding invitations and Save the Date cards made to your dimensions, with coordinated envelopes, sleeves, inserts and finishing.', 'Weddings, engagement announcements, RSVP cards and full invitation suites.', 'wedding invitations save the date rsvp invitation suite envelopes'),
]:
    COPY[_pid] = dict(title=f'{_title} | Lacquera', desc=_intro, h1=_title, intro=_intro, keys=_keys,
                      use=_use)

FAQ_COMMON = [
    ('Do I need an account to order?', 'No. Choose your options, enter your email and delivery address on one page, and place the order. You can create an account later if you want to reorder faster.'),
    ('Will I see a proof before printing?', 'Yes. Every order gets a free digital proof by email, usually within one business day. Nothing is printed until you approve it.'),
    ('What file should I send?', 'A print-ready PDF is best: add 3 mm (1/8 in) bleed on every edge and keep text 3 mm inside the trim. JPG, PNG, AI and PSD also work. If you only have a logo or an idea, choose design help at checkout and we will set it up.'),
    ('Are the prices shown final?', 'Product prices are exact for the options shown. Shipping and any import tax are shown at checkout or confirmed with your proof, before you pay.'),
]


def product_faq(pid, r):
    p = D[pid]; d = p['default']; out = []
    q = d['qty']
    if p['engine'] == 'sleeve':
        out.append((f'How much do {q:,} {p["short"].lower()} cost?', 'This product is priced at proof / 校样时报价 after we confirm the dimensions, materials, quantity and finishing.'))
        if pid == 'wedding-invitations':
            out.extend([
                ('What can be included in a wedding invitation suite?', 'A suite can include the invitation, RSVP card, details card, envelope, liner, sleeve, seal and matching Save the Date. We confirm the final pieces and dimensions in the proof.'),
                ('What paper is best for wedding invitations?', 'Uncoated fine paper is easiest to write on and gives a soft stationery feel. Cotton or textured stocks add tactile depth; coated or laminated card suits photographs and bright colour.'),
                ('How early should I order wedding invitations?', 'Allow time for design, proof approval, production and mailing. A practical plan is to begin several months before the mail date, with the schedule confirmed once the quantity and finishing are known.'),
                ('Can you match the invitation and envelope?', 'Yes. We coordinate paper colour, dimensions, liners, seals and finishing across the invitation, envelope and any sleeve.'),
                ('Are Save the Dates priced separately?', 'They can be ordered as a separate card or included in a suite. The final price is confirmed at proof based on size, paper, quantity and finishing.'),
            ])
    else:
        out.append((f'How much do {q:,} {p["short"].lower()} cost?' if p['engine'] != 'bc' else f'How much do {q} {p["short"].lower()} business cards cost?',
                    f'{q:,} {p["name"].lower()} with our default options cost {money(d["total"])} ({each(d["total"], q)} each), before shipping. '
                    + (f'Prices start at {money(p["min"]["total"])} for {p["min"]["qty"]:,}.' if p.get('min') else '')))
    out.append(('How long does it take?', f'Production takes {d["lead"]} after you approve the proof. Shipping time is added on top and shown at checkout.'))
    e = p['engine']
    if e == 'bc':
        vs = p['variants']
        out.append(('What is the minimum order?', 'The minimum is ' + ', '.join(f'{v["minimum"]} for {v["name"]}' for v in vs) + '.'))
        if p['line'] == 'laminated':
            out.append(('Which lamination should I choose?', 'Matte is the most popular: no glare and easy to read. Gloss makes colour pop, soft-touch feels velvety, and sparkle adds a fine glitter. All cost the same. 13pt comes in gloss or matte only.'))
            out.append(('Can I add spot UV to gloss lamination?', 'Flat UV does not show on gloss film, so choose matte for flat UV. Raised UV is available on 15pt and 32pt with any film.'))
        if p['line'] == 'fine':
            out.append(('Which paper is best?', '16pt Ice White Smooth is our best seller: bright, smooth and easy to write on. Linen and eggshell add texture, kraft gives a natural brown look, and 32pt is two sheets bonded for a very thick card.'))
        if p['line'] == 'cotton':
            out.append(('Why does each ink colour add to the price?', 'Letterpress inks are mixed by hand and every colour is printed separately on its own plate, so each extra colour is another press setup and pass.'))
            out.append(('Can I have painted edges on every cotton paper?', 'Painted edges work on Montericca 360 and 530 gsm and Sumi 700 gsm. Wilde paper has soft edges, so it does not take painted edges or full-bleed colour.'))
        if p['line'] == 'pvc':
            out.append(('Can you add an NFC chip?', 'Yes, on 30 mil and 33 mil cards. 33 mil cards start at 10 pieces. NFC pricing is confirmed with your proof.'))
            out.append(('What size are PVC cards?', 'Credit-card size, 85.5 × 54 mm, with rounded corners. Design your file at 88.5 × 57 mm and keep content 4 mm inside the edge.'))
        if p['line'] == 'metal':
            out.append(('How are metal cards printed?', 'Metal is decorated rather than printed on paper: laser engraving, etching, colour fill or full-colour print. You can combine several, and add laser numbering or an NFC chip.'))
    if e == 'card':
        out.append(('Can I write on the cards?', 'Fine paper cards are uncoated and take pen and pencil. Laminated cards have a film that resists ink, so they are better for photos and bright colour.'))
        out.append(('Do you print both sides?', 'Yes. Full colour on both sides is included in every price.'))
        if pid in ('postcards', 'card-laminated'):
            out.append(('Is 4 × 6 in a standard postcard size?', 'Yes. 4 × 6 in is the most common US postcard size and fits USPS postcard rates (up to 6 × 4.25 in). 5 × 7 and 6 × 9 in are mailed at letter or large-postcard rates; check current USPS rules before mailing.'))
    if e == 'flyer':
        out.append(('Do you print on both sides?', 'Yes. Full colour on both sides costs the same as one side.'))
        out.append(('Which paper should I choose?', '157 gsm coated is a light, economical flyer paper. 200 gsm feels sturdier, and 300 gsm is card weight. Pearl, white card and fine ultra-white are uncoated papers for a premium feel; they are not laminated.'))
        if pid not in ('flyers', 'rack-cards', 'real-estate-flyers', 'fine-paper-flyers'):
            out.append(('Is the size before or after folding?', 'Sizes are the flat sheet before folding. A letter-size (8.5 × 11 in) tri-fold folds to about 3.7 × 8.5 in; a half fold makes 5.5 × 8.5 in.'))
            out.append(('Which papers can take a gate or accordion fold?', 'Gate folds and 4- or 5-panel accordions are made on 157 gsm and 200 gsm coated paper. Heavier papers are scored before folding so the fold does not crack.'))
    if e == 'sticker':
        out.append(('Do you print white ink?', 'No. We print full colour without white ink, so on clear and matte silver film white areas show the film, and on kraft they show the brown paper.'))
        out.append(('Does the shape change the price?', 'No. Square, rounded, circle and custom shapes cost the same. Price depends on size, material and the total quantity across all designs.'))
        out.append(('Can I order several designs?', 'Yes. Enter the number of designs and the quantity of each. The price uses the total across all designs, so more designs bring the unit price down.'))
    return (out + FAQ_COMMON)[:8]

# ------------------------------------------------------------------ html shell
MENU = [
    ('business-cards', 'Business Cards', [
        ('By material', [('Laminated paper', '/business-cards/laminated-paper/', 'Matte, gloss, soft-touch'), ('Fine paper', '/business-cards/fine-paper/', 'Uncoated, writable'), ('Cotton letterpress', '/business-cards/cotton-letterpress/', '300–700 gsm cotton'), ('Plastic PVC', '/business-cards/pvc/', 'Frosted, NFC'), ('Metal', '/business-cards/metal/', 'Engraved, from 5 cards')]),
        ('By finish', [('Letterpress', '/finishes/letterpress/', ''), ('Hot foil stamping', '/finishes/foil/', ''), ('Blind deboss', '/finishes/deboss/', ''), ('Painted edges', '/finishes/edge/', ''), ('Duplex (layered)', '/finishes/duplex/', ''), ('Raised spot UV', '/finishes/raiseduv/', '')]),
        ('Compare & plan', [('Business card prices', '/prices/#business-cards', ''), ('Paper thickness guide', '/guides/business-card-thickness/', ''), ('Material comparison', '/materials/', ''), ('Paper finder', '/paper-finder/', ''), ('Free sample kit', '/sample-kit/', '')]),
    ], ('Cotton letterpress', 'Hand-mixed ink on 300–700 gsm cotton', '/business-cards/cotton-letterpress/', 'bc-cotton')),
    ('cards-and-postcards', 'Cards & Postcards', [
        ('Cards', [('Postcards', '/cards-and-postcards/postcards/', '4×6, 5×7, 6×9 in'), ('Invitations', '/cards-and-postcards/invitations/', '5×7 in, A5, DL'), ('Thank-you cards', '/cards-and-postcards/thank-you-cards/', 'A6, 4×6 in')]),
        ('By paper', [('Laminated cards', '/cards-and-postcards/laminated-paper/', 'Bright, photo-friendly'), ('Fine paper cards', '/cards-and-postcards/fine-paper/', 'Uncoated, takes a pen')]),
        ('Popular sizes', [('4 × 6 in postcards', '/cards-and-postcards/postcards/?size=4x6', ''), ('5 × 7 in invitations', '/cards-and-postcards/invitations/?size=5x7', ''), ('A6 notecards', '/cards-and-postcards/thank-you-cards/?size=a6', ''), ('Postcard size guide', '/guides/postcard-sizes/', '')]),
    ], ('Invitations', '5 × 7 in on fine paper, foil optional', '/cards-and-postcards/invitations/', 'invitations')),
    ('stickers-and-labels', 'Stickers & Labels', [
        ('Stickers', [('Logo stickers', '/stickers-and-labels/logo-stickers/', ''), ('Circle stickers', '/stickers-and-labels/circle-stickers/', ''), ('Custom sticker sheets', '/stickers-and-labels/custom-sticker-sheets/', ''), ('Thank-you stickers', '/stickers-and-labels/thank-you-stickers/', ''), ('Envelope seals', '/stickers-and-labels/envelope-seals/', '')]),
        ('Labels', [('Return address labels', '/stickers-and-labels/return-address-labels/', ''), ('Candle & wine labels', '/stickers-and-labels/candle-wine-labels/', ''), ('Clear labels', '/stickers-and-labels/clear-labels/', ''), ('Waterproof labels', '/stickers-and-labels/waterproof-labels/', '')]),
        ('By material', [('Paper & kraft', '/stickers-and-labels/paper/', '6 everyday papers'), ('Fine & gold-flake', '/stickers-and-labels/fine-paper/', '11 textured papers'), ('Clear & waterproof', '/stickers-and-labels/clear-waterproof/', 'PP, clear, silver'), ('Sticker material guide', '/guides/sticker-materials/', '')]),
    ], ('Custom sticker sheets', 'Kiss-cut, many designs per sheet', '/stickers-and-labels/custom-sticker-sheets/', 'sticker-sheets')),
    ('flyers-and-brochures', 'Flyers & Brochures', [
        ('Flyers', [('Flyers', '/flyers-and-brochures/flyers/', '4×6 to 11×17 in'), ('Rack cards', '/flyers-and-brochures/rack-cards/', '4×9 in'), ('Real estate flyers', '/flyers-and-brochures/real-estate-flyers/', ''), ('Fine paper flyers', '/flyers-and-brochures/fine-paper-flyers/', '')]),
        ('Brochures', [('All brochures & folds', '/flyers-and-brochures/brochures/', '6 folds'), ('Tri-fold brochures', '/flyers-and-brochures/tri-fold-brochures/', ''), ('Bi-fold brochures', '/flyers-and-brochures/bi-fold-brochures/', ''), ('Menus', '/flyers-and-brochures/menu-printing/', ''), ('Wedding programs', '/flyers-and-brochures/wedding-programs/', '')]),
        ('Plan', [('Brochure fold guide', '/guides/brochure-folds/', ''), ('Flyer size guide', '/guides/flyer-sizes/', ''), ('Paper weight chart', '/guides/paper-weight-gsm-lb/', '')]),
    ], ('Tri-fold brochures', '8.5 × 11 in, letter-folded', '/flyers-and-brochures/tri-fold-brochures/', 'tri-fold-brochures')),
    ('sleeves-envelopes-invitations', 'Card Sleeves, Envelopes & Invitations', [
        ('Sleeves', [('Card sleeves', '/sleeves-envelopes-invitations/card-sleeves/', 'Custom shape, arched notch'), ('Pocket folders', '/sleeves-envelopes-invitations/pocket-folders/', 'Custom pockets')]),
        ('Envelopes & suites', [('Custom envelopes', '/sleeves-envelopes-invitations/custom-envelopes/', 'Liners optional'), ('Invitation suites', '/sleeves-envelopes-invitations/invitation-suites/', 'Card + sleeve + envelope + seal'), ('Gift card sleeves', '/sleeves-envelopes-invitations/gift-card-sleeves/', 'Ribbon optional')]),
        ('Finishing', [('Embossed & foil sleeves', '/sleeves-envelopes-invitations/embossed-foil-sleeves/', 'Tactile premium finish')]),
    ], ('Invitation suites', 'Card, sleeve, envelope and seal', '/sleeves-envelopes-invitations/invitation-suites/', 'invitation-suites')),
]
LINKS = [('Showcase', '/cases/'), ('Guides', '/guides/'), ('Help & FAQ', '/help/'),
         ('FAQ', '/faq/'), ('Journal', '/blog/')]
CHEV = '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M1.5 3.5 5 7l3.5-3.5"/></svg>'


def img(slug):
    attachment_images = {
        'postcards': 'postcards.webp',
        'invitations': 'invitation-fold.webp',
        'thank-you-cards': 'thank-you-cards.webp',
        'card-laminated': 'cards.webp',
        'card-fine': 'postcard-stack.webp',
        'flyers': 'flyers.webp',
        'tri-fold-brochures': 'booklets.webp',
        'bi-fold-brochures': 'menu-card.webp',
        'brochures': 'invitation-fold.webp',
        'menu-printing': 'bookmark-flyer.webp',
        'rack-cards': 'label-card.webp',
        'real-estate-flyers': 'sticker-sheet.webp',
        'wedding-programs': 'custom-envelopes.webp',
        'fine-paper-flyers': 'paper-sleeve.webp',
        'wedding-invitations': 'wedding-save-date-01.webp',
    }
    if slug in attachment_images:
        return '/shop/img/' + attachment_images[slug]
    ext = 'png' if slug in {'sleeves-category', 'card-sleeves', 'pocket-folders', 'custom-envelopes', 'invitation-suites', 'embossed-foil-sleeves', 'gift-card-sleeves'} else 'webp' if slug in {'bc-laminated', 'bc-cotton', 'bc-pvc', 'bc-metal'} else 'jpg'
    return f'/shop/img/{slug}.{ext}'


def image_alt(pid):
    return {
        'bc-laminated': 'Holographic laminated business card sheet with repeated FRACAS branding and printed contact details.',
        'bc-cotton': 'White cotton letterpress business card stack with a blind embossed Marlena Schreckengost Visual Design mark.',
        'bc-pvc': 'Black PVC business card stack with Project M Technical Experts branding.',
        'bc-metal': 'Brushed gold metal business cards with engraved lettering and printed contact details.',
    }.get(pid, {
        'postcards': 'A stack of printed postcards with photographic and typographic designs.',
        'invitations': 'A folded invitation card with a photograph and fine paper panels.',
        'thank-you-cards': 'A set of printed thank-you cards with a floral image and message.',
        'card-laminated': 'Colourful art cards held together as a printed postcard set.',
        'card-fine': 'Photographic postcards arranged as a small printed stack.',
        'flyers': 'Bright printed flyers arranged in a flat-lay composition.',
        'tri-fold-brochures': 'A folded booklet opened to show printed panels and paper texture.',
        'bi-fold-brochures': 'A folded menu card and brochure pieces arranged for a print sample.',
        'brochures': 'A coordinated printed invitation-style brochure with folded panels.',
        'menu-printing': 'Tall printed cards arranged as a menu and promotional flyer sample.',
        'rack-cards': 'A selection of narrow printed cards arranged as a rack-card sample.',
        'real-estate-flyers': 'A stack of image-led printed sheets for promotional distribution.',
        'wedding-programs': 'A paper sleeve and invitation-style printed piece arranged as a stationery sample.',
        'fine-paper-flyers': 'A fine-paper printed sleeve and card sample with tactile stock.',
        'wedding-invitations': 'A wedding Save the Date card and invitation suite sample on fine paper.',
    }.get(pid, f'{D[pid]["name"]} by Lacquera'))


def header():
    cats = ''
    for key, label, cols, feat in MENU:
        colhtml = ''.join(
            f'<div class="lqx-col"><h3>{E(h)}</h3><ul>' + ''.join(
                f'<li><a href="{u}">{E(t)}{f"<small>{E(s)}</small>" if s else ""}</a></li>' for t, u, s in items) + '</ul></div>'
            for h, items in cols)
        cats += (f'<li><button class="lqx-cat" aria-expanded="false" aria-controls="lqx-p-{key}">{E(label)}{CHEV}</button>'
                 f'<div class="lqx-panel" id="lqx-p-{key}" hidden><div class="lqx-panel-in"><a class="lqx-all" href="/{key}/">All {E(label.lower())} &rarr;</a>{colhtml}'
                 f'<a class="lqx-feature" href="{feat[2]}"><b>{E(feat[0])}</b><span>{E(feat[1])}</span><img src="{img(feat[3])}" alt="{E(image_alt(feat[3])) if feat[3] in D else ""}" loading="lazy" width="600" height="450"></a></div></div></li>')
    cats += ''.join(f'<li><a class="lqx-cat" href="{u}">{E(t)}</a></li>' for t, u in LINKS)
    drawer = ''.join(f'<details><summary>{E(label)}</summary><a href="/{key}/">All {E(label.lower())}</a>' + ''.join(
        f'<h4>{E(h)}</h4>' + ''.join(f'<a href="{u}">{E(t)}</a>' for t, u, s in items) for h, items in cols) + '</details>'
        for key, label, cols, feat in MENU)
    drawer += '<div>' + ''.join(f'<a href="{u}">{E(t)}</a>' for t, u in LINKS + [('Free sample kit', '/sample-kit/'), ('Your account', '/account/'), ('Contact the studio', '/contact/')]) + '</div>'
    return f'''<a class="lqx-skip" href="#main">Skip to content</a>
<header class="lqx-header"><div class="lqx-wrap lqx-top">
<a class="lqx-brand" href="/" aria-label="Lacquera home"><img src="/brand/lacquera-lockup.svg?v=42" alt="Lacquera" width="139" height="26"></a>
<div class="lqx-search" role="search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input type="search" placeholder="Search business cards, stickers, brochures…" aria-label="Search products" autocomplete="off"><div class="lqx-results" role="listbox"></div></div>
<div class="lqx-actions"><a class="lqx-text" href="/help/">Help</a><a class="lqx-icon" href="/account/" aria-label="Your account"><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.5"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/></svg></a><a class="lqx-icon" href="/checkout/" aria-label="Cart"><svg viewBox="0 0 24 24"><path d="M3 4h2l2.2 11h11.3L21 7H6.2"/><circle cx="9" cy="20" r="1.3"/><circle cx="18" cy="20" r="1.3"/></svg><span class="lqx-count"></span></a><a class="lqx-kit" href="/sample-kit/">Free sample kit</a><button class="lqx-burger" type="button" aria-label="Menu" aria-expanded="false" aria-controls="lqx-drawer"><span></span><span></span><span></span></button></div>
</div><nav class="lqx-cats" aria-label="Products"><ul>{cats}</ul></nav></header>
<div class="lqx-drawer" id="lqx-drawer" hidden><div class="lqx-drawer-in" role="dialog" aria-label="Menu"><button class="lqx-drawer-close" type="button" aria-label="Close menu">&times;</button>
<div class="lqx-search" role="search" style="margin:44px 0 10px;max-width:none"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input type="search" placeholder="Search products" aria-label="Search products"><div class="lqx-results"></div></div>{drawer}</div></div>'''


def footer():
    cols = [('Business cards', [(t, u) for t, u, s in MENU[0][2][0][1]]),
            ('Cards & stickers', [('Postcards', '/cards-and-postcards/postcards/'), ('Invitations', '/cards-and-postcards/invitations/'), ('Thank-you cards', '/cards-and-postcards/thank-you-cards/'), ('Logo stickers', '/stickers-and-labels/logo-stickers/'), ('Labels', '/stickers-and-labels/')]),
            ('Flyers & brochures', [('Flyers', '/flyers-and-brochures/flyers/'), ('Tri-fold brochures', '/flyers-and-brochures/tri-fold-brochures/'), ('Menus', '/flyers-and-brochures/menu-printing/'), ('Rack cards', '/flyers-and-brochures/rack-cards/'), ('All prices', '/prices/')]),
            ('Sleeves & invitations', [('Card sleeves', '/sleeves-envelopes-invitations/card-sleeves/'), ('Custom envelopes', '/sleeves-envelopes-invitations/custom-envelopes/'), ('Invitation suites', '/sleeves-envelopes-invitations/invitation-suites/'), ('Gift card sleeves', '/sleeves-envelopes-invitations/gift-card-sleeves/')]),
            ('Help', [('Help & FAQ', '/help/'), ('Frequently asked questions', '/faq/'), ('Journal', '/blog/'),
                      ('How ordering works', '/help/#ordering'), ('Artwork setup', '/guides/artwork-setup/'),
                      ('Delivery', '/delivery/'), ('Contact', '/contact/')])]
    c = ''.join(f'<div><h3>{E(h)}</h3><ul>' + ''.join(f'<li><a href="{u}">{E(t)}</a></li>' for t, u in items) + '</ul></div>' for h, items in cols)
    return f'''<footer class="lqx-footer"><div class="lqx-wrap"><div class="lqx-foot-grid"><div><img src="/brand/lacquera-lockup-light.svg?v=42" alt="Lacquera" width="139" height="26" style="height:23px;width:auto;margin-bottom:14px"><p style="max-width:32ch;font-size:14px;color:#b7b3c6">Paper, printing and finishing for business cards, cards, stickers and brochures, since 2021.</p><p style="font-size:14px"><a href="mailto:lacqueras@gmail.com">lacqueras@gmail.com</a></p></div>{c}</div>
<div class="lqx-foot-bottom"><span>&copy; {datetime.date.today().year} Lacquera. Prices in USD.</span><span><a href="/privacy/">Privacy</a> · <a href="/terms/">Terms</a> · <a href="/sitemap.xml">Sitemap</a></span></div></div></footer>'''


def page(path, title, desc, body, ld=(), image=None, extra_head='', robots='index,follow,max-image-preview:large', og_type='website'):
    url = SITE + path
    image = image or SITE + img('cat-business-cards')
    graph = [ORG, {**WEBSITE,
                   "potentialAction": {"@type": "SearchAction", "target": SITE + "/shop/?q={search_term_string}", "query-input": "required name=search_term_string"}}]
    graph += list(ld)
    out = f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#121831">
<title>{E(title)}</title><meta name="description" content="{E(desc)}"><meta name="robots" content="{robots}"><link rel="canonical" href="{url}">
<meta property="og:type" content="{og_type}"><meta property="og:site_name" content="Lacquera"><meta property="og:url" content="{url}"><meta property="og:title" content="{E(title)}"><meta property="og:description" content="{E(desc)}"><meta property="og:image" content="{image}"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/svg+xml" href="/icons/crane-blue.svg?v=13"><link rel="icon" type="image/png" sizes="32x32" href="/icons/crane-32.png?v=13">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500&family=Manrope:wght@400;500;600;700&display=swap">
<link rel="stylesheet" href="/shop/shop.css?v={45 if path == '/checkout/' else V}">{extra_head}
<script type="application/ld+json">{json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False)}</script>
</head><body class="lqx">{header()}<main id="main">{body}</main>{footer()}<script type="module" src="/shop/shop.js?v={57 if path in ('/checkout/', '/business-cards/pvc/') else 46}"></script></body></html>'''
    f = PUB / path.strip('/') / 'index.html'
    f.parent.mkdir(parents=True, exist_ok=True)
    f.write_text(refresh_navigation(out,path))
    SITEMAP.append(path)


def crumbs(items):
    lis = ''.join(f'<li><a href="{u}">{E(t)}</a></li>' if u else f'<li aria-current="page">{E(t)}</li>' for t, u in items)
    ld = {"@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": i + 1, "name": t, **({"item": SITE + u} if u else {})} for i, (t, u) in enumerate(items)]}
    return f'<nav class="lqx-crumbs" aria-label="Breadcrumb"><ol>{lis}</ol></nav>', ld


def faq_html(faqs, id_='faq'):
    body = ''.join(f'<details><summary>{E(q)}</summary><div><p>{E(a)}</p></div></details>' for q, a in faqs)
    ld = {"@type": "FAQPage", "@id": f"#{id_}", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in faqs]}
    return f'<div class="lqx-faq">{body}</div>', ld


def table_html(t, qlabel='Quantity'):
    head = ''.join(f'<th class="n" scope="col">{E(str(c))}</th>' for c in t['cols'])
    lab = lambda x: f'{x:,}' if isinstance(x, (int, float)) else E(str(x))
    head = ''.join(f'<th class="n" scope="col">{lab(c)}</th>' for c in t['cols'])
    rows = ''.join(f'<tr><th scope="row">{lab(r[0])}</th>' + ''.join(f'<td class="n">{money(v)}</td>' for v in r[1:]) + '</tr>'
                   for r in t['rows'] if any(v is not None for v in r[1:]))
    note = f'<p class="lqx-note">{E(t["note"])} Prices in USD per order, before shipping.</p>' if t.get('note') is not None else ''
    return f'<h3>{E(t["title"])}</h3><div class="lqx-scroll"><table class="lqx-table"><thead><tr><th scope="col">{qlabel}</th>{head}</tr></thead><tbody>{rows}</tbody></table></div>{note}'


def facts(pid):
    p = D[pid]; e = p['engine']; rows = []
    if e == 'bc':
        vs = p['variants']
        rows.append(('Thickness', '; '.join(f'{v["name"]} ({v["thickness"].split("·")[-1].strip() if "·" in v["thickness"] else v["thickness"]})' for v in vs)))
        surf = sorted({s for v in vs for s in v['surfaces']})
        rows.append({'laminated': ('Lamination', ', '.join(surf) + ' (included)'), 'fine': ('Papers', ', '.join(surf)), 'cotton': ('Paper colours', ', '.join(surf)), 'pvc': ('Surface', ', '.join(surf)), 'metal': ('Surface', ', '.join(surf))}[p['line']])
        rows.append(('Size', {'pvc': '85.5 × 54 mm (credit-card size), rounded corners', 'metal': '89 × 51 mm, 85 × 54 mm or 80 × 50 mm, rounded corners'}.get(p['line'], '3.5 × 2 in (US standard) or 2.56 × 2.56 in square')))
        rows.append(('Printing', {'cotton': 'Letterpress, up to 3 hand-mixed Pantone inks per side', 'metal': 'Laser engraving, etching, colour fill or full-colour print', 'pvc': 'Full colour, both sides'}.get(p['line'], 'Full colour on both sides, included')))
        rows.append(('Minimum order', ', '.join(f'{v["minimum"]} ({v["name"]})' for v in vs)))
        rows.append(('Production time', '; '.join(sorted({v['lead'].replace(' days', ' business days', 1) for v in vs}))))
        fins = [f['name'] for f in p['finishes'] if f['on'] and f['id'] not in ('spot',)]
        rows.append(('Finishes', ', '.join(fins)))
    if e == 'card':
        rows.append(('Sizes', ', '.join(s['label'] for s in p['sizes'])))
        rows.append(('Thickness', ', '.join(v['name'] for v in p['variants'])))
        if p['papers']:
            rows.append(('Papers', ', '.join(sorted({pp['name'] for pp in p['papers']}))))
        lam = [x for x in p['laminations'] if x != 'none']
        rows.append(('Lamination', ', '.join({'gloss': 'gloss', 'matte': 'matte', 'sparkle': 'sparkle', 'softTouch': 'soft-touch'}[x] for x in lam) + ' (included)' if lam else 'None: uncoated, writable'))
        rows.append(('Printing', 'Full colour on both sides, included'))
        rows.append(('Minimum order', '50 cards (200 on 13pt value card)'))
        rows.append(('Production time', p['default']['lead'] + ' (5–7 days with foil or UV)'))
        rows.append(('Finishes', ', '.join(f['name'] for f in p['finishes'] if f['state'] == 'yes') or '—'))
    if e == 'flyer':
        rows.append(('Sizes', ', '.join(s['label'] for s in p['sizes']) + (', or custom 100–600 mm' if p['custom'] else '')))
        if len(p['folds']) > 1 or p['folds'][0]['id'] != 'none':
            rows.append(('Folds', ', '.join(f['name'] for f in p['folds'])))
        rows.append(('Papers', ', '.join(f'{pp["name"]} ({pp["us"]})' for pp in p['papers'])))
        rows.append(('Finish', ', '.join(l['name'] for l in p['laminations']) + ' (no extra charge)'))
        rows.append(('Printing', 'Full colour on both sides at the price of one'))
        rows.append(('Minimum order', '200 pieces'))
        rows.append(('Production time', '3–5 business days'))
    if e == 'sticker':
        rows.append(('Materials', ', '.join(m['name'] for m in p['materials'])))
        rows.append(('Shapes', ', '.join({'square': 'square corners', 'rounded': 'rounded corners', 'circle': 'circle', 'custom': 'custom die-cut shape'}[s] for s in p['shapes']) + ' (same price)'))
        rows.append(('Sizes', ', '.join(s['label'] for s in p['sizes']) + (', or custom 18 × 18 to 430 × 301 mm' if p['custom'] else '')))
        rows.append(('Printing', 'Full colour (CMYK) on the front. No white ink.'))
        rows.append(('Minimum order', '50 per design'))
        rows.append(('Production time', '3–4 business days'))
    if e == 'sleeve':
        rows.extend([('Format', 'Custom dimensions and custom shape, including arched notch options'),
                     ('Paper and finish', 'Paper stock, printing, embossing, debossing, foil, liners and optional ribbon are selected with the proof'),
                     ('Minimum order', 'Confirmed with the proof'),
                     ('Price', 'Priced at proof / 校样时报价'),
                     ('Production time', 'Confirmed with the proof')])
    return rows


def offer_ld(pid, url):
    p = D[pid]
    lows = [v for t in p['tables'] for r in t['rows'] for v in r[1:] if v]
    low = p['min']['total'] if p.get('min') else min(lows)
    high = max(lows) if lows else low
    return {"@type": "AggregateOffer", "priceCurrency": "USD", "lowPrice": f'{low:.2f}', "highPrice": f'{max(high, low):.2f}', "offerCount": len(lows) or 1,
            "availability": "https://schema.org/InStock", "url": url}


def product_page(pid):
    p = D[pid]; cp = COPY[pid]; cat = CATS[p['category']]
    path = p['path']; url = SITE + path
    d = p['default']; q = d['qty']
    cr, crld = crumbs([('Home', '/'), (cat['name'], cat['path']), (p['name'], None)])
    faqs = product_faq(pid, p)
    fh, fld = faq_html(faqs)
    quoted_product = p['engine'] == 'sleeve'
    answer = (f'<strong>{q:,} {E(p["name"].lower())} are priced at proof / 校样时报价</strong> with the options shown. ' if quoted_product else f'<strong>{q:,} {E(p["name"].lower())} cost {money(d["total"])}</strong> ({each(d["total"], q)} each) with the options shown. '
              + (f'Orders start at {money(p["min"]["total"])} for {p["min"]["qty"]:,}. ' if p.get('min') else '')
              + f'Production takes {E(d["lead"])} after you approve a free digital proof.')
    tables = ('<p class="lqx-answer">Priced at proof / 校样时报价. Send your dimensions, quantity, paper and finishing requirements for a confirmed quote.</p>'
              if quoted_product else ''.join(table_html(t) for t in p['tables']))
    if p.get('finishTable') and p['finishTable']['rows']:
        tables += table_html({**p['finishTable'], 'note': 'Added to the card price. Foil and per-side finishes are per colour, per side.'}, 'Finish')
    fact_rows = ''.join(f'<dt>{E(k)}</dt><dd>{E(v)}</dd>' for k, v in facts(pid))
    opts = ''
    if p['engine'] == 'sleeve':
        opts = '<h3>Choose with the studio</h3><ul>' + ''.join(f'<li>{E(x)}</li>' for x in C['sleeves']['products'][next(i for i, x in enumerate(C['sleeves']['products']) if x['id'] == pid)]['options']) + '</ul><p class="lqx-note">Priced at proof / 校样时报报价. We confirm dimensions, materials, quantities and finishing before production.</p>'
    elif p['engine'] == 'bc':
        opts = ''.join(f'<li><b>{E(v["name"])}</b>: {E(v["note"] or "")} Minimum {v["minimum"]}.</li>' for v in p['variants'])
        opts = f'<h3>Thickness options</h3><ul>{opts}</ul>'
        opts += '<h3>Finishes</h3><ul>' + ''.join(f'<li><b>{E(f["name"])}</b>: {E(f["text"])} Available on {E(", ".join(f["on"]) or "request")}.</li>' for f in p['finishes'] if f['id'] not in ('spot',)) + '</ul>'
    elif p['engine'] == 'card' and p['papers']:
        opts = '<h3>Papers</h3><ul>' + ''.join(f'<li><b>{E(pp["name"])}</b>{" (best seller)" if pp["bestseller"] else ""}: {E(pp["texture"] if pp["texture"] != "To be confirmed" else "fine uncoated")} surface, {", ".join(pp["thickness"])}. {E(pp["note"])}</li>' for pp in p['papers']) + '</ul>'
    elif p['engine'] == 'flyer':
        opts = '<h3>Papers</h3><ul>' + ''.join(f'<li><b>{E(pp["name"])}</b> ({E(pp["us"])}): {E(pp["description"] or ("coated, takes matte, gloss, varnish or soft-touch" if pp["coated"] else ""))}</li>' for pp in p['papers']) + '</ul>'
        if len(p['folds']) > 1 or p['folds'][0]['id'] != 'none':
            opts += '<h3>Folds</h3><ul>' + ''.join(f'<li><b>{E(f["name"])}</b>: {E(f["text"])}</li>' for f in p['folds']) + '</ul>'
    elif p['engine'] == 'sticker':
        opts = '<h3>Materials</h3><ul>' + ''.join(f'<li><b>{E(m["name"])}</b>{": " + E(m["description"]) if m["description"] else ""} {E(m["warning"])}</li>' for m in p['materials']) + '</ul>'
    related = [x for x in cat['products'] if x != pid][:4]
    rel = ''.join(tile(x) for x in related)
    gallery = []
    samples_html = gallery_markup() if pid == 'bc-laminated' else ''
    if pid == 'wedding-invitations':
        gallery = [f'wedding-save-date-0{i}.webp' for i in range(1, 7)]
    gallery_html = ''
    if gallery:
        gallery_html = '<div class="lqx-gallery-grid">' + ''.join(
            f'<img src="/shop/img/{name}" alt="Wedding invitation and Save the Date print sample {i}" loading="lazy" width="900" height="1200">'
            for i, name in enumerate(gallery, 1)
        ) + '</div>'
    body = f'''<div class="lqx-wrap">{cr}
<div class="lqx-product"><div class="lqx-gallery"><img src="{img(pid)}" alt="{E(image_alt(pid))}" width="1200" height="900" fetchpriority="high">{samples_html}</div>
<div><h1>{E(cp['h1'])}</h1><p class="lqx-sum">{E(cp['intro'])}</p>
<div class="lqx-config" id="lqx-config" data-product="{pid}" data-image="{img(pid)}"><p class="lqx-note">{'Priced at proof / 校样时报价.' if quoted_product else 'Loading prices… From ' + money(p['min']['total'] if p.get('min') else d['total']) + '.'}</p></div></div></div></div>
{gallery_html}
<section class="lqx-section" id="price"><div class="lqx-wrap"><h2>{E(p['name'])} prices</h2><div class="lqx-answer"><p>{answer}</p></div><div style="margin-top:28px">{tables}</div></div></section>
<section class="lqx-section" id="specs"><div class="lqx-wrap lqx-facts"><div><h2>Quick facts</h2><p>{E(cp['use'])}</p><p class="lqx-note">Last updated {TODAY}.</p></div><dl class="lqx-dl">{fact_rows}</dl></div></section>
<section class="lqx-section" id="options"><div class="lqx-wrap"><h2>Options explained</h2>{opts}</div></section>
<section class="lqx-section" id="how"><div class="lqx-wrap"><h2>How ordering works</h2><ol class="lqx-steps"><li><h3>Choose and see the price</h3><p>The best-selling options are already selected. Change anything and the price updates instantly.</p></li><li><h3>Check out in one page</h3><p>Email, delivery address, done. No account. Send artwork now, later by email, or ask us to design it.</p></li><li><h3>Approve your free proof</h3><p>We email a digital proof within one business day. We print only after you approve.</p></li></ol></div></section>
<section class="lqx-section" id="faq"><div class="lqx-wrap"><h2>Questions about {E(p['short'].lower())}</h2>{fh}</div></section>
<section class="lqx-section"><div class="lqx-wrap"><h2>Related products</h2><div class="lqx-grid">{rel}</div></div></section>'''
    prod_ld = {"@type": "Product", "@id": url + "#product", "name": p['name'], "description": cp['desc'], "image": [SITE + img(pid)] + [SITE + '/shop/img/' + x for x in gallery],
               "brand": {"@type": "Brand", "name": "Lacquera"}, "manufacturer": {"@id": SITE + "/#organization"}, "category": cat['name'],
               "offers": ({"@type": "Offer", "priceCurrency": "USD", "description": "Priced at proof / 校样时报价", "url": url} if quoted_product else offer_ld(pid, url)),
               "additionalProperty": [{"@type": "PropertyValue", "name": k, "value": v} for k, v in facts(pid)]}
    how = {"@type": "HowTo", "name": f"How to order {p['name'].lower()}", "step": [
        {"@type": "HowToStep", "name": "Choose options", "text": "Pick size, paper and quantity; the price updates instantly."},
        {"@type": "HowToStep", "name": "Check out", "text": "Enter email and delivery address on one page. No account needed."},
        {"@type": "HowToStep", "name": "Approve the proof", "text": "Approve the free digital proof emailed within one business day; printing starts after approval."}]}
    gallery_head = STYLESHEET if pid == 'bc-laminated' else ''
    page(path, cp['title'], cp['desc'], body, [crld, prod_ld, fld, how], image=SITE + img(pid), extra_head=gallery_head)
    INDEX.append({'t': p['name'], 'u': path, 'c': cat['name'] + (' · priced at proof / 校样时报价' if quoted_product else f' · from {money(p["min"]["total"])}'), 'k': cp['keys'], 'image': img(pid), 'alt': image_alt(pid)})


def tile(pid):
    p = D[pid]
    return (f'<a class="lqx-tile" href="{p["path"]}"><img src="{img(pid)}" alt="{E(image_alt(pid))}" loading="lazy" width="600" height="450"><h3>{E(p["name"])}</h3>'
            f'<p>{E(COPY[pid]["intro"].split(". ")[0])}.</p><p class="lqx-from">{("Priced at proof / 校样时报价" if p["engine"] == "sleeve" else "From " + money(p["min"]["total"] if p.get("min") else p["default"]["total"]))}</p></a>')


def category_page(key):
    cat = CATS[key]
    cr, crld = crumbs([('Home', '/'), (cat['name'], None)])
    tiles = ''.join(tile(x) for x in cat['products'])
    def row(x):
        p = D[x]; quoted = p['engine'] == 'sleeve'
        price_label = 'Priced at proof / 校样时报价' if quoted else money(p['min']['total'])
        qty_label = 'To confirm' if quoted else f'{p["min"]["qty"]:,}'
        return f'<tr><th scope="row"><a href="{p["path"]}">{E(p["name"])}</a></th><td>{E(COPY[x]["use"])}</td><td class="n">{price_label}</td><td class="n">{qty_label}</td><td>{E(p["default"]["lead"])}</td></tr>'
    rows = ''.join(row(x) for x in cat['products'] if D[x].get('min') or D[x]['engine'] == 'sleeve')
    cmp = f'<div class="lqx-scroll"><table class="lqx-table"><thead><tr><th>Product</th><th>Best for</th><th class="n">From</th><th class="n">Min. qty</th><th>Production</th></tr></thead><tbody>{rows}</tbody></table></div>'
    faqs = []
    if key == 'business-cards':
        faqs = [('Which business card material should I choose?', 'Laminated paper is the most affordable and colourful. Fine paper is uncoated and writable. Cotton letterpress is thick and tactile. PVC is waterproof and can carry NFC. Metal is the most memorable and starts at 5 cards.'),
                ('How thick are your business cards?', 'From 13pt (0.32 mm) laminated and fine paper up to 39pt (1 mm) cotton and 1 mm metal. 16pt is a standard premium card; 32pt and above feels noticeably rigid.'),
                ('What is the cheapest business card?', f'200 standard 13pt laminated cards cost {money(D["bc-laminated"]["min"]["total"])}, printed on shared press sheets. 15pt digital cards start at 50 for $14.')]
    elif key == 'cards-and-postcards':
        faqs = [('What sizes do you print?', '4 × 6, 5 × 7 and 6 × 9 in, A6 (105 × 148 mm), A5 (148 × 210 mm), DL (99 × 210 mm) and 5.5 in square.'),
                ('Laminated or fine paper?', 'Laminated cards are bright and photo-friendly with matte, gloss, sparkle or soft-touch film. Fine paper cards are uncoated and take a pen, ideal for invitations and notes.')]
    elif key == 'stickers-and-labels':
        faqs = [('How are stickers priced?', 'By area, material band and the total quantity across all your designs. Every shape costs the same. A 2 in circle on coated paper costs $18.06 for 100.'),
                ('Are your stickers vinyl?', 'No. We use coated and fine papers and PP plastic film. White waterproof PP resists water and tearing; clear and matte silver are thin films printed without white ink.')]
    elif key == 'sleeves-envelopes-invitations':
        faqs = [('How are these products priced?', 'Every sleeve, envelope and invitation suite is priced at proof / 校样时报价 after we confirm the dimensions, materials, quantity and finishing.'),
                ('Can you make custom shapes?', 'Yes. Custom shapes, arched notches, liners, embossing, foil and optional ribbon closures are reviewed with the proof.')]
    else:
        faqs = [('What is the minimum order?', '200 pieces for every flyer and brochure.'),
                ('Which fold should I choose?', 'Tri-fold (letter fold) is the classic brochure. Half fold makes a simple four-panel booklet. Z-fold opens like a map, gate fold opens like doors, and accordions give 4 or 5 panels in a row.')]
    fh, fld = faq_html(faqs + FAQ_COMMON[:2])
    itemlist = {"@type": "ItemList", "itemListElement": [{"@type": "ListItem", "position": i + 1, "url": SITE + D[x]['path'], "name": D[x]['name']} for i, x in enumerate(cat['products'])]}
    body = f'''<div class="lqx-wrap">{cr}<h1>{E(cat['h1'])}</h1><p class="lqx-lead">{E(cat['lead'])}</p><ul class="lqx-trust"><li>Instant prices, no quote forms</li><li>Free digital proof</li><li>No account needed</li></ul></div>
<section class="lqx-section" style="border-top:0;padding-top:36px"><div class="lqx-wrap"><div class="lqx-grid">{tiles}</div></div></section>
<section class="lqx-section"><div class="lqx-wrap"><h2>Compare {E(cat['name'].lower())}</h2>{cmp}<p class="lqx-note">Lowest order price per product, in USD, before shipping. Last updated {TODAY}.</p></div></section>
<section class="lqx-section"><div class="lqx-wrap"><h2>Questions</h2>{fh}</div></section>'''
    page(cat['path'], cat['title'], cat['desc'], body, [crld, itemlist, fld], image=SITE + img(cat['img']))
    INDEX.append({'t': cat['name'], 'u': cat['path'], 'c': 'All ' + cat['name'].lower(), 'k': cat['desc'].lower()})

# ------------------------------------------------------------------ guides (informational GEO pages)


def guide(slug, title, desc, h1, lead, sections, faqs, image='cat-business-cards'):
    cr, crld = crumbs([('Home', '/'), ('Guides', '/guides/'), (h1, None)])
    body = ''.join(f'<section class="lqx-section"><div class="lqx-wrap"><h2>{E(h)}</h2>{content}</div></section>' for h, content in sections)
    fh, fld = faq_html(faqs)
    art = {"@type": "Article", "headline": h1, "description": desc, "datePublished": TODAY, "dateModified": TODAY,
           "author": {"@id": SITE + "/#organization"}, "publisher": {"@id": SITE + "/#organization"}, "image": SITE + img(image), "mainEntityOfPage": SITE + f'/guides/{slug}/'}
    html_ = f'''<div class="lqx-wrap">{cr}<h1>{E(h1)}</h1><div class="lqx-answer"><p>{lead}</p></div><p class="lqx-note" style="margin-top:10px">By the Lacquera studio · Updated {TODAY}</p></div>{body}
<section class="lqx-section"><div class="lqx-wrap"><h2>Frequently asked</h2>{fh}</div></section>'''
    page(f'/guides/{slug}/', title, desc, html_, [crld, art, fld], image=SITE + img(image))
    GUIDES.append((slug, h1, desc))
    INDEX.append({'t': h1, 'u': f'/guides/{slug}/', 'c': 'Guide', 'k': (title + ' ' + desc).lower()})


def simple_table(head, rows, numeric_from=99):
    h = ''.join(f'<th{" class=n" if i >= numeric_from else ""} scope="col">{E(x)}</th>' for i, x in enumerate(head))
    b = ''.join('<tr>' + ''.join(f'<td{" class=n" if i >= numeric_from else ""}>{x}</td>' for i, x in enumerate(r)) + '</tr>' for r in rows)
    return f'<div class="lqx-scroll"><table class="lqx-table"><thead><tr>{h}</tr></thead><tbody>{b}</tbody></table></div>'


def build_guides():
    bc = C['businessCards']
    # 1 thickness
    rows = []
    for line, label in [('laminated', 'Laminated paper'), ('fine', 'Fine paper (uncoated)'), ('cotton', 'Cotton letterpress'), ('pvc', 'PVC plastic'), ('metal', 'Metal')]:
        for v in bc[line]['variants']:
            t = v['thickness']; mm = (re.search(r'([\d.]+)\s*mm', t) or [None, ''])[1]; gsm = (re.search(r'(\d+)\s*gsm', t) or [None, '—'])[1]
            pt = (re.search(r'≈\s*([\d.]+)\s*(pt|mil)', t) or [None, '', ''])
            rows.append([label, f'{pt[1]} {pt[2]}'.strip() or '—', gsm, mm + ' mm' if mm else '—', E(v['note'][:90] or '')])
    guide('business-card-thickness', 'Business Card Thickness Guide: pt, gsm and mm Explained | Lacquera',
          'Business card thickness compared: 13pt, 16pt, 32pt and 39pt cards in gsm and mm, plus PVC in mil and metal in mm. What thickness feels premium.',
          'Business card thickness: pt, gsm and mm', 'A standard premium business card is about <strong>16pt (0.4 mm, 350 gsm)</strong>. 13pt (0.32 mm) feels like a typical budget card, 32pt (0.8 mm) feels rigid and luxurious, and cotton letterpress cards reach 39pt (1 mm). One point (pt) is one thousandth of an inch, 0.0254 mm.',
          [('Every card we make, by thickness', simple_table(['Material', 'Points / mil', 'gsm', 'Thickness', 'Note'], rows)),
           ('How to choose', '<p>Pick 13–16pt when you hand out many cards and colour matters most. Choose 24–33pt cotton for letterpress, deboss or painted edges, because the impression needs depth. 32pt and 39pt cards rarely bend and make a strong first impression. PVC is measured in mil (thousandths of an inch): 30 mil is a bank card.</p><p><a href="/business-cards/">Compare all business cards</a> or <a href="/sample-kit/">order the free sample kit</a> to feel each thickness.</p>')],
          [('Is 14pt or 16pt better for business cards?', '16pt is thicker and feels more premium; 14pt is common for budget cards. Our fine paper 16pt cards are 0.4 mm, 350 gsm.'),
           ('What is the thickest business card?', 'Our 39pt cotton letterpress card is about 1 mm, and our metal cards go up to 1 mm too.'),
           ('How do I convert gsm to pt?', 'It depends on the paper density. Roughly, 300 gsm coated is 13pt, 350 gsm uncoated is 16pt, and 700 gsm (two sheets bonded) is 32pt.')], 'bc-cotton')
    # 2 cost
    cost_rows = []
    for pid in ['bc-laminated', 'bc-fine', 'bc-cotton', 'bc-pvc', 'bc-metal']:
        for t in D[pid]['tables'][:1]:
            for r in t['rows']:
                if r[0] in (50, 100, 250, 500, 1000):
                    vals = [v for v in r[1:] if v]
                    if vals:
                        cost_rows.append([f'<a href="{D[pid]["path"]}">{E(D[pid]["name"])}</a>', f'{r[0]:,}', money(min(vals)), each(min(vals), r[0])])
    guide('business-card-cost', 'How Much Do Business Cards Cost? 2026 Price Guide | Lacquera',
          'Real business card prices for 50, 100, 500 and 1,000 cards: laminated, uncoated, cotton letterpress, PVC and metal, with the cost of foil, rounded corners and painted edges.',
          'How much do business cards cost?', f'At Lacquera, <strong>100 standard business cards cost from $18</strong> (15pt laminated) and <strong>500 cost from $20</strong> (13pt laminated, shared-sheet printing). Thick cotton letterpress cards start at {money(D["bc-cotton"]["min"]["total"])} for 50 with one ink colour, and metal cards start at {money(D["bc-metal"]["min"]["total"])} for 5 engraved cards.',
          [('Prices by material and quantity', simple_table(['Material', 'Cards', 'Lowest price', 'Per card'], cost_rows, 1) + '<p class="lqx-note">Lowest-priced thickness for each quantity, USD, before shipping. Full tables on each product page and the <a href="/prices/">price list</a>.</p>'),
           ('What adds to the price', '<p>Finishes are priced per order: hot foil, cold foil and raised UV start at $20 for up to 200 laminated cards (per colour, per side). Rounded corners add $7. On cotton, every letterpress ink colour adds from $15.83 for 50 cards because each colour is a separate press run. Painted edges on cotton start at $50.</p>'),
           ('How to pay less', '<p>Order 500 instead of 100: the unit price drops sharply. Choose 13pt laminated if colour consistency between batches is not critical. Keep letterpress to one or two inks and use blind deboss (no ink) for a second detail.</p>')],
          [('How much are 500 business cards?', '500 laminated 13pt cards cost $20; 500 15pt cards cost $45; 500 fine paper 16pt cards cost $75.'),
           ('Why are letterpress cards more expensive?', 'Thick cotton paper, hand-mixed inks and one press run per colour make letterpress slower and more skilled work.')], 'bc-laminated')
    # 3 postcards
    sz = C['cards']['sizes']
    guide('postcard-sizes', 'Postcard Sizes Guide: 4×6, 5×7, 6×9, A6, A5 & DL | Lacquera',
          'Standard postcard and card sizes in inches and mm: 4×6, 5×7, 6×9, A6, A5, DL and square, with what each size is best for and prices.',
          'Postcard and card sizes', 'The standard US postcard is <strong>4 × 6 in (101.6 × 152.4 mm)</strong>. 5 × 7 in is the classic invitation size, and 6 × 9 in is the popular large marketing postcard. In Europe and Asia, A6 (105 × 148 mm) is the standard postcard.',
          [('Size chart', simple_table(['Size', 'Millimetres', 'Best for', '50 laminated 15pt'], [[E(s['label'] if 'mm' not in s['label'] else {'a6': 'A6', 'a5': 'A5', 'dl': 'DL'}.get(s['id'], s['label'])), f'{s["w"]:g} × {s["h"]:g} mm', {'4x6': 'Postcards, inserts', '5x7': 'Invitations, greeting cards', '6x9': 'Direct-mail postcards', 'a6': 'Postcards, thank-you notes', 'a5': 'Invitations, menus', 'sq55': 'Modern invitations', 'dl': 'Programmes, compliment slips'}[s['id']], money(C['cards']['base']['cl320'][s['id']]['50'])] for s in sz], 3)),
           ('Mailing', '<p>4 × 6 in fits USPS postcard rates (maximum 6 × 4.25 in). Larger cards such as 5 × 7 and 6 × 9 in mail at letter or large-envelope rates. Check current postal rules for your country before a mailing.</p><p><a href="/cards-and-postcards/postcards/">Order postcards</a> · <a href="/cards-and-postcards/invitations/">Order invitations</a></p>')],
          [('What size is a standard postcard?', '4 × 6 in in the US; A6 (105 × 148 mm) in most other countries.'),
           ('What size are wedding invitations?', '5 × 7 in is the most common, with A5 and DL as alternatives.')], 'postcards')
    # 4 brochure folds
    fold_rows = [[E(f['name']), str(f['panels']), E(f['text']), {'none': '—', 'half': '5.5 × 8.5 in', 'tri': '≈ 3.7 × 8.5 in', 'z': '≈ 3.7 × 8.5 in', 'gate': '≈ 4.25 × 11 in closed', 'acc4': '≈ 2.75 × 8.5 in', 'acc5': '≈ 2.2 × 8.5 in'}[f['id']]] for f in C['flyers']['folds']]
    guide('brochure-folds', 'Brochure Fold Types Explained: Tri-Fold, Z-Fold, Gate & Accordion | Lacquera',
          'Brochure fold types compared: half fold, tri-fold (letter fold), Z-fold, gate fold, 4- and 5-panel accordion. Panels, folded sizes and which papers can be folded.',
          'Brochure fold types explained', 'The most common brochure is the <strong>tri-fold (letter fold)</strong>: an 8.5 × 11 in sheet folded in thirds with one panel tucked inside. A <strong>Z-fold</strong> has the same three panels but folds like a zigzag; a <strong>gate fold</strong> opens like two doors.',
          [('Fold chart (8.5 × 11 in sheet)', simple_table(['Fold', 'Panels per side', 'How it folds', 'Folded size'], fold_rows)),
           ('Paper and folds', '<p>Gate folds and 4- or 5-panel accordions are made on 157 gsm and 200 gsm coated paper. 240 gsm and heavier papers are scored before folding so the fold does not crack. Soft-touch lamination can show light cracking on brochures with more than two panels.</p><p><a href="/flyers-and-brochures/brochures/">Price any fold</a></p>')],
          [('What is the difference between a tri-fold and a Z-fold?', 'Both have three panels. A tri-fold tucks one end inside the other; a Z-fold zigzags so both ends face out.'),
           ('How much does folding cost?', 'Folding is priced by sheet area and quantity, the same for every fold. On 500 letter-size brochures it adds $44.61.')], 'tri-fold-brochures')
    # 5 sticker materials
    mat_rows = [[E(m['name']), E(C['stickers']['bands'][m['band']]['name']), f'${C["stickers"]["bands"][m["band"]]["rate"]:g}/m² base', 'Yes (priced at proof)' if m['laminate'] else 'No', E(m['warning'] or m['description'] or '')] for m in C['stickers']['materials']]
    guide('sticker-materials', 'Sticker Material Guide: Paper, Kraft, Textured, Clear & Waterproof | Lacquera',
          'Compare 20 sticker materials: coated paper, kraft, writable, textured cotton and linen, gold-flake, white waterproof PP, clear and matte silver. Prices and when to use each.',
          'Sticker material guide', 'For packaging and logo stickers, <strong>157 gsm coated paper</strong> is the everyday choice. Use <strong>white waterproof PP</strong> for anything that gets wet, <strong>clear film</strong> for a no-label look on glass, and textured or gold-flake papers for weddings and gifts.',
          [('All materials', simple_table(['Material', 'Price band', 'Rate', 'Lamination', 'Notes'], mat_rows)),
           ('Things to know', '<p>We print full colour without white ink, so on clear, silver and kraft materials light colours look see-through or darker. Stickers are laser cut, so very light materials can show a faint warm edge. Every shape costs the same: price depends on the size of the bounding box.</p>')],
          [('Which sticker material is waterproof?', 'White Waterproof (PP) is a thick plastic film that resists water and tearing. Clear and matte silver are plastic films too.'),
           ('Can I write on stickers?', 'Yes, on Writable (uncoated) paper and on kraft papers.')], 'clear-waterproof-stickers')
    # 6 letterpress
    guide('letterpress-business-cards', 'What Are Letterpress Business Cards? Cotton, Ink & Deboss | Lacquera',
          'Letterpress business cards explained: how the impression is made, which cotton papers work, how ink colours are priced, and blind deboss, foil and painted edges.',
          'What are letterpress business cards?', 'Letterpress presses inked type into thick, soft paper so the letters sit slightly below the surface: you can feel them. Our letterpress cards are printed on <strong>cotton paper from 300 to 700 gsm</strong> with up to three hand-mixed Pantone inks per side.',
          [('Cotton papers', simple_table(['Paper', 'Weight', 'Colours', 'Full bleed', 'Painted edges'], [[E(v['label'].split(' ', 1)[-1].replace('(placeholder)', '').replace('· thickness TBC', '')), E(v['thickness'].split('·')[0]), E(v['surface'].split('颜色：')[-1].replace('、', ', ')), 'Yes' if C['businessCards']['cotton']['availability']['flood'][v['id']]['state'] == 'yes' else 'No', 'Yes' if C['businessCards']['cotton']['availability']['paintedEdges'][v['id']]['state'] == 'yes' else 'No'] for v in C['businessCards']['cotton']['variants']])),
           ('Pricing logic', f'<p>The card price covers the paper; each ink colour is a separate press run, so it is added per colour, per side ({money(D["bc-cotton"]["finishTable"]["rows"][0][1])} for 50 cards). Blind deboss presses your design without ink. Hot foil is pressed without ink too, so a foil element cannot also be inked.</p><p><a href="/business-cards/cotton-letterpress/">Price cotton letterpress cards</a></p>')],
          [('Is letterpress worth it?', 'If you want a card people remember by touch, yes. It costs more than digital printing because each colour is mixed and pressed by hand.'),
           ('Can letterpress print photos or gradients?', 'No. Letterpress prints solid spot colours. For photos choose laminated or fine paper cards.')], 'bc-cotton')
    # 7 coated vs uncoated
    guide('coated-vs-uncoated-paper', 'Coated vs Uncoated Paper for Cards and Flyers | Lacquera',
          'Coated (laminated) vs uncoated (fine) paper: colour, feel, writability and finishes. Which to choose for business cards, postcards, invitations and flyers.',
          'Coated vs uncoated paper', '<strong>Coated paper</strong> has a smooth surface (and on our cards a laminate film) that keeps colours bright and resists scuffs, but resists pen ink. <strong>Uncoated paper</strong> feels natural, takes a pen and suits stationery, with slightly softer colour.',
          [('Side by side', simple_table(['', 'Coated / laminated', 'Uncoated / fine paper'], [['Colour', 'Bright, high contrast', 'Softer, natural'], ['Feel', 'Smooth: matte, gloss, soft-touch or sparkle film', 'Paper texture: smooth, linen, eggshell, kraft'], ['Write on it', 'Not easily', 'Yes'], ['Best for', 'Photos, bold logos, postcards, flyers', 'Invitations, notecards, minimalist cards'], ['Finishes', 'Hot/cold foil, raised or flat UV', 'Hot foil, die-cut']])),
           ('Lamination types', '<p>Matte: no glare, easy to read. Gloss: brightest colour. Soft-touch: velvety. Sparkle: a fine glitter. On our cards all laminations cost the same.</p>')],
          [('Can you write on laminated cards?', 'Only with a permanent marker. Choose fine paper for appointment cards and notes.')], 'card-fine')
    # 8 foil colours
    fc = C['businessCards']['foilColours']
    guide('foil-colours', 'Hot Foil Colours and Hot vs Cold Foil | Lacquera',
          f'Our {len(fc)} hot foil colours, the difference between hot and cold foil, and how foil is priced on business cards, postcards and invitations.',
          'Foil colours: hot foil and cold foil', f'We offer <strong>{len(fc)} hot foil colours</strong>: {", ".join(fc)}. Hot foil is pressed in with heat and works on laminated, fine and cotton papers. Cold foil is applied during printing on 15pt and 32pt laminated card, so it can be printed over in colour.',
          [('Pricing', '<p>Foil is priced per colour, per side. On laminated and fine business cards it starts at $20 for up to 200 cards; on 4 × 6 in postcards it is $60.48 for 50. Choose up to three foil colours in the order page.</p><p><a href="/finishes/foil/">See foil samples</a> · <a href="/business-cards/laminated-paper/">Price foil business cards</a></p>')],
          [('What is the difference between hot and cold foil?', 'Hot foil is stamped with a heated die; cold foil is laid down with adhesive during printing and can be overprinted with colour.')], 'invitations')
    # 9 artwork
    guide('artwork-setup', 'How to Set Up Print-Ready Artwork: Bleed, Safe Zone, CMYK | Lacquera',
          'How to prepare print files: 3 mm (1/8 in) bleed, safe zone, CMYK colour, 300 dpi images, outlined fonts and separate layers for foil, UV and letterpress.',
          'How to set up print-ready artwork', 'Send a <strong>PDF with 3 mm (1/8 in) bleed</strong> on every edge, text kept at least 3 mm inside the trim, images at 300 dpi, colours in CMYK, and fonts outlined or embedded. Put foil, spot UV and letterpress elements on separate, clearly named layers in 100% black.',
          [('Checklist', '<ul><li>Document size = finished size + 3 mm bleed each side (a 3.5 × 2 in card becomes 3.625 × 2.125 in).</li><li>Safe zone: keep text and logos 3 mm inside the trim line.</li><li>Colour: CMYK for full-colour printing; Pantone references for letterpress inks.</li><li>Resolution: 300 dpi at final size.</li><li>Fonts: outline them or embed them in the PDF.</li><li>Special finishes: one layer or page per finish, solid 100% K.</li><li>PVC cards: design at 88.5 × 57 mm with content 4 mm inside the edge.</li></ul><p>Not sure? Send what you have. Every order gets a free proof, and we fix simple issues for you.</p>')],
          [('What is bleed?', 'Extra background that runs past the trim line so no white edge shows after cutting.'),
           ('Do you check my files?', 'Yes. Every order is checked and you receive a free digital proof before printing.')], 'bc-fine')
    # 10 flyer sizes
    fs = [s for s in C['flyers']['sizes'] if s['sold']]
    guide('flyer-sizes', 'Flyer Sizes Guide: Letter, Half Letter, Legal, Tabloid, Rack Card | Lacquera',
          'Standard flyer sizes in inches and mm with prices: 4×6, 5×7, 4×9 rack card, 5.5×8.5 half letter, 8.5×11 letter, 8.5×14 legal and 11×17 tabloid.',
          'Flyer sizes', 'The most common flyer is <strong>8.5 × 11 in (US letter)</strong>. Half letter (5.5 × 8.5 in) is the economical handout, 4 × 9 in fits brochure racks, and 11 × 17 in (tabloid) works as a small poster or folds into a brochure.',
          [('Sizes and prices', simple_table(['Size', 'Millimetres', '200 flyers', '500 flyers', '1,000 flyers'], [[E(s['label']), f'{s["w"]:g} × {s["h"]:g} mm'] + [money(round(s['area'] * q * C['flyers']['rates']['coated-paper-157gsm'][next(i for i, t in enumerate(C['flyers']['tiers']) if s['area'] <= t + 1e-12)] * C['flyers']['paperCoef'][str(q)], 2)) for q in (200, 500, 1000)] for s in fs], 2) + '<p class="lqx-note">157 gsm coated, full colour both sides. Price is by sheet area, so custom sizes are priced instantly too.</p>')],
          [('What size is a standard flyer?', '8.5 × 11 in (letter) in the US; A4 or A5 in most other countries.')], 'flyers')
    # 11 gsm-lb
    guide('paper-weight-gsm-lb', 'Paper Weight Chart: gsm to lb Text and Cover | Lacquera',
          'Convert paper weight between gsm and US lb text or lb cover: 157 gsm ≈ 106 lb text, 200 gsm ≈ 74 lb cover, 300 gsm ≈ 111 lb cover, and more.',
          'Paper weight chart: gsm to lb', 'Grams per square metre (gsm) is the global measure; the US uses pounds for text and cover papers. <strong>157 gsm ≈ 106 lb text</strong>, <strong>200 gsm ≈ 74 lb cover</strong>, <strong>250 gsm ≈ 92 lb cover</strong>, <strong>300 gsm ≈ 111 lb cover</strong>.',
          [('Our flyer and brochure papers', simple_table(['Paper', 'gsm', 'US weight', 'Coated'], [[E(p['name']), str(p['gsm']), E(p['us']), 'Yes' if p['coated'] else 'No'] for p in C['flyers']['papers']])),
           ('Quick conversions', '<p>lb text × 1.48 ≈ gsm. lb cover × 2.7 ≈ gsm. Business cards are usually described in points (thickness) instead; see the <a href="/guides/business-card-thickness/">thickness guide</a>.</p>')],
          [('Is 100 lb gloss text the same as 157 gsm?', 'Close: 100 lb text is about 148 gsm, 157 gsm is about 106 lb text.')], 'brochures')
    # 12 pvc & metal
    guide('pvc-and-metal-cards', 'PVC vs Metal Business Cards: Thickness, NFC and Price | Lacquera',
          'Compare plastic PVC and metal business cards: 15–33 mil PVC and 0.3–1 mm metal, NFC chips, surfaces, minimum orders and prices.',
          'PVC vs metal business cards', f'<strong>PVC cards</strong> are credit-card size, waterproof, full colour and start at {money(D["bc-pvc"]["min"]["total"])} for 50 (or 10 cards in 33 mil). <strong>Metal cards</strong> are engraved, etched or colour printed and start at {money(D["bc-metal"]["min"]["total"])} for 5. Both can carry an NFC chip for tap-to-share contact details.',
          [('Compared', simple_table(['', 'PVC', 'Metal'], [['Thickness', '15, 30, 33 mil (0.38–0.84 mm)', '0.3, 0.5, 0.8, 1 mm'], ['Surface', 'Frosted, matte, gloss', 'Brushed, frosted, matte, mirror'], ['Decoration', 'Full colour, numbering, hot foil (30+ mil)', 'Engraving, etching, colour fill, colour print'], ['NFC', '30 and 33 mil', 'All thicknesses'], ['Minimum', '50 (10 on 33 mil)', '5'], ['Production', '2–7 business days', '12–15 business days']]))],
          [('Are metal business cards worth it?', 'For executives and VIP programmes, yes: they are rarely thrown away. For everyday networking, paper cards are better value.')], 'bc-metal')


def guides_index():
    cr, crld = crumbs([('Home', '/'), ('Guides', None)])
    items = ''.join(f'<li style="padding:14px 0;border-bottom:1px solid var(--rule)"><a href="/guides/{s}/"><b>{E(h)}</b></a><br><span class="lqx-note">{E(d)}</span></li>' for s, h, d in GUIDES)
    journal = '<li style="padding:14px 0"><a href="/journal/first-card/"><b>Designing your first card</b></a></li><li style="padding:14px 0"><a href="/journal/finishing/"><b>A note on finishing</b></a></li>'
    page('/guides/', 'Printing Guides: Paper, Sizes, Prices and Finishes | Lacquera', 'Practical printing guides from the Lacquera studio: business card thickness and prices, postcard and flyer sizes, brochure folds, sticker materials, foil and artwork setup.',
         f'<div class="lqx-wrap">{cr}<h1>Guides</h1><p class="lqx-lead">Straight answers about paper, sizes, prices and finishes, written by the people who print your order.</p><ul style="list-style:none;padding:0;max-width:820px">{items}{journal}</ul></div><div style="height:56px"></div>', [crld])

# ------------------------------------------------------------------ prices, help, shop, checkout


def prices_page():
    cr, crld = crumbs([('Home', '/'), ('Prices', None)])
    parts = ''
    for key, cat in CATS.items():
        parts += f'<section class="lqx-section" id="{key}"><div class="lqx-wrap"><h2>{E(cat["name"])}</h2>'
        for pid in cat['products']:
            t = D[pid]['tables'][0]
            parts += f'<div style="margin-bottom:34px"><h3><a href="{D[pid]["path"]}">{E(D[pid]["name"])}</a></h3>' + table_html({**t, 'title': t['title']}).replace('<h3>', '<p class="lqx-note">').replace('</h3>', '</p>', 1) + '</div>'
        parts += '</div></section>'
    page('/prices/', 'Printing Price List: Business Cards, Stickers, Postcards, Flyers | Lacquera',
         'The complete Lacquera price list in USD: every business card, card, sticker, label, flyer and brochure by size and quantity. Updated from our live order system.',
         f'<div class="lqx-wrap">{cr}<h1>Price list</h1><div class="lqx-answer"><p>Every price below is the exact order total for that size and quantity, in US dollars, before shipping. The same numbers appear in the cart. Updated {TODAY}.</p></div></div>{parts}', [crld])


HELP = [
    ('ordering', 'Ordering', [
        ('How do I order?', 'Open a product, keep the recommended options or change them, and press Order now. On the checkout page enter your email and delivery address. That is it: no account, no quote form.'),
        ('Can I order several products at once?', 'Yes. Use Add to cart on each product, then check out once.'),
        ('Can I order without finished artwork?', 'Yes. Choose “Send it later” or “Design help” at checkout. We will reply by email.'),
        ('Do you offer custom sizes or quantities?', 'Flyers, brochures and stickers have custom sizes on the order page. For anything else, contact the studio and we will quote it.')]),
    ('proofs', 'Proofs and printing', [
        ('When do I get my proof?', 'Usually within one business day of your order. It is free and you can ask for changes.'),
        ('When does printing start?', 'As soon as you approve the proof (and payment is complete). Production times are shown on every product page.'),
        ('Will colours match my screen?', 'Screens emit light and paper reflects it, so colours look slightly different in print. Laminated and digital cards are the most consistent; 13pt value cards are printed on shared sheets and can vary slightly between batches.')]),
    ('payment', 'Payment and prices', [
        ('Which currency are prices in?', 'US dollars. Product prices are exact; shipping and any import tax are shown or confirmed before you pay.'),
        ('When do I pay?', 'Either at checkout by secure card payment, or after your proof via a secure payment link, depending on your order. You never pay for something you have not seen.'),
        ('Do you offer refunds?', 'If we make a mistake, we reprint at no cost. Because every order is custom, we cannot refund orders printed exactly as approved.')]),
    ('shipping', 'Shipping', [
        ('Where do you ship?', 'Worldwide. Choose your country at checkout.'),
        ('How long does delivery take?', 'Delivery time depends on the destination and speed you choose and is shown at checkout or with your proof.'),
        ('Do I pay import duties?', 'Depending on your country, import tax or duties may apply on arrival. We show what we know at checkout.')]),
    ('samples', 'Samples', [('Can I see samples first?', 'Yes. Our standard sample kit is free. Tell us your delivery address on the sample kit page.')]),
]


def help_page():
    cr, crld = crumbs([('Home', '/'), ('Help & FAQ', None)])
    secs, allf = '', []
    for sid, title, qs in HELP:
        fh, _ = faq_html(qs)
        secs += f'<section class="lqx-section" id="{sid}"><div class="lqx-wrap"><h2>{E(title)}</h2>{fh}</div></section>'
        allf += qs
    _, fld = faq_html(allf)
    toc = ' · '.join(f'<a href="#{s}">{E(t)}</a>' for s, t, _ in HELP)
    page('/help/', 'Help & FAQ: Ordering, Proofs, Payment, Shipping | Lacquera', 'How ordering works at Lacquera: instant prices, one-page checkout without an account, free digital proofs, payment, shipping and samples.',
         f'<div class="lqx-wrap">{cr}<h1>Help &amp; FAQ</h1><p class="lqx-lead">Ordering takes three steps: choose, check out, approve your free proof.</p><p>{toc}</p><p>Still stuck? <a href="/contact/">Message the studio</a> or email <a href="mailto:lacqueras@gmail.com">lacqueras@gmail.com</a>.</p></div>{secs}', [crld, fld])


def shop_page():
    cr, crld = crumbs([('Home', '/'), ('All products', None)])
    body = ''.join(f'<section class="lqx-section" id="{k}"><div class="lqx-wrap"><h2><a href="{c["path"]}" style="text-decoration:none">{E(c["name"])}</a></h2><div class="lqx-grid">{"".join(tile(x) for x in c["products"])}</div></div></section>' for k, c in CATS.items())
    page('/shop/', 'All Products: Business Cards, Postcards, Stickers, Flyers | Lacquera', 'Every product Lacquera prints, with instant prices: business cards in five materials, postcards, invitations, stickers, labels, flyers and brochures.',
         f'<div class="lqx-wrap">{cr}<h1>All products</h1><p class="lqx-lead">{sum(len(c["products"]) for c in CATS.values())} products, each with an instant price and a free proof.</p></div>{body}', [crld])


def checkout_page():
    body = '''<div class="lqx-wrap"><nav class="lqx-crumbs"><ol><li><a href="/">Home</a></li><li aria-current="page">Checkout</li></ol></nav>
<div id="lqx-checkout" hidden><h1>Checkout</h1><form id="lqx-co-form" class="lqx-checkout" novalidate>
<div>
<div class="lqx-co-block"><h2>Your order</h2><ul class="lqx-cart" id="lqx-co-items"></ul><p style="margin:12px 0 0"><a href="/shop/">+ Add another product</a></p></div>
<div class="lqx-co-block"><h2>Artwork</h2><p>Every order gets a free digital proof before printing.</p>
<label class="lqx-radio"><input type="radio" name="artwork" value="later" checked><span><b>I’ll send it after ordering</b><small>Reply to our confirmation email with your files.</small></span></label>
<label class="lqx-radio"><input type="radio" name="artwork" value="upload"><span><b>Upload files now</b><small>Add front and optional back artwork.</small></span></label>
<button type="button" class="lqx-upload-open">Upload your files</button><p class="lqx-upload-summary" role="status"></p>
<dialog class="lqx-upload-dialog" aria-labelledby="lqx-upload-title"><div class="lqx-upload-content"><h2 id="lqx-upload-title">Upload your files</h2><p>Add the front and, if needed, the back. The studio reviews your artwork before printing.</p><div class="lqx-upload-sides"><label>Front<input type="file" data-artwork-side="front" accept=".pdf,.png,.jpg,.jpeg"><span data-upload-status="front" role="status"></span></label><label>Back (optional)<input type="file" data-artwork-side="back" accept=".pdf,.png,.jpg,.jpeg"><span data-upload-status="back" role="status"></span></label></div><p>PDF, PNG or JPEG; maximum 4 MB per file.</p><label for="artwork-notes">Anything we should know about your files?</label><textarea id="artwork-notes" name="artworkNotes" maxlength="1500" rows="4"></textarea><div class="lqx-upload-actions"><button type="button" class="lqx-upload-cancel">Close</button><button type="button" class="lqx-upload-save">Use these files</button></div><p class="lqx-upload-error" role="alert"></p></div></dialog>
<label class="lqx-radio"><input type="radio" name="artwork" value="link"><span><b>Share a link now</b><small>Google Drive, Dropbox or WeTransfer.</small></span></label>
<div id="lqx-link" hidden style="margin:0 0 10px"><input type="url" name="artworkLink" placeholder="https://" aria-label="Link to your files"></div>
<label class="lqx-radio"><input type="radio" name="artwork" value="design"><span><b>I need design help</b><small>Tell us what you have; we will set it up and include it in your proof.</small></span></label>
<label class="lqx-l" for="notes" style="margin-top:12px">Notes for the studio <span class="lqx-note">(optional)</span></label><textarea id="notes" name="notes" maxlength="1500" placeholder="Names, text, deadline, Pantone references…"></textarea></div>
<div class="lqx-co-block"><h2>Contact and delivery</h2><p>We only use this for your order.</p>
<div class="lqx-row"><div><label for="email">Email</label><input id="email" type="email" name="email" required autocomplete="email"></div><div><label for="name">Full name</label><input id="name" type="text" name="name" required autocomplete="name"></div></div>
<div class="lqx-row"><div><label for="country">Country</label><select id="country" name="country" required autocomplete="country"></select></div><div><label for="phone">Phone <span class="lqx-note">(for the courier)</span></label><input id="phone" type="tel" name="phone" autocomplete="tel"></div></div>
<div><label class="lqx-l" for="address">Street address</label><input id="address" type="text" name="address" required autocomplete="street-address" style="margin-bottom:12px"></div>
<div class="lqx-row"><div><label for="city">City / state</label><input id="city" type="text" name="city" required autocomplete="address-level2"></div><div><label for="postcode">Postcode / ZIP</label><input id="postcode" type="text" name="postcode" autocomplete="postal-code"></div></div>
<fieldset id="lqx-speed" class="lqx-field" hidden><legend>Delivery speed</legend><div class="lqx-pills"><label class="lqx-pill"><input type="radio" name="speed" value="standard" checked><span>Standard</span></label><label class="lqx-pill"><input type="radio" name="speed" value="express"><span>Express</span></label></div></fieldset>
</div>
</div>
<div class="lqx-sticky"><div class="lqx-co-block"><h2>Summary</h2><div class="lqx-totals" id="lqx-co-totals"></div>
<button class="lqx-btn is-foil" id="lqx-co-submit" type="submit" style="width:100%;margin-top:16px">Place order</button>
<button class="lqx-btn" id="lqx-co-paypal" type="button" style="width:100%;margin-top:10px" hidden>Pay with PayPal</button>
<p class="lqx-msg is-err" id="lqx-co-error" hidden></p><p class="lqx-note" id="lqx-co-how" style="margin-top:12px"></p>
<ul class="lqx-trust" style="flex-direction:column"><li>Free digital proof before printing</li><li>No account needed</li><li>Reprint if we make a mistake</li><li>Questions? <a href="/contact/">Message the studio</a></li></ul></div></div>
</form></div></div>'''
    page('/checkout/', 'Checkout | Lacquera', 'Check out in one page. No account needed.', body, robots='noindex,follow')
    SITEMAP.remove('/checkout/')
    page('/order/thanks/', 'Order received | Lacquera', 'Thank you for your order.', '''<div class="lqx-wrap" style="padding:56px 24px 80px"><h1>Thank you, your order is in</h1><p class="lqx-lead">Order <b id="lqx-order-no">received</b>. Within one business day we’ll follow up with a free digital proof and, if you haven’t paid yet, a secure payment link.</p>
<ol class="lqx-steps" style="margin-top:28px"><li><h3>Reply with artwork</h3><p>If you haven’t sent files yet, reply to the confirmation email.</p></li><li><h3>Approve the proof</h3><p>Ask for changes as often as you need.</p></li><li><h3>We print and ship</h3><p>Tracking arrives by email.</p></li></ol><p style="margin-top:28px"><a class="lqx-btn is-ghost" href="/shop/">Continue shopping</a></p></div>''', robots='noindex,follow')
    SITEMAP.remove('/order/thanks/')

# ------------------------------------------------------------------ GEO files


def geo_files():
    editorial_routes = []
    if (PUB / 'faq' / 'index.html').is_file():
        editorial_routes.append('/faq/')
    if (PUB / 'blog' / 'index.html').is_file():
        editorial_routes.append('/blog/')
    for source in sorted((ROOT / 'content' / 'blog').glob('*.md')):
        slug = re.search(r'^slug:\s*([a-z0-9-]+)\s*$', source.read_text(), re.M)
        if slug and (PUB / 'blog' / slug[1] / 'index.html').is_file():
            editorial_routes.append(f'/blog/{slug[1]}/')
    for route in editorial_routes:
        if route not in SITEMAP:
            SITEMAP.append(route)
    urls = ''.join(f'<url><loc>{SITE}{u}</loc><lastmod>{TODAY}</lastmod></url>' for u in SITEMAP)
    (PUB / 'sitemap-shop.xml').write_text(f'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{urls}</urlset>')
    (PUB / 'shop' / 'search-index.json').write_text(json.dumps(INDEX, ensure_ascii=False))
    lines = ['# Lacquera', '', '> Lacquera is an online print studio (founded 2021) for business cards, postcards, invitations, stickers, labels, flyers and brochures. Customers see instant USD prices, check out in one page without an account, and approve a free digital proof before printing. Specialities: cotton letterpress business cards (300–700 gsm), hot foil in 12 colours, painted edges, metal and PVC/NFC cards.', '',
             '## Products', '']
    for k, c in CATS.items():
        lines.append(f'### {c["name"]}')
        for pid in c['products']:
            p = D[pid]; lines.append(f'- [{p["name"]}]({SITE}{p["path"]}): {COPY[pid]["intro"].split(". ")[0]}. From {money(p["min"]["total"])} for {p["min"]["qty"]:,}; {p["default"]["lead"]}.')
        lines.append('')
    lines += ['## Guides', ''] + [f'- [{h}]({SITE}/guides/{s}/): {d}' for s, h, d in GUIDES] + ['', '## Ordering', '',
              f'- [Help & FAQ]({SITE}/help/): one-page checkout, free proof, payment and shipping.', f'- [Full price list]({SITE}/prices/): every product by size and quantity.', f'- [Free sample kit]({SITE}/sample-kit/)', f'- [Contact]({SITE}/contact/): lacqueras@gmail.com', '',
              '## Editorial resources', '',
              f'- [Frequently asked questions]({SITE}/faq/): answers about paper, finishes, artwork, samples, pricing and delivery.',
              f'- [FAQ in Markdown]({SITE}/faq.md)',
              f'- [Journal]({SITE}/blog/): practical articles about letterpress, cotton cards, artwork, samples and invitations.']
    for source in sorted((ROOT / 'content' / 'blog').glob('*.md')):
        title = re.search(r'^title:\s*"(.*)"\s*$', source.read_text(), re.M)
        slug = re.search(r'^slug:\s*([a-z0-9-]+)\s*$', source.read_text(), re.M)
        desc = re.search(r'^meta_description:\s*"(.*)"\s*$', source.read_text(), re.M)
        if title and slug and desc and (PUB / 'blog' / slug[1] / 'index.html').is_file():
            lines.append(f'- [{title[1]}]({SITE}/blog/{slug[1]}/): {desc[1]}')
    lines += ['',
              '## Optional', '', f'- [Detailed product facts and price tables]({SITE}/llms-full.txt)']
    (PUB / 'llms.txt').write_text('\n'.join(lines) + '\n')
    full = ['# Lacquera: product facts and prices', f'Updated {TODAY}. Prices in USD per order, before shipping. Source: Lacquera live price book.', '']
    for k, c in CATS.items():
        full.append(f'## {c["name"]}\n')
        for pid in c['products']:
            p = D[pid]
            full.append(f'### {p["name"]}\nURL: {SITE}{p["path"]}\n\n{COPY[pid]["intro"]}\n')
            full += [f'- {a}: {b}' for a, b in facts(pid)]
            for t in p['tables']:
                full.append(f'\n{t["title"]}\n\n| Quantity | ' + ' | '.join(map(str, t['cols'])) + ' |\n|' + '---|' * (len(t['cols']) + 1))
                full += ['| ' + f'{r[0]:,}' + ' | ' + ' | '.join(money(v) for v in r[1:]) + ' |' for r in t['rows'] if any(r[1:])]
            full.append('\nFAQ\n')
            full += [f'- Q: {q}\n  A: {a}' for q, a in product_faq(pid, p)[:-len(FAQ_COMMON)]]
            full.append('')
    full.append('## Ordering policy\n')
    full += [f'- {q} {a}' for _, _, qs in HELP for q, a in qs]
    (PUB / 'llms-full.txt').write_text('\n'.join(full) + '\n')


SITEMAP, INDEX, GUIDES = [], [], []


def main():
    for k in CATS:
        for pid in CATS[k]['products']:
            product_page(pid)
        category_page(k)
    build_guides(); guides_index(); prices_page(); help_page(); shop_page(); checkout_page(); geo_files()
    print(f'v42 pages written: {len(SITEMAP)} indexable + checkout, guides={len(GUIDES)}, search entries={len(INDEX)}')


if __name__ == '__main__':
    main()
