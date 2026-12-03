#!/usr/bin/env python3
"""Verify generated product sections, links and idempotence."""
import importlib.util
import re
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'scripts'))
spec = importlib.util.spec_from_file_location('product_details', ROOT / 'scripts' / 'build-product-details.py')
details = importlib.util.module_from_spec(spec)
spec.loader.exec_module(details)


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = []
        self.links = []
        self.images = []
        self.in_details = False
        self.in_related = False
        self.related_links = 0

    def handle_comment(self, data):
        if data == ' product-details:start ':
            self.in_details = True
        elif data == ' product-details:end ':
            self.in_details = False

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if attrs.get('id'):
            self.ids.append(attrs['id'])
        if tag == 'section' and attrs.get('id') == 'pd-related':
            self.in_related = True
        if self.in_related and tag == 'a':
            self.related_links += 1
        if (self.in_details or self.in_related) and tag == 'a':
            self.links.append(attrs['href'])
        if (self.in_details or self.in_related) and tag == 'img':
            assert attrs.get('alt'), 'Missing image alternative text'
            self.images.append(attrs['src'])

    def handle_endtag(self, tag):
        if tag == 'section' and self.in_related:
            self.in_related = False


def check(path, render):
    text = path.read_text()
    assert render(text) == text, f'Non-idempotent generation: {path}'
    page = Page()
    page.feed(text)
    assert page.related_links >= 4, f'Missing related products: {path}'
    for link in page.links:
        if link.startswith('#'):
            assert page.ids.count(link[1:]) == 1, f'Broken or duplicate anchor {link}: {path}'
        elif link.startswith('/'):
            target = details.PUBLIC / urlsplit(link).path.lstrip('/')
            assert (target / 'index.html').is_file() if target.is_dir() else target.is_file(), f'Broken link {link}: {path}'
    for image in page.images:
        assert (details.PUBLIC / image.lstrip('/')).is_file(), f'Missing image {image}: {path}'
    assert len(re.findall(r'data-product-details-style', text)) == 1, path


count = 0
for pid, product in details.shop.D.items():
    for region in details.REGIONS:
        path = details.PUBLIC / region / product['path'].strip('/') / 'index.html'
        check(path, lambda text: details.product_page(text, pid))
        count += 1
for slug in details.LEGACY:
    for region in details.REGIONS:
        path = details.PUBLIC / region / 'business-cards' / slug / 'index.html'
        check(path, details.legacy_page)
        count += 1
print(f'Validated links, images, anchors and regeneration for {count} product pages.')
