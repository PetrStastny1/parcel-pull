"""Last step before the game: makes the finished pictures small without a visible difference.

python pack.py <dir with full-quality pictures> <docs/design/assets/game>
The backgrounds come small from haze.py already. Do not pack a packed picture again.
"""
import os, sys
import numpy as np
from PIL import Image, ImageFilter

BOARD = (slice(166, 706), slice(166, 642))             # the glass of the board without its glow and shadow


def blur(a, r):
    n = int(r * 3)
    k = np.exp(-0.5 * (np.arange(-n, n + 1) / r) ** 2)
    k /= k.sum()
    for _ in range(2):
        p = np.pad(a, [(n, n), (0, 0)], mode='edge')
        a = sum(k[i] * p[i:i + len(a)] for i in range(2 * n + 1)).T
    return a


def calm(img):
    """Render noise in the soft shadow is most of the file: smooths everything a few pixels away from the solid piece."""
    a = np.asarray(img).astype(np.float32) / 255
    alpha = a[..., 3]
    solid = Image.fromarray(((alpha > 0.9) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(2))
    solid = np.asarray(solid).astype(np.float32) / 255
    new = alpha * solid + np.maximum(blur(alpha, 2.5) - 0.012, 0) * (1 - solid)
    new[new < 0.012] = 0
    weight = np.maximum(blur(alpha, 6), 1e-3)
    out = a.copy()
    for c in range(3):
        out[..., c] = a[..., c] * solid + np.clip(blur(a[..., c] * alpha, 6) / weight, 0, 1) * (1 - solid)
    out[..., 3] = new
    return Image.fromarray((np.clip(out, 0, 1) * 255 + 0.5).astype(np.uint8))


def board(img):
    """Rounds the noise of the glass; the glow and the shadow keep every step, otherwise they show rings."""
    a = np.asarray(img).copy()
    alpha = a[..., 3].astype(np.float32)
    flat = np.zeros(alpha.shape, bool)
    flat[BOARD] = True
    soft = blur(alpha, 1.2)
    a[..., 3] = np.where(flat & (np.abs(alpha - soft) < 4), np.minimum(np.round(soft / 4) * 4, 255), alpha).astype(np.uint8)
    return Image.fromarray(a)


src, dst = sys.argv[1:3]
for file in sorted(os.listdir(src)):
    if not file.endswith('.webp') or file.startswith('bg-'):
        continue
    img = Image.open(os.path.join(src, file)).convert('RGBA')
    img = board(img) if file.startswith('board') else img if file.startswith('shop-board') else calm(img)
    img.save(os.path.join(dst, file), quality=78 if file.startswith('board') else 82, alpha_quality=100, method=6)
    print(file, os.path.getsize(os.path.join(src, file)), os.path.getsize(os.path.join(dst, file)), flush=True)
