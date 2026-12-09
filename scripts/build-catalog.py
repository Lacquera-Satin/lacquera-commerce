#!/usr/bin/env python3
"""Build server/private-pricing/catalog.json from the four Excel price books.

Run from the project root:  python3 scripts/build-catalog.py
Source files live in data/price-books/ (business-cards.xlsx, cards.xlsx,
flyers.xlsx, stickers.xlsx). Change a price in Excel, run this script, run
scripts/build-shop.py, then rebuild public option metadata with
node scripts/build-public-options.mjs. Source tables must remain server-side.
"""
import json, re, sys, datetime, html
from pathlib import Path
from openpyxl import load_workbook

ROOT = Path(__file__).resolve().parent.parent
BOOKS = ROOT / 'data' / 'price-books'
OUT = ROOT / 'server' / 'private-pricing' / 'catalog.json'

RETIRED_DESCRIPTION_PHRASES = (
    'A pearlescent paper with a soft shimmer',
    'A smooth, bright white uncoated paper with a fine feel. Not laminated or varnished.',
    'Several stickers on one small sheet, kiss-cut so each one peels off.',
    'Everyday sticker paper for packaging, seals, price tags and labels you can write on.',
    'Small rectangle labels with your name and return address, perfect for holiday cards and shop mailers.',
    'The classic three-panel brochure: an 8.5 × 11 in sheet letter-folded to about 3.7 × 8.5 in.',
    'Flat flyers printed full colour on both sides at the price of one.',
    'Folded menus for restaurants, cafés and takeout.',
    'Brochures folded once down the middle to make four panels.',
    'Round thank-you stickers to seal tissue paper, boxes and mailers.',
)


def public_description(value):
    normalized = html.unescape(value).translate(str.maketrans({
        0x2018: 0x27, 0x2019: 0x27, 0x201c: 0x22, 0x201d: 0x22,
    }))
    return '' if any(phrase in normalized for phrase in RETIRED_DESCRIPTION_PHRASES) else value


def rows(book, sheet):
    wb = load_workbook(BOOKS / book, data_only=True, read_only=True)
    out = []
    for r in wb[sheet].iter_rows(values_only=True):
        out.append(['' if c is None else (c.strip() if isinstance(c, str) else c) for c in r])
    return out


def num(v):
    if isinstance(v, (int, float)):
        return float(v)
    if isinstance(v, str):
        m = re.search(r'-?\d+(?:\.\d+)?', v.replace(',', ''))
        if m and not re.search(r'[a-zA-Z\u4e00-\u9fff]', v.replace('TBC', '')):
            return float(m.group())
    return None


def find(rs, pred, start=0):
    for i in range(start, len(rs)):
        if pred(rs[i]):
            return i
    raise KeyError('row not found')


def c0(prefix):
    return lambda r: isinstance(r[0], str) and r[0].startswith(prefix)


def mark(v):
    v = str(v or '').strip()
    if not v or v in ('—', '-', '✗', '✖'):
        return None
    return 'default' if '★' in v else 'allow'

