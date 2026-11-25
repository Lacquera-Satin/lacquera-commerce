#!/usr/bin/env python3
"""Verify the compact homepage navigation without running the full generator."""
import ast
import html
import re
import unittest
from pathlib import Path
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
    tree = ast.parse((ROOT / 'scripts/build-showroom.py').read_text())
    names = {'HOME_PRODUCT_NAV', 'HOME_HELP_NAV'}
    nodes = [node for node in tree.body
             if isinstance(node, ast.FunctionDef) and node.name == 'compact_home_header'
             or isinstance(node, ast.Assign) and any(isinstance(t, ast.Name) and t.id in names for t in node.targets)]
    namespace = {'E': html.escape, 're': re}
    exec(compile(ast.Module(body=nodes, type_ignores=[]), 'home-navigation-generator', 'exec'), namespace)
    return namespace['compact_home_header']


class HomeNavigationTest(unittest.TestCase):
    def test_regional_desktop_mobile_links_and_targets(self):
        for region in REGIONS:
            with self.subTest(region=region or 'root'):
                text = (PUBLIC / region / 'index.html').read_text()
                desktop = fragment(text, r'<nav class="desktop-nav".*?</nav>')
                mobile = fragment(text, r'<nav id="home-menu".*?</nav>')
                sample = links(fragment(text, r'<a class="header-quote".*?</a>'))
                self.assertEqual(links(mobile), links(desktop) | sample)
                self.assertEqual(desktop.count('class="compact-category-title"'), 5)
                self.assertEqual(mobile.count('class="compact-product-category"'), 5)
                self.assertNotIn('<img', desktop)
                for url in links(desktop + mobile):
                    target = destination(url)
                    self.assertTrue(target.is_file(), f'{region}: {url}')
                    anchor = urlsplit(url).fragment
                    if anchor:
                        self.assertIn(f'id="{anchor}"', target.read_text())
                for control in re.findall(r'aria-controls="([^"]+)"', desktop):
                    self.assertIn(f'id="{control}"', desktop)
                self.assertIn('src="/home-navigation.js?v=1"', text)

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
        expected = {'/' + str(path.relative_to(PUBLIC)).removesuffix('index.html')
                    for root in PRODUCT_ROOTS for path in (PUBLIC / root).rglob('index.html')}
        self.assertFalse(expected - reached, f'Unreachable products: {sorted(expected - reached)}')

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


if __name__ == '__main__':
    unittest.main()
