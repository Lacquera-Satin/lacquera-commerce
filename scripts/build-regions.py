#!/usr/bin/env python3
"""Regional/language builds: hreflang, language switcher, en-us/en-gb/en-au/en-ca/fr pages.

Idempotent. Run after any content generator:  python3 scripts/build-regions.py
Prices stay USD at checkout; regional pages show fixed-rate reference prices.
French text comes from scripts/fr-map.json (English string -> French).
"""
import argparse, html, json, re, runpy, shutil
from pathlib import Path
from site_navigation import refresh_navigation, place_locale_switcher
from work_library import refresh_assets

ROOT = Path(__file__).resolve().parent.parent
P = ROOT / 'public'
ORIGIN = 'https://lacqueras.com'
MARK = 'data-lq-i18n'

REGIONS = {
    # code: (dir, html lang, hreflang, currency, rate, symbol, label)
    'us': ('en-us', 'en-US', 'en-us', None, 1.0, '$', 'US'),
    'gb': ('en-gb', 'en-GB', 'en-gb', 'GBP', 0.78, '£', 'UK'),
    'au': ('en-au', 'en-AU', 'en-au', 'AUD', 1.50, 'A$', 'AU'),
    'ca': ('en-ca', 'en-CA', 'en-ca', 'CAD', 1.36, 'C$', 'CA'),
    'fr': ('fr', 'fr-FR', 'fr', 'EUR', 0.90, '€', 'FR'),
}
FR_PAGES = ['/', '/products/', '/prices/', '/delivery/', '/contact/', '/help/']
SKIP_PREFIX = ('/configure/', '/checkout/', '/account/', '/order/', '/admin', '/preview/', '/shop/', '/404')
FR_NOTE = 'Les prix affichés en euros sont indicatifs ; le paiement se fait en USD.'
EN_NOTE = 'Prices shown in {cur} are approximate. Checkout is in USD.'


def pages():
    s = (P / 'sitemap.xml').read_text()
    urls = [u for u in re.findall(r'<loc>' + ORIGIN + r'([^<]*)</loc>', s)]
    return [u for u in urls if u.endswith('/') and not u.startswith(SKIP_PREFIX)]


def src(url):
    return P / url.lstrip('/') / 'index.html'


def clean(s):
    """Remove anything this script injected earlier."""
    s = re.sub(r'<div class="compact-locale compact-nav-group">.*?</div></div></div>', '', s, flags=re.S)
    s = re.sub(r'<link rel="alternate" hreflang="[^"]*" href="[^"]*" ' + MARK + r'>\n?', '', s)
    s = re.sub(r'<link rel="stylesheet" href="/lang\.css[^"]*" ' + MARK + r'>\n?', '', s)
    s = re.sub(r'<div class="lang-switch" ' + MARK + r'[\s\S]*?</div>\s*', '', s)
    return s


def equiv(url, code, fr_set, pageset):
    d = REGIONS[code][0]
    if code == 'fr':
        return f'/{d}{url}' if url in fr_set else f'/{d}/'
    return f'/{d}{url}' if url in pageset else f'/{d}/'


def inject(s, url, current, fr_set, pageset):
    tags = [f'<link rel="alternate" hreflang="en" href="{ORIGIN}{url}" {MARK}>']
    for code, (d, _l, hl, *_r) in REGIONS.items():
        if code == 'fr' and url not in fr_set:
            continue
        tags.append(f'<link rel="alternate" hreflang="{hl}" href="{ORIGIN}/{d}{url}" {MARK}>')
    tags.append(f'<link rel="alternate" hreflang="x-default" href="{ORIGIN}{url}" {MARK}>')
    tags.append(f'<link rel="stylesheet" href="/lang.css?v=9" {MARK}>')
    s = s.replace('</head>', '\n'.join(tags) + '\n</head>', 1)

    def a(label, href, hl, key):
        cur = ' aria-current="true"' if key == current else ''
        return f'<a href="{href}" hreflang="{hl}"{cur}>{label}</a>'

    items = [a('EN', url, 'en', 'en')]
    for code in ('fr', 'gb', 'au', 'ca'):
        d, _l, hl, _c, _r, _s, label = REGIONS[code]
        items.append(a(label, equiv(url, code, fr_set, pageset), hl, code))
    note = ''
    if current == 'fr':
        note = f'<span class="lang-note">{FR_NOTE}</span>'
    elif current in ('gb', 'au', 'ca'):
        note = '<span class="lang-note">' + EN_NOTE.format(cur=REGIONS[current][3]) + '</span>'
    bar = f'<div class="lang-switch" {MARK} role="navigation" aria-label="Language and region">{"".join(items)}{note}</div>\n'
    return place_locale_switcher(re.sub(r'(<body[^>]*>)', lambda m: m.group(1) + '\n' + bar, s, count=1),current)


def fmt(v, code):
    d, _l, hl, cur, rate, sym, _lab = REGIONS[code]
    n = v * rate
    if code == 'fr':
        t = f'{n:,.2f}'.replace(',', '\u202f').replace('.', ',')
        return f'{t}\u00a0€'
    return f'{sym}{n:,.2f}'


