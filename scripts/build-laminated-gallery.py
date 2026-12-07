#!/usr/bin/env python3
"""Refresh the laminated-card sample row on its existing English regional pages."""
from pathlib import Path

from laminated_gallery import REGIONS, ROUTE, apply_gallery

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / 'public'


def main():
    for region in REGIONS:
        path = PUBLIC / region / ROUTE.strip('/') / 'index.html'
        if not path.is_file():
            raise FileNotFoundError(f'Missing laminated-card page: {path}')
        original = path.read_text()
        updated = apply_gallery(original)
        if updated != original:
            path.write_text(updated)
        print(f'Updated {path.relative_to(ROOT)}')


if __name__ == '__main__':
    main()
