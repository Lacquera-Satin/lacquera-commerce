#!/usr/bin/env python3
"""Audit every supplied file and import only reviewed artwork (requires Pillow).

Run: python scripts/audit-sticker-source.py /path/to/originals
Originals are read-only; existing WebP derivatives are reused.
"""
import hashlib
import json
import sys
from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
SOURCE = Path(sys.argv[1])
OUT = ROOT / 'public/sticker-artwork'
GROUPS = {
    'product': '01_Product_Labels', 'waterproof': '02_Waterproof_Labels',
    'jar': '03_Jar_Labels', 'bottle': '04_Bottle_Labels', 'soap': '05_Soap_Labels',
    'cosmetic': '06_Cosmetic_Labels', 'coffee': '07_Coffee_Bag_Labels',
    'candle': 'Candle', 'chocolate': 'Chocolate', 'envelope': 'Envelope',
    'skincare': 'Skincare', 'wedding': 'Wedding', 'wine': 'Wine',
}
GROUP_MATERIALS = {
    'product': ['m0', 'm1', 'm2', 'm3', 'm4', 'm1'],
    'waterproof': ['m17'] * 6,
    'jar': ['m17', 'm18'] * 3, 'bottle': ['m17', 'm18'] * 3,
    'soap': ['m17', 'm18'] * 3, 'cosmetic': ['m17', 'm18'] * 3,
    'coffee': ['m0', 'm1', 'm2', 'm3', 'm4', 'm5'],
    'candle': ['m1', 'm4', 'm7', 'm10', 'm18', 'm19'],
    'chocolate': ['m4', 'm3', 'm1', 'm1', None, 'm7'],
    'envelope': ['m2', 'm4', 'm3', 'm13', 'm11', 'm18'],
    'skincare': ['m17', 'm18', 'm19', 'm1', 'm13', 'm10'],
    'wedding': ['m7', 'm10', 'm12', 'm13', 'm11', None],
    'wine': ['m12', 'm7', 'm10', None, 'm1', 'm11'],
}
MATERIALS = [
    '128g铜板不干胶.png', '157克铜版纸不干胶.png', '艾利不干胶.png',
    '浅色牛皮纸不干胶.png', '深色牛皮纸不干胶.png', '书写纸不干胶.png',
    '米白草香纸不干胶.png', None, '深黄草香纸不干胶.png', '树纹纸不干胶.png',
    '布纹纸超白不干胶.png', '珠光超白不干胶.png', '刚古水纹超白不干胶.png',
    '美纹纸不干胶.png', '大红洒金不干胶.png', '美纹洒金不干胶.png',
    '流金珠光不干胶.png', '厚底PP合成纸.png.png', '5丝透明.png', '5丝哑银.png',
]
EXTRAS = {
    'sheet': ('banna图.png', 'sheet', 'Sticker sheet example'),
    'square': ('直角.png', 'shape', 'Square-corner outline'),
    'rounded': ('圆角.png', 'shape', 'Rounded-corner outline'),
    'circle': ('圆形.png', 'shape', 'Circle outline'),
    'custom': ('任意形状.png', 'shape', 'Custom outline'),
    'logo': ('不干胶分类图/logo贴纸.png', 'logo', 'Logo label sheet'),
    'packaging': ('不干胶分类图/包装贴纸.png', 'packaging', 'Box label'),
    'gift': ('不干胶分类图/伴手礼贴纸.png', 'gift', 'Gift box'),
    'gift2': ('不干胶分类图/伴手礼贴纸2.png', 'gift', 'Wrapped gift'),
    'seal': ('不干胶分类图/信封logo贴纸.png', 'envelope', 'Logo envelope seal'),
    'weddingSeal': ('不干胶分类图/结婚请柬贴纸.png', 'wedding', 'Invitation seal'),
    'address': ('不干胶分类图/信封回邮贴纸.png', 'address', 'Terracotta envelope'),
    'address2': ('不干胶分类图/信封回邮贴纸1.png', 'address', 'Cream envelope'),
    'address3': ('不干胶分类图/信封回邮贴纸2.png', 'address', 'Blue envelope'),
    'address4': ('不干胶分类图/回邮贴纸4.png', 'address', 'Address label'),
    'address5': ('不干胶分类图/信封回邮贴纸5.png', 'address', 'Green envelope'),
    'clearBottle': ('不干胶分类图/精油透明贴纸.png', 'bottle', 'Clear botanical label'),
    'clearEnvelope': ('不干胶分类图/信封透明贴纸.png', 'envelope', 'Clear envelope label'),
    'candleSet': ('不干胶分类图/蜡烛精油包装组合贴纸.jpg', 'candle', 'Candle and oil packaging'),
    'banner-body': ('banna1.png', 'cosmetic', 'Body care packaging'),
    'banner-boxes': ('banna2.png', 'packaging', 'Packaging collection'),
    'banner-sheets': ('banna3.png', 'sheet', 'Printed label sheets'),
    'banner-bottle': ('banna4.png', 'bottle', 'Bottle label example'),
    'scene-box': ('不干胶场景图.png', 'packaging', 'Packaging seal example'),
    'scene-bottles': ('不干胶场景图1.png', 'bottle', 'Bottle collection'),
    'scene-packaging': ('不干胶场景图2.png', 'packaging', 'Packaging collection'),
    'kraft-gold': ('牛皮洒金不干胶.png', 'unpriced', 'Kraft with gold flakes - ask the studio'),
}
MORE = {
    'product': ['修正纸盒上的矩形标签.png', '包装盒贴纸.jpg', '包装盒贴纸317.png', '金黄色定制包装标签特写.png'],
    'packaging': ['包装贴纸5.png', '手工包装贴纸.png', '花茶包装贴纸.png', '鼠尾草绿纸巾封口贴.png'],
    'coffee': ['咖啡豆中度烘焙暖调静物-16.png', '咖啡豆中度烘焙暖调静物-25.png', '精品咖啡包装与拿铁静物ավետ-27.png',
               '精品咖啡包装标签陈列-28.png', '精品咖啡袋标签展示-15.png', '精品咖啡豆包装静物-17.png', '绿色封口的有机咖啡袋.png'],
    'soap': ['天然温柔手工皂静物-11.png', '手工香皂标签的温馨水疗静物-18.png', '橄榄油植物精华洗手液-8.png',
             '芦荟精油手工皂礼盒-10.png', '芦荟透明洗手液瓶静物照-7.png', '薰衣草手工皂标签静物展示-9.png'],
    'cosmetic': ['奢华护肤标签产品陈列-12.png', '奢华美妆护肤静物陈列-23.png', '植物护肤瓶标签静物集萃-6.png', '花卉奢华护手霜静物-11.png'],
    'skincare': ['奢华玫瑰保湿面霜静物-13.png', '薰衣草滋养护肤霜静物-14.png'],
    'jar': ['手工草莓果酱瓶标签特写-5.png', '温暖厨房中的精致罐装标签展示-8.png', '草莓果酱罐与新鲜草莓-2.png', '高端手工果酱与蜂蜜罐标签陈列-1.png'],
    'candle': ['温暖植物香薰蜡烛静物-4.png', '琥珀玻璃香薰蜡烛静物-3.png', '蜡烛1.jpg', '蜡烛贴纸.jpg', '蜡烛贴纸3.png'],
    'bottle': ['温暖阳光下的高端瓶标陈列-12.png', '高端瓶身标签静物陈列-13.png', '精油贴纸.jpg', '香氛瓶贴纸.png', '香薰瓶贴纸.jpg'],
}
EXCLUDED = {
    '5cccba1e-0a35-4499-a7b8-93d231c75c17.png': 'Foreign studio promotional graphic; not product artwork.',
    **{f'{s}.png': 'CARD-labelled diagram, not a sticker specification; existing sticker size rules retained.'
       for s in ['1 x 2 in', '1 x 2.8 in', '1.5 x 5.5 in', '2 x 3 in', '3 x 4 in', '4 x 6 in']},
}
mapping = {}
for group, folder in GROUPS.items():
    files = sorted((SOURCE / '不干胶分类图' / folder).glob('*.jpg'))
    if len(files) != 6:
        raise ValueError(f'Expected six scene files: {folder}')
    for i, file in enumerate(files):
        relative = file.relative_to(SOURCE).as_posix()
        if (group, i + 1) in [('envelope', 4), ('envelope', 6), ('wedding', 1), ('wedding', 6)]:
            EXCLUDED[relative] = 'Visible InkPavo competitor branding; excluded intact, no logo removal.'
        else:
            mapping[relative] = (f'{group}-{i + 1}', group, f'{group.title()} label scene {i + 1}', GROUP_MATERIALS[group][i])
