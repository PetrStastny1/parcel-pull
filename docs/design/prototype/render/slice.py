"""Cuts a baked 3x3 board down to one cell and its rim, the source of the CSS border-image.

python slice.py <baked.png> <out.webp>
"""
import sys
import numpy as np
from PIL import Image

CELL, RIM = 200, 304                                   # 0.72 of glass and 0.8 of shadow
NEXT = 2 * CELL                                         # the middle cell and the far rim of a 3x3 board
a = np.asarray(Image.open(sys.argv[1]).convert('RGBA')).astype(np.float32)
a[..., :3] *= a[..., 3:] / 255                          # premultiplied


def seamless(v):
    """The middle strip repeats once per cell, so both its ends are pulled to the same value."""
    lo, hi = RIM + CELL, RIM + NEXT
    left, right = v[lo - 2:lo + 2].mean(0), v[hi - 2:hi + 2].mean(0)
    print('seam', round(float(np.abs(left - right).max()), 1), 'of 255')
    both = (left + right) / 2
    t = np.linspace(0, 1, hi - lo)[:, None, None]
    v[lo:hi] += (both - left) * (1 - t) + (both - right) * t
    return v


a = seamless(a)
a = seamless(a.swapaxes(0, 1)).swapaxes(0, 1)
keep = np.r_[0:RIM, RIM + CELL:RIM + NEXT, RIM + 3 * CELL:2 * RIM + 3 * CELL]
a = a[keep][:, keep]
alpha = np.clip(a[..., 3:], 0, 255)
rgb = np.where(alpha > 0.5, a[..., :3] / np.maximum(alpha, 0.5) * 255, 0)
Image.fromarray(np.clip(np.concatenate([rgb, alpha], -1) + 0.5, 0, 255).astype(np.uint8)).save(sys.argv[2], quality=88, alpha_quality=90, method=6)
