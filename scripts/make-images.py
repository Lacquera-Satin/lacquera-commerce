#!/usr/bin/env python3
"""Render stand-in product mockups for every shop page (public/shop/img/*.jpg).

These are placeholders drawn in code so no page shows a broken image. Replace any
file with a real photo or AI image of the same name (1200 x 900, JPG); see
docs/AI-image-prompts.md for a prompt per file.
"""
import math, random
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'public' / 'shop' / 'img'
W, H = 1200, 900
FD = '/usr/share/fonts/truetype/dejavu/'


def font(kind='serif', size=40):
    name = {'serif': 'DejaVuSerif.ttf', 'serifb': 'DejaVuSerif-Bold.ttf', 'serifi': 'DejaVuSerif-Italic.ttf', 'sans': 'DejaVuSans.ttf',
            'sansb': 'DejaVuSans-Bold.ttf', 'cond': 'DejaVuSansCondensed.ttf', 'light': 'DejaVuSans-ExtraLight.ttf'}[kind]
    try:
        return ImageFont.truetype(FD + name, size)
    except OSError:
        return ImageFont.load_default()


def hexc(h, a=255):
    h = h.lstrip('#'); h = ''.join(ch * 2 for ch in h) if len(h) == 3 else h; return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) + (a,)


def noise(size, amount=10, seed=1):
    rnd = random.Random(seed)
    n = Image.effect_noise(size, amount).convert('L')
    return n