# ---------------------------------------------------------------- business cards
BC_SHEETS = {
    'laminated': ('Laminated Paper 铜版纸', {'13pt': 'c300', '15pt': 'c320', '32pt': 'c640'}),
    'fine': ('Fine Paper 艺术纸', {'13pt': 'a300', '16pt': 'a350', '32pt': 'a700'}),
    'cotton': ('Letterpress 棉纸', {'300g': 'w300', '24pt': 'm360', '26pt': 'w450', '33pt': 'm530', '39pt': 's700'}),
    'pvc': ('Plastic PVC', {'15 mil': 'pvc038', '30 mil': 'pvc076', '33 mil': 'pvc084'}),
    'metal': ('Metal 金属', {'12pt': 'm03', '20pt': 'm05', '18pt': 'm05', '32pt': 'm08', '40pt': 'm10'}),
}
FINISH_ZH = [
    ('UV（平面）', 'flatUV'), ('立体 UV', 'raisedUV'), ('热烫', 'hotFoil'), ('冷烫', 'coldFoil'),
    ('圆角', 'rounded'), ('滚边', 'paintedEdges'), ('专色印刷', 'spot'), ('满版', 'flood'),
    ('压凹', 'deboss'), ('凹凸', 'emboss'), ('滴塑', 'doming'), ('异形模切', 'dieCut'),
    ('激光镂空', 'laserCut'), ('对裱', 'duplex'), ('激光码', 'laserNumber'), ('印码', 'printNumber'),
    ('丝印码', 'screenNumber'), ('激光雕刻', 'engrave'), ('彩印', 'colorPrint'), ('印色', 'colorFill'),
    ('NFC 芯片', 'nfc'), ('上油', 'clearCoat'), ('蚀刻', 'etch'), ('腐蚀', 'etch'), ('异形', 'shape'),
    ('背面印刷', 'backPrint'),
]
FINISH_EN = {
    'hotFoil': ('Hot foil', 'Metallic foil pressed in with heat. Choose one or more of 12 foil colours.'),
    'coldFoil': ('Cold foil', 'Foil applied during printing, so it can be printed over in colour.'),
    'raisedUV': ('Raised spot UV', 'A clear, glossy layer you can feel, on just the parts you choose.'),
    'flatUV': ('Flat spot UV', 'A flat, clear gloss on just the parts you choose.'),
    'rounded': ('Rounded corners', 'Rounded instead of square corners.'),
    'paintedEdges': ('Painted edges', 'Colour on the four edges of the card.'),
    'spot': ('Letterpress ink colour', 'One hand-mixed Pantone ink, pressed into the cotton.'),
    'flood': ('Full-bleed flood', 'Ink across the whole side.'),
    'deboss': ('Blind deboss', 'Your design pressed into the paper, with or without ink.'),
    'emboss': ('Emboss', 'Your design raised up from the paper.'),
    'doming': ('Doming (resin)', 'A raised, clear resin dome over a small area.'),
    'dieCut': ('Die-cut shape', 'Cut to a custom outline instead of a rectangle.'),
    'laserCut': ('Laser cut-out', 'Fine cut-out details through the card.'),
    'duplex': ('Duplex (two layers)', 'Two sheets bonded together for extra thickness, or a colour between them.'),
    'laserNumber': ('Laser numbering', 'A unique laser-marked number on every card.'),
    'printNumber': ('Printed numbering', 'A unique printed number on every card, such as a member ID.'),
    'screenNumber': ('Screen-printed numbering', 'A unique screen-printed number on every card.'),
    'engrave': ('Laser engraving', 'Your design engraved into the metal.'),
    'colorPrint': ('Full-colour print', 'Full colour printed on the metal surface.'),
    'colorFill': ('Colour fill', 'A solid ink colour on the metal surface.'),
    'nfc': ('NFC chip', 'A tap-to-share NFC chip inside the card.'),
    'clearCoat': ('Protective clear coat', 'A clear coat that protects the printed metal surface.'),
    'etch': ('Etching', 'Design etched into the metal for a fine, recessed texture.'),
    'shape': ('Custom shape', 'Cut to a custom outline.'),
    'backPrint': ('Print on the back', 'Print the second side.'),
}
PER_SIDE = {'hotFoil', 'coldFoil', 'raisedUV', 'deboss', 'doming', 'flood', 'colorPrint', 'colorFill',
            'laserNumber', 'printNumber', 'screenNumber', 'clearCoat', 'etch', 'emboss'}


def finish_id(zh):
    for k, v in FINISH_ZH:
        if zh.startswith(k):
            return v
    return None


