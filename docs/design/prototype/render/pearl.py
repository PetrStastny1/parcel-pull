"""Pearl background: lavender, sky and mint with soft bands of light.  python pearl.py <out.webp>"""
import sys
import numpy as np
from PIL import Image

N = 1000
y, x = np.mgrid[0:N, 0:N] / N
wave = 0.05 * np.sin(5.2 * x + 2.1 * y) + 0.035 * np.sin(3.1 * y - 6.0 * x + 1.3)
t = np.clip((0.42 * x + 0.58 * y) + wave * 0.8, 0, 1)[..., None]
hexes = ['#c3bcf8', '#b9cbfb', '#aed8fb', '#b4e8f2', '#b5efdc']
stops = np.array([[int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)] for h in hexes])
pos = np.linspace(0, 1, len(stops))
img = np.stack([np.interp(t[..., 0], pos, stops[:, c]) for c in range(3)], -1)
u = x * 0.80 + y * 0.60 + wave                           # across the bands
v = -x * 0.60 + y * 0.80                                 # along them
for at, width, along, reach, power, tint in (
    (0.16, 0.05, -0.05, 0.40, 0.60, (1.0, 0.97, 1.0)), (0.27, 0.11, 0.25, 0.45, 0.42, (1.0, 0.95, 0.99)),
    (0.52, 0.03, 0.30, 0.50, 0.38, (1.0, 1.0, 1.0)), (0.60, 0.10, -0.15, 0.42, 0.50, (0.97, 0.96, 1.0)),
    (0.83, 0.04, 0.10, 0.45, 0.55, (1.0, 1.0, 1.0)), (0.93, 0.12, 0.40, 0.40, 0.45, (0.95, 1.0, 1.0)),
    (1.16, 0.05, 0.05, 0.45, 0.45, (1.0, 1.0, 1.0))):
    a = power * np.exp(-((u - at) / width) ** 2) * np.exp(-((v - along) / reach) ** 2)
    img += (np.array(tint) - img) * a[..., None]
for at, width, along, reach, power, tint in (             # deeper valleys keep it from going pale
    (0.40, 0.09, 0.10, 0.50, 0.40, (0.66, 0.68, 0.98)), (0.72, 0.08, 0.25, 0.45, 0.42, (0.60, 0.80, 0.98)),
    (1.04, 0.07, 0.25, 0.5, 0.40, (0.62, 0.91, 0.86)), (0.06, 0.1, 0.0, 0.5, 0.35, (0.72, 0.68, 0.97))):
    a = power * np.exp(-((u - at) / width) ** 2) * np.exp(-((v - along) / reach) ** 2)
    img += (np.array(tint) - img) * a[..., None]
img += (np.random.default_rng(1).random(img.shape) - 0.5) / 255
Image.fromarray((np.clip(img, 0, 1) * 255 + 0.5).astype(np.uint8)).save(sys.argv[1], quality=86, method=6)