def background(c1='#ece6dc', c2='#e2dacc', seed=1, linen=False):
    img = Image.new('RGB', (W, H), hexc(c1)[:3])
    gv = Image.linear_gradient('L').resize((W, H)); gh = gv.transpose(Image.Transpose.ROTATE_90).resize((W, H))
    g = Image.blend(gv, gh, .5)
    img = Image.composite(Image.new('RGB', (W, H), hexc(c2)[:3]), img, g)
    n = noise((W, H), 18, seed).filter(ImageFilter.GaussianBlur(0.6))
    img = ImageChops.overlay(img, Image.merge('RGB', [n, n, n]).point(lambda v: 118 + (v - 128) // 6))
    if linen:
        d = ImageDraw.Draw(img, 'RGBA')
        for y in range(0, H, 3):
            d.line([(0, y), (W, y)], fill=(255, 255, 255, 10))
        for x in range(0, W, 3):
            d.line([(x, 0), (x, H)], fill=(0, 0, 0, 7))
    # soft light from top-left
    light = Image.radial_gradient('L').resize((W * 2, H * 2)).crop((0, 0, W, H)).point(lambda v: 255 - v)
    img = Image.composite(img.point(lambda v: min(255, v + 10)), img, light.point(lambda v: v // 3))
    return img.convert('RGBA')


def rrect(w, h, r, fill):
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    ImageDraw.Draw(im).rounded_rectangle([0, 0, w - 1, h - 1], r, fill=fill)
    return im


def texture(im, amount=14, seed=3, fibre=False):
    n = noise(im.size, amount, seed)
    if fibre:
        n = n.filter(ImageFilter.GaussianBlur(1.2))
    a = im.getchannel('A')
    rgb = ImageChops.overlay(im.convert('RGB'), Image.merge('RGB', [n, n, n]).point(lambda v: 120 + (v - 128) // 5))
    out = rgb.convert('RGBA'); out.putalpha(a)
    return out


def place(canvas, obj, xy, angle=0, shadow=18, depth=10, sh_alpha=95):
    if angle:
        obj = obj.rotate(angle, resample=Image.BICUBIC, expand=True)
    x, y = xy
    if shadow:
        a = obj.getchannel('A')
        sh = Image.new('RGBA', obj.size, (40, 32, 24, 0)); sh.putalpha(a.point(lambda v: v * sh_alpha // 255))
        pad = shadow * 3
        big = Image.new('RGBA', (obj.width + pad * 2, obj.height + pad * 2), (0, 0, 0, 0)); big.paste(sh, (pad, pad))
        big = big.filter(ImageFilter.GaussianBlur(shadow))
        canvas.alpha_composite(big, (int(x - pad + depth * .5), int(y - pad + depth)))
        tight = big.filter(ImageFilter.GaussianBlur(2)).point(lambda v: v)
    canvas.alpha_composite(obj, (int(x), int(y)))


def text(d, xy, s, f, fill, anchor='la', spacing=0):
    if spacing:
        x, y = xy
        for ch in s:
            d.text((x, y), ch, font=f, fill=fill, anchor=anchor); x += d.textlength(ch, font=f) + spacing
    else:
        d.text(xy, s, font=f, fill=fill, anchor=anchor)


def card(w, h, fill='#f8f5ee', r=6, tex=10, fibre=False, seed=2):
    return texture(rrect(w, h, r, hexc(fill)), tex, seed, fibre)


def deboss(im, xy, s, f, base, depth=2):
    d = ImageDraw.Draw(im)
    x, y = xy
    d.text((x - depth // 2, y - depth // 2), s, font=f, fill=(0, 0, 0, 55))
    d.text((x + depth // 2, y + depth // 2), s, font=f, fill=(255, 255, 255, 120))
    d.text((x, y), s, font=f, fill=base)


def foil(im, mask_draw, colors=('#b98d3c', '#f1d58b', '#a07329')):
    """Fill the white parts of mask with a metallic gradient."""
    w, h = im.size
    gv = Image.linear_gradient('L').resize((w, h)); gh = gv.transpose(Image.Transpose.ROTATE_90).resize((w, h))
    g = Image.blend(gv, gh, .5)
    a, b, c = (hexc(x) for x in colors)
    lut = []
    for v in range(256):
        t = v / 255
        if t < .5:
            k = t / .5; col = tuple(int(a[i] + (b[i] - a[i]) * k) for i in range(3))
        else:
            k = (t - .5) / .5; col = tuple(int(b[i] + (c[i] - b[i]) * k) for i in range(3))
        lut.append(col)
    grad = Image.new('RGB', (w, h))
    gp = g.load(); px = grad.load()
    for yy in range(0, h):
        for xx in range(0, w, 1):
            px[xx, yy] = lut[gp[xx, yy]]
    m = Image.new('L', (w, h), 0); mask_draw(ImageDraw.Draw(m))
    im.paste(grad, (0, 0), m)


def brushed(w, h, c='#c9ccd1', dark=False, seed=4):
    rnd = random.Random(seed)
    im = Image.new('RGBA', (w, h), hexc(c))
    d = ImageDraw.Draw(im)
    for y in range(h):
        v = rnd.randint(-14, 14)
        base = hexc(c)
        d.line([(0, y), (w, y)], fill=tuple(max(0, min(255, base[i] + v)) for i in range(3)) + (255,))
    g = Image.linear_gradient('L').rotate(90, expand=True).resize((w, h))
    hl = Image.new('RGBA', (w, h), (255, 255, 255, 0)); hl.putalpha(g.point(lambda v: int(60 * math.sin(v / 255 * math.pi))))
    im.alpha_composite(hl)
    m = rrect(w, h, 14, (255, 255, 255, 255)).getchannel('A'); im.putalpha(m)
    return im


def save(canvas, name):
    OUT.mkdir(parents=True, exist_ok=True)
    canvas.convert('RGB').save(OUT / f'{name}.jpg', 'JPEG', quality=84, optimize=True, progressive=True)

# ------------------------------------------------------------------ business cards
BC_W, BC_H = 490, 280


def bc_front(fill, ink, name='Maren Holt', role='Architect', brand='NORTHFIELD', accent=None, tex=10, fibre=False, seed=3, sq=False):
    w, h = (BC_H + 30, BC_H + 30) if sq else (BC_W, BC_H)
    im = card(w, h, fill, 5, tex, fibre, seed)
    d = ImageDraw.Draw(im)
    text(d, (34, 36), brand, font('sansb', 22), hexc(ink), spacing=5)
    if accent:
        d.rectangle([34, 74, 90, 77], fill=hexc(accent))
    text(d, (34, h - 92), name, font('serif', 26), hexc(ink))
    text(d, (34, h - 58), role + '  ·  northfield.studio', font('sans', 14), hexc(ink, 200))
    return im


def scene_bc_laminated():
    c = background('#e9e4db', '#dcd5c8', 11)
    back = card(BC_W, BC_H, '#1f3a5f', 5, 6, seed=7)
    d = ImageDraw.Draw(back)
    for i, col in enumerate(['#e9a23b', '#d9644a', '#5aa49a']):
        d.ellipse([280 + i * 50, 60 + i * 30, 470 + i * 50, 250 + i * 30], fill=hexc(col, 220))
    text(d, (34, 36), 'NORTHFIELD', font('sansb', 22), hexc('#ffffff'), spacing=5)
    gl = Image.linear_gradient('L').rotate(-60, expand=True).resize(back.size).point(lambda v: 70 if 120 < v < 150 else 0)
    shine = Image.new('RGBA', back.size, (255, 255, 255, 0)); shine.putalpha(ImageChops.multiply(gl, back.getchannel('A')))
    back.alpha_composite(shine)
    place(c, back, (150, 300), -14)
    place(c, bc_front('#fbfaf6', '#1f3a5f', accent='#e9a23b', tex=4), (560, 170), 8)
    place(c, bc_front('#fbfaf6', '#1f3a5f', accent='#e9a23b', tex=4), (520, 470), -4)
    return c


def scene_bc_fine():
    c = background('#e8e2d6', '#d8cfbf', 12, linen=True)
    for i, (xy, a) in enumerate([((170, 210), -8), ((560, 330), 6)]):
        f = bc_front('#f3efe6', '#3a3a36', name='Ines Calder', role='Ceramicist', brand='CALDER & CO', tex=22, fibre=True, seed=20 + i)
        place(c, f, xy, a)
    kraft = card(BC_W, BC_H, '#b8916a', 5, 26, True, 31)
    text(ImageDraw.Draw(kraft), (34, 36), 'CALDER & CO', font('sansb', 22), hexc('#2a2622'), spacing=5)
    place(c, kraft, (210, 520), 4)
    pen = Image.new('RGBA', (620, 26), (0, 0, 0, 0)); pd = ImageDraw.Draw(pen)
    pd.rounded_rectangle([0, 3, 560, 22], 10, fill=hexc('#22252b')); pd.polygon([(560, 4), (620, 13), (560, 22)], fill=hexc('#b38a4a'))
    place(c, pen, (560, 700), 24, 10)
    return c


def cotton_card(fill, ink, seed, edge=None, label='HALE'):
    im = card(BC_W, BC_H, fill, 4, 18, True, seed)
    deboss(im, (36, 38), label, font('serifb', 30), hexc(ink), 3)
    deboss(im, (36, BC_H - 86), 'Juno Hale', font('serif', 24), hexc(ink), 2)
    deboss(im, (36, BC_H - 52), 'Ceramics studio · halestudio.co', font('sans', 14), hexc(ink, 220), 1)
    return im


def scene_bc_cotton():
    c = background('#e6e0d4', '#d6cdbd', 13)
    # stack with painted edge
    for k in range(7):
        s = card(BC_W, BC_H, '#f1ead9', 4, 10, True, 40 + k)
        d = ImageDraw.Draw(s); d.rounded_rectangle([0, 0, BC_W - 1, BC_H - 1], 4, outline=hexc('#2f4a7a'), width=4)
        place(c, s, (150 - k * 2, 470 - k * 7), -6, 14 if k == 0 else 0)
    place(c, cotton_card('#f1ead9', '#2f4a7a', 50), (150 - 14, 470 - 52), -6, 0)
    place(c, cotton_card('#1f2b48', '#e7dcc4', 51, label='HALE'), (590, 170), 9)
    place(c, cotton_card('#e9dcc5', '#7a3e2a', 52), (610, 480), -3)
    return c


def scene_bc_pvc():
    c = background('#e4e6e8', '#cfd4d9', 14)
    for i, (xy, a) in enumerate([((160, 240), -10), ((560, 360), 7)]):
        im = Image.new('RGBA', (500, 316), (0, 0, 0, 0))
        d = ImageDraw.Draw(im); d.rounded_rectangle([0, 0, 499, 315], 26, fill=(250, 252, 255, 150), outline=(255, 255, 255, 220), width=2)
        text(d, (34, 36), 'ORBIT CLUB', font('sansb', 24), hexc('#1d2a44'), spacing=4)
        text(d, (34, 230), 'Member  0042 118', font('cond', 22), hexc('#1d2a44', 220))
        d.ellipse([400, 30, 466, 96], outline=hexc('#1d2a44', 160), width=3)
        for r in (12, 20, 28):
            d.arc([433 - r, 63 - r, 433 + r, 63 + r], -45, 45, fill=hexc('#1d2a44', 160), width=2)
        place(c, im, xy, a, 16, sh_alpha=55)
    return c


def scene_bc_metal():
    c = background('#d9d3c9', '#c3bbaf', 15)
    black = brushed(BC_W, BC_H, '#2b2b2e', seed=5)
    d = ImageDraw.Draw(black)
    foil(black, lambda m: (m.text((36, 36), 'VALE', font=font('serifb', 34), fill=255), m.text((36, BC_H - 80), 'Theo Vale', font=font('serif', 24), fill=255)))
    text(d, (36, BC_H - 46), 'Private office', font('sans', 14), hexc('#9a9aa2'))
    place(c, black, (150, 220), -9, 20)
    steel = brushed(BC_W, BC_H, '#c7cad0', seed=6)
    deboss(steel, (36, 36), 'VALE', font('serifb', 34), hexc('#6c7078'), 2)
    deboss(steel, (36, BC_H - 80), 'Theo Vale', font('serif', 24), hexc('#6c7078'), 2)
    place(c, steel, (560, 420), 6, 20)
    return c

# ------------------------------------------------------------------ cards & postcards


def photo(w, h, seed, palette=('#f2c38b', '#e58f6b', '#6a7fa6', '#2f3e5c')):
    rnd = random.Random(seed)
    im = Image.new('RGBA', (w, h))
    g = Image.linear_gradient('L').resize((w, h))
    im = Image.composite(Image.new('RGBA', (w, h), hexc(palette[1])), Image.new('RGBA', (w, h), hexc(palette[0])), g)
    d = ImageDraw.Draw(im)
    d.ellipse([w * .55, h * .18, w * .8, h * .18 + w * .25], fill=hexc('#fff3d6', 230))
    for k, col in enumerate(palette[2:]):
        pts = [(0, h)] + [(x, h * (.55 + .12 * k) + math.sin(x / (60 + 30 * k) + seed) * 26) for x in range(0, w + 20, 20)] + [(w, h)]
        d.polygon(pts, fill=hexc(col))
    return im


def postcard(w, h, seed, border=14, fill='#fbfaf6'):
    im = card(w, h, fill, 3, 4, seed=seed)
    im.alpha_composite(photo(w - border * 2, h - border * 2, seed), (border, border))
    return im


def scene_postcards():
    c = background('#ebe5da', '#dbd2c3', 21)
    back = card(560, 373, '#fbfaf6', 3, 5, seed=3); d = ImageDraw.Draw(back)
    d.line([(300, 40), (300, 330)], fill=hexc('#c9c2b5'), width=2)
    for y in (200, 240, 280): d.line([(325, y), (520, y)], fill=hexc('#c9c2b5'), width=2)
    d.rectangle([450, 40, 520, 120], outline=hexc('#c9c2b5'), width=2)
    text(d, (40, 50), 'Greetings from', font('serifi', 26), hexc('#2b3550'))
    text(d, (40, 86), 'the coast', font('serif', 34), hexc('#2b3550'))
    place(c, back, (120, 420), -6)
    place(c, postcard(560, 373, 7), (560, 120), 7)
    place(c, postcard(560, 373, 9, fill='#fbfaf6'), (480, 430), -3)
    return c


def scene_card_laminated():
    c = background('#e8e3da', '#d6cfc2', 22)
    for i, (xy, a, pal) in enumerate([((150, 180), -10, ('#f6d6b8', '#f08a5d', '#3b5b8a', '#1d2b45')), ((520, 300), 6, ('#d8ecf0', '#8fc1c9', '#2f6b6a', '#1e3b3a')), ((300, 470), -2, ('#f5e7c8', '#e7b85a', '#b45f3c', '#5c2c22'))]):
        im = card(470, 330, '#fbfaf6', 3, 3, seed=i); im.alpha_composite(photo(470, 330, 30 + i, pal))
        gl = Image.linear_gradient('L').rotate(-50, expand=True).resize(im.size).point(lambda v: 55 if 128 < v < 150 else 0)
        sh = Image.new('RGBA', im.size, (255, 255, 255, 0)); sh.putalpha(ImageChops.multiply(gl, im.getchannel('A'))); im.alpha_composite(sh)
        place(c, im, xy, a)
    return c


def notecard(w, h, fill, ink, line1, line2, seed, fibre=True, foil_text=False):
    im = card(w, h, fill, 3, 18, fibre, seed); d = ImageDraw.Draw(im)
    if foil_text:
        foil(im, lambda m: m.text((w / 2, h * .4), line1, font=font('serifi', int(w * .1)), fill=255, anchor='mm'))
    else:
        text(d, (w / 2, h * .4), line1, font('serifi', int(w * .1)), hexc(ink), 'mm')
    text(d, (w / 2, h * .58), line2, font('sans', int(w * .035)), hexc(ink, 200), 'mm')
    return im


def envelope(w, h, fill='#efe6d4', seed=4):
    im = card(w, h, fill, 3, 16, True, seed); d = ImageDraw.Draw(im)
    d.polygon([(0, 0), (w / 2, h * .55), (w, 0)], fill=hexc(fill), outline=hexc('#d3c7b1'))
    d.line([(0, h), (w / 2, h * .48)], fill=hexc('#d9cdb7'), width=2); d.line([(w, h), (w / 2, h * .48)], fill=hexc('#d9cdb7'), width=2)
    return texture(im, 10, seed + 1, True)


def scene_card_fine():
    c = background('#e7e1d6', '#d3cabb', 23, linen=True)
    place(c, envelope(560, 400, '#c39a6b', 5), (120, 360), -5)
    place(c, notecard(430, 600, '#f4f0e6', '#3e3a33', 'With love', 'notes · lists · letters', 61), (600, 130), 6)
    return c


def scene_invitations():
    c = background('#ebe6dd', '#dcd3c6', 24)
    place(c, envelope(620, 440, '#e8dfcf', 8), (110, 380), -6)
    inv = card(460, 640, '#f7f3ea', 3, 16, True, 62); d = ImageDraw.Draw(inv)
    text(d, (230, 120), 'TOGETHER WITH THEIR FAMILIES', font('sans', 13), hexc('#5a544a'), 'mm')
    foil(inv, lambda m: (m.text((230, 250), 'Amelia', font=font('serifi', 58), fill=255, anchor='mm'), m.text((230, 320), '&', font=font('serif', 34), fill=255, anchor='mm'), m.text((230, 390), 'Rowan', font=font('serifi', 58), fill=255, anchor='mm')))
    for i, s in enumerate(['SATURDAY, JUNE 12', 'THE ORANGERY, KEW', 'FOUR O’CLOCK']):
        text(d, (230, 490 + i * 30), s, font('sans', 13), hexc('#5a544a'), 'mm')
    place(c, inv, (620, 120), 5)
    return c


def scene_thankyou():
    c = background('#e9e4da', '#d7cfc1', 25)
    box = rrect(620, 460, 6, hexc('#c8a27a')); box = texture(box, 22, 9, True); bd = ImageDraw.Draw(box)
    bd.rectangle([0, 200, 620, 260], fill=hexc('#b48d66'))
    place(c, box, (90, 330), -4)
    tissue = rrect(500, 380, 4, hexc('#f4ede2', 235)); place(c, texture(tissue, 8, 4), (150, 300), 3, 8)
    place(c, notecard(420, 300, '#f6f2ea', '#2f3e5c', 'Thank you', 'for supporting a small studio', 63), (640, 160), 7)
    return c

# ------------------------------------------------------------------ flyers & brochures


def flyer(w, h, seed, accent='#2f4a7a', title='Summer Market', house=False, light=False):
    im = card(w, h, '#fbfaf7', 2, 3, seed=seed); d = ImageDraw.Draw(im)
    if house:
        p = photo(w - 60, int(h * .45), seed, ('#cfe0ee', '#a9c4dc', '#7b9b6a', '#4c6a44')); pd = ImageDraw.Draw(p)
        bx, by = (w - 60) * .3, h * .45 * .35
        pd.rectangle([bx, by + 60, bx + 220, by + 200], fill=hexc('#f2ede4')); pd.polygon([(bx - 20, by + 64), (bx + 110, by - 10), (bx + 240, by + 64)], fill=hexc('#6b4f3b'))
        pd.rectangle([bx + 90, by + 130, bx + 130, by + 200], fill=hexc('#3b4a5a'))
        im.alpha_composite(p, (30, 30))
        text(d, (30, int(h * .45) + 60), 'JUST LISTED', font('sansb', int(w * .045)), hexc(accent), spacing=3)
        text(d, (30, int(h * .45) + 110), '12 Harbor Lane', font('serif', int(w * .07)), hexc('#222'))
        yy = int(h * .45) + 190
    else:
        if not light:
            d.rectangle([0, 0, w, h * .42], fill=hexc(accent))
            im.alpha_composite(photo(w - 80, int(h * .3), seed), (40, 40))
        text(d, (40, int(h * .47)), title, font('serif', int(w * .085)), hexc('#1f2430' if not light else '#3c3a36'))
        yy = int(h * .47) + int(w * .12)
    for i in range(7):
        d.rectangle([40 if not house else 30, yy + i * 26, w - 60 - (i % 3) * 60, yy + i * 26 + 8], fill=hexc('#c9c4bb'))
    return im


def scene_flyers():
    c = background('#e9e4db', '#d6cec1', 31)
    place(c, flyer(430, 556, 3, '#7a3e2a', 'Night Market'), (140, 230), -8)
    place(c, flyer(470, 608, 4), (560, 170), 5)
    return c


def trifold(panel_w, h, seed, accent='#2f4a7a', menu=False, z=False):
    c = Image.new('RGBA', (panel_w * 3 + 40, h + 80), (0, 0, 0, 0))
    shades = [235, 255, 225] if not z else [255, 228, 250]
    for i in range(3):
        p = card(panel_w, h, '#fbfaf7', 1, 3, seed=seed + i); d = ImageDraw.Draw(p)
        if i == 1 and not menu:
            p.alpha_composite(photo(panel_w - 40, int(h * .4), seed), (20, 20)); text(d, (20, int(h * .5)), 'Rivera', font('serif', 40), hexc('#1f2430')); text(d, (20, int(h * .5) + 50), 'Dental Care', font('serif', 40), hexc('#1f2430'))
        elif menu:
            text(d, (panel_w / 2, 50), ['STARTERS', 'MAINS', 'DESSERT'][i], font('sansb', 18), hexc(accent), 'mm')
            for k in range(6):
                text(d, (24, 100 + k * 70), ['Burrata', 'Sea bream', 'Lemon tart', 'Gnocchi', 'Chicory', 'Affogato'][(k + i) % 6], font('serif', 22), hexc('#222'))
                text(d, (panel_w - 24, 100 + k * 70), str(8 + (k * 3 + i) % 14), font('serif', 22), hexc('#222'), 'ra')
                d.rectangle([24, 132 + k * 70, panel_w - 60, 138 + k * 70], fill=hexc('#d6d0c6'))
        else:
            d.rectangle([0, 0, panel_w, 18], fill=hexc(accent))
            for k in range(12):
                d.rectangle([24, 70 + k * 30, panel_w - 30 - (k % 3) * 40, 78 + k * 30], fill=hexc('#cdc7bd'))
        shade = Image.new('RGBA', p.size, (0, 0, 0, 255 - shades[i])); shade.putalpha(ImageChops.multiply(shade.getchannel('A'), p.getchannel('A')))
        p.alpha_composite(shade)
        skew = [(-.06, 0), (0, 0), (.06, 0)][i]
        p = p.transform(p.size, Image.AFFINE, (1, 0, 0, skew[0], 1, -skew[0] * panel_w / 2), resample=Image.BICUBIC)
        c.alpha_composite(p, (i * (panel_w - 6) + 20, 40))
    return c


def scene_brochures():
    c = background('#e8e3d9', '#d4ccbf', 32)
    place(c, trifold(300, 600, 5), (110, 140), 0, 22)
    return c


def scene_trifold():
    c = background('#ebe6dc', '#d8d0c3', 33)
    place(c, trifold(280, 560, 7, '#2f6b6a'), (150, 170), -3, 22)
    return c


def scene_bifold():
    c = background('#e9e4da', '#d5cdc0', 34)
    cover = flyer(420, 560, 9, '#3e4f7a', 'Annual Review'); place(c, cover, (560, 170), 6)
    inside = Image.new('RGBA', (860, 560), (0, 0, 0, 0))
    l = flyer(430, 560, 10, '#3e4f7a', 'Our year', light=True); r = flyer(430, 560, 11, '#3e4f7a', 'In numbers', light=True)
    inside.alpha_composite(l, (0, 0)); inside.alpha_composite(r, (430, 0))
    ImageDraw.Draw(inside).line([(430, 0), (430, 560)], fill=(0, 0, 0, 40), width=3)
    place(c, inside.resize((640, 417)), (110, 380), -4)
    return c


def scene_menu():
    c = background('#e7e1d6', '#d2c9b9', 35, linen=True)
    place(c, trifold(290, 600, 12, '#7a3e2a', menu=True), (130, 120), 0, 22)
    return c


def scene_wedding_program():
    c = background('#ece7de', '#dcd4c7', 36)
    prog = card(440, 620, '#f8f5ee', 2, 14, True, 70); d = ImageDraw.Draw(prog)
    text(d, (220, 150), 'Order of', font('serifi', 44), hexc('#4a4438'), 'mm'); text(d, (220, 210), 'Ceremony', font('serifi', 44), hexc('#4a4438'), 'mm')
    for i, s in enumerate(['Processional', 'Welcome', 'Readings', 'Vows', 'Recessional']):
        text(d, (220, 320 + i * 44), s, font('serif', 20), hexc('#4a4438'), 'mm')
    place(c, card(440, 620, '#f1ece2', 2, 14, True, 71), (150, 220), -9)
    place(c, prog, (420, 150), 4)
    return c


def scene_rack():
    c = background('#e9e4da', '#d4ccbe', 37)
    for i, (x, a, acc) in enumerate([(170, -10, '#2f6b6a'), (420, -2, '#7a3e2a'), (660, 7, '#2f4a7a')]):
        place(c, flyer(300, 675, 20 + i, acc, ['Coast', 'Spa', 'Tours'][i]), (x, 110 + i * 10), a)
    return c


def scene_real_estate():
    c = background('#e8e3d9', '#d2cabd', 38)
    place(c, flyer(470, 608, 6, '#7a3e2a', house=True), (380, 150), 4)
    place(c, flyer(430, 556, 7, '#7a3e2a', house=True), (120, 260), -8)
    return c


def scene_fine_flyers():
    c = background('#e7e2d8', '#d6cebf', 39, linen=True)
    pearl = card(480, 620, '#f3f1ee', 2, 10, True, 72)
    sheen = Image.linear_gradient('L').rotate(-40, expand=True).resize(pearl.size).point(lambda v: int(40 * math.sin(v / 255 * math.pi * 3) ** 2))
    s = Image.new('RGBA', pearl.size, (230, 220, 245, 0)); s.putalpha(ImageChops.multiply(sheen, pearl.getchannel('A'))); pearl.alpha_composite(s)
    d = ImageDraw.Draw(pearl); text(d, (240, 260), 'Atelier', font('serifi', 64), hexc('#3e3a36'), 'mm'); text(d, (240, 330), 'SPRING COLLECTION', font('sans', 16), hexc('#6a645c'), 'mm')
    place(c, pearl, (360, 140), 4)
    return c

# ------------------------------------------------------------------ stickers & labels


def round_sticker(dia, fill, ink, label, seed=1, kraft=False, flake=False, ring=True, font_kind='serifb'):
    im = Image.new('RGBA', (dia, dia), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.ellipse([0, 0, dia - 1, dia - 1], fill=hexc(fill))
    im = texture(im, 20 if kraft else 6, seed, kraft)
    d = ImageDraw.Draw(im)
    if flake:
        rnd = random.Random(seed)
        for _ in range(int(dia * 1.2)):
            x, y = rnd.randint(0, dia), rnd.randint(0, dia)
            if (x - dia / 2) ** 2 + (y - dia / 2) ** 2 < (dia / 2 - 4) ** 2:
                r = rnd.randint(1, 4); d.polygon([(x, y - r), (x + r, y), (x, y + r), (x - r, y)], fill=(222, 184, 96, 230))
    if ring:
        d.ellipse([dia * .07, dia * .07, dia * .93, dia * .93], outline=hexc(ink, 200), width=max(2, dia // 70))
    text(d, (dia / 2, dia / 2), label, font(font_kind, int(dia * .2)), hexc(ink), 'mm')
    return im


def scene_paper_stickers():
    c = background('#e8e2d7', '#d3cabb', 41)
    items = [('#f7f4ee', '#2f4a7a', 'FERN', False), ('#b8916a', '#2a2622', 'FERN', True), ('#f0e3c8', '#7a3e2a', 'FERN', False), ('#8a6a4c', '#f3ead8', 'FERN', True)]
    pos = [(150, 170), (480, 120), (800, 230), (300, 470), (640, 470), (880, 560)]
    for i, xy in enumerate(pos):
        f, ink, lab, kr = items[i % 4]
        place(c, round_sticker(250 - (i % 2) * 40, f, ink, lab, i, kr), xy, (i * 13) % 30 - 15, 10, 4)
    return c


def scene_fine_stickers():
    c = background('#e6dfd2', '#d0c6b5', 42, linen=True)
    place(c, round_sticker(300, '#a3262a', '#f6e7c1', 'A&R', 3, flake=True), (180, 220), -8, 10, 4)
    place(c, round_sticker(270, '#efe4cf', '#7a5a2a', 'A&R', 4, kraft=True, flake=True), (560, 160), 6, 10, 4)
    place(c, round_sticker(260, '#e8dfcc', '#5a5248', 'A&R', 5, kraft=True), (700, 470), -4, 10, 4)
    place(c, round_sticker(230, '#d9c48f', '#3d3220', 'A&R', 6, flake=True), (330, 520), 9, 10, 4)
    return c


def bottle(h=640, glass='#c9d6d2', label=None, clear=False):
    w = int(h * .36); im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([w * .36, 0, w * .64, h * .25], 10, fill=hexc(glass, 200))
    d.rounded_rectangle([0, h * .22, w, h], 40, fill=hexc(glass, 210))
    hl = Image.new('RGBA', im.size, (0, 0, 0, 0)); ImageDraw.Draw(hl).rounded_rectangle([w * .12, h * .3, w * .2, h * .92], 8, fill=(255, 255, 255, 90))
    im.alpha_composite(hl)
    if label:
        im.alpha_composite(label, (int((w - label.width) / 2), int(h * .48)))
    return im


def jar(w=380, h=380, glass='#d7dfdc', lid='#2b2b2e', label=None):
    im = Image.new('RGBA', (w, h + 40), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 40, w, h + 40], 34, fill=hexc(glass, 215)); d.rounded_rectangle([w * .06, 0, w * .94, 62], 10, fill=hexc(lid))
    hl = Image.new('RGBA', im.size, (0, 0, 0, 0)); ImageDraw.Draw(hl).rounded_rectangle([w * .08, 100, w * .14, h], 8, fill=(255, 255, 255, 90)); im.alpha_composite(hl)
    if label:
        im.alpha_composite(label, (int((w - label.width) / 2), int(h * .38)))
    return im


def rect_label(w, h, fill, ink, title, sub, seed=1, tex=8, fibre=False, alpha=255, r=8):
    im = texture(rrect(w, h, r, hexc(fill, alpha)), tex, seed, fibre); d = ImageDraw.Draw(im)
    text(d, (w / 2, h * .42), title, font('serifb', int(h * .2)), hexc(ink), 'mm')
    text(d, (w / 2, h * .68), sub, font('sans', int(h * .09)), hexc(ink, 210), 'mm')
    return im


def scene_clear_waterproof():
    c = background('#e3e6e6', '#cdd3d3', 43)
    place(c, bottle(660, '#9fb8b0', rect_label(200, 220, '#ffffff', '#1e3b3a', 'SALT', 'sea salt rinse', 3)), (300, 130), 0, 18, 6, 70)
    place(c, jar(380, 380, '#dfe6e3', '#2b2b2e', rect_label(260, 170, '#ffffff', '#1e3b3a', 'BALM', 'clear label', 4, alpha=40)), (620, 340), 0, 18, 6, 70)
    return c


def scene_clear_labels():
    c = background('#e6e3dd', '#d2ccc2', 44)
    lab = Image.new('RGBA', (280, 190), (0, 0, 0, 0)); d = ImageDraw.Draw(lab)
    text(d, (140, 70), 'MIEL', font('serifb', 52), hexc('#2b2620'), 'mm'); text(d, (140, 130), 'WILDFLOWER HONEY', font('sans', 15), hexc('#2b2620'), 'mm')
    place(c, jar(420, 420, '#e6b85c', '#2b2b2e', lab), (390, 200), 0, 18, 6, 70)
    return c


def scene_waterproof_labels():
    c = background('#e1e5e7', '#c9d0d5', 45)
    lab = rect_label(210, 240, '#fbfbfb', '#2f4a7a', 'TIDE', 'body wash · 250 ml', 5)
    place(c, bottle(680, '#7aa7c4', lab), (430, 110), 0, 18, 6, 70)
    d = ImageDraw.Draw(c); rnd = random.Random(3)
    for _ in range(26):
        x, y, r = rnd.randint(440, 680), rnd.randint(200, 760), rnd.randint(4, 10)
        d.ellipse([x - r, y - r, x + r, y + r], fill=(255, 255, 255, 120), outline=(255, 255, 255, 180))
    return c


def scene_sticker_sheets():
    c = background('#e8e3da', '#d4ccbf', 46)
    sheet = card(520, 740, '#fbfaf7', 6, 4, seed=8); d = ImageDraw.Draw(sheet)
    cols = ['#e9a23b', '#2f6b6a', '#d9644a', '#2f4a7a', '#8a6aa8', '#5aa49a']
    rnd = random.Random(4)
    for i in range(9):
        x, y = 50 + (i % 3) * 150, 60 + (i // 3) * 220
        col = cols[i % 6]
        if i % 3 == 0:
            d.ellipse([x, y, x + 130, y + 130], fill=hexc(col), outline=hexc('#d6d0c6'), width=3)
        elif i % 3 == 1:
            d.polygon([(x + 65, y), (x + 130, y + 130), (x, y + 130)], fill=hexc(col), outline=hexc('#d6d0c6'))
        else:
            d.rounded_rectangle([x, y + 20, x + 130, y + 110], 24, fill=hexc(col), outline=hexc('#d6d0c6'), width=3)
        text(d, (x + 65, y + 80), '★✿♥✦☀☾✚◆●'[i], font('sans', 40), hexc('#ffffff'), 'mm')
    place(c, card(520, 740, '#fbfaf7', 6, 4, seed=9), (170, 150), -8)
    place(c, sheet, (430, 70), 5)
    return c


def scene_return_labels():
    c = background('#e9e4da', '#d6cec1', 47)
    place(c, envelope(640, 430, '#f2ece0', 6), (110, 330), -5)
    sheet = card(500, 660, '#fbfaf7', 4, 4, seed=10); d = ImageDraw.Draw(sheet)
    for i in range(10):
        x, y = 30 + (i % 2) * 230, 30 + (i // 2) * 124
        d.rounded_rectangle([x, y, x + 210, y + 104], 8, outline=hexc('#d6d0c6'), width=2)
        text(d, (x + 16, y + 20), 'The Okafor Family', font('serifb', 16), hexc('#2f3e5c')); text(d, (x + 16, y + 48), '214 Linden Ave', font('sans', 13), hexc('#444')); text(d, (x + 16, y + 70), 'Portland, OR 97201', font('sans', 13), hexc('#444'))
    place(c, sheet, (620, 100), 6)
    return c


def scene_logo_stickers():
    c = background('#e7e1d5', '#d1c8b8', 48)
    box = texture(rrect(700, 520, 8, hexc('#c49d72')), 22, 11, True); place(c, box, (250, 260), -3, 22)
    place(c, round_sticker(260, '#1f2b48', '#f1e6cf', 'FERN', 2, ring=True), (480, 330), -6, 6, 3)
    place(c, round_sticker(180, '#f7f3ea', '#1f2b48', 'FERN', 3), (150, 140), 10, 10, 4)
    place(c, round_sticker(160, '#e9a23b', '#1f2b48', 'FERN', 4), (900, 130), -12, 10, 4)
    return c


def scene_thankyou_stickers():
    c = background('#eee8df', '#ddd5c8', 49)
    tissue = texture(rrect(900, 620, 4, hexc('#f5ede6')), 10, 2, True); place(c, tissue, (150, 150), -4, 18)
    for i, (xy, f, ink) in enumerate([((400, 300), '#f7f4ee', '#7a3e2a'), ((700, 420), '#e8c9c0', '#5a2c25'), ((260, 520), '#1f2b48', '#f1e6cf')]):
        place(c, round_sticker(220, f, ink, 'thank you', i, font_kind='serifi'), xy, (i * 17) % 30 - 15, 6, 3)
    return c


def scene_circle_stickers():
    c = background('#e8e3da', '#d4ccbf', 50)
    cols = [('#e9a23b', '#1f2b48'), ('#2f6b6a', '#f1e6cf'), ('#f7f4ee', '#2f4a7a'), ('#d9644a', '#fff'), ('#b8916a', '#2a2622'), ('#1f2b48', '#e9a23b')]
    for i in range(12):
        f, ink = cols[i % 6]; dia = [150, 190, 120][i % 3]
        place(c, round_sticker(dia, f, ink, 'OK' if i % 2 else 'HI', i, kraft=f == '#b8916a'), (110 + (i % 4) * 260 + (i // 4) * 30, 100 + (i // 4) * 250), (i * 23) % 40 - 20, 8, 3)
    return c


def scene_envelope_seals():
    c = background('#ebe5dc', '#d9d0c2', 51)
    place(c, envelope(760, 520, '#f2ebde', 12), (220, 210), -4)
    place(c, round_sticker(200, '#efe4cf', '#7a5a2a', 'A&R', 7, kraft=True, flake=True), (510, 360), 0, 6, 3)
    return c


def scene_candle_wine():
    c = background('#e5ded2', '#cfc5b4', 52, linen=True)
    place(c, bottle(700, '#3c4a3a', rect_label(200, 250, '#efe7d6', '#3e2f22', 'VIÑA', 'Tempranillo 2024', 6, 18, True)), (260, 90), 0, 18, 6, 80)
    cj = jar(340, 340, '#e9e2d6', '#a58a5c', rect_label(250, 200, '#f1ead9', '#3e3a33', 'Fig & Cedar', 'soy wax candle', 7, 18, True))
    place(c, cj, (640, 420), 0, 18, 6, 70)
    return c

# ------------------------------------------------------------------ categories & placeholders


def compose(name, scenes):
    c = background('#e9e4db', '#d6cec1', 60)
    save(c, name)


SCENES = {
    'bc-laminated': scene_bc_laminated, 'bc-fine': scene_bc_fine, 'bc-cotton': scene_bc_cotton, 'bc-pvc': scene_bc_pvc, 'bc-metal': scene_bc_metal,
    'card-laminated': scene_card_laminated, 'card-fine': scene_card_fine, 'postcards': scene_postcards, 'invitations': scene_invitations, 'thank-you-cards': scene_thankyou,
    'flyers': scene_flyers, 'brochures': scene_brochures, 'tri-fold-brochures': scene_trifold, 'bi-fold-brochures': scene_bifold, 'menu-printing': scene_menu,
    'wedding-programs': scene_wedding_program, 'rack-cards': scene_rack, 'real-estate-flyers': scene_real_estate, 'fine-paper-flyers': scene_fine_flyers,
    'paper-stickers': scene_paper_stickers, 'fine-paper-stickers': scene_fine_stickers, 'clear-waterproof-stickers': scene_clear_waterproof, 'sticker-sheets': scene_sticker_sheets,
    'return-address-labels': scene_return_labels, 'logo-stickers': scene_logo_stickers, 'thank-you-stickers': scene_thankyou_stickers, 'circle-stickers': scene_circle_stickers,
    'clear-labels': scene_clear_labels, 'envelope-seals': scene_envelope_seals, 'candle-wine-labels': scene_candle_wine, 'waterproof-labels': scene_waterproof_labels,
}
CATEGORY = {'cat-business-cards': 'bc-cotton', 'cat-cards': 'invitations', 'cat-stickers': 'logo-stickers', 'cat-flyers': 'brochures'}


def placeholder(name, label):
    c = background('#ece6dc', '#ddd5c7', hash(name) % 97)
    d = ImageDraw.Draw(c)
    text(d, (W / 2, H / 2 - 10), label, font('serif', 46), hexc('#4a4640'), 'mm')
    text(d, (W / 2, H / 2 + 46), 'Lacquera', font('sans', 18), hexc('#8a857c'), 'mm')
    return c


def main(only=None):
    for name, fn in SCENES.items():
        if only and name not in only:
            continue
        save(fn(), name)
    for cat, src in CATEGORY.items():
        save(SCENES[src](), cat)
    save(placeholder('placeholder', 'Your print'), 'placeholder')
    print('images written to', OUT.relative_to(ROOT), len(list(OUT.glob('*.jpg'))))


if __name__ == '__main__':
    import sys
    main(set(sys.argv[1:]) or None)
