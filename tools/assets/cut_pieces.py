"""Cuts PIECES.png into its 12 pieces by transparency and converts the pieces and backdrops to WebP.

One-off asset step, run outside the game build:
  python3 -m venv .venv && .venv/bin/pip install pillow numpy scipy
  .venv/bin/python tools/assets/cut_pieces.py <folder with PIECES.png, BG-L.png, BG-P.png> src/assets/pieces
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage

source, target = Path(sys.argv[1]), Path(sys.argv[2])
names = [
    ['parcel-a', 'parcel-b', 'parcel-c', 'crate', 'wall', 'switch'],
    ['dock-a', 'dock-b', 'dock-c', 'magnet', 'gate-closed', 'gate-open'],
]
sheet = Image.open(source / 'PIECES.png').convert('RGBA')
alpha = np.array(sheet)[:, :, 3]
labels, count = ndimage.label(alpha >= 32)
boxes = [box for box in ndimage.find_objects(labels) if (box[0].stop - box[0].start) * (box[1].stop - box[1].start) > 4000]
if len(boxes) != 12:
    sys.exit(f'expected 12 pieces, found {len(boxes)} (of {count} components)')
rows = sorted(boxes, key=lambda box: box[0].start)
grid = [sorted(rows[:6], key=lambda box: box[1].start), sorted(rows[6:], key=lambda box: box[1].start)]
target.mkdir(parents=True, exist_ok=True)
for row, row_names in zip(grid, names):
    for box, name in zip(row, row_names):
        top, bottom, left, right = box[0].start, box[0].stop, box[1].start, box[1].stop
        side = max(bottom - top, right - left)
        piece = sheet.crop((left, top, right, bottom))
        canvas = Image.new('RGBA', (side, side))
        canvas.paste(piece, ((side - piece.width) // 2, (side - piece.height) // 2))
        canvas = canvas.resize((192, 192), Image.LANCZOS)
        canvas.save(target / f'{name}.webp', 'WEBP', quality=88, method=6)
        print(name, (left, top, right - left, bottom - top))
for name in ['BG-L', 'BG-P']:
    image = Image.open(source / f'{name}.png').convert('RGB')
    image.save(target.parent / f'{name.lower()}.webp', 'WEBP', quality=80, method=6)