def convert_prices(s, code):
    cur = REGIONS[code][3]

    def amount(m):
        v = float(m.group(1).replace(',', ''))
        out = fmt(v, code)
        return out + (f' {cur}' if m.group(2) else '')

    s = re.sub(r'\$(\d[\d,]*(?:\.\d+)?)( USD)?', amount, s)

    def cents(m):
        n = float(m.group(1)) / 100 * REGIONS[code][4]
        if code == 'fr':
            return f'{n * 100:.1f}'.replace('.', ',') + '\u00a0c'
        return f'{n * 100:.1f}' + ('p' if code == 'gb' else '¢')

    s = re.sub(r'(\d+(?:\.\d+)?)¢', cents, s)

    def ld(m):
        try:
            data = json.loads(m.group(2))
        except ValueError:
            return m.group(0)

        def walk(o):
            if isinstance(o, dict):
                for k, v in list(o.items()):
                    if k in ('price', 'lowPrice', 'highPrice', 'minPrice', 'maxPrice') and re.fullmatch(r'\d+(\.\d+)?', str(v)):
                        o[k] = f'{float(v) * REGIONS[code][4]:.2f}'
                    elif k == 'priceCurrency':
                        o[k] = cur
                    elif k == 'inLanguage':
                        o[k] = REGIONS[code][1]
                    else:
                        walk(v)
            elif isinstance(o, list):
                for i in o:
                    walk(i)
        walk(data)
        txt = json.dumps(data, ensure_ascii=False).replace('</', '<\\/')
        return m.group(1) + txt + m.group(3)

    s = re.sub(r'(<script type="application/ld\+json"[^>]*>)([\s\S]*?)(</script>)', ld, s)
    s = s.replace('in US dollars, before shipping. The same numbers appear in the cart.', f'in {cur} (approximate; checkout is in USD), before shipping.')
    s = re.sub(r'US dollars\.(?= Product prices)', f'{cur}, approximate (checkout is in USD).', s)
    s = re.sub(r'US dollars', cur, s)
    return re.sub(r'\bUSD\b', cur, s)


def translate(s, fr):
    esc = lambda t: t.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
    escq = lambda t: esc(t).replace('"', '&quot;')

    def look(raw):
        core = html.unescape(raw.strip())
        return fr.get(core)

    def node(m):
        raw = m.group(1)
        t = look(raw)
        if not t:
            return m.group(0)
        lead = raw[:len(raw) - len(raw.lstrip())]
        trail = raw[len(raw.rstrip()):]
        return '>' + lead + esc(t) + trail + '<'

    parts = re.split(r'(<script[\s\S]*?</script>|<style[\s\S]*?</style>)', s)
    for i in range(0, len(parts), 2):
        p = re.sub(r'>([^<>]+)<', node, parts[i])
        p = re.sub(r'\b(alt|title|aria-label|placeholder)="([^"]+)"',
                   lambda m: f'{m.group(1)}="{escq(fr[html.unescape(m.group(2))])}"' if html.unescape(m.group(2)) in fr else m.group(0), p)
        p = re.sub(r'(<meta (?:name="description"|property="og:(?:title|description)"|name="twitter:(?:title|description)") content=")([^"]*)(")',
                   lambda m: m.group(1) + escq(fr.get(html.unescape(m.group(2)), html.unescape(m.group(2)))) + m.group(3), p)
        parts[i] = p
    return ''.join(parts)


GEO_PAGES = {
    '/materials/cotton/': '1', '/business-cards/letterpress/': '2', '/business-cards/foil/': '3',
    '/business-cards/blind-deboss/': '4', '/business-cards/painted-edge/': '6', '/business-cards/duplex/': '7',
    '/materials/uncoated/': '10', '/materials/laminated/': '11', '/materials/pvc/': '12',
    '/materials/metal/': '13', '/print/paper-sleeves/': '14', '/design/': '15', '/sample-kit/': '16',
}


def geo(s, url, code, data):
    """Apply the multi-market GEO copy pack (scripts/geo-copy.json): title, meta, answer-first summary."""
    k = GEO_PAGES.get(url)
    if not k or k not in data:
        return s
    e = data[k]
    fr = code == 'fr'
    region = 'us' if code == 'en' else code
    title = e['titles'].get(region)
    summ = e['sum_fr' if fr else 'sum_en']
    meta = e['meta_fr' if fr else 'meta_en']
    if region == 'us':
        us = lambda t: t.replace('colour', 'color').replace('Colour', 'Color').replace('fibre', 'fiber')
        summ, meta = us(summ), us(meta)
    esc = lambda t: html.escape(t, quote=True)
    s = re.sub(r'<title>[^<]*</title>', lambda m: f'<title>{esc(title)}</title>', s, count=1)
    s = re.sub(r'(<meta property="og:title" content=")[^"]*(")', lambda m: m.group(1) + esc(title) + m.group(2), s)
    s = re.sub(r'(<meta name="twitter:title" content=")[^"]*(")', lambda m: m.group(1) + esc(title) + m.group(2), s)
    s = re.sub(r'(<meta (?:name="description"|property="og:description"|name="twitter:description") content=")[^"]*(")',
               lambda m: m.group(1) + esc(meta) + m.group(2), s)
    s = re.sub(r'<p class="geo-summary">[\s\S]*?</p>', '', s)
    tag = f'<p class="geo-summary">{html.escape(summ, quote=False)}</p>'
    if '<div class="sc-product-intro">' in s:
        s = s.replace('<div class="sc-product-intro">', '<div class="sc-product-intro">' + tag, 1)
    else:
        s = re.sub(r'(</h1>)', lambda m: m.group(1) + tag, s, count=1)
    return s