def parse_bc_sheet(key):
    sheet, varmap = BC_SHEETS[key]
    rs = rows('business-cards.xlsx', sheet)
    # section 1: variant facts
    i = find(rs, c0('1. 基本信息'))
    labels = [str(x) for x in rs[i + 1][1:] if str(x)]
    facts = {}
    j = i + 2
    while j < len(rs) and not str(rs[j][0]).startswith('2.'):
        k = str(rs[j][0])
        if k:
            facts[k] = [rs[j][n + 1] for n in range(len(labels))]
        j += 1
    variants = []
    for n, lab in enumerate(labels):
        short = None
        for s in varmap:
            if lab.startswith(s) or s in lab.split(' ')[0:2] or lab.split(' ')[0] == s.split(' ')[0]:
                short = s
                break
        vid = (facts.get('编号') or [None] * 9)[n] or varmap.get(short)
        qtys = [int(q) for q in re.findall(r'\d+', str((facts.get('网站的数量档') or [''] * 9)[n]))]
        variants.append({
            'id': vid, 'label': lab, 'thickness': str((facts.get('厚度') or [''] * 9)[n]),
            'method': str((facts.get('印刷方式') or [''] * 9)[n]),
            'surface': str((facts.get('覆膜 / 纸 / 表面') or [''] * 9)[n]),
            'sizes': str((facts.get('尺寸') or [''] * 9)[n]),
            'minimum': int(num((facts.get('起订量') or [0] * 9)[n]) or 0),
            'quantities': qtys,
            'leadTime': str((facts.get('工期（工作日）') or [''] * 9)[n]).replace('个工作日', ''),
            'note': str((facts.get('页面上的说明') or [''] * 9)[n] or ''),
            'tag': str((facts.get('标签') or [''] * 9)[n] or ''),
        })
    # section 2: base totals
    i = find(rs, c0('2. 卡价'))
    head = rs[i + 1]
    cols = []
    for n in range(1, len(head)):
        lab = str(head[n])
        if lab and '·' in lab:
            vs, size = [s.strip() for s in lab.split('·', 1)]
            cols.append((n + 1, vs, size))  # total column is the one after unit price
    base = {}
    j = i + 3
    while j < len(rs) and isinstance(num(rs[j][0]), float):
        q = int(num(rs[j][0]))
        for col, vs, size in cols:
            v = num(rs[j][col]) if col < len(rs[j]) else None
            vid = next((x['id'] for x in variants if x['label'].startswith(vs) or vs == x['label'].split(' ')[0] or x['label'].split(' ')[0] == vs.split(' ')[0]), varmap.get(vs))
            sz = 'std' if '标准' in size else 'sq' if '方形' in size else 'any'
            if v is not None:
                base.setdefault(vid, {}).setdefault(sz, {})[str(q)] = round(v, 2)
        j += 1
    # section 3: availability
    i = find(rs, c0('3. 能做的工艺'))
    head = rs[i + 1]
    vcols = [(n, str(head[n])) for n in range(4, len(head)) if str(head[n]) and not str(head[n]).startswith('备注')]
    avail = {}
    j = i + 2
    while j < len(rs) and rs[j][0] and not str(rs[j][0]).startswith('4.'):
        fid = finish_id(str(rs[j][0]))
        if fid:
            for n, lab in vcols:
                vid = next((x['id'] for x in variants if x['label'].split(' ')[0] == lab.split(' ')[0] or x['label'].startswith(lab)), varmap.get(lab))
                cell = str(rs[j][n] or '')
                state = 'yes' if cell.startswith('✓') else 'tbc' if '待确认' in cell else 'no'
                one = '单面' in cell
                avail.setdefault(fid, {})[vid] = {'state': state, 'oneSide': one}
            note = str(rs[j][len(head) - 1] or '') if len(rs[j]) >= len(head) else ''
            avail[fid]['_note'] = note
            avail[fid]['_bothSides'] = str(rs[j][3] or '')
        j += 1
    # section 4: finish totals (合价 table)
    i = find(rs, lambda r: len(r) > 3 and str(r[3]).startswith('合价'))
    qcols = [(n, int(num(rs[i][n]))) for n in range(4, len(rs[i])) if num(rs[i][n])]
    prices = []
    j = i + 1
    while j < len(rs) and rs[j][0] and not str(rs[j][0]).startswith('能做但没价'):
        zh = str(rs[j][0])
        fid = finish_id(zh)
        size = 'std' if '标准' in zh else 'sq' if '方形' in zh else 'any'
        applies = [s.strip() for s in str(rs[j][1]).split('/')]
        vids = []
        for a in applies:
            vid = next((x['id'] for x in variants if x['label'].split(' ')[0] == a.split(' ')[0] or x['label'].startswith(a)), varmap.get(a))
            if vid:
                vids.append(vid)
        table = {str(q): round(num(rs[j][n]), 2) for n, q in qcols if n < len(rs[j]) and num(rs[j][n]) is not None}
        if fid and table:
            prices.append({'finish': fid, 'variants': vids, 'size': size, 'unit': str(rs[j][2]), 'totals': table})
        j += 1
    # fill finishes that only appear in the unit-price table (e.g. painted edges): total = unit x qty
    try:
        u = find(rs, lambda r: len(r) > 3 and str(r[3]).startswith('单价（每张）'))
        uq = [(n, int(num(rs[u][n]))) for n in range(4, len(rs[u])) if num(rs[u][n])]
        j = u + 1
        while j < len(rs) and rs[j][0] and not str(rs[j][3]).startswith('合价'):
            zh = str(rs[j][0]); fid = finish_id(zh)
            size = 'std' if '标准' in zh else 'sq' if '方形' in zh else 'any'
            vids = []
            for a in [x.strip() for x in str(rs[j][1]).split('/')]:
                vid = next((x['id'] for x in variants if x['label'].split(' ')[0] == a.split(' ')[0] or x['label'].startswith(a)), varmap.get(a))
                if vid: vids.append(vid)
            known = any(p['finish'] == fid and p['size'] == size and set(vids) <= set(p['variants']) for p in prices)
            table = {str(q): round(num(rs[j][n]) * q, 2) for n, q in uq if n < len(rs[j]) and num(rs[j][n]) is not None}
            if fid and table and not known:
                prices.append({'finish': fid, 'variants': vids, 'size': size, 'unit': str(rs[j][2]), 'totals': table, 'derived': True})
            j += 1
    except KeyError:
        pass
    if key == 'metal':
        for v in variants:
            v['quantities'] = sorted(int(q) for q in base.get(v['id'], {}).get('any', {}))
            v['minimum'] = v['quantities'][0]
    return {'variants': variants, 'base': base, 'availability': avail, 'finishPrices': prices}


