#!/usr/bin/env python3
"""Find every image a page references that does not exist in public/, and draw a
stand-in at that exact path so no page shows a broken image.

    python3 scripts/fill-missing-images.py          # create missing images
    python3 scripts/fill-missing-images.py --list   # only list them

The stand-in uses the image's alt text as its caption. Replace each file later
with a real photo or AI image of the same name and size. A list of what was
created is written to docs/missing-images.csv.
"""
import re, sys, csv, importlib.util
from pathlib import Path
from urllib.parse import urlparse, unquote
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
PUB = ROOT / 'public'
spec = importlib.util.spec_from_file_location('mi', ROOT / 'scripts' / 'make-images.py')
mi = importlib.util.module_from_spec(spec); spec.loader.exec_module(mi)
EXT = ('.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif')
IMG = re.compile(r'<img\b[^>]*>', re.I)
ATTR = lambda name: re.compile(name + r'\s*=\s*"([^"]+)"', re.I)


def local(u):
    u = u.strip()
    if u.startswith('https://lacqueras.com'):
        u = u[len('https://lacqueras.com'):]
    if u.startswith(('http:', 'https:', 'data:', '//')):
        return None
    p = unquote(urlparse(u).path)
    return p if p.lower().endswith(EXT) else None


def scan():
    found = {}
    for f in PUB.rglob('*.html'):
        s = f.read_text(encoding='utf-8', errors='ignore')
        base = '/' + f.relative_to(PUB).parent.as_posix().strip('.') + '/'
        for tag in IMG.findall(s):
            alt = (ATTR('alt').search(tag) or [None, ''])[1]
            w = (ATTR('width').search(tag) or [None, '1600'])[1]; h = (ATTR('height').search(tag) or [None, '1066'])[1]
            srcs = [(ATTR('src').search(tag) or [None, ''])[1]] + [x.strip().split(' ')[0] for x in (ATTR('srcset').search(tag) or [None, ''])[1].split(',')]
            for src in srcs:
                p = local(src) if src else None
                if p:
                    if not p.startswith('/'):
                        p = base + p
                    found.setdefault(p, (alt, w, h, f.relative_to(PUB).as_posix()))
        for m in re.finditer(r'(?:content|href|data-src|data-image)\s*=\s*"([^"]+)"', s):
            p = local(m.group(1))
            if p:
                found.setdefault(p, ('', '1600', '1066', f.relative_to(PUB).as_posix()))
        for m in re.finditer(r'url\(["\']?([^)"\']+)', s):
            p = local(m.group(1))
            if p:
                found.setdefault(p, ('', '1600', '1066', f.relative_to(PUB).as_posix()))
    return {p: v for p, v in found.items() if not p.startswith('/icons/') and not (PUB / p.lstrip('/')).exists()}


def draw(path, alt, w, h):
    try:
        w, h = int(float(w)), int(float(h))
    except ValueError:
        w, h = 1600, 1066
    w, h = max(200, min(w, 2400)), max(150, min(h, 2400))
    img = mi.background('#ece6dc', '#ddd5c7', abs(hash(path)) % 97).resize((w, h)).convert('RGB')
    d = ImageDraw.Draw(img)
    caption = (alt or Path(path).stem.replace('-', ' ').replace('_', ' ')).strip()
    words, lines, cur = caption.split(), [], ''
    f = mi.font('serif', max(18, w // 34))
    for wd in words:
        t = (cur + ' ' + wd).strip()
        if d.textlength(t, font=f) > w * .7 and cur:
            lines.append(cur); cur = wd
        else:
            cur = t
    lines.append(cur)
    y = h / 2 - len(lines[:4]) * f.size * .7
    for ln in lines[:4]:
        d.text((w / 2, y), ln, font=f, fill=(74, 70, 64), anchor='mm'); y += f.size * 1.4
    d.text((w / 2, h - 40), 'Lacquera', font=mi.font('sans', max(12, w // 80)), fill=(138, 133, 124), anchor='mm')
    out = PUB / path.lstrip('/')
    out.parent.mkdir(parents=True, exist_ok=True)
    fmt = {'.jpg': 'JPEG', '.jpeg': 'JPEG', '.png': 'PNG', '.webp': 'WEBP', '.gif': 'GIF', '.avif': 'JPEG'}[out.suffix.lower()]
    img.save(out, fmt, **({'quality': 82} if fmt in ('JPEG', 'WEBP') else {}))


def main():
    missing = scan()
    print(f'{len(missing)} missing images')
    if '--list' in sys.argv:
        for p, (alt, w, h, page) in sorted(missing.items()):
            print(p, '<-', page, '|', alt[:60])
        return
    (ROOT / 'docs').mkdir(exist_ok=True)
    with open(ROOT / 'docs' / 'missing-images.csv', 'w', newline='') as fh:
        wr = csv.writer(fh); wr.writerow(['path', 'width', 'height', 'first page', 'alt text (use as AI prompt)'])
        for p, (alt, w, h, page) in sorted(missing.items()):
            draw(p, alt, w, h); wr.writerow([p, w, h, page, alt])
    print('stand-ins written; list in docs/missing-images.csv')


if __name__ == '__main__':
    main()