def regionalize(s, url, code, pageset, fr_set):
    d, lang, _hl, cur, rate, _sym, _lab = REGIONS[code]
    avail = fr_set if code == 'fr' else pageset
    s = re.sub(r'<html lang="[^"]*"', f'<html lang="{lang}"' + (f' data-cur="{cur}" data-rate="{rate}"' if cur else ''), s, count=1)

    def link(m):
        href = m.group(2)
        path, rest = re.match(r'([^#?]*)(.*)', href).groups()
        if code == 'fr' and path == '/configure/':
            query, sep, fragment = rest.partition('#')
            if not re.search(r'(?:[?&]|&amp;)lang=', query):
                query += ('&amp;' if query else '?') + 'lang=fr'
            return f'{m.group(1)}"{path}{query}{sep}{fragment}"'
        if code == 'fr' and path in ('/account/', '/account/login/') and not rest:
            return f'{m.group(1)}"{path}?lang=fr"'
        if path in avail:
            return f'{m.group(1)}"/{d}{path}{rest}"'
        return m.group(0)

    s = re.sub(r'(<a\b[^>]*?\bhref=)"(/[^"]*)"', link, s)
    s = re.sub(r'(<link rel="canonical" href=")[^"]*(")', rf'\g<1>{ORIGIN}/{d}{url}\g<2>', s)
    s = re.sub(r'(<meta property="og:url" content=")[^"]*(")', rf'\g<1>{ORIGIN}/{d}{url}\g<2>', s)
    if cur:
        s = convert_prices(s, code)
    return s


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--only', action='append', default=[], metavar='ROUTE_PREFIX',
                        help='Rebuild matching routes without deleting other regional pages or refreshing their prices.')
    args = parser.parse_args()
    fr = json.loads((ROOT / 'scripts' / 'fr-map.json').read_text()) if (ROOT / 'scripts' / 'fr-map.json').exists() else {}
    allp = pages()
    pageset = set(allp)
    fr_set = {u for u in FR_PAGES if u in pageset}
    if args.only:
        selected = {u for u in allp if any(u.startswith(prefix) for prefix in args.only)}
        if not selected:
            parser.error('No sitemap routes match --only.')
        # Do not introduce links to unrelated pages that have not been regionalized.
        pageset = {u for u in pageset if u in selected or
                   all(src('/' + d + u).is_file() for d, *_ in REGIONS.values() if d != 'fr')}
        allp = [u for u in allp if u in selected]
    else:
        for code, (d, *_r) in REGIONS.items():
            shutil.rmtree(P / d, ignore_errors=True)

    base = {}
    for u in allp:
        f = src(u)
        if f.exists():
            base[u] = clean(f.read_text())
    if not args.only:
        pageset = set(base)
        fr_set &= pageset

    geo_data = json.loads((ROOT / 'scripts' / 'geo-copy.json').read_text())
    for u in list(base):
        base[u] = refresh_assets(refresh_navigation(geo(base[u], u, 'en', geo_data),u))

    for u, s in base.items():
        src(u).write_text(inject(s, u, 'en', fr_set, pageset))

    made = {k: [] for k in REGIONS}
    for code, (d, *_r) in REGIONS.items():
        for u in sorted(set(base) & (fr_set if code == 'fr' else pageset)):
            s = base[u]
            if code == 'fr':
                s = translate(s, fr)
            s = regionalize(s, u, code, pageset, fr_set)
            if code != 'fr':
                s = geo(s, u, code, geo_data)
            s = inject(s, u, code, fr_set, pageset)
            out = src(f'/{d}{u}')
            out.parent.mkdir(parents=True, exist_ok=True)
            out.write_text(s)
            made[code].append(f'/{d}{u}')

    urls = [f'{ORIGIN}{u}' for v in made.values() for u in v]
    if args.only:
        urls += re.findall(r'<loc>([^<]+)</loc>', (P / 'sitemap-regions.xml').read_text())
    (P / 'sitemap-regions.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
                                            ''.join(f'<url><loc>{u}</loc></url>\n' for u in sorted(set(urls))) + '</urlset>\n')
    if not args.only:
        runpy.run_path(str(ROOT / 'scripts' / 'build-ready-stock.py'), run_name='__main__')
    print({k: len(v) for k, v in made.items()}, 'pages;', len(fr), 'fr strings')


if __name__ == '__main__':
    main()
