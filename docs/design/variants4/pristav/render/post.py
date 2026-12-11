"""Light of the finished picture: bloom, sun shafts, a warm grade. python post.py in.png out.webp [sun x,y as a part of the picture] [strength]"""
import sys
import numpy as np
from PIL import Image, ImageFilter

src, dst = sys.argv[1:3]
sx, sy = (float(v) for v in (sys.argv[3] if len(sys.argv) > 3 else '0.96,-0.12').split(','))
power = float(sys.argv[4]) if len(sys.argv) > 4 else 1
im = Image.open(src).convert('RGB')
a = np.asarray(im).astype(np.float32) / 255
h, w = a.shape[:2]
k = max(w, h) / 1440


def blur(x, s):
    return np.asarray(Image.fromarray((np.clip(x, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(s * k))).astype(np.float32) / 255


L = a.max(-1, keepdims=True)
hot = a * np.clip((L - 0.86) / 0.14, 0, 1) ** 1.5
glow = blur(hot, 3) * 0.2 + blur(hot, 12) * 0.18 + blur(hot, 40) * 0.16
a = 1 - (1 - a) * (1 - np.clip(glow, 0, 1) * 0.85)

yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
dx, dy = xx - sx * w, yy - sy * h
ang, far = np.arctan2(dy, dx), np.hypot(dx, dy) / max(w, h)
rays = np.zeros_like(ang)
for f, p, g in ((17, 0.4, 1), (31, 2.1, 0.7), (53, 4.0, 0.45), (9, 1.2, 0.8)):
    rays += g * np.clip(np.sin(ang * f + p), 0, 1) ** 2
rays = blur(np.repeat((rays / rays.max())[..., None], 3, -1), 5)[..., :1]
fall = np.exp(-far * 1.75)[..., None]
warm = np.array([1.0, 0.86, 0.60], np.float32)
a = 1 - (1 - a) * (1 - np.clip(rays * fall * 0.26 * power + np.exp(-far * 3.4)[..., None] * 0.20 * power, 0, 1) * warm)

grey = a @ np.array([0.3, 0.59, 0.11], np.float32)
a = grey[..., None] + (a - grey[..., None]) * 1.15
a = np.clip(a, 0, 1)
a = a + (a * a * (3 - 2 * a) - a) * 0.42                 # a little more contrast
a = a * np.array([1.015, 1.0, 0.985], np.float32)
out = Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)).filter(ImageFilter.UnsharpMask(1.1 * k, 55, 2))
out.save(dst, quality=92, method=6)
