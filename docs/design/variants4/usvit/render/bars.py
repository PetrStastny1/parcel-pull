"""Adds the lines of light under the keys to the anchors of the game: python bars.py <desktop|phone> file.json"""
import json, sys
kind, f = sys.argv[1:]
desk = kind == 'desktop'
W, H, P, cz, bz, cols, rows, RIM = (1440, 900, 107, 3.88, 4.72, 5, 4, 0.80) if desk else (390, 844, 63, 6.0, 5.84, 4, 5, 0.80)
D, SH, wz = 13.0, 0.26, 0.235
mags = [('N', 1), ('W', 0), ('E', 1), ('S', 3)]
if not desk:
    t = {'N': 'W', 'W': 'N', 'E': 'S', 'S': 'E'}
    mags = [(t[s], i) for s, i in mags]
A = json.load(open(f))
A['bars'] = []
for s, i in mags:
    dx, dy = {'N': (0, 1), 'S': (0, -1), 'E': (1, 0), 'W': (-1, 0)}[s]
    c, r = (i, 0) if dx == 0 else (0, i)
    x, y = c - (cols - 1) / 2, (rows - 1) / 2 - r
    if dx == 0: y = dy * (rows / 2 + RIM / 2)
    else: x = dx * (cols / 2 + RIM / 2)
    k = D / (D - wz) * P
    A['bars'].append([round(v, 1) for v in (W / 2 + x * k, H / 2 - (bz + y - 0.335 + SH * wz - cz) * k, 0.50 * k, 0.072 * k)])
json.dump(A, open(f, 'w'))
