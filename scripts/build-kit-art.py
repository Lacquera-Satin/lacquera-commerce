"""Validate the supplied sample-kit photograph used by the showroom templates."""
from pathlib import Path

root = Path(__file__).resolve().parent.parent
photo = root / 'public/images/scenes/sample-kit-hands.jpg'
if not photo.exists():
    raise SystemExit(f'Missing required sample-kit photo: {photo}')
print(f'Sample-kit photo ready: {photo.relative_to(root)}')