for i, file in enumerate(MATERIALS):
    if file:
        mapping[file] = (f'material-{i}', 'material', f'Printed material sample m{i}', f'm{i}')
for name, (file, group, label) in EXTRAS.items():
    mapping[file] = (name, group, label, None)
for group, files in MORE.items():
    for i, file in enumerate(files):
        mapping['不干胶分类图/' + file] = (f'{group}-extra-{i + 1}', group, f'{group.title()} application {i + 1}', None)

OUT.mkdir(exist_ok=True)
audit, assets, seen = [], {}, {}
for file in sorted(p for p in SOURCE.rglob('*') if p.is_file()):
    relative = file.relative_to(SOURCE).as_posix()
    entry = {'source': relative, 'sha256': hashlib.sha256(file.read_bytes()).hexdigest()}
    if file.name in ('.DS_Store', '.WeDrive'):
        entry.update(status='excluded', reason='Filesystem metadata, not artwork.')
    elif file.suffix.lower() in ('.xlsx', '.docx'):
        entry.update(status='reference', reason='Reference document; no pricing changes in this feature.')
    elif file.suffix.lower() not in ('.png', '.jpg', '.jpeg'):
        raise ValueError(f'Unreviewed source file: {relative}')
    elif relative in EXCLUDED:
        entry.update(status='excluded', reason=EXCLUDED[relative])
    else:
        if relative not in mapping:
            raise ValueError(f'Unreviewed source file: {relative}')
        name, group, label, material = mapping[relative]
        with Image.open(file) as original:
            image = ImageOps.exif_transpose(original).convert('RGB')
            digest = hashlib.sha256(str(image.size).encode() + image.tobytes()).hexdigest()
            width, height = image.size
            entry.update(width=width, height=height)
            if digest in seen:
                asset = seen[digest]
                entry.update(status='duplicate', asset=asset, reason='Pixel-identical source; shared derivative.')
            else:
                asset = name
                target = OUT / (asset + '.webp')
                if not target.exists():
                    image.thumbnail((1200, 1200))
                    image.save(target, 'WEBP', quality=80)
                seen[digest] = asset
                entry.update(status='used', asset=asset, reason='Printed sample (small original)' if min(width, height) < 400 else 'Reviewed product illustration.')
            assets.setdefault(asset, {'group': group, 'label': label, 'material': material, 'width': width, 'height': height})
    audit.append(entry)
(ROOT / 'content/sticker-source-audit.json').write_text(json.dumps(audit, ensure_ascii=False, indent=2) + '\n')
(ROOT / 'public/shop/sticker-artwork.json').write_text(json.dumps(assets, ensure_ascii=False, indent=2) + '\n')
print({status: sum(x['status'] == status for x in audit) for status in ['used', 'duplicate', 'excluded', 'reference']})