def build_business_cards():
    out = {key: parse_bc_sheet(key) for key in BC_SHEETS}
    # foil colours
    rs = rows('business-cards.xlsx', '工艺')
    i = find(rs, c0('热烫颜色'))
    colours = []
    for r in rs[i + 2:]:
        if not r[0] or not r[1] or str(r[0]).startswith('PVC'):
            break
        colours.append(str(r[1]))
    out['foilColours'] = colours
    return out

# ---------------------------------------------------------------- cards & postcards


def build_cards():
    rs = rows('cards.xlsx', '母规则 · 厚度与选项')
    i = find(rs, lambda r: r[0] == '编号')
    variants = []
    for r in rs[i + 1:]:
        if not r[0] or str(r[0]).startswith('2.'):
            break
        variants.append({'id': r[0], 'label': str(r[1]).split('\n')[-1].strip(),
                         'labelZh': str(r[1]), 'thickness': r[2], 'method': r[3], 'minimum': int(num(r[4])),
                         'quantities': [int(q) for q in re.findall(r'\d+', str(r[6]))],
                         'leadTime': str(r[7]), 'note': str(r[10] or '')})
    i = find(rs, c0('3. 尺寸'))
    sizes = []
    for r in rs[i + 2:]:
        if not r[0] or str(r[0]).startswith('4.'):
            break
        sizes.append({'id': r[0], 'label': str(r[2]), 'w': num(r[3]), 'h': num(r[4]), 'area': num(r[5])})
    # base totals
    rs = rows('cards.xlsx', '母规则 · 价格')
    i = find(rs, c0('1. 卡价'))
    qs = [int(re.search(r'\d+', str(x)).group()) for x in rs[i + 1][3:] if re.search(r'\d+', str(x))]
    name2id = {'铜版纸 13pt': 'cl300', '铜版纸 15pt': 'cl320', '铜版纸 32pt': 'cl640',
               '艺术纸 13pt': 'cf300', '艺术纸 16pt': 'cf350', '艺术纸 32pt': 'cf700'}
    size_by_label = {s['label'].split(' ')[0] + ' ' + s['label'].split(' ')[1] if False else s['label']: s['id'] for s in sizes}
    base, cur = {}, None
    for r in rs[i + 2:]:
        if str(r[0]).startswith('2.'):
            break
        if r[0]:
            cur = name2id.get(str(r[0]))
        if not cur or not r[1]:
            continue
        lab = str(r[1])
        sid = next((s['id'] for s in sizes if abs((s['area'] or 0) - (num(r[2]) or -1)) < 1e-7), None)
        for n, q in enumerate(qs):
            v = num(r[3 + n])
            if v is not None and sid:
                base.setdefault(cur, {}).setdefault(sid, {})[str(q)] = v
    # finish formula (section 3 of the price sheet)
    k = find(rs, c0('3. 工厂工艺价表'))
    kc = find(rs, c0('数量系数'), k)
    groups = ['foil', 'uvRound', 'dieCut']
    coef = {g: {} for g in groups}
    for r in rs[kc + 1:]:
        if not isinstance(num(r[0]), float):
            break
        for n, g in enumerate(groups):
            coef[g][str(int(num(r[0])))] = num(r[1 + n])
    kt = find(rs, c0('每平米单价'), kc)
    tiers = []
    for r in rs[kt + 1:]:
        m = re.search(r'≤\s*([\d.]+)', str(r[0]))
        if not m:
            break
        tiers.append({'max': float(m.group(1)), 'rate': {g: num(r[1 + n]) for n, g in enumerate(groups)}})
    # papers
    rs = rows('cards.xlsx', '母规则 · 纸张')
    i = find(rs, lambda r: r[0] == '纸')
    papers = []
    for r in rs[i + 1:]:
        if not r[0] or str(r[0]).startswith('工厂'):
            break
        name = str(r[0]).replace('★ 爆款', '').strip()
        papers.append({'id': 'p%d' % len(papers), 'zh': str(r[1]), 'name': name, 'bestseller': '★' in str(r[0]), 'thickness': [t.strip() for t in str(r[2]).split('/')],
                       'texture': str(r[5]), 'note': str(r[8] or '')})
    # availability matrix
    rs = rows('cards.xlsx', '母规则 · 工艺')
    i = find(rs, lambda r: r[0] == '工艺' and r[1] == '双面')
    order = ['cl300', 'cl320', 'cl640', 'cf300', 'cf350', 'cf700']
    avail = {}
    for r in rs[i + 1:]:
        if not r[0]:
            break
        fid = finish_id(str(r[0]))
        avail[fid] = {vid: {'state': 'yes' if str(r[3 + n]).startswith('✓') else 'no', 'oneSide': '单面' in str(r[3 + n])}
                      for n, vid in enumerate(order)}
        avail[fid]['_note'] = str(r[9] or '')
        avail[fid]['_bothSides'] = str(r[1] or '')
    lams = {'none': ['cf300', 'cf350', 'cf700'], 'gloss': ['cl300', 'cl320', 'cl640'], 'matte': ['cl300', 'cl320', 'cl640'],
            'sparkle': ['cl320', 'cl640'], 'softTouch': ['cl320', 'cl640']}
    presets = parse_presets('cards.xlsx', 'Cards & Postcards')
    return {'variants': variants, 'sizes': sizes, 'base': base, 'finishFormula': {'coef': coef, 'tiers': tiers},
            'papers': papers, 'availability': avail, 'laminationVariants': lams, 'presets': presets}

