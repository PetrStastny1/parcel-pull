"""Linear render -> picture: bloom, sun haze, tone. python tone.py in.npy out.png"""
import sys
import numpy as np
from PIL import Image, ImageFilter
a = np.load(sys.argv[1]).astype(np.float32)
h, w = a.shape[:2]
EXP = float(sys.argv[3]) if len(sys.argv) > 3 else 0.9
a = np.clip(a, 0, 30) * EXP
z = np.load(sys.argv[1].replace('.npy', '-z.npy')).astype(np.float32)
SUN = (0.835, 0.36) if w > h else (0.5, 0.17)
haze = 1 - np.exp(-np.maximum(z - 17, 0) / 60)
haze = np.minimum(haze, 0.20)[..., None] * np.where(z > 190, 0.35, 1)[..., None]
a = a * (1 - haze) + np.array((1.0, 0.80, 0.52), np.float32) * 1.0 * haze


def blur(x, r):
    fy, fx = np.fft.fftfreq(h)[:, None], np.fft.rfftfreq(w)[None]
    g = np.exp(-2 * (np.pi * r) ** 2 * (fx ** 2 + fy ** 2))
    return np.stack([np.fft.irfft2(np.fft.rfft2(x[..., c]) * g, (h, w)) for c in range(3)], -1).astype(np.float32)


s = max(w, h) / 1440
hot = np.clip(a - 0.95, 0, 6)
bloom = 0.08 * blur(hot, 4 * s) + 0.09 * blur(hot, 14 * s) + 0.05 * blur(hot, 44 * s)
yy, xx = np.mgrid[0:h, 0:w]
dx, dy = (xx - SUN[0] * w) / max(w, h), (yy - SUN[1] * h) / max(w, h)
rr, th = np.hypot(dx, dy), np.arctan2(dy, dx)
rng = np.random.default_rng(3)
rays = sum(np.sin(th * f + p) * k for f, p, k in zip((7, 11, 17, 29, 43), rng.uniform(0, 6.3, 5), (1, 0.9, 0.8, 0.5, 0.4)))
rays = np.clip(rays / 2.2 + 0.25, 0, 1)
back = np.clip((z - 14.5) / 8, 0, 1)                    # how far behind the machine
sun = np.exp(-(rr / 0.045) ** 2) * 1.2 + np.exp(-rr / 0.09) * 0.6
glowing = sun * (0.05 + 0.95 * back) + rays * np.exp(-rr / 0.32) * (0.02 + 0.40 * back)
a = a + bloom + glowing[..., None] * np.array((1.0, 0.70, 0.34), np.float32)
x = a * 1.0
k = 0.76                                                # highlights roll off above k
peak = x.max(-1, keepdims=True)
over = np.where(peak > k, k + (1 - k) * (1 - np.exp(-(peak - k) / (1 - k) * 0.8)), peak)
x = x * over / np.maximum(peak, 1e-4)
white = np.clip((peak - 1.2) / 6, 0, 1) * 0.6
x = x + (over - x) * white
y = np.where(x <= 0.0031308, 12.92 * x, 1.055 * np.maximum(x, 1e-6) ** (1 / 2.4) - 0.055)
g = y @ np.array([0.3, 0.6, 0.1])[:, None]
y = np.clip(y, 0, 1)
y = y - 0.16 * (y ** 2 - y ** 3) * 2 - 0.22 * y * (1 - y) ** 2
g = y @ np.array([0.3, 0.6, 0.1])[:, None]
y = g + (y - g) * 1.32
y = np.clip(y, 0, 1)
y = y + 0.22 * (y - 0.5) * (1 - np.abs(2 * y - 1))
Image.fromarray((np.clip(y, 0, 1) * 255 + 0.5).astype(np.uint8)).save(sys.argv[2])
