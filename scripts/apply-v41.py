#!/usr/bin/env python3
"""v41 front-end changes, applied to the generated pages. Idempotent: safe to run any number of times.

Run it LAST (it is the final step of `npm run content`), because the earlier scripts regenerate the pages
from templates and would otherwise undo these edits.

  1. Header/footer logo: crane + wordmark become one lockup SVG proportioned from the brand reference.
  2. Home page opening: new auto-playing, once-per-session opening replaces the click-to-unfold 3D scene.
  3. Card configurator: collapsible groups (see public/configure-simplify.js).
"""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
PUBLIC = ROOT / 'public'
V = '41'

LOCKUP = re.compile(
    r'(<a\b[^>]*class="inner-brand"[^>]*>)'
    r'<img src="/icons/crane-(blue|light)\.svg" alt="">'
    r'<img class="sc-wordmark" src="/brand/lacquera-wordmark(?:-light)?\.svg(?:\?v=\d+)?" alt="Lacquera" width="1969" height="351">'
    r'</a>')
INTRO_BLOCK = re.compile(r'<div class="intro original-crane" id="intro".*?<p id="opening-status" class="sr-only">.*?</p>\s*</div>', re.S)
PENDING = ("<script>try{if(sessionStorage.getItem('lacquera-intro-seen')!=='1'&&!matchMedia('(prefers-reduced-motion: reduce)').matches)"
           "document.documentElement.classList.add('intro-pending')}catch(e){document.documentElement.classList.add('intro-pending')}</script>"
           "<noscript><style>.intro-v41{display:none!important}</style></noscript>\n")


def add_link(html, href):
    tag = f'<link rel="stylesheet" href="{href}?v={V}">'
    return html if href in html else html.replace('</head>', tag + '</head>', 1)


def lockup(html):
    def sub(m):
        light = '-light' if m.group(2) == 'light' else ''
        return (f'{m.group(1)}<span class="brand-lockup"><img src="/brand/lacquera-lockup{light}.svg?v={V}" '
                f'alt="Lacquera" width="2347" height="432"></span></a>')
    new, n = LOCKUP.subn(sub, html)
    if n or 'brand-lockup' in new:
        new = add_link(new, '/brand-lockup.css')
    return new, n


def opening(html):
    if 'intro-v41' in html or 'class="intro original-crane"' not in html:
        return html, False
    snippet = (ROOT / 'snippets' / 'intro-v41.html').read_text(encoding='utf8')
    html, n = INTRO_BLOCK.subn(lambda _m: PENDING + snippet, html, count=1)
    if not n:
        raise SystemExit('index.html: opening block not found, nothing changed')
    html = re.sub(r'<script[^>]*src="/(?:crane-rig|original-crane)\.js[^"]*"[^>]*></script>', '', html)
    html = re.sub(r'(<script[^>]*src="/)intro-motion\.js[^"]*("[^>]*></script>)', rf'\g<1>intro-v41.js?v={V}\2', html)
    return add_link(html, '/intro-v41.css'), True


def configurator(html):
    if 'configure-simplify' in html:
        return html, False
    html = add_link(html, '/configure-simplify.css')
    html, n = re.subn(r'(<script src="/configure\.js[^"]*"[^>]*></script>)', rf'\1<script src="/configure-simplify.js?v={V}" defer></script>', html, count=1)
    return html, bool(n)


def main():
    changed = {'lockup': 0, 'opening': 0, 'configure': 0}
    for page in sorted(PUBLIC.rglob('*.html')):
        if 'node_modules' in page.parts:
            continue
        old = page.read_text(encoding='utf8')
        new, n = lockup(old)
        changed['lockup'] += n
        rel = page.relative_to(PUBLIC).as_posix()
        if rel == 'index.html':
            new, done = opening(new)
            changed['opening'] += int(done)
        if rel == 'configure/index.html':
            new, done = configurator(new)
            changed['configure'] += int(done)
        if new != old:
            page.write_text(new, encoding='utf8')
    print('v41 applied:', changed)


if __name__ == '__main__':
    sys.exit(main())