# ---------------------------------------------------------------- shared preset matrix parser


def parse_presets(book, master_label):
    rs = rows(book, '产品与预设')
    h = find(rs, lambda r: r[1] == '母规则')
    names = [str(x) for x in rs[h][2:] if str(x)]
    meta = {}
    for r in rs[h + 1:h + 12]:
        k = str(r[0])
        if k in ('中文', '类型', '父级', '网址', '简介（网站上）', '默认的价', '默认'):
            meta[k] = [r[2 + n] for n in range(len(names))]
    groups, cur = {}, None
    for r in rs[h + 8:]:
        lab = str(r[0])
        if not lab:
            continue
        if lab.startswith(('为什么', '优先级', '默认', '状态', '简介', '网址')):
            continue
        rest = [str(x) for x in r[1:2 + len(names)]]
        if all(not x for x in rest):
            m = re.search(r'（(\w+)', lab)
            cur = m.group(1) if m else lab
            groups[cur] = []
            continue
        if cur is None:
            continue
        groups[cur].append({'label': lab, 'master': rest[0], 'cols': {names[n]: mark(rest[1 + n]) for n in range(len(names))}})
    out = []
    for n, name in enumerate(names):
        out.append({'name': name,
                    'zh': (meta.get('中文') or [''] * 20)[n],
                    'type': 'product' if '产品' in str((meta.get('类型') or [''] * 20)[n]) else 'preset',
                    'parent': (meta.get('父级') or [''] * 20)[n],
                    'url': (meta.get('网址') or [''] * 20)[n],
                    'blurb': (meta.get('简介（网站上）') or [''] * 20)[n],
                    'groups': {g: {'allow': [it['label'] for it in items if it['cols'].get(name)],
                                   'default': [it['label'] for it in items if it['cols'].get(name) == 'default']}
                               for g, items in groups.items()}})
    return out

# ---------------------------------------------------------------- flyers & brochures


def build_flyers():
    rs = rows('flyers.xlsx', '母规则 · 价格')
    i = find(rs, c0('1. 每平米单价'))
    tiers = [float(re.search(r'≤\s*([\d.]+)', str(x)).group(1)) for x in rs[i + 1][2:] if '≤' in str(x)]
    rates, papers = {}, []
    for r in rs[i + 2:i + 9]:
        nm = str(r[0])
        m = re.match(r'(.+?)（(.+)）', nm)
        vals = [num(x) for x in r[2:2 + len(tiers)]]
        if nm.startswith('折页费'):
            rates['fold'] = vals
        elif m:
            pid = re.sub(r'[^a-z0-9]+', '-', m.group(2).lower()).strip('-')
            rates[pid] = vals
            papers.append({'id': pid, 'zh': m.group(1), 'name': m.group(2)})
    i = find(rs, c0('2. 数量系数'))
    qs = [int(num(x)) for x in rs[i + 1][1:] if num(x)]
    paper_coef = {str(q): num(rs[i + 2][1 + n]) for n, q in enumerate(qs)}
    fold_coef = {str(q): num(rs[i + 3][1 + n]) for n, q in enumerate(qs)}
    # paper details
    rs = rows('flyers.xlsx', '母规则 · 纸张')
    i = find(rs, lambda r: r[0] == '#')
    for r in rs[i + 1:i + 7]:
        full = str(r[2]); en = full.split('\n')[0]
        name = re.match(r'([A-Za-z ]+\d+gsm)', en)
        p = next((p for p in papers if p['zh'] == r[1]), None)
        if p:
            p.update({'gsm': int(num(r[3])), 'us': str(r[4]), 'coated': r[6] == '是',
                      'description': public_description(' '.join(full.split('\n')[1:]).strip()),
                      'folds': str(r[8]), 'note': str(r[12] or '')})
    rs = rows('flyers.xlsx', '母规则 · 尺寸')
    i = find(rs, lambda r: r[0] == '编号')
    sizes = []
    for r in rs[i + 1:]:
        if not r[0] or str(r[0]).startswith('2.'):
            break
        sizes.append({'id': r[0], 'label': str(r[3]) + (f' ({r[2]})' if r[2] else ''), 'w': num(r[4]), 'h': num(r[5]),
                      'area': num(r[6]), 'sold': '不开放' not in str(r[8])})
    presets = parse_presets('flyers.xlsx', 'Flyers & Brochures')
    return {'tiers': tiers, 'rates': rates, 'paperCoef': paper_coef, 'foldCoef': fold_coef, 'papers': papers,
            'sizes': sizes, 'presets': presets, 'custom': {'min': 100, 'max': 600, 'maxArea': 0.144}}

