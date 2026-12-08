#!/usr/bin/env python3
"""Verify the compact homepage navigation without running the full generator."""
import html
import contextlib
import io
import re
import runpy
import sys
import tempfile
import unittest
from site_navigation import compact_home_header, refresh_navigation, NAV_VERSION
from pathlib import Path
from unittest.mock import patch
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / 'public'
REGIONS = ('', 'en-us', 'en-gb', 'en-au', 'en-ca', 'fr')
PRODUCT_ROOTS = (
    'business-cards', 'materials', 'cards-and-postcards', 'flyers-and-brochures',
    'stickers-and-labels', 'sleeves-envelopes-invitations', 'print', 'finishes',
)


def fragment(text, pattern):
    match = re.search(pattern, text, re.S)
    if not match:
        raise AssertionError(f'Missing markup: {pattern}')
    return match[0]


def links(text):
    return {html.unescape(url) for url in re.findall(r'href="([^"]+)"', text)}


def destination(url):
    path = urlsplit(url).path
    return PUBLIC / path.lstrip('/') / 'index.html' if path.endswith('/') else PUBLIC / path.lstrip('/')


def home_generator():
    return compact_home_header


class HomeNavigationTest(unittest.TestCase):
    def test_sticker_image_matches_standard_menu_width_without_recropping(self):
        css = (PUBLIC / 'site-navigation.css').read_text()
        self.assertNotIn('width:min(1520px', css)
        self.assertIn('#product-category-3 .compact-product-group{grid-template-columns:minmax(0,3fr) minmax(200px,1fr)}', css)
        self.assertIn('#product-category-3 .compact-product-image img{aspect-ratio:5/4}', css)
        self.assertIn('#product-category-3 .compact-product-image{width:min(280px,100%)}', css)
        self.assertEqual((1160 - 36) / 4, 281)

    def test_regional_desktop_mobile_links_and_targets(self):
        for region in REGIONS:
            with self.subTest(region=region or 'root'):
                text = (PUBLIC / region / 'index.html').read_text()
                desktop = fragment(text, r'<nav class="desktop-nav".*?</nav>')
                mobile = fragment(text, r'<nav id="home-menu".*?</nav>')
                sample = links(fragment(text, r'<a class="header-quote".*?</a>'))
                self.assertEqual(links(mobile), links(desktop) | sample)
                self.assertEqual(desktop.count('class="compact-category-title"'), 16)
                self.assertEqual(mobile.count('class="compact-product-category"'), 5)
                self.assertEqual(desktop.count('class="compact-product-image"'),5)
                sticker = fragment(desktop, r'<div id="product-category-3".*?</section>')
                self.assertIn('src="/images/navigation-stickers-honey.jpg"', sticker)
                self.assertEqual(sticker.count('class="compact-product-column"'),4)
                self.assertNotIn('>By paper<',sticker)
                self.assertNotIn('>By use<',sticker)
                self.assertIn('Autocollants Oh Honey sur fond jaune.' if region == 'fr' else 'Oh Honey stickers on a yellow background.', sticker)
                self.assertEqual(desktop.count('class="compact-all-products"'), 4)
                self.assertEqual(mobile.count('View all products') if region != 'fr' else mobile.count('Voir tous les produits'), 5)
                business = fragment(desktop, r'<div id="product-category-0".*?</section>')
                image_link = fragment(business, r'<a class="compact-product-image".*?</a>')
                all_products = f'/{region}/products/' if region else '/products/'
                self.assertIn(f'href="{all_products}"', image_link)
                self.assertIn('Voir tous les produits' if region == 'fr' else 'View all products', image_link)
                self.assertNotIn('class="compact-all-products"', business)
                business_mobile = fragment(mobile, r'<details class="compact-product-category".*?</details>')
                self.assertEqual(business_mobile.count(f'href="{all_products}"'), 1)
                self.assertIn('Toutes les cartes de visite' if region == 'fr' else 'All business cards', business_mobile)
                for src in re.findall(r'<img src="([^"]+)"',desktop):
                    self.assertTrue((PUBLIC/src.lstrip('/')).is_file(),src)
                self.assertGreaterEqual(len(links(desktop)),45)
                for url in links(desktop + mobile):
                    target = destination(url)
                    self.assertTrue(target.is_file(), f'{region}: {url}')
                    anchor = urlsplit(url).fragment
                    if anchor:
                        self.assertIn(f'id="{anchor}"', target.read_text())
                for control in re.findall(r'aria-controls="([^"]+)"', desktop):
                    self.assertIn(f'id="{control}"', desktop)
                self.assertIn(f'src="/home-navigation.js?v={NAV_VERSION}"', text)

    def test_shared_headers_and_language_placement(self):
        count=0
        for path in PUBLIC.rglob('*.html'):
            text=path.read_text()
            if 'data-home-navigation' not in text:
                relative=path.relative_to(PUBLIC).as_posix()
                if '<header class="lqx-header">' in text:
                    self.assertTrue(relative.startswith(('checkout/','order/')),relative)
                self.assertNotRegex(text,r'<header\b[^>]*\bsc-header\b')
                continue
            count+=1
            self.assertNotIn('class="sc-mega',text,str(path))
            self.assertNotIn('id="lqx-drawer"',text,str(path))
            self.assertEqual(text.count('id="home-menu"'),1)
            self.assertEqual(fragment(text,r'<nav class="desktop-nav".*?</nav>').count('class="compact-nav-group compact-category-nav"'),5)
            self.assertIn(f'/site-navigation.css?v={NAV_VERSION}',text)
            if 'class="lang-switch"' in text:
                header=fragment(text,r'<header\b.*?</header>')
                self.assertIn('class="lang-switch"',header)
                self.assertEqual(header.count('id="navigation-locale"'),1)
                self.assertEqual(len(links(fragment(header,r'<div class="lang-switch".*?</div>'))),5)
            if 'compact-shop-tools' in text:
                self.assertEqual(text.count('class="lqx-search"'),1)
                self.assertIn('class="lqx-count"',text)
            for footer in re.findall(r'<footer\b.*?</footer>',text,re.S):
                self.assertNotRegex(footer,r'href="/(?:en-us/|en-gb/|en-au/|en-ca/)?craft/">(?:Finishes|Print finishes)(?=<)')
            for url in links(fragment(text,r'<nav class="desktop-nav".*?</nav>')):
                self.assertTrue(destination(url).is_file(),f'{path}: {url}')
        self.assertGreater(count,680)

    def test_excluded_flows_are_not_changed(self):
        for route in ('admin/index.html','checkout/index.html','order/thanks/index.html'):
            path=PUBLIC/route
            original=path.read_text()
            self.assertEqual(refresh_navigation(original,route),original)
            self.assertEqual(refresh_navigation(original,Path(route)),original)

    def test_all_product_routes_reachable_from_navigation(self):
        text = (PUBLIC / 'index.html').read_text()
        reached = links(fragment(text, r'<nav class="desktop-nav".*?</nav>'))
        frontier = reached.copy()
        for _ in range(2):
            following = set()
            for url in frontier:
                target = destination(url)
                if not target.is_file():
                    continue
                main = fragment(target.read_text(), r'<main\b.*?</main>')
                following.update(urlsplit(link).path for link in links(main)
                                 if link.startswith('/') and urlsplit(link).path.endswith('/'))
            frontier = following - reached
            reached.update(frontier)
        expected = {'/' + path.relative_to(PUBLIC).as_posix().removesuffix('index.html')
                    for root in PRODUCT_ROOTS for path in (PUBLIC / root).rglob('index.html')}
        self.assertFalse(expected - reached, f'Unreachable products: {sorted(expected - reached)}')

    def test_all_five_product_category_pages_are_directly_linked(self):
        import json
        desktop = fragment((PUBLIC / 'index.html').read_text(), r'<nav class="desktop-nav".*?</nav>')
        expected = {'/' + path.relative_to(PUBLIC).as_posix().removesuffix('index.html')
                    for root in ('business-cards', 'cards-and-postcards', 'flyers-and-brochures', 'stickers-and-labels', 'sleeves-envelopes-invitations')
                    for path in (PUBLIC / root).glob('*/index.html')}
        data=json.loads((PUBLIC/'shop/sticker-experience.json').read_text())
        indirect={f'/stickers-and-labels/{slug}/' for heading,slugs in data['navigation']
                  if heading in {'By paper','By use'} for slug in slugs}
        self.assertFalse(expected - indirect - links(desktop), f'Missing direct product links: {sorted(expected - indirect - links(desktop))}')
        self.assertTrue(indirect <= links(fragment((PUBLIC/'stickers-and-labels/index.html').read_text(),r'<main\b.*?</main>')))
        help_panel = fragment(desktop, r'<div id="home-help".*?</div>')
        self.assertTrue({'/craft/', '/design/'} <= links(help_panel))

    def test_product_directory_covers_navigation_products(self):
        from site_navigation import HOME_PRODUCT_NAV
        for region in REGIONS:
            path = PUBLIC / region / 'products' / 'index.html'
            main = fragment(path.read_text(), r'<main\b.*?</main>')
            self.assertEqual(main.count('class="directory-group"'), 5)
            for _, _, sections, _, _ in HOME_PRODUCT_NAV:
                for _, items in sections:
                    for _, url in items:
                        if url in ('/craft/', '/samples/'):
                            continue
                        regional = f'/{region}{url}' if region and region != 'fr' else url
                        self.assertIn(regional, links(main), f'{region}: {url}')
                        self.assertTrue(destination(regional).is_file(), regional)

    def test_home_ready_stock_is_not_a_shop(self):
        for region in REGIONS:
            text = (PUBLIC / region / 'index.html').read_text()
            hero = fragment(text, r'<section class="sc-hero".*?</section>')
            actions = re.findall(r'<a class="sc-button[^"]*" href="([^"]+)"', hero)
            self.assertEqual(len(actions), 3)
            self.assertTrue(actions[0].endswith('/materials/cotton/'))
            self.assertEqual(actions[1], '#ready-stock')
            self.assertTrue(actions[2].endswith('/design/'))
            section = fragment(text, r'<section id="ready-stock".*?</section>')
            self.assertIn('pas encore en vente' if region == 'fr' else 'not yet available for sale', section)
            self.assertIn('href="/' + (region + '/' if region else '') + 'ready-stock/"', section)
            announcement = fragment(text, r'<div class="sc-announcement" data-home-announcement>.*?</div>')
            self.assertEqual(len(re.findall(r'<a\b', announcement)), 3)
            self.assertEqual(announcement.count(' hidden>'), 2)
            self.assertIn('href="#ready-stock"', announcement)
            self.assertNotIn('15%', announcement)

    def test_safe_refresh_preserves_non_navigation_content(self):
        refresh = home_generator()
        original = (PUBLIC / 'index.html').read_text()
        output = refresh(original)
        self.assertEqual(output, original)
        modified = original.replace('<main ', '<main data-preserve="custom-content" ', 1)
        self.assertIn('data-preserve="custom-content"', refresh(modified))
        for pattern in (r'<main\b.*?</main>', r'<footer\b.*?</footer>',
                        r'<a class="inner-brand".*?</a>', r'<a class="account-entry".*?</a>'):
            self.assertEqual(fragment(output, pattern), fragment(original, pattern))

    def test_missing_navigation_fails_explicitly(self):
        with self.assertRaisesRegex(ValueError, 'desktop navigation'):
            home_generator()('<main>Unrelated content</main>')

    def test_scoped_regions_preserve_other_product_content(self):
        builder = runpy.run_path(str(ROOT / 'scripts/build-regions.py'))
        with tempfile.TemporaryDirectory() as temporary:
            public = Path(temporary)
            selected = '/stickers-and-labels/paper/'
            other = '/business-cards/cotton-letterpress/'
            source = (PUBLIC / selected.lstrip('/') / 'index.html').read_text()
            def write(url, text):
                path = public / url.lstrip('/') / 'index.html'
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_text(text)
                return path
            write(selected, source)
            untouched = [write(other, '<main>Existing canonical price $50.00</main>')]
            for region in ('en-us', 'en-gb', 'en-au', 'en-ca'):
                untouched.append(write('/' + region + other, '<main>Existing regional price and SEO</main>'))
            expected = {p: p.read_bytes() for p in untouched}
            (public / 'sitemap.xml').write_text(''.join(f'<loc>https://lacqueras.com{u}</loc>' for u in (selected, other)))
            sitemap = public / 'sitemap-regions.xml'
            preserved = 'https://lacqueras.com/en-gb' + other
            sitemap.write_text(f'<urlset><url><loc>{preserved}</loc></url></urlset>')
            builder['main'].__globals__['P'] = public
            with patch.object(sys, 'argv', ['build-regions.py', '--only', '/stickers-and-labels/']), contextlib.redirect_stdout(io.StringIO()):
                builder['main']()
                first = {p: p.read_bytes() for p in public.rglob('*.html')}
                builder['main']()
            self.assertEqual(first, {p: p.read_bytes() for p in public.rglob('*.html')})
            self.assertEqual(expected, {p: p.read_bytes() for p in untouched})
            self.assertIn(preserved, sitemap.read_text())
            self.assertTrue((public / 'en-gb/stickers-and-labels/paper/index.html').is_file())


if __name__ == '__main__':
    unittest.main()
