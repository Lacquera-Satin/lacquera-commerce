"""Refresh configurator-specific assets without rebuilding unrelated pages."""
from pathlib import Path
import re

path = Path(__file__).resolve().parent.parent / 'public/configure/index.html'
page = path.read_text()
if '/configure-simple.css' not in page:
    page = page.replace('</head>', '<link rel="stylesheet" href="/configure-simple.css?v=1"></head>', 1)
if '/configure-fr.js' not in page:
    page = page.replace('</body>', '<script src="/configure-fr.js?v=1" defer></script></body>', 1)
page = re.sub(r'/configure-simple\.css\?v=\d+', '/configure-simple.css?v=5', page)
page = re.sub(r'/configure-fr\.js\?v=\d+', '/configure-fr.js?v=6', page)
if '/cotton-pricing.js' not in page:
    assert '<script src="/pricing.js' in page, 'Missing configurator pricing dependency'
    page = page.replace('<script src="/pricing.js', '<script src="/cotton-pricing.js?v=1" defer></script><script src="/pricing.js', 1)
for asset, version in [('pricing.js', 37), ('configure.js', 40), ('configure-simplify.js', 49), ('configure-pay.js', 46), ('project-start.js', 37)]:
    page = re.sub(re.escape('/' + asset) + r'\?v=\d+', '/' + asset + '?v=' + str(version), page)
path.write_text(page)

checkout = path.parents[1] / 'checkout/index.html'
checkout_html = re.sub(r'/shop/shop\.js\?v=\d+', '/shop/shop.js?v=54', checkout.read_text())
checkout_html = re.sub(r'/shop/shop\.css\?v=\d+', '/shop/shop.css?v=45', checkout_html)
checkout.write_text(checkout_html)
admin = path.parents[1] / 'admin/index.html'
admin.write_text(re.sub(r'/admin/admin\.js\?v=\d+', '/admin/admin.js?v=51', admin.read_text()))

for shop_page in path.parents[1].rglob('index.html'):
    html = shop_page.read_text()
    version = 54 if shop_page.parent.name == 'checkout' or (shop_page.parent.name == 'pvc' and shop_page.parent.parent.name == 'business-cards') else 46
    refreshed = re.sub(r'/shop/shop\.js\?v=\d+', '/shop/shop.js?v=' + str(version), html)
    if refreshed != html:
        shop_page.write_text(refreshed)

# Only refresh existing French links; avoid rebuilding unrelated region pages.
for page_path in (path.parents[1] / 'fr').rglob('index.html'):
    html = page_path.read_text()
    def french_link(match):
        href = match.group(2)
        path_part, separator, fragment = href.partition('#')
        if re.search(r'(?:[?&]|&amp;)lang=', path_part):
            return match.group(0)
        path_part += ('&amp;' if '?' in path_part else '?') + 'lang=fr'
        return match.group(1) + path_part + separator + fragment + '"'
    html = re.sub(r'(<a\b[^>]*?\bhref=")(/configure/[^"]*)"', french_link, html)
    if html != page_path.read_text():
        page_path.write_text(html)