# ---------------------------------------------------------------- stickers & labels


def build_stickers():
    rs = rows('stickers.xlsx', '母规则 · 价格')
    i = find(rs, c0('1. 公式的输入'))
    bands = {}
    for r in rs[i + 2:i + 6]:
        m = re.match(r'(.+?)（(\w+)）', str(r[0]))
        bands[m.group(2)] = {'name': m.group(1), 'rate': num(r[2]), 'materials': [s for s in str(r[3]).split('、')]}
    k = find(rs, lambda r: r[0] == '数量', i)
    qs = [int(num(x)) for x in rs[k][1:] if num(x)]
    coef = {str(q): num(rs[k + 1][1 + n]) for n, q in enumerate(qs)}
    rs = rows('stickers.xlsx', '母规则 · 材料')
    i = find(rs, lambda r: r[0] == '#')
    materials = []
    for r in rs[i + 1:]:
        if not isinstance(num(r[0]), float):
            break
        en = str(r[2])
        nm = en.split('\n')[0].strip()
        band = next((b for b, d in bands.items() if r[1] in d['materials']), None)
        materials.append({'zh': r[1], 'name': nm, 'band': band, 'rate': num(r[5]),
                          'laminate': '✓' in str(r[7]) and '不开' not in str(r[7]),
                          'warning': str(r[8] or ''), 'description': public_description(' '.join(en.split('\n')[1:]).strip())})
    rs = rows('stickers.xlsx', '母规则 · 形状与尺寸')
    i = find(rs, lambda r: r[0] == '编号')
    sizes = []
    for r in rs[i + 1:]:
        if not r[0] or str(r[0]).startswith('3.'):
            break
        sizes.append({'id': r[0], 'label': str(r[1]) if 'sheet' in str(r[1]) else str(r[2]), 'w': num(r[3]), 'h': num(r[4]),
                      'area': num(r[5]), 'perSheet': int(num(r[6]) or 0), 'sheet': r[7] == '小张', 'shapes': str(r[8])})
    presets = parse_presets('stickers.xlsx', 'Stickers & Labels')
    return {'bands': bands, 'coef': coef, 'materials': materials, 'sizes': sizes, 'presets': presets,
            'custom': {'minW': 18, 'minH': 18, 'maxW': 430, 'maxH': 301}}


def mm_of(label):
    m = re.search(r'([\d.]+)\s*×\s*([\d.]+)\s*mm', label.split(' · ')[-1])
    return (float(m.group(1)), float(m.group(2))) if m else None


def en(label):
    return label.split(' · ', 1)[1].strip() if ' · ' in label else label


def qty(label):
    return int(re.search(r'\d+', label).group())


LAM = {'gloss': 'gloss', 'matte': 'matte', 'sparkle': 'sparkle', 'soft-touch': 'softTouch', 'no lamination': 'none',
       'no coating': 'none', 'matte lamination': 'matte', 'gloss lamination': 'gloss', 'gloss varnish': 'varnish',
       'soft-touch lamination': 'softTouch', 'sparkle lamination': 'sparkle'}
FIN_EN = {'hot foil': 'hotFoil', 'cold foil': 'coldFoil', 'raised uv': 'raisedUV', 'uv (flat)': 'flatUV',
          'die-cut shape': 'dieCut', 'painted edges': 'paintedEdges'}


