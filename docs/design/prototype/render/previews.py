"""Shop previews, 240x240 with a transparent background, put together from the finished pictures.

python previews.py <dir with the game pictures>
"""
import os, sys
from PIL import Image

DIR = sys.argv[1]
SIZE, OVER = 240, 2


def load(name):
    return Image.open(os.path.join(DIR, name + '.webp')).convert('RGBA')


def keep(img, name):
    img.resize((SIZE, SIZE), Image.LANCZOS).save(os.path.join(DIR, name + '.webp'), quality=90, method=6)


for n in range(1, 6):
    s = 96 * OVER
    out = Image.new('RGBA', (SIZE * OVER, SIZE * OVER))
    for key, x, y in (('c', -0.48, -0.5), ('b', 0.48, -0.5), ('a', 0, 0.36)):
        w = round(1.8 * s)
        img = load(f'parcel-{n}-{key}').resize((w, w), Image.LANCZOS)
        out.alpha_composite(img, (round(SIZE * OVER / 2 + (x - 0.08) * s - w / 2), round(SIZE * OVER / 2 + (y + 0.07) * s - w / 2)))
    keep(out, f'shop-parcel-{n}')

for n in range(1, 5):
    src, s, cells = load(f'board-{n}'), 51 * OVER, 2
    rim = round(1.52 * s)
    out = Image.new('RGBA', (2 * rim + cells * s,) * 2)
    spans = [(0, 304, 0, rim)] + [(304, 504, rim + i * s, s) for i in range(cells)] + [(504, 808, rim + cells * s, rim)]
    for x0, x1, x, w in spans:
        for y0, y1, y, h in spans:
            out.paste(src.crop((x0, y0, x1, y1)).resize((w, h), Image.LANCZOS), (x, y))
    edge = (out.width - SIZE * OVER) // 2                # the far end of the shadow is left out
    keep(out.crop((edge, edge + 8 * OVER, edge + SIZE * OVER, edge + (SIZE + 8) * OVER)), f'shop-board-{n}')
