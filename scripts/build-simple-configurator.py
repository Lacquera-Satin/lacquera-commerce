"""Refresh configurator-specific assets without rebuilding unrelated pages."""
from pathlib import Path
import re

path = Path(__file__).resolve().parent.parent / 'public/configure/index.html'
page = path.read_text()
if '/configure-simple.css' not in page:
    page = page.replace('</head>', '<link rel="stylesheet" href="/configure-simple.css?v=1"></head>', 1)
if '/configure-fr.js' not in page:
    page = page.replace('</body>', '<script src="/configure-fr.js?v=1" defer></script></body>', 1)
for asset, version in [('pricing.js', 36), ('configure.js', 39), ('configure-simplify.js', 42), ('configure-pay.js', 44), ('project-start.js', 37)]:
    page = re.sub(re.escape('/' + asset) + r'\?v=\d+', '/' + asset + '?v=' + str(version), page)
path.write_text(page)

checkout = path.parents[1] / 'checkout/index.html'
checkout.write_text(re.sub(r'/shop/shop\.js\?v=\d+', '/shop/shop.js?v=45', checkout.read_text()))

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
