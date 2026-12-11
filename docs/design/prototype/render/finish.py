"""Brightens a rendered 3x3 board to the light of the page and keeps only the glass; the shadow is drawn by bake.mjs.

python finish.py <dir> <skin>
"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

S, EDGE, LIP = 200, 0.8 * 200, 63                       # cell, room around the glass, its front face on the screen
GAIN = np.array([1.31, 1.29, 1.225])                    # what the clear board needs to be as bright as the page behind it
PAGES = np.array([0.726, 0.847, 0.984]), np.array([0.44, 0.56, 0.72])
MILK = {'clear': ((0.92, 0.96, 1.0), 0.42), 'rose': ((1.0, 0.68, 0.81), 0.55), 'smoke': ((0.16, 0.18, 0.36), 0.52)}      # colour clouding the glass

f = f"{sys.argv[1]}/board-{'clear' if sys.argv[2] == 'smoke' else sys.argv[2]}.png"      # smoke is the clear glass clouded dark
a = np.asarray(Image.open(f)).astype(np.float32) / 255
alpha, ink = a[..., 3:], a[..., :3] * a[..., 3:]
through = 1 - alpha


def light(page):
    v = np.clip(ink * GAIN.min() + through * page * GAIN, 0, 1)
    dark = np.clip((0.62 - v.mean(-1, keepdims=True) / page.mean()) / 0.25, 0, 1)      # the front face and deep edges
    return v ** (1 - 0.42 * dark)


one, two = light(PAGES[0]), light(PAGES[1])
through = np.clip(((one - two) / (PAGES[0] - PAGES[1])).mean(-1), 0, 1)
smooth = np.asarray(Image.fromarray((through * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.GaussianBlur(1.5))).astype(np.float32) / 255
through = np.where(np.abs(smooth - through) < 0.05, smooth, through)[..., None]      # grain out, edges kept
ink = np.clip(one - through * PAGES[0], 0, 1)
red, green = ink[..., 0], ink[..., 1]
ink[..., 2] = np.maximum(ink[..., 2], (red + green) / 2 if sys.argv[2] == 'rose' else np.maximum(red, green))      # no yellow highlights
tint, power = MILK.get(sys.argv[2], ((1, 1, 1), 0))
ink, through = ink * (1 - power) + np.array(tint) * power, through * (1 - power)
alpha = np.clip(np.maximum(1 - through, ink.max(-1, keepdims=True)), 0, 1)

big = 4
m = Image.new('L', (a.shape[1] * big, a.shape[0] * big))
d = ImageDraw.Draw(m)
far = a.shape[1] - EDGE
for lip in range(LIP + 1):
    d.rounded_rectangle([EDGE * big, (EDGE + lip) * big, far * big, (far + lip) * big], 0.5 * S * big, fill=255)
m = np.asarray(m.resize((a.shape[1], a.shape[0]), Image.LANCZOS)).astype(np.float32)[..., None] / 255
rgb = np.clip(ink / np.maximum(alpha, 1e-3), 0, 1)
Image.fromarray((np.concatenate([rgb, alpha * m], -1) * 255 + 0.5).astype(np.uint8)).save(f'{sys.argv[1]}/glass-{sys.argv[2]}.png')
