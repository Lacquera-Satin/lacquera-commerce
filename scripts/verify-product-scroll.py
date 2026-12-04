#!/usr/bin/env python3
"""Verify scroll content, real downloads and preservation across product routes."""
import importlib.util
import re
import subprocess
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location('scroll', ROOT / 'scripts/build-product-scroll-content.py')
scroll = importlib.util.module_from_spec(spec)
spec.loader.exec_module(scroll)
details = scroll.details


class Page(HTMLParser):
    def __init__(self, check_alt=False):
        super().__init__()
        self.ids, self.refs, self.images = [], [], []
        self.check_alt = check_alt

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if a.get('id'):
            self.ids.append(a['id'])
        if tag == 'a' and a.get('href'):
            self.refs.append(a['href'])
        if tag == 'img' and a.get('src'):
            if self.check_alt:
                assert a.get('alt')
            self.images.append(a['src'])


paths = []
for region in details.REGIONS:
    paths.extend(details.PUBLIC / region / p['path'].strip('/') / 'index.html' for p in details.shop.D.values())
    paths.extend(details.PUBLIC / region / 'business-cards' / slug / 'index.html' for slug in details.LEGACY)
paths.append(details.PUBLIC / 'configure/index.html')
assert len(paths) == 216
before = {p: p.read_bytes() for p in paths}
subprocess.run(['python3', str(ROOT / 'scripts/build-product-scroll-content.py')], check=True)
assert all(p.read_bytes() == data for p, data in before.items()), 'Scroll generator is not idempotent'
for path in paths:
    text = path.read_text()
    parts = re.findall(re.escape(scroll.START) + r'(.*?)' + re.escape(scroll.END), text, flags=re.S)
    assert len(parts) == 1, path
    page, full = Page(check_alt=True), Page()
    page.feed(parts[0])
    full.feed(text)
    assert all(full.ids.count(ident) == 1 for ident in page.ids), f'Duplicate new ID in {path}'
    assert {'pdx-design', 'pdx-guides', 'pdx-services', 'pd-more-products'} <= set(full.ids)
    if path.name == 'index.html' and path.parent.name == 'configure':
        assert {'pdx-finishes', 'pdx-templates', 'pdx-faq'} <= set(full.ids)
    for link in page.refs:
        if link.startswith('#'):
            if path.parent.name == 'configure' and link == '#cfg-file':
                assert "file.id='cfg-file'" in (details.PUBLIC / 'configure-simplify.js').read_text()
            else:
                assert full.ids.count(link[1:]) == 1, (path, link)
        elif link.startswith('/'):
            target = details.PUBLIC / urlsplit(link).path.lstrip('/')
            assert (target / 'index.html').is_file() if target.is_dir() else target.is_file(), (path, link)
    for image in page.images:
        assert (details.PUBLIC / image.lstrip('/')).is_file(), (path, image)
print('Verified links, unique anchors and idempotence on 216 product/configurator pages.')

guide_for_category = {
    'business-cards': 'business-card-thickness',
    'cards-and-postcards': 'postcard-sizes',
    'stickers-and-labels': 'sticker-materials',
    'flyers-and-brochures': 'flyer-sizes',
    'sleeves-envelopes-invitations': 'paper-weight-gsm-lb',
}
for region in details.REGIONS:
    prefix = '/' + region if region else ''
    for pid, product in details.shop.D.items():
        path = details.PUBLIC / region / product['path'].strip('/') / 'index.html'
        text = path.read_text()
        guide = 'pvc-and-metal-cards' if pid in ('bc-pvc', 'bc-metal') else guide_for_category[product['category']]
        guides = re.search(r'<section[^>]*id="pdx-guides".*?</section>', text, re.S).group()
        services = re.search(r'<section[^>]*id="pdx-services".*?</section>', text, re.S).group()
        assert f'href="{prefix}/guides/{guide}/"' in guides, path
        assert f'href="{prefix}/sample-kit/"' in services, path
        assert services.count(f'href="{prefix}/contact/"') == 3, path
print('Verified category-specific guides and four service destinations in every product region.')
