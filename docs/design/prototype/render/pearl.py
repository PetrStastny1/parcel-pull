"""Pearl backgrounds, one for each world: the same bands of light in slightly different colours.

python pearl.py <outDir>
"""
import os, sys
import numpy as np
from PIL import Image

N = 1200
WORLDS = {                                               # five stops from the upper left, then the four deeper valleys
    1: (['#c3bcf8', '#b9cbfb', '#aed8fb', '#b4e8f2', '#b5efdc'], ['#a8adfa', '#99ccfa', '#9ee8db', '#b8adf7']),
    2: (['#b5c8fc', '#afd3fd', '#a8dcfc', '#b6e6f9', '#cdeff6'], ['#9dbdfb', '#93cffb', '#a2e0f3', '#a9b9fa']),
    3: (['#c9bdf9', '#d8c1f5', '#ebc5e6', '#f6cfd6', '#fbdcc6'], ['#bdb0f8', '#e3b3e6', '#f7c3b4', '#bfb0f6']),
    4: (['#beb9f5', '#babff6', '#b2c6f4', '#afcef1', '#bad5ee'], ['#adaef2', '#a6bef2', '#abcbec', '#b4acf0']),
    5: (['#ccd3f7', '#c6def9', '#bce5fa', '#c6edf7', '#d8f1f3'], ['#b3c3f6', '#a8dbf8', '#b5e6ee', '#bcc4f4']),
}


def rgb(h):
    return np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])


def pearl(hexes, deep):
    y, x = np.mgrid[0:N, 0:N] / N
    wave = 0.05 * np.sin(5.2 * x + 2.1 * y) + 0.035 * np.sin(3.1 * y - 6.0 * x + 1.3)
    t = np.clip((0.42 * x + 0.58 * y) + wave * 0.8, 0, 1)
    stops = np.array([rgb(h) for h in hexes])
    pos = np.linspace(0, 1, len(stops))
    img = np.stack([np.interp(t, pos, stops[:, c]) for c in range(3)], -1)
    u = x * 0.80 + y * 0.60 + wave                       # across the bands
    v = -x * 0.60 + y * 0.80                             # along them
    bands = [
        (0.16, 0.05, -0.05, 0.40, 0.60, (1.0, 0.97, 1.0)), (0.27, 0.11, 0.25, 0.45, 0.42, (1.0, 0.95, 0.99)),
        (0.52, 0.03, 0.30, 0.50, 0.38, (1.0, 1.0, 1.0)), (0.60, 0.10, -0.15, 0.42, 0.50, (0.97, 0.96, 1.0)),
        (0.83, 0.04, 0.10, 0.45, 0.55, (1.0, 1.0, 1.0)), (0.93, 0.12, 0.40, 0.40, 0.45, (0.95, 1.0, 1.0)),
        (1.16, 0.05, 0.05, 0.45, 0.45, (1.0, 1.0, 1.0)),
        (0.40, 0.09, 0.10, 0.50, 0.40, rgb(deep[0])), (0.72, 0.08, 0.25, 0.45, 0.42, rgb(deep[1])),
        (1.04, 0.07, 0.25, 0.5, 0.40, rgb(deep[2])), (0.06, 0.1, 0.0, 0.5, 0.35, rgb(deep[3]))]
    for at, width, along, reach, power, tint in bands:   # the valleys at the end keep it from going pale
        a = power * np.exp(-((u - at) / width) ** 2) * np.exp(-((v - along) / reach) ** 2)
        img += (np.array(tint) - img) * a[..., None]
    img += (np.random.default_rng(1).random((N, N, 1)) - 0.5) * 2.4 / 255
    return Image.fromarray((np.clip(img, 0, 1) * 255 + 0.5).astype(np.uint8))


for n, (hexes, deep) in WORLDS.items():
    pearl(hexes, deep).save(os.path.join(sys.argv[1], f'bg-{n}.webp'), quality=92, method=6)
