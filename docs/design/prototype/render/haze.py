"""Makes the hall from hall.py the picture of a world: its light, the haze, a calm middle.

python haze.py <dir> <wide|tall>-<world> <out.webp>      reads <dir>/<wide|tall>-1.npz, one render serves all five worlds
"""
import sys
import numpy as np
from PIL import Image

# gain of the surfaces, gain of the windows, brightness (lower is lighter), colour, haze
LIGHT = {
    1: ((1, 1, 1), (1, 1, 1), 1.0, 1.0, (232, 243, 255)),
    2: ((1.02, 1.08, 1.02), (1.0, 1.14, 1.04), 0.9, 1.08, (232, 250, 255)),
    3: ((1.22, 0.90, 0.76), (1.6, 0.90, 0.80), 0.97, 1.05, (255, 226, 222)),
    4: ((0.70, 0.66, 0.86), (0.74, 0.66, 0.96), 0.94, 1.0, (212, 214, 255)),
    5: ((0.98, 1.06, 1.06), (1.12, 1.18, 1.06), 0.9, 0.5, (244, 250, 255)),
}
folder, name, out = sys.argv[1:4]
frame, number = name.split('-')
solid, glass, dark, colour, haze = LIGHT[int(number)]
haze = np.array(haze, np.float32)
z = np.load(f'{folder}/{frame}-1.npz')
img, far = (z['img'] / 255).astype(np.float32) ** 2.2, z['far'].astype(np.float32)
h, w = img.shape[:2]
y, x = np.mgrid[0:h, 0:w]
wide = w > h

sky = np.maximum(np.clip((far - 14) / 45, 0, 1), np.clip((img.min(-1, keepdims=True) - 0.35) / 0.4, 0, 1))
img = img * (np.array(solid) * (1 - sky) + np.array(glass) * sky)
img = img ** (dark / 2.2) * 255
grey = img @ np.array([0.3, 0.6, 0.1])[:, None]
img = grey + (img - grey) * colour

fog = 1 - np.exp(-np.maximum(far - 12, 0) / 42)
img = img + (haze - img) * fog * 0.9
r = np.sqrt(((x / w - 0.5) / (0.36 if wide else 0.46)) ** 2 + ((y / h - 0.5) / (0.42 if wide else 0.30)) ** 2)
img = img + (haze - img) * np.clip(1.15 - r, 0, 1)[..., None] ** 0.8 * 0.4
if wide:                                               # the moves and the chest are written on the hall beside the board
    side = np.minimum(x / w, 1 - x / w)
    r = np.sqrt(((side - 0.08) / 0.15) ** 2 + ((y / h - 0.52) / 0.28) ** 2)
    img = img + (haze - img) * np.clip(1.5 - 1.5 * r, 0, 1)[..., None] * 0.5
# the labels of the keys stand on the floor, so the bottom may not be dark
img = img + (haze - img) * np.clip((y / h - 0.84) / 0.08, 0, 1)[..., None] * (0.3 if wide else 0.38)
if number == '3':                                      # the sunset lies low, the top of the sky is lilac already
    img = img + (np.array((205, 190, 255)) - img) * (sky * np.clip(0.45 - y / h, 0, 1)[..., None]) * 1.1
grey = img.mean(-1, keepdims=True)
img = grey + (img - grey) * 1.22                       # the haze takes colour away
img = 255 * (np.clip(img, 0, 255) / 255) ** 1.1
size = (1600, 1000) if wide else (900, 1667)
Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).resize(size, Image.LANCZOS).save(out, quality=75, method=6)