def norm_cards(c):
    name2id = {'铜版纸 13pt': 'cl300', '铜版纸 15pt': 'cl320', '铜版纸 32pt': 'cl640', '艺术纸 13pt': 'cf300', '艺术纸 16pt': 'cf350', '艺术纸 32pt': 'cf700'}
    out = []
    for p in c['presets']:
        g = p['groups']
        def ids(group, fn):
            return [fn(x) for x in g[group]['allow']], [fn(x) for x in g[group]['default']]
        def size_id(x):
            d = mm_of(x); return next(s['id'] for s in c['sizes'] if abs(s['w'] - d[0]) < .2 and abs(s['h'] - d[1]) < .2)
        def paper_id(x):
            zh = x.split(' · ')[1].split('（')[0]; nm = x.split(' · ')[0]
            return next(pp['id'] for pp in c['papers'] if pp['zh'].startswith(zh) and pp['name'] == nm)
        o = {k: p[k] for k in ('name', 'zh', 'type', 'parent', 'url', 'blurb')}
        for key, grp, fn in [('variants', 'variants', lambda x: name2id[x.split(' · ')[0]]), ('papers', 'papers', paper_id),
                             ('laminations', 'laminations', lambda x: LAM[en(x).lower()]), ('sizes', 'sizes', size_id),
                             ('corners', 'corners', lambda x: 'rounded' if 'Rounded' in x else 'square'),
                             ('quantities', 'quantities', qty), ('finishes', 'finishes', lambda x: FIN_EN[en(x).lower()])]:
            a, d = ids(grp, fn)
            o[key] = {'allow': a, 'default': d[0] if d else None}
        out.append(o)
    c['products'] = out


FOLD = {'No fold': 'none', 'Half fold': 'half', 'Z-fold': 'z', 'Tri-fold (letter fold)': 'tri', 'Gate fold': 'gate',
        '4-panel accordion': 'acc4', '5-panel accordion': 'acc5'}


def norm_flyers(f):
    out = []
    for p in f['presets']:
        g = p['groups']; o = {k: p[k] for k in ('name', 'zh', 'type', 'parent', 'url', 'blurb')}
        def size_id(x):
            if x.startswith('自定义'): return 'custom'
            d = mm_of(x); return next(s['id'] for s in f['sizes'] if abs(s['w'] - d[0]) < .2 and abs(s['h'] - d[1]) < .2)
        def paper_id(x):
            nm = x.split(' · ')[0]; return next(pp['id'] for pp in f['papers'] if pp['name'] == nm)
        for key, fn in [('papers', paper_id), ('laminations', lambda x: LAM[en(x).lower()]), ('folds', lambda x: FOLD[en(x)]),
                        ('sizes', size_id), ('quantities', qty)]:
            a = [fn(x) for x in g[key]['allow']]; d = [fn(x) for x in g[key]['default']]
            o[key] = {'allow': a, 'default': d[0] if d else None}
        out.append(o)
    f['products'] = out
    f['folds'] = [{'id': 'none', 'name': 'No fold', 'panels': 1, 'text': 'A flat sheet, delivered unfolded.'},
                  {'id': 'half', 'name': 'Half fold (bi-fold)', 'panels': 2, 'text': 'Folded once down the middle: 2 panels on each side.'},
                  {'id': 'tri', 'name': 'Tri-fold (letter fold)', 'panels': 3, 'text': 'Folded in thirds, one end tucked inside the other: 3 panels on each side.'},
                  {'id': 'z', 'name': 'Z-fold', 'panels': 3, 'text': 'Folded in thirds in a zigzag, like a Z: 3 panels on each side.'},
                  {'id': 'gate', 'name': 'Gate fold', 'panels': 4, 'text': 'Both ends fold in to meet in the middle, like a pair of doors.'},
                  {'id': 'acc4', 'name': '4-panel accordion', 'panels': 4, 'text': 'Three zigzag folds: 4 panels on each side.'},
                  {'id': 'acc5', 'name': '5-panel accordion', 'panels': 5, 'text': 'Four zigzag folds: 5 panels on each side.'}]
    zh = {'不折': 'none', '对折': 'half', '风琴 3 折': 'z', '包心 3 折': 'tri', '关门 4 折': 'gate', '风琴 4 折': 'acc4', '风琴 5 折': 'acc5'}
    for pp in f['papers']:
        pp['foldIds'] = [zh[x.strip()] for x in pp['folds'].split('、') if x.strip() in zh]
        pp['lamIds'] = ['matte', 'gloss', 'varnish', 'softTouch'] if pp['coated'] else ['none']
    f['laminations'] = [{'id': 'none', 'name': 'No coating', 'text': 'The paper as it is, with no film or varnish.'},
                        {'id': 'matte', 'name': 'Matte lamination', 'text': 'A thin matte film: no glare, softer colour.'},
                        {'id': 'gloss', 'name': 'Gloss lamination', 'text': 'A thin gloss film: brighter colour with a shine.'},
                        {'id': 'varnish', 'name': 'Gloss varnish', 'text': 'A clear gloss coat over the print instead of a film.'},
                        {'id': 'softTouch', 'name': 'Soft-touch lamination', 'text': 'A velvety matte film that feels soft in the hand.'}]


SHAPES = {'Square corners': 'square', 'Rounded corners': 'rounded', 'Circle': 'circle', 'Custom shape': 'custom'}


