#!/usr/bin/env python3
"""Verify the laminated-card sample gallery output and idempotent refresh."""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'scripts'))
from laminated_gallery import REGIONS, ROUTE, SAMPLES, STYLESHEET, apply_gallery

PUBLIC = ROOT / 'public'


def main():
    fixture = '<head></head><main><div class="lqx-gallery"><img src="/shop/img/bc-laminated.webp" alt="hero"></div><p>Unchanged content</p></main>'
    generated = apply_gallery(fixture)
    assert apply_gallery(generated) == generated, 'Gallery refresh must be idempotent.'
    assert generated.count('laminated-gallery:start') == 1
    assert generated.count(STYLESHEET) == 1
    assert generated.endswith('<p>Unchanged content</p></main>')

    for region in REGIONS:
        path = PUBLIC / region / ROUTE.strip('/') / 'index.html'
        text = path.read_text()
        assert text.count(STYLESHEET) == 1, f'{path}: stylesheet link missing or duplicated'
        assert text.count('laminated-gallery:start') == 1, f'{path}: gallery missing or duplicated'
        positions = [text.index(f'/shop/img/{filename}') for filename, _ in SAMPLES]
        assert positions == sorted(positions), f'{path}: sample order is incorrect'
        for filename, alt in SAMPLES:
            assert f'src="/shop/img/{filename}" alt="{alt}" loading="lazy" width="480" height="360"' in text
    print('Verified idempotent markup and four ordered 4:3 examples on all five target pages.')


if __name__ == '__main__':
    main()