def norm_stickers(st):
    out = []
    for i, m in enumerate(st['materials']):
        m['id'] = 'm%d' % i
    for p in st['presets']:
        g = p['groups']; o = {k: p[k] for k in ('name', 'zh', 'type', 'parent', 'url', 'blurb')}
        def size_id(x):
            if x.startswith('自定义'): return 'custom'
            d = mm_of(x); return next(s['id'] for s in st['sizes'] if abs(s['w'] - d[0]) < .2 and abs(s['h'] - d[1]) < .2 and (('sheet' in x) == s['sheet']))
        def mat_id(x):
            nm = x.split(' · ')[0]; return next(m['id'] for m in st['materials'] if m['name'] == nm)
        def band(x):
            nm = x.split(' · ')[0]; return next(b for b, d in st['bands'].items() if d['name'] == nm)
        for key, fn in [('variants', band), ('materials', mat_id), ('shapes', lambda x: SHAPES[en(x)]), ('sizes', size_id),
                        ('quantities', qty), ('laminations', lambda x: LAM[en(x).lower()]),
                        ('delivery', lambda x: 'mixed' if 'Mixed' in x else 'single')]:
            a = [fn(x) for x in g[key]['allow']]; d = [fn(x) for x in g[key]['default']]
            o[key] = {'allow': a, 'default': d[0] if d else None}
        o['materials']['allow'] = [mm for mm in o['materials']['allow'] if next(m for m in st['materials'] if m['id'] == mm)['band'] in o['variants']['allow']]
        out.append(o)
    st['products'] = out


def build_sleeves():
    """Quoted-to-proof products without invented prices, kept in generator source."""
    products = [
        ('card-sleeves', 'Card Sleeves', '卡套', 'Custom card sleeves and pocket folders with custom shape or arched notch.', 'card-sleeves.png'),
        ('pocket-folders', 'Pocket Folders', '口袋文件夹', 'Presentation and pocket folders with custom pockets and die-cut shapes.', 'pocket-folders.png'),
        ('custom-envelopes', 'Custom Envelopes', '定制信封', 'Custom envelopes with printed or plain liners and optional seal details.', 'custom-envelopes.png'),
        ('invitation-suites', 'Invitation Suites', '邀请函套装', 'Coordinated invitation card, sleeve, envelope and seal sets.', 'invitation-suites.png'),
        ('embossed-foil-sleeves', 'Embossed & Foil Sleeves', '压凹凸与烫金卡套', 'Premium sleeves with embossed, debossed or foil details.', 'embossed-foil-sleeves.png'),
        ('gift-card-sleeves', 'Gift Card Sleeves', '礼品卡套', 'Gift card sleeves with optional ribbon closure and custom finishing.', 'gift-card-sleeves.png'),
        ('wedding-invitations', 'Wedding Invitations & Save the Dates', '婚礼邀请函与 Save the Date', 'Wedding invitations and Save the Date cards with coordinated paper, envelopes, sleeves and finishing.', 'wedding-save-date-01.webp'),
    ]
    return {
        'name': 'Card Sleeves, Envelopes & Invitations',
        'zh': '卡套信封邀请函',
        'products': [{
            'id': pid, 'name': name, 'zh': zh, 'blurb': blurb, 'image': image,
            'minimum': 'To confirm', 'lead': 'To confirm',
            'options': ['Custom size', 'Custom shape', 'Paper stock', 'Print sides', 'Finishes'],
            'priceNote': 'Priced at proof / 校样时报价.'
        } for pid, name, zh, blurb, image in products]
    }


def main():
    catalog = {
        'generated': datetime.date.today().isoformat(),
        'currency': 'USD',
        'note': 'Generated from data/price-books/*.xlsx by scripts/build-catalog.py. Do not edit by hand.',
        'businessCards': build_business_cards(),
        'cards': build_cards(),
        'flyers': build_flyers(),
        'stickers': build_stickers(),
        'sleeves': build_sleeves(),
        'finishText': {k: {'name': v[0], 'text': v[1], 'perSide': k in PER_SIDE} for k, v in FINISH_EN.items()},
    }
    norm_cards(catalog['cards']); norm_flyers(catalog['flyers']); norm_stickers(catalog['stickers'])
    for k in ('cards', 'flyers', 'stickers'):
        catalog[k].pop('presets', None)
    for variant in catalog['businessCards']['cotton']['variants']:
        count = len(variant['surface'].split('颜色：')[-1].split('、'))
        variant.update(label=variant['id'], surface='', note='',
                       colours=[f'{i:02}' for i in range(1, count + 1)])
    catalog['businessCards']['foilColours'] = [
        f'{i:02}' for i in range(1, len(catalog['businessCards']['foilColours']) + 1)]
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(catalog, ensure_ascii=False, indent=1))
    print('catalog written:', OUT.relative_to(ROOT), OUT.stat().st_size, 'bytes')


if __name__ == '__main__':
    main()
