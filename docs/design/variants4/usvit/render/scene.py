"""Morning shift: the hall, the machine with the board, one picture per screen.

python scene.py <game|result|shop> <desktop|phone> <out.npy>     Q=0.3 SCALE=0.5 is a draft
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit
from kit import *

SCREEN, KIND, OUT = sys.argv[1:4]
Q, SCALE = float(os.environ.get('Q', 1)), float(os.environ.get('SCALE', 1))
HERE = os.path.dirname(os.path.abspath(__file__))
PH = os.path.join(os.path.dirname(HERE), 'ph')
SH = 0.26
DESK = KIND == 'desktop'
RIM = 0.80 if DESK else 0.72
C = dict(W=1440, H=900, P=107, cz=3.88, bz=4.72, cols=5, rows=4, fb=0.33, yaw=-15, half=12, rise=4.6, top=11.5, end=62) if DESK else \
    dict(W=390, H=844, P=63, cz=6.0, bz=5.82, cols=4, rows=5, fb=0.12, yaw=0, half=7.2, rise=7.5, top=16.5, end=22)
D = 13.0
if SCREEN == 'result' and not DESK:
    C['bz'] += 1.0
W, H, P = C['W'], C['H'], C['P']
cols, rows, fb, cz, bz = C['cols'], C['rows'], C['fb'], C['cz'], C['bz']
w, h = cols + 2 * RIM, rows + 2 * RIM
B = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, SH, bz), (0, 0, 0, 1)))      # board space: right, up, towards the player
def face(x, y, z, sh=SH): return Matrix(((1, 0, 0, x), (0, 0, -1, y), (0, 1, sh, z), (0, 0, 0, 1)))
anchors = {}


def px(x, y, z):
    k = D / (D + y)
    return (W / 2 + x * k * P, H / 2 - (z - cz) * k * P)


def mark(name, x, y, z, *size):
    k = D / (D + y) * P
    anchors[name] = [round(v, 1) for v in (*px(x, y, z), *(s * k for s in size))]


# ------------------------------------------------------------ the board
glass = ramp_by_height(mat('glass', (0.6, 0.8, 0.9), 0.07, 0, 1.0), [(0, (0.02, 0.32, 0.53)), (0.45, (0.06, 0.48, 0.70)), (1, (0.28, 0.72, 0.87))], 0.23)
well = ramp_by_height(mat('well', (0.5, 0.7, 0.8), 0.16, 0, 0.8), [(0, (0.10, 0.54, 0.76)), (1, (0.015, 0.22, 0.40))], 0.21)
rimline = glow('rimline', (0.70, 0.92, 1.0), 0.75)
SKIN = {
    'A': dict(stops=[(0, (0.10, 0.42, 1.0)), (0.5, (0.015, 0.13, 0.95)), (1, (0.005, 0.05, 0.55))], edge=(0.25, 0.55, 1.0), spill=(0.05, 0.22, 1.0)),
    'B': dict(stops=[(0, (1.0, 0.50, 0.05)), (0.5, (1.0, 0.25, 0.005)), (1, (0.78, 0.12, 0.0))], edge=(1.0, 0.72, 0.30), spill=(1.0, 0.35, 0.03)),
    'C': dict(stops=[(0, (0.18, 0.88, 0.36)), (0.5, (0.02, 0.52, 0.16)), (1, (0.0, 0.27, 0.09))], edge=(0.55, 1.0, 0.65), spill=(0.06, 0.75, 0.25)),
}
for k, s in SKIN.items():
    s['body'] = ramp_by_height(mat('body' + k, (1, 1, 1), 0.08, 0, 1.0), s['stops'], 0.42)
    s['cap'] = ramp_by_height(mat('cap' + k, (1, 1, 1), 0.06, 0, 1.0), [(p, c) for p, c in zip((0, 0.5, 1), [s['stops'][1][1], s['stops'][1][1], s['stops'][0][1]])], 0.36)
    s['lip'], s['light'] = glow('lip' + k, s['edge'], 1.0), glow('spill' + k, s['spill'], 1.1)
    s['shade'] = mat('shade' + k, s['stops'][2][1], 0.3, 0, 0.5)
symbolwhite = mat('symbol', (0.96, 0.96, 0.97), 0.25, 0, 0.6, emit=0.35)


def cell(c, r):
    return c - (cols - 1) / 2, (rows - 1) / 2 - r


def boarded(objs_local):
    for o in objs_local:
        o.data.transform(B)


def wells():
    with at(kit.CUR.inverted()):
        o = slab(glass, w - 0.1, h - 0.1, 0.56, -0.4, 0, 0.11, seg=8, n=24)
    bm = bmesh.new()
    for r in range(rows):
        for c in range(cols):
            x, y = cell(c, r)
            prof = [(0.05, -0.12), (0.03, -0.115), (0.015, -0.10), (0.0, -0.05), (-0.03, 0.2)]
            shell(bm, [[(*p, z) for p in outline(0.92 - 2 * k, 0.92 - 2 * k, 0.21 - k, 8, x, y)] for k, z in prof])
    me = bpy.data.meshes.new('cut')
    bm.to_mesh(me); bm.free()
    cutter = bpy.data.objects.new('cut', me)
    scene.collection.objects.link(cutter)
    mod = o.modifiers.new('cut', 'BOOLEAN')
    mod.operation, mod.object, mod.solver = 'DIFFERENCE', cutter, 'EXACT'
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    o.modifiers.clear()
    o.data = me
    bpy.data.objects.remove(cutter)
    me.transform(kit.CUR)


def symbol(key, size, x, y, z, glyph=None):
    poly(SKIN[key]['shade'], [(x + a, y + b) for a, b in shape(glyph or key, size * 1.14)], z - 0.03, z + 0.006, 0.004)
    poly(symbolwhite, [(x + a, y + b) for a, b in shape(glyph or key, size)], z, z + 0.05, 0.02)


def parcel(key, x, y, s=1.0, glyph=None):
    k = SKIN[key]
    slab(k['light'], 0.93 * s, 0.93 * s, 0.24 * s, 0.0, 0.006, 0.002, x, y, seg=1)
    slab(k['body'], 0.86 * s, 0.86 * s, 0.22 * s, 0.01, 0.38 * s, 0.12 * s, x, y, seg=10)
    ring(k['lip'], 0.67 * s, 0.67 * s, 0.145 * s, 0.018 * s, 0.37 * s, 0.388 * s, 0.006, x, y)
    slab(k['cap'], 0.64 * s, 0.64 * s, 0.135 * s, 0.36 * s, 0.415 * s, 0.035 * s, x, y, seg=6, crown=0.012)
    symbol(key, 0.205 * s, x, y, 0.43 * s, glyph)


def wall(x, y):
    slab(M['alu'], 0.92, 0.92, 0.17, -0.05, 0.30, 0.06, x, y, seg=6)
    ring(M['brass'], 0.62, 0.62, 0.12, 0.045, 0.26, 0.335, 0.02, x, y)
    slab(M['aludark'], 0.54, 0.54, 0.09, 0.28, 0.305, 0.008, x, y)
    slab(M['alu'], 0.44, 0.44, 0.07, 0.28, 0.335, 0.025, x, y)
    for a in (-0.36, 0.36):
        for b in (-0.36, 0.36):
            screw(x + a, y + b, 0.30, 0.042, M['brass'])


DIR = {'N': (0, 1), 'S': (0, -1), 'E': (1, 0), 'W': (-1, 0)}
ARROW = M['navy']


def arrow(material, side, x, y, z, s=1.0):
    dx, dy = DIR[side]
    def q(a, d): return (x + (dx * d - dy * a) * s, y + (dy * d + dx * a) * s)
    stroke(material, [q(0, -0.15), q(0, 0.15)], 0.075 * s, z, z + 0.025)
    stroke(material, [q(-0.13, 0.03), q(0, 0.16), q(0.13, 0.03)], 0.075 * s, z, z + 0.027)


def slot(side, i):
    dx, dy = DIR[side]
    c, r = (i, 0) if side in 'NS' else (0, i)
    x, y = cell(c, r)
    e = RIM / 2
    if dx == 0:
        return x, dy * (rows / 2 + e)
    return dx * (cols / 2 + e), y


keylight = glow('keylight', (1.0, 0.48, 0.04), 4.2)


def bar(material, x, y, along_, z):
    """The line of light under a key, always at its lower edge."""
    slab(M['dark'], along_ + 0.07, 0.115, 0.055, z - 0.02, z + 0.006, 0.003, x, y, seg=1)
    slab(material, along_, 0.07, 0.034, z - 0.02, z + 0.026, 0.006, x, y, seg=2)


def key(side, i, toggle=False):
    x, y = slot(side, i)
    slab(M['alu'], 0.80, 0.80, 0.18, -0.3, 0.20, 0.06, x, y, seg=6)
    cy = y + 0.035
    ring(M['brass'], 0.645, 0.645, 0.145, 0.042, 0.17, 0.245, 0.02, x, cy)
    slab(M['dark'], 0.58, 0.58, 0.11, 0.1, 0.21, 0.004, x, cy)
    for a in (-0.325, 0.325):
        for b in (-0.325, 0.325):
            screw(x + a, y + b, 0.20, 0.03, M['brass'])
    if not toggle:
        slab(M['enamel'], 0.545, 0.545, 0.12, 0.1, 0.33, 0.06, x, cy, seg=8, crown=0.015)
        arrow(ARROW, side, x, cy, 0.343, 0.95)
    else:                                               # two halves: the lit one works now
        v = side in 'NS'
        for n, sd in enumerate((side, {'N': 'S', 'S': 'N', 'E': 'W', 'W': 'E'}[side])):
            q = (n - 0.5) * 0.28
            ox, oy = (q, 0) if v else (0, -q)
            ww, hh = (0.265, 0.545) if v else (0.545, 0.265)
            top = 0.35 if n == 0 else 0.28
            slab(M['navy'] if n == 0 else M['enamel'], ww, hh, 0.10, 0.1, top, 0.045, x + ox, cy + oy, seg=6)
            arrow(symbolwhite if n == 0 else mat('dim', (0.28, 0.30, 0.34), 0.6), sd, x + ox, cy + oy, top + 0.008, 0.66)
    bar(keylight, x, y - 0.335, 0.50, 0.205)


def dock(key_, side, i):
    x, y = slot(side, i)
    dx, dy = DIR[side]
    k = SKIN[key_]
    ww, hh = (0.92, 0.84) if dx == 0 else (0.84, 0.92)
    slab(M['alu'], ww, hh, 0.18, -0.3, 0.21, 0.06, x, y, seg=6)
    ring(M['brass'], ww - 0.04, hh - 0.04, 0.165, 0.035, 0.18, 0.232, 0.015, x, y)
    ix, iy = x - dx * 0.095, y - dy * 0.095              # the window opens to the board
    if side == 'S':
        iy += 0.02
    ring(M['brass'], 0.60, 0.60, 0.14, 0.042, 0.17, 0.27, 0.02, ix, iy)
    slab(k['light'], 0.55, 0.55, 0.11, 0.2, 0.22, 0.004, ix, iy)
    slab(k['body'], 0.52, 0.52, 0.11, 0.2, 0.33, 0.055, ix, iy, seg=8, crown=0.01)
    ring(k['lip'], 0.415, 0.415, 0.08, 0.011, 0.325, 0.338, 0.004, ix, iy)
    symbol(key_, 0.145, ix, iy, 0.345)
    ox, oy = x + dx * 0.29, y + dy * 0.29
    def q(a, d): return (ox + dx * d - dy * a, oy + dy * d + dx * a)
    stroke(ARROW, [q(-0.12, -0.045), q(0, 0.05), q(0.12, -0.045)], 0.062, 0.21, 0.235)
    if side == 'N':
        bar(k['light'], x, y - hh / 2 + 0.035, 0.40, 0.2)
    elif side != 'S':
        bar(k['light'], x, y - hh / 2 + 0.06, 0.40, 0.205)


# level 38 of the campaign after the moves N2 and E2
LEVEL = dict(pieces=[('A', 1, 0), ('C', 3, 0), ('B', 2, 1)], walls=[(3, 1), (1, 3)],
             mags=[('N', 0, 'A'), ('N', 1, ''), ('N', 2, 'C'), ('W', 0, 'T'), ('E', 1, ''), ('S', 3, ''), ('S', 4, 'B')])
if not DESK:
    t = {'N': 'W', 'W': 'N', 'E': 'S', 'S': 'E'}
    LEVEL = dict(pieces=[(k, r, c) for k, c, r in LEVEL['pieces']], walls=[(r, c) for c, r in LEVEL['walls']], mags=[(t[s], i, k) for s, i, k in LEVEL['mags']])


def play():
    for k, c, r in LEVEL['pieces']:
        parcel(k, *cell(c, r))
    for c, r in LEVEL['walls']:
        wall(*cell(c, r))
    for s, i, k in LEVEL['mags']:
        dock(k, s, i) if k in ('A', 'B', 'C') else key(s, i, k == 'T')


def frame(fw, fh, r, content=True):
    """Brushed aluminium with brass corners; fw, fh is the opening."""
    o = fb
    slab(M['aludark'], fw + 2 * o - 0.1, fh + 2 * o - 0.1, r + o, -1.15, -0.4, 0.05, n=24)
    ring(M['alu'], fw + 2 * o, fh + 2 * o, r + o, o, -0.85, 0.2, 0.07, n=28)
    ring(M['brass'], fw + 2 * o + 0.08, fh + 2 * o + 0.08, r + o + 0.04, 0.12, -0.40, -0.24, 0.05, n=28)
    ring(M['teal'], fw + 2 * o + 0.03, fh + 2 * o + 0.03, r + o, 0.10, -0.80, -0.55, 0.03, n=28)
    ring(M['led'], fw + 2 * o + 0.03, fh + 2 * o + 0.03, r + o, 0.06, -0.50, -0.455, 0.01, n=28)
    ring(M['brass'], fw + 0.07, fh + 0.07, r + 0.035, 0.07, -0.1, 0.25, 0.03, n=28)
    ring(M['led'], fw - 0.01, fh - 0.01, r, 0.07, -0.3, -0.06, 0.005, n=28)
    if o < 0.25:
        return
    R0, R1, e = r + o - 0.045, r + 0.055, 0.42            # brass corner plates
    for sx, sy in ((1, 1), (-1, 1), (-1, -1), (1, -1)):
        cx, cy = fw / 2 - r, fh / 2 - r
        arc = [math.pi / 2 * i / 16 for i in range(17)]
        pts = [(cx + R0, cy - e)] + [(cx + R0 * math.cos(a), cy + R0 * math.sin(a)) for a in arc] + [(cx - e, cy + R0), (cx - e, cy + R1)]
        pts += [(cx + R1 * math.cos(a), cy + R1 * math.sin(a)) for a in reversed(arc)] + [(cx + R1, cy - e)]
        pts = [(sx * a, sy * b) for a, b in pts]
        if sx * sy < 0:
            pts.reverse()
        bm = bmesh.new()
        shell(bm, [[(a, b, z) for a, b in pts] for z in (0.18, 0.235)])
        finish(bm, M['brass'], False)
        m = (R0 + R1) / 2
        for a in (0.12, math.pi / 4, math.pi / 2 - 0.12):
            screw(sx * (cx + m * math.cos(a)), sy * (cy + m * math.sin(a)), 0.235, 0.052, M['brassd'])
    for k in range(1, int(fw / 0.45)):                    # rivets
        x = -fw / 2 + k * 0.45
        if abs(x) < fw / 2 - r - 0.5:
            for sy in (-1, 1):
                screw(x, sy * (fh / 2 + o / 2), 0.2, 0.03)
    for k in range(1, int(fh / 0.45)):
        y = -fh / 2 + k * 0.45
        if abs(y) < fh / 2 - r - 0.5:
            for sx in (-1, 1):
                screw(sx * (fw / 2 + o / 2), y, 0.2, 0.03)


# ------------------------------------------------------------ the machine
def button(x, y, r, name, m, led='ledsoft', cap='enamel'):
    with at(T4((x, y, 0))):
        lathe(M['brassd'], [(r * 1.30, 0), (r * 1.30, 0.05), (r * 1.22, 0.08)], 48)
        lathe(M['brass'], [(r * 1.22, 0.05), (r * 1.22, 0.10), (r * 1.17, 0.15), (r * 1.08, 0.15), (r * 1.04, 0.08)], 48)
        lathe(M[led], [(r * 1.07, 0.06), (r * 1.07, 0.085)], 48)
        lathe(M[cap], [(r, 0.05), (r, 0.22), (r * 0.97, 0.27), (r * 0.90, 0.305), (r * 0.7, 0.33), (r * 0.4, 0.342), (0.001, 0.345)], 48)
    p = m @ V((x, y, 0.30))
    mark(name, *p, 2 * r)


def console(zc, pw, ph, r, big, gap, y=-0.75):
    m = face(0, y, zc, 0.25)
    with at(m):
        slab(M['alu'], pw, ph, 0.34, -0.8, 0, 0.08, seg=6, n=20)
        ring(M['brass'], pw + 0.05, ph + 0.05, 0.36, 0.09, -0.30, -0.18, 0.04)
        ring(M['brass'], pw - 0.16, ph - 0.16, 0.28, 0.05, -0.02, 0.055, 0.025)
        slab(M['teal'], pw - 0.24, ph - 0.24, 0.24, -0.02, 0.02, 0.012)
        ring(M['led'], pw + 0.02, ph + 0.02, 0.35, 0.04, -0.62, -0.57, 0.01)
        for sx in (-1, 1):
            for sy in (-1, 1):
                screw(sx * (pw / 2 - 0.045 - 0.1), sy * (ph / 2 - 0.045 - 0.1), 0.0, 0.03, M['brassd'])
        xs = [-2 * gap - (big - r), -gap - (big - r) * 0.7, 0, gap + (big - r) * 0.7, 2 * gap + (big - r)]
        for n, x in zip(('home', 'undo', 'hint', 'restart', 'pause'), xs):
            button(x, 0.02 if n != 'hint' else 0.03, big if n == 'hint' else r, n, m)


def legs(x, ztop, y=-0.2):
    for k in (-1, 1):
        box(M['alu'], (0.5, 0.9, ztop), (k * x, y + 0.3, ztop / 2), 0.06)
        box(M['teal'], (0.3, 0.06, ztop * 0.7), (k * x, y - 0.16, ztop * 0.5), 0.02)
        box(M['brass'], (0.78, 1.3, 0.14), (k * x, y + 0.2, 0.07), 0.05)
        box(M['led'], (0.8, 1.32, 0.025), (k * x, y + 0.2, 0.155), 0)
        for q in (-0.28, 0.28):
            with at(T4((k * x + q, y - 0.32, 0.14))):
                lathe(M['brassd'], [(0.07, 0), (0.07, 0.05), (0.04, 0.07)], 6, False)


def drum(x, y, dw, dh, z):
    """Counter wheel behind a window, axis across."""
    R = dh * 0.62
    with at(T4((x, y, z - R)) @ R4(math.pi / 2, 4, 'Y')):
        with at(T4((0, 0, -dw / 2))):
            lathe(M['enamel'], [(R, 0), (R, dw)], 64)
    for k in (-1, 1):
        slab(M['dark'], 0.02, dh, 0.005, z - 0.5, z - 0.02, 0.002, x + k * dw / 2, y)


def tally_desktop():
    cx, zc, y0 = -4.98, 4.62, -0.25
    m = face(cx, y0, zc)
    tw, th = 2.12, 3.1
    with at(m):
        slab(M['brassd'], tw + 0.06, th + 0.06, 0.38, -0.55, -0.1, 0.05, n=20)
        slab(M['alu'], tw, th, 0.36, -0.4, 0.06, 0.07, n=20)
        ring(M['brass'], tw - 0.02, th - 0.02, 0.35, 0.13, 0.0, 0.14, 0.05, n=20)
        slab(M['teal'], tw - 0.27, th - 0.27, 0.24, 0.0, 0.08, 0.01)
        ring(M['led'], tw + 0.03, th + 0.03, 0.37, 0.05, -0.26, -0.22, 0.01, n=20)
        for sx in (-1, 1):
            for sy in (-1, 1):
                screw(sx * (tw / 2 - 0.17), sy * (th / 2 - 0.17), 0.12, 0.05, M['brassd'])
        # window with two wheels
        wy, ww, wh = 0.33, 1.44, 1.22
        ring(M['brass'], ww + 0.2, wh + 0.2, 0.2, 0.13, 0.05, 0.24, 0.06, 0, wy)
        slab(M['dark'], ww, wh, 0.1, 0.02, 0.09, 0.004, 0, wy)
        for k in (-1, 1):
            drum(k * 0.365, wy, 0.69, wh, 0.34)
            mark(f'drum{(k + 1) // 2}', *(m @ V((k * 0.365, wy, 0.33))), 0.69, wh)
        mark('tallyTitle', *(m @ V((0, 1.18, 0.1))), 1.6, 0.4)
        # three lamps
        for k in range(3):
            x, y = (k - 1) * 0.56, -0.66
            with at(T4((x, y, 0.06))):
                lathe(M['brass'], [(0.265, 0), (0.265, 0.08), (0.245, 0.12), (0.215, 0.10), (0.205, 0.03)], 36)
                lathe(M['navy'], [(0.21, 0.0), (0.21, 0.03)], 36)
            star(gold, 0.185, 0.09, 0.15, 0.07, x, y)
            mark(f'star{k}', *(m @ V((x, y, 0.2))), 0.4)
        slab(M['enamel'], 1.5, 0.34, 0.1, 0.05, 0.13, 0.03, 0, -1.16)
        for sx in (-1, 1):
            screw(sx * 0.67, -1.16, 0.13, 0.03, M['brassd'])
        mark('goal', *(m @ V((0, -1.16, 0.13))), 1.5, 0.34)
    for dz in (-0.75, 0.75):                              # brackets to the machine
        rod(M['brass'], 0.10, (cx + tw / 2 - 0.1, y0 + 0.35, zc + dz), (-w / 2 - fb + 0.1, 0.3, zc + dz))
        rod(M['aludark'], 0.16, (cx + tw / 2 + 0.22, y0 + 0.35, zc + dz), (cx + tw / 2 + 0.36, y0 + 0.35, zc + dz))
    cable(M['dark'], [(cx, y0 + 0.3, zc - th / 2), (cx + 0.1, y0 + 0.3, zc - th / 2 - 0.5), (cx + 0.9, 0.2, zc - th / 2 - 0.75), (-w / 2 - 0.2, 0.3, zc - th / 2 - 0.35)], 0.05)
    cable(M['brassd'], [(cx - 0.3, y0 + 0.3, zc - th / 2), (cx - 0.2, y0 + 0.3, zc - th / 2 - 0.8), (cx + 0.9, 0.3, zc - th / 2 - 1.1), (-w / 2 - 0.1, 0.4, zc - th / 2 - 0.8)], 0.035)


def tally_phone():
    zt = bz + h / 2 + fb                                 # top of the machine
    m = face(-0.62, -0.45, zt + 1.02)
    tw, th = 4.0, 1.86
    with at(m):
        slab(M['brassd'], tw + 0.06, th + 0.06, 0.34, -0.5, -0.1, 0.05, n=20)
        slab(M['alu'], tw, th, 0.32, -0.4, 0.06, 0.07, n=20)
        ring(M['brass'], tw - 0.02, th - 0.02, 0.31, 0.11, 0.0, 0.13, 0.045, n=20)
        slab(M['teal'], tw - 0.23, th - 0.23, 0.22, 0.0, 0.08, 0.01)
        for sx in (-1, 1):
            for sy in (-1, 1):
                screw(sx * (tw / 2 - 0.15), sy * (th / 2 - 0.15), 0.11, 0.045, M['brassd'])
        wx, ww, wh, wy = -0.98, 1.36, 1.02, -0.17
        ring(M['brass'], ww + 0.17, wh + 0.17, 0.18, 0.11, 0.05, 0.22, 0.05, wx, wy)
        slab(M['dark'], ww, wh, 0.1, 0.02, 0.09, 0.004, wx, wy)
        for k in (-1, 1):
            drum(wx + k * 0.345, wy, 0.65, wh, 0.32)
            mark(f'drum{(k + 1) // 2}', *(m @ V((wx + k * 0.345, wy, 0.31))), 0.65, wh)
        for k in range(3):
            x, y = 0.28 + k * 0.58, 0.25
            with at(T4((x, y, 0.06))):
                lathe(M['brass'], [(0.28, 0), (0.28, 0.08), (0.26, 0.12), (0.23, 0.10), (0.22, 0.03)], 36)
                lathe(M['navy'], [(0.22, 0.0), (0.22, 0.03)], 36)
            star(gold, 0.20, 0.09, 0.15, 0.07, x, y)
            mark(f'star{k}', *(m @ V((x, y, 0.2))), 0.4)
        slab(M['enamel'], 1.72, 0.46, 0.12, 0.05, 0.13, 0.03, 0.86, -0.38)
        mark('goal', *(m @ V((0.86, -0.38, 0.13))), 1.72, 0.46)
    for k in (-1, 1):
        rod(M['brass'], 0.12, (-0.62 + k * 1.4, -0.1, zt - 0.2), (-0.62 + k * 1.4, -0.1, zt + 0.5))
    mark('tallyTitle', *(m @ V((-0.98, 0.60, 0.1))), 1.3, 0.3)


gold = ramp_by_height(mat('gold', (1, 0.6, 0.05), 0.12, 0.25, 1.0), [(0, (1.0, 0.42, 0.02)), (0.6, (1.0, 0.66, 0.08)), (1, (1.0, 0.80, 0.25))], 0.26)


def sign(name, x, z, sw, sh_, y=-0.2, up=3.0):
    m = face(x, y, z)
    with at(m):
        slab(M['brassd'], sw + 0.05, sh_ + 0.05, sh_ * 0.33, -0.2, -0.06, 0.03)
        slab(M['brass'], sw, sh_, sh_ * 0.32, -0.12, 0.02, 0.04)
        slab(M['enamel'], sw - 0.13, sh_ - 0.13, sh_ * 0.25, 0.0, 0.05, 0.025)
        for k in (-1, 1):
            screw(k * (sw / 2 - 0.15), 0, 0.05, 0.035, M['brassd'])
    for k in (-1, 1):
        xx = x + k * (sw / 2 - 0.28)
        rod(M['brass'], 0.028, (xx, y + 0.06, z + sh_ / 2), (xx, y + 0.06, z + up))
        rod(M['brassd'], 0.06, (xx, y + 0.06, z + sh_ / 2 - 0.05), (xx, y + 0.06, z + sh_ / 2 + 0.08))
    if name == 'coins':
        with at(m):
            coin(-sw / 2 + 0.12, 0, 0.06, sh_ * 0.46)
    mark(name, *(m @ V((0, 0, 0.05))), sw, sh_)


def coin(x, y, z, r):
    with at(T4((x, y, z))):
        lathe(gold, [(r * 0.96, 0), (r, 0.015), (r, 0.06), (r * 0.94, 0.085), (r * 0.86, 0.085), (r * 0.80, 0.055), (0.001, 0.055)], 48)
        lathe(M['brassd'], [(r * 0.80, 0.05), (r * 0.80, 0.06)], 48)
        star(gold, r * 0.60, 0.05, 0.085, 0.025)


def portal(side, z, pw=1.5):
    """The side of the machine a belt comes out of."""
    x = side * (w / 2 + fb)
    box(M['alu'], (0.9, 1.9, 1.5), (x + side * 0.15, 0.75, z + 0.35), 0.1)
    box(M['brass'], (0.22, 1.98, 1.58), (x + side * 0.56, 0.75, z + 0.35), 0.07)
    box(M['dark'], (0.1, 1.5, 1.1), (x + side * 0.65, 0.75, z + 0.35), 0.02)
    for k in range(7):
        box(M['rubber'], (0.03, 0.18, 0.85), (x + side * 0.70, 0.15 + k * 0.2, z + 0.5), 0.01)
    box(M['teal'], (0.5, 0.04, 0.5), (x + side * 0.15, -0.22, z + 0.35), 0.03)
    box(M['led'], (0.34, 0.05, 0.05), (x + side * 0.15, -0.24, z + 0.50), 0.01)
    for k in range(4):
        box(M['dark'], (0.34, 0.05, 0.03), (x + side * 0.15, -0.24, z + 0.40 - k * 0.08), 0)
    for qx in (-0.36, 0.36):
        for qz in (-0.3, 0.95):
            with at(face(x + side * 0.15 + qx, -0.2, z + qz, 0)):
                screw(0, 0, 0, 0.04, M['brassd'])


def gauge(x, y, z, r):
    with at(face(x, y, z, 0)):
        lathe(M['brass'], [(r * 0.9, -0.25), (r, -0.2), (r, 0.02), (r * 0.96, 0.06), (r * 0.86, 0.06), (r * 0.82, 0.02)], 40)
        lathe(M['enamel'], [(r * 0.84, 0.0), (r * 0.84, 0.035)], 40)
        for i in range(9):
            a = math.radians(-40 + i * 32.5)
            stroke(M['navy'], [(r * 0.62 * math.cos(a), r * 0.62 * math.sin(a)), (r * 0.74 * math.cos(a), r * 0.74 * math.sin(a))], r * 0.05, 0.03, 0.042)
        stroke(M['red'], [(0, 0), (r * 0.5, r * 0.42)], r * 0.08, 0.03, 0.05)
        lathe(M['brass'], [(r * 0.12, 0.02), (r * 0.12, 0.06), (0.001, 0.07)], 20)


def plumbing():
    """Pipes, a gauge and a beacon on the right side of the machine."""
    x0 = w / 2 + fb
    for dx, r, m, z0, z1 in ((0.16, 0.085, 'brass', 2.6, 6.2), (0.38, 0.06, 'alu', 2.6, 5.2)):
        x, y = x0 + dx, 0.35
        tubes(M[m], [[(x, y, z0), (x, y, z1), (x - 0.02, y, z1 + 0.12), (x - 0.1, y, z1 + 0.2), (x - 0.5, y, z1 + 0.22)]], r, True, 5)
        for z in (z0 + 0.25, (z0 + z1) / 2, z1 - 0.2):
            rod(M['brassd'], r * 1.5, (x, y, z - 0.07), (x, y, z + 0.07))
            box(M['aludark'], (dx + 0.1, 0.1, 0.06), (x - dx / 2, y, z), 0.01)
    gauge(x0 + 0.27, 0.0, 4.3, 0.24)
    gauge(x0 + 0.27, 0.05, 3.45, 0.18)
    with at(T4((x0 - 1.1, 0.35, bz + h / 2 + fb))):
        lathe(M['brass'], [(0.2, 0), (0.2, 0.1), (0.16, 0.12)], 28)
        lathe(M['bulb'], [(0.13, 0.1), (0.14, 0.25), (0.09, 0.34), (0.001, 0.37)], 24)


# ------------------------------------------------------------ the hall
def arch(half, rise, top, n=44, p=0.9):
    pts = [(-half, 0), (-half, rise * 0.5), (-half, rise)]
    for i in range(1, n):
        t = math.pi * (1 - i / n)
        pts.append((math.copysign(abs(math.cos(t)) ** p, math.cos(t)) * half, rise + abs(math.sin(t)) ** p * (top - rise)))
    return pts + [(half, rise), (half, rise * 0.5), (half, 0)]


def floor():
    m = mat('floor', (0.62, 0.56, 0.48), 0.14, 0, 0.6)
    t = m.node_tree
    p = t.nodes['Principled BSDF']
    tc, n, r, b, mx, r2 = (t.nodes.new('ShaderNode' + k) for k in ('TexCoord', 'TexNoise', 'ValToRGB', 'TexBrick', 'Mix', 'MapRange'))
    n.inputs['Scale'].default_value, n.inputs['Detail'].default_value = 1.3, 8
    r.color_ramp.elements[0].position, r.color_ramp.elements[0].color = 0.2, (0.46, 0.41, 0.37, 1)
    r.color_ramp.elements[1].position, r.color_ramp.elements[1].color = 0.8, (0.60, 0.54, 0.48, 1)
    b.offset = 0
    b.inputs['Color1'].default_value = b.inputs['Color2'].default_value = (1, 1, 1, 1)
    b.inputs['Mortar'].default_value = (0.35, 0.32, 0.3, 1)
    b.inputs['Scale'].default_value, b.inputs['Mortar Size'].default_value = 1, 0.012
    b.inputs['Brick Width'].default_value = b.inputs['Row Height'].default_value = 2.4
    mx.data_type, mx.blend_type = 'RGBA', 'MULTIPLY'
    mx.inputs[0].default_value = 1
    r2.inputs['To Min'].default_value, r2.inputs['To Max'].default_value = 0.06, 0.26
    t.links.new(tc.outputs['Object'], n.inputs['Vector']); t.links.new(tc.outputs['Object'], b.inputs['Vector'])
    t.links.new(n.outputs[0], r.inputs[0]); t.links.new(n.outputs[0], r2.inputs[0])
    t.links.new(r.outputs[0], mx.inputs[6]); t.links.new(b.outputs[0], mx.inputs[7])
    t.links.new(mx.outputs[2], p.inputs['Base Color']); t.links.new(r2.outputs[0], p.inputs['Roughness'])
    box(m, (300, 300, 0.1), (0, 100, -0.05), 0)


def rack(x, y, turn, rnd, levels=3, long=4.6):
    with at(T4((x, y, 0)) @ R4(math.radians(turn), 4, 'Z')):      # front faces -y
        for z in [0.25 + 1.55 * i for i in range(levels)]:
            box(M['brassd'], (long, 1.2, 0.1), (0, 0, z), 0.02)
            box(M['orange'], (long, 0.06, 0.16), (0, -0.6, z), 0.02)
            q = -long / 2 + 0.2
            while q < long / 2 - 0.7:
                s = rnd.uniform(0.6, 1.15)
                if rnd.random() < 0.88:
                    with at(T4((q + s / 2, 0, z + 0.05))):
                        carton(s, 0.9, rnd.uniform(0.5, 1.15), M[rnd.choice(('kraft', 'kraft', 'kraft2', 'kraft2', 'white', 'teal', 'orange'))], seed=rnd.randrange(9999))
                q += s + 0.1
        for k in (-1, 1):
            for d in (-0.55, 0.55):
                box(M['rack'], (0.13, 0.13, 1.55 * levels + 0.4), (k * long / 2, d, (1.55 * levels + 0.4) / 2), 0.02)


def lamp(x, y, z, top):
    with at(T4((x, y, z))):
        lathe(M['brass'], [(0.62, 0), (0.64, 0.03), (0.55, 0.22), (0.30, 0.42), (0.12, 0.5), (0.10, 0.7), (0.05, 0.75)], 32)
        lathe(M['bulb'], [(0.5, 0.04), (0.5, 0.06)], 24)
    rod(M['dark'], 0.025, (x, y, z + 0.7), (x, y, top))


def hall():
    half, rise, top, end = C['half'], C['rise'], C['top'], C['end']
    step = 6.0 if DESK else 4.5
    rnd = random.Random(11)
    floor()
    with at(T4((1.2 if DESK else 0, 0, 0)) @ R4(math.radians(C['yaw']), 4, 'Z')):
        outer, inner = arch(half, rise, top), arch(half - 0.75, rise, top - 0.75)
        ys = [-8 + i * step for i in range(int((end + 8) / step) + 1)]
        for y in ys:
            tubes(M['steel'], [[(x, y, z) for x, z in outer]], 0.16)
            tubes(M['steel'], [[(x, y, z) for x, z in inner]], 0.12)
            zig = []
            for i, (a, b) in enumerate(zip(outer, inner)):
                q = a if i % 2 else b
                zig.append((q[0], y, q[1]))
            tubes(M['steel'], [zig], 0.06, False)
            for k in (-1, 1):
                box(M['teal'], (1.5, 0.8, 1.1), (k * (half - 0.38), y, 0.55), 0.05)
                box(M['brass'], (1.56, 0.86, 0.10), (k * (half - 0.38), y, 1.1), 0.03)
        for i in range(2, len(outer) - 2, 4):
            tubes(M['steel'], [[(outer[i][0], -8, outer[i][1]), (outer[i][0], end, outer[i][1])]], 0.07)
        for k in (-1, 1):                               # glass walls
            box(M['cream'], (0.3, end + 8, 1.0), (k * half, end / 2 - 4, 0.5), 0.03)
            box(M['brass'], (0.36, end + 8, 0.08), (k * half, end / 2 - 4, 1.03), 0.02)
            for z in (2.4, 3.8, 5.2):
                if z < rise + 0.5:
                    tubes(M['steel'], [[(k * half, -8, z), (k * half, end, z)]], 0.05)
            y = -8
            while y < end:
                tubes(M['steel'], [[(k * half, y, 1), (k * half, y, rise + 0.2)]], 0.035)
                y += step / 4
        fan(end, half, rise, top)
        for y in ys[1:]:
            for k in (-1, 1) if y > step + 3 else ():
                lamp(k * half * 0.42, y - step / 2, top - 2.9 if DESK else top - 5.2, top)
        if DESK:
            belt_parcels = lambda n, gap, s0: [(s0 + i * gap + rnd.uniform(-0.4, 0.4), (rnd.uniform(0.7, 1.0), rnd.uniform(0.7, 0.95), rnd.uniform(0.5, 0.9)), rnd.uniform(-14, 14) + 90) for i in range(n)]
            conveyor((4.2, 5.5), (4.2, 50), 1.6, 1.2, parcels=belt_parcels(20, 2.1, 0.8))
            conveyor((-3.2, 8), (-3.2, 50), 1.6, 1.2, parcels=belt_parcels(18, 2.2, 1.2))
            conveyor((-7.2, 4.5), (-7.2, 50), 1.6, 1.5, parcels=belt_parcels(18, 2.2, 0.8))
            for y in (9, 17, 25, 35, 45):
                rack(9.6, y, -62, rnd)
            for y in (6.5, 13.5, 21, 30):
                rack(-10.2, y, 62, rnd, 3)
            robot((6.6, 16, 0.0), [(6.6, 16, 1.6), (6.0, 16, 3.6), (4.9, 16, 4.1), (4.4, 16, 3.5)], r=0.42)
            robot((1.6, 26, 0.0), [(1.6, 26, 1.6), (2.4, 26, 3.6), (3.6, 26, 4.1), (4.2, 26, 3.5)], r=0.42)
            robot((-5.2, 13, 0.0), [(-5.2, 13, 1.6), (-5.8, 13, 3.6), (-6.8, 13, 4.1), (-7.2, 13, 3.6)], r=0.42)
            for x, y in ((6.9, 9.5), (6.6, 12.4), (1.6, 18), (-5.0, 8.4), (-9.5, 9.8)):
                box(M['kraft2'], (1.9, 1.5, 0.16), (x, y, 0.1), 0.02)
                for i in range(2):
                    for j in range(2):
                        for q in range(rnd.randrange(1, 4)):
                            with at(T4((x - 0.45 + i * 0.9, y - 0.36 + j * 0.72, 0.18 + q * 0.6))):
                                carton(0.86, 0.68, 0.58, seed=rnd.randrange(999))
        else:
            for k in (-1, 1):
                conveyor((k * 5.0, 4), (k * 5.0, 20), 1.6, 1.4, parcels=[(1 + 2 * i, (0.9, 0.8, 0.7), 90) for i in range(7)])
        for k in (-1, 1):
            box(mat('lane', (0.95, 0.62, 0.10), 0.35), (0.12, end, 0.012), (k * 2.2, end / 2 + 2, 0.004), 0)


def fan(y, half, rise, top):
    """The great arched window at the end: spokes, rings, the sun behind it."""
    for scale in (1.0, 0.72, 0.44):
        a = arch(half * scale, rise, rise + (top - rise) * scale)
        tubes(M['steel'], [[(x, y, z) for x, z in a]], 0.16 if scale == 1 else 0.09)
    for i in range(1, 12):
        t = math.pi * i / 12
        tubes(M['steel'], [[(half * 0.2 * math.cos(t), y, rise + (top - rise) * 0.2 * math.sin(t)), (half * math.cos(t), y, rise + (top - rise) * math.sin(t))]], 0.06)
    tubes(M['steel'], [[(-half, y, rise), (half, y, rise)], [(-half, y, rise * 0.5), (half, y, rise * 0.5)]], 0.12)
    x = -half
    while x <= half:
        tubes(M['steel'], [[(x, y, 0), (x, y, rise)]], 0.06)
        x += half / 6
    rnd = random.Random(5)
    for i in range(70):                                 # the town in the haze
        a = rnd.uniform(-1.25, 1.25)
        d = rnd.uniform(90, 170)
        hh = rnd.uniform(5, 22) * d / 120
        box(M['city'], (rnd.uniform(5, 10), 6, hh), (d * math.sin(a), y + d * math.cos(a), hh / 2), 0)


# ------------------------------------------------------------ green and foreground
def gltf(name):
    old = set(scene.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(PH, name, name + '.gltf'))
    new = [o for o in scene.objects if o not in old]
    mesh = [o for o in new if o.type == 'MESH']
    for o in mesh:
        o.hide_render = True
    return mesh


def instance(src, matrix):
    for s in src:
        o = bpy.data.objects.new('leaf', s.data)
        o.matrix_world = matrix @ s.matrix_world
        scene.collection.objects.link(o)


# ------------------------------------------------------------ light and camera
def sky():
    wd = bpy.data.worlds.new('sky')
    scene.world = wd
    wd.use_nodes = True
    t = wd.node_tree
    bg = t.nodes['Background']
    tc, sep, r = (t.nodes.new('ShaderNode' + k) for k in ('TexCoord', 'SeparateXYZ', 'ValToRGB'))
    t.links.new(tc.outputs['Generated'], sep.inputs[0]); t.links.new(sep.outputs['Z'], r.inputs[0]); t.links.new(r.outputs[0], bg.inputs[0])
    e = r.color_ramp.elements
    stops = [(0.0, (1.0, 0.56, 0.20)), (0.06, (1.0, 0.68, 0.34)), (0.16, (0.92, 0.80, 0.66)), (0.32, (0.36, 0.66, 0.92)), (1.0, (0.12, 0.40, 0.85))]
    while len(e) < len(stops):
        e.new(0.5)
    for q, (pos, col) in zip(e, stops):
        q.position, q.color = pos, (*col, 1)
    bg.inputs[1].default_value = 1.0


def area(loc, to, size, power, color, size_y=None, spec=True):
    l = bpy.data.lights.new('a', 'AREA')
    l.energy, l.size, l.color = power, size, color
    if size_y:
        l.shape, l.size_y = 'RECTANGLE', size_y
    o = bpy.data.objects.new('a', l)
    o.location = loc
    o.rotation_euler = (V(to) - V(loc)).to_track_quat('-Z', 'Y').to_euler()
    o.visible_camera = False
    o.visible_glossy = spec
    scene.collection.objects.link(o)
    return o


def lights():
    sky()
    yaw = math.radians(C['yaw'])
    s = bpy.data.lights.new('sun', 'SUN')
    s.energy, s.color, s.angle = 7.0, (1.0, 0.70, 0.38), math.radians(0.9)
    o = bpy.data.objects.new('sun', s)
    d = V((-0.55, -0.80, -0.50)) if DESK else V((-0.25, -0.85, -0.45))
    o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    scene.collection.objects.link(o)
    mid = (0, 0, bz)
    area((-5.5, -8.5, bz + 6.5), mid, 4.5, 480, (1.0, 0.88, 0.70))                # key: the skylight over the player's left shoulder
    area((6.5, -8, bz + 1), mid, 6, 110, (0.72, 0.86, 1.0))                       # cool fill from the right
    area((-2.5, -3.2, bz + 5.2), mid, 7, 100, (1.0, 0.95, 0.85), 0.7)             # a strip for the sheen on glass and metal
    area((1.5, -9, cz - 2.5), (0, 0, bz), 5, 30, (1.0, 0.82, 0.6))                # bounce from the floor
    area((0, 2.5, bz + 5.5), (0, 0, bz + 2), 8, 260, (1.0, 0.72, 0.4), 2)         # sun on the top of the machine


def panes():
    m = glow('pane', (1.0, 0.97, 0.90), 9)
    for i in range(3):
        for j in range(4):
            x, z = -6.6 + i * 1.5 + j * 0.45, bz + 0.4 + j * 1.7
            me = bpy.data.meshes.new('pane')
            me.from_pydata([(x, -14, z), (x + 1.25, -14, z), (x + 1.65, -14, z + 1.5), (x + 0.4, -14, z + 1.5)], [], [(0, 1, 2, 3)])
            place(me, m, False, False)
    m = glow('pane2', (0.85, 0.95, 1.0), 4)
    for k, wd in ((0, 0.7), (1.0, 0.25)):
        me = bpy.data.meshes.new('pane')
        me.from_pydata([(2.2 + k, -14, bz - 4.2), (2.2 + k + wd, -14, bz - 4.2), (4.2 + k + wd, -14, bz - 0.6), (4.2 + k, -14, bz - 0.6)], [], [(0, 1, 2, 3)])
        place(me, m, False, False)


def camera():
    cam = bpy.data.cameras.new('cam')
    o = bpy.data.objects.new('cam', cam)
    scene.collection.objects.link(o)
    scene.camera = o
    o.location, o.rotation_euler = (0, -D, cz), (math.pi / 2, 0, 0)
    cam.sensor_fit = 'HORIZONTAL' if W > H else 'VERTICAL'
    cam.sensor_width = cam.sensor_height = 36
    cam.lens = 36 * D / (max(W, H) / P)
    cam.clip_end = 500
    cam.dof.use_dof = True
    cam.dof.focus_distance = D - 0.2
    cam.dof.aperture_fstop = cam.lens / 1000 / 0.07
    r = scene.render
    r.engine = 'CYCLES'
    k = (1 if DESK else 2) * SCALE
    r.resolution_x, r.resolution_y = round(W * k), round(H * k)
    c = scene.cycles
    c.device = 'CPU'
    r.threads_mode, r.threads = 'FIXED', 5
    c.samples, c.use_adaptive_sampling, c.adaptive_threshold, c.adaptive_min_samples = max(12, int(192 * Q)), True, 0.03 / max(Q, 0.2), 24 if Q > 0.5 else 8
    c.use_denoising, c.denoiser = True, 'OPENIMAGEDENOISE'
    c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transmission_bounces = 6, 3, 4, 6
    c.transparent_max_bounces = 12
    c.caustics_reflective = c.caustics_refractive = False
    c.sample_clamp_indirect, c.blur_glossy = 6, 0.5
    r.use_persistent_data = False


def game():
    with at(B):
        frame(w, h, 0.6)
        wells()
        ring(rimline, w - 0.34, h - 0.34, 0.46, 0.014, -0.005, 0.005, 0.003, n=24)
        for r in range(rows):
            for c in range(cols):
                x, y = cell(c, r)
                slab(well, 0.80, 0.80, 0.15, -0.14, -0.112, 0.01, x, y, seg=2)
                ring(rimline, 0.945, 0.945, 0.222, 0.016, -0.01, 0.006, 0.004, x, y)
        play()
    zb = bz - h / 2 - fb
    if DESK:
        console(0.98, 5.0, 0.96, 0.275, 0.335, 0.92)
        legs(2.9, zb + 0.1)
        box(M['aludark'], (5.0, 0.6, 0.9), (0, 0.25, 1.1), 0.05)
        tally_desktop()
    else:
        console(1.36, 5.62, 1.16, 0.385, 0.45, 1.06)
        legs(2.2, zb)
        box(M['aludark'], (4.4, 0.6, 1.1), (0, 0.25, 1.6), 0.05)
        tally_phone()
    extras()
    for c in range(cols):
        for r in range(rows):
            x, y = cell(c, r)
            mark(f'cell{c}{r}', *(B @ V((x, y, 0))), 1)


def pill(x, y, pw, ph, name, m, cap='enamel', led='ledsoft'):
    """A long key of the console."""
    slab(M['brassd'], pw + 0.20, ph + 0.20, ph / 2 + 0.1, 0, 0.08, 0.03, x, y)
    ring(M['brass'], pw + 0.17, ph + 0.17, ph / 2 + 0.085, 0.085, 0.05, 0.15, 0.035, x, y)
    ring(M[led], pw + 0.03, ph + 0.03, ph / 2 + 0.015, 0.03, 0.05, 0.085, 0.004, x, y)
    slab(gold if cap == 'gold' else M[cap], pw, ph, ph / 2 - 0.01, 0.05, 0.30, 0.10, x, y, seg=8, n=20)
    mark(name, *(m @ V((x, y, 0.27))), pw, ph)


def panel(zc, pw, ph, keys, y=-0.75, sh=0.25):
    """The console with any keys: (kind, x, y, size..., name)."""
    m = face(0, y, zc, sh)
    with at(m):
        slab(M['alu'], pw, ph, 0.34, -0.8, 0, 0.08, seg=6, n=20)
        ring(M['brass'], pw + 0.05, ph + 0.05, 0.36, 0.09, -0.30, -0.18, 0.04)
        ring(M['brass'], pw - 0.16, ph - 0.16, 0.28, 0.05, -0.02, 0.055, 0.025)
        slab(M['teal'], pw - 0.24, ph - 0.24, 0.24, -0.02, 0.02, 0.012)
        ring(M['led'], pw + 0.02, ph + 0.02, 0.35, 0.04, -0.62, -0.57, 0.01)
        for k in keys:
            if k[0] == 'round':
                button(k[1], k[2], k[3], k[4], m)
            else:
                pill(k[1], k[2], k[3], k[4], k[5], m, k[6])


def waybill(x, y, pw, ph, turn):
    """Paper with a torn perforated edge, a fold and a brass clip."""
    with at(T4((x, y, 0.03)) @ R4(math.radians(turn), 4, 'Z')):
        pts, n = [], int(pw / 0.13)
        for i in range(n + 1):
            pts.append((-pw / 2 + pw * i / n, -ph / 2 + (0.05 if i % 2 else 0)))
        for i in range(n + 1):
            pts.append((pw / 2 - pw * i / n, ph / 2 - (0.05 if i % 2 else 0)))
        poly(mat('slip', (0.72, 0.55, 0.36), 0.7), [(a * 1.005 - 0.07, b - 0.08) for a, b in pts], 0.0, 0.02, 0.002)
        poly(mat('sheet', (0.90, 0.83, 0.70), 0.75, emit=0.10), pts, 0.03, 0.05, 0.002)
        for sx in (-1, 1):
            slab(M['brass'], 0.26, 0.40, 0.08, 0.02, 0.10, 0.03, sx * (pw / 2 - 0.34), ph / 2 - 0.04)
            screw(sx * (pw / 2 - 0.34), ph / 2 + 0.03, 0.10, 0.045, M['brassd'])


def bigstar(x, y, r, turn, z):
    with at(T4((x, y, z)) @ R4(math.radians(turn), 4, 'Z')):
        star(M['brassd'], r * 1.13, 0, 0.14, 0.02)
        star(M['ledsoft'], r * 1.05, 0.12, 0.155, 0.0)
        star(gold, r, 0.12, 0.30, r * 0.30)


SKIN['2'] = dict(stops=[(0, (0.62, 0.86, 1.0)), (0.5, (0.80, 0.62, 0.95)), (1, (1.0, 0.72, 0.62))], edge=(1.0, 0.95, 0.9), spill=(0.8, 0.6, 1.0))
SKIN['3'] = dict(stops=[(0, (0.72, 0.95, 1.0)), (0.5, (0.30, 0.72, 0.90)), (1, (0.12, 0.45, 0.68))], edge=(0.95, 1.0, 1.0), spill=(0.4, 0.85, 1.0))
SKIN['4'] = dict(stops=[(0, (1.0, 0.62, 0.06)), (0.5, (0.80, 0.30, 0.01)), (1, (0.40, 0.10, 0.0))], edge=(1.0, 0.82, 0.35), spill=(1.0, 0.5, 0.05))
SKIN['5'] = dict(stops=[(0, (0.16, 0.10, 0.28)), (0.5, (0.025, 0.018, 0.05)), (1, (0.008, 0.007, 0.015))], edge=(0.55, 0.42, 0.85), spill=(0.2, 0.1, 0.4))
for k in '2345':
    s = SKIN[k]
    s['body'] = ramp_by_height(mat('body' + k, (1, 1, 1), 0.08, 0, 1.0), s['stops'], 0.36)
    s['cap'] = ramp_by_height(mat('cap' + k, (1, 1, 1), 0.05, 0, 1.0), [(p, c) for p, c in zip((0, 0.5, 1), [s['stops'][1][1], s['stops'][1][1], s['stops'][0][1]])], 0.30)
    s['lip'], s['light'] = glow('lip' + k, s['edge'], 0.9), glow('spill' + k, s['spill'], 0.8)
    s['shade'] = mat('shade' + k, s['stops'][2][1], 0.3, 0, 0.5)
SKIN['1'] = SKIN['A']


def skin(k, x, y, s=1.0):
    d = SKIN[k]
    parcel(k, x, y, s, glyph='A')


TINT = {'1': ((0.20, 0.52, 0.70), (0.08, 0.30, 0.45)), '2': ((0.88, 0.46, 0.54), (0.60, 0.20, 0.30)), '3': ((0.22, 0.24, 0.30), (0.08, 0.09, 0.13)), '4': ((0.20, 0.52, 0.70), (0.08, 0.30, 0.45))}


def miniboard(k, x, y, s=1.0):
    top, deep = (ramp_by_height(mat('mb' + k + str(n), c, 0.07, 0, 1.0), [(0, tuple(v * 0.8 for v in c)), (1, tuple(min(1, v * 1.25) for v in c))], 0.25) for n, c in enumerate(TINT[k]))
    with at(T4((x, y, 0))):
        slab(M['aludark'], 1.06 * s, 0.94 * s, 0.22 * s, 0.0, 0.12, 0.03)
        ring(M['brass'] if k == '4' else M['alu'], 1.1 * s, 0.98 * s, 0.24 * s, (0.15 if k == '4' else 0.10) * s, 0.04, 0.24, 0.05)
        ring(M['brass'], 0.9 * s, 0.78 * s, 0.15 * s, 0.03, 0.1, 0.25, 0.012)
        slab(top, 0.9 * s, 0.78 * s, 0.14 * s, 0.08, 0.17, 0.02)
        for a in (-1, 1):
            for b in (-1, 1):
                slab(deep, 0.33 * s, 0.28 * s, 0.07 * s, 0.15, 0.175, 0.004, a * 0.2 * s, b * 0.17 * s)
                ring(rimline, 0.35 * s, 0.30 * s, 0.08 * s, 0.012, 0.16, 0.182, 0.003, a * 0.2 * s, b * 0.17 * s)


def extras():
    """What stands around the machine on every screen."""
    if DESK:
        portal(1, 1.75); portal(-1, 1.75)
        plumbing()
        conveyor((w / 2 + fb + 0.5, 0.75), (11, -1.6), 1.5, 1.75, parcels=[(0.9, (0.8, 0.75, 0.62), 96), (2.6, (0.95, 0.85, 0.8), 84)])
        conveyor((-w / 2 - fb - 0.5, 0.75), (-12, 2.8), 1.5, 1.75, parcels=[(0.8, (0.8, 0.8, 0.6), 85), (2.5, (0.95, 0.9, 0.75), 99)])
        for (x, y, t, *q) in ((-5.5, -1.3, 14, 1.0, 0.9, 0.78), (-4.5, -0.9, -10, 0.75, 0.75, 0.55), (-5.3, -1.2, -6, 0.7, 0.65, 0.5, 0.78), (4.75, -0.8, -12, 0.95, 0.85, 0.7)):
            with at(T4((x, y, q[3] if len(q) > 3 else 0)) @ R4(math.radians(t), 4, 'Z')):
                carton(*q[:3], seed=int(abs(x) * 13))
        robot((7.1, 0.9, 6.6), [(6.3, 0.5, 6.4), (5.2, 0.0, 6.55), (4.45, -0.6, 6.05), (4.45, -0.6, 5.75)], r=0.42)
        sign('level', -5.15, 7.48, 2.1, 0.62)
        sign('coins', 5.35, 7.48, 1.6, 0.62)
    else:
        sign('level', -1.72, 12.0, 2.3, 0.72)
        sign('coins', 2.05, 12.0, 1.6, 0.72)
        robot((3.9, 0.9, 11.4), [(3.4, 0.6, 11.2), (2.9, 0.2, 11.4), (2.4, -0.3, 10.95), (2.38, -0.4, 10.65)], r=0.30)


def result():
    zb = bz - h / 2 - fb
    with at(B):
        frame(w, h, 0.6)
        slab(glass, w - 0.1, h - 0.1, 0.56, -0.4, 0, 0.11, seg=8, n=24)
        for k in range(int(h / 0.5)):                   # fine lines in the glass
            slab(rimline, w - 1.0, 0.008, 0.003, -0.01, 0.003, 0.001, 0, -h / 2 + 0.5 + k * 0.5, seg=1)
        if DESK:
            waybill(0, -0.83, 5.0, 3.0, -1.0)
            bigstar(-1.85, 1.55, 0.78, 14, 0.12); bigstar(1.85, 1.55, 0.78, -14, 0.12); bigstar(0, 1.80, 1.06, 0, 0.26)
            mark('sheet', *(B @ V((0, -0.83, 0.05))), 5.0, 3.0)
            skin('2', -1.95, -1.84, 0.62)
        else:
            waybill(0, -1.12, 4.75, 4.0, -1.0)
            bigstar(-1.55, 1.95, 0.74, 14, 0.12); bigstar(1.55, 1.95, 0.74, -14, 0.12); bigstar(0, 2.35, 1.04, 0, 0.26)
            mark('sheet', *(B @ V((0, -1.12, 0.05))), 4.75, 4.0)
            skin('2', -1.76, -2.60, 0.60)
    if DESK:
        panel(0.98, 5.9, 1.12, [('round', -2.45, 0.0, 0.25, 'again'), ('round', -1.74, 0.0, 0.25, 'levels'), ('pill', 0.10, 0.0, 2.66, 0.76, 'next', 'gold'), ('pill', 2.22, 0.0, 1.04, 0.52, 'twice', 'enamel')])
        legs(2.9, zb + 0.1)
        box(M['aludark'], (5.0, 0.6, 0.9), (0, 0.25, 1.1), 0.05)
        tally_desktop()
    else:
        panel(zb - 0.98, 5.62, 2.1, [('pill', 0, 0.46, 4.8, 0.74, 'next', 'gold'), ('round', -2.1, -0.46, 0.36, 'again'), ('round', -1.1, -0.46, 0.36, 'levels'), ('pill', 1.1, -0.46, 2.6, 0.70, 'twice', 'enamel')])
        legs(2.2, zb)
        box(M['aludark'], (4.4, 0.6, 1.1), (0, 0.25, zb - 0.5), 0.05)
    extras()


def shop():
    zb = bz - h / 2 - fb
    back = ramp_by_height(mat('velvet', (0.05, 0.2, 0.24), 0.6), [(0, (0.015, 0.11, 0.14)), (1, (0.05, 0.28, 0.32))], 0.12)
    with at(B):
        frame(w, h, 0.6)
        slab(back, w - 0.02, h - 0.02, 0.6, -0.5, -0.36, 0.02, n=24)
        rows_ = [(1.20, -1.24)] if DESK else [(1.45, -1.35)]
        (ya, yb), = rows_
        for y, n, gap in ((ya, 5, 1.16 if DESK else 1.0), (yb, 4, 1.42 if DESK else 1.24)):
            yl = y - 0.64
            slab(M['brass'], w - 0.1, 0.10, 0.03, -0.5, 0.36, 0.03, 0, yl)
            slab(M['cream'], w - 0.14, 0.04, 0.01, -0.5, 0.30, 0.01, 0, yl + 0.06)
            slab(M['led'], w - 0.5, 0.03, 0.01, 0.0, 0.08, 0.004, 0, yl - 0.07)
            for i in range(n):
                x = (i - (n - 1) / 2) * gap
                slab(M['enamel'], 0.82, 0.36, 0.09, 0.34, 0.42, 0.025, x, yl - 0.20)
                ring(M['brass'], 0.86, 0.40, 0.10, 0.035, 0.34, 0.43, 0.012, x, yl - 0.20)
                for sx in (-1, 1):
                    rod(M['brassd'], 0.018, (x + sx * 0.3, yl - 0.02, 0.38), (x + sx * 0.3, yl - 0.1, 0.38), 10)
                mark(f"name{'p' if n == 5 else 'b'}{i}", *(B @ V((x, yl - 0.56, -0.3))))
                if n == 5:
                    skin('12345'[i], x, y - 0.06, 0.94 if DESK else 0.90)
                    mark(f'tagp{i}', *(B @ V((x, yl - 0.20, 0.42))), 0.82, 0.36)
                    mark(f'itemp{i}', *(B @ V((x, y - 0.06, 0.2))), 0.98, 1.0)
                else:
                    miniboard('1234'[i], x, y - 0.06, 1.0 if DESK else 0.98)
                    mark(f'tagb{i}', *(B @ V((x, yl - 0.20, 0.42))), 0.82, 0.36)
                    mark(f'itemb{i}', *(B @ V((x, y - 0.06, 0.2))), 1.1, 1.0)
            mark('rowp' if n == 5 else 'rowb', *(B @ V((0, y + 0.82, 0))), w - 1.0, 0.4)
        x = (2 - 2) * 1.16                               # the chosen one
        ring(M['led'], 1.04, 1.06, 0.30, 0.05, -0.2, 0.06, 0.01, x, ya - 0.02)
    if DESK:
        panel(0.98, 5.0, 0.96, [('round', -2.0, 0.0, 0.275, 'back'), ('pill', 0.36, 0.0, 3.3, 0.58, 'buy', 'gold')])
        legs(2.9, zb + 0.1)
        box(M['aludark'], (5.0, 0.6, 0.9), (0, 0.25, 1.1), 0.05)
        cx, zc, y0, tw, th = -4.98, 4.62, -0.25, 2.12, 3.1
        m = face(cx, y0, zc)
        housing(m, tw, th)
        with at(m):
            ring(M['brass'], 1.64, 1.64, 0.24, 0.13, 0.05, 0.24, 0.06, 0, 0.42)
            slab(glass, 1.5, 1.5, 0.2, 0.0, 0.07, 0.01, 0, 0.42)
            with at(T4((0, 0.42, 0.06))):
                skin('3', 0, 0, 1.28)
            slab(M['enamel'], 1.6, 0.72, 0.12, 0.05, 0.13, 0.03, 0, -0.98)
            for sx in (-1, 1):
                screw(sx * 0.71, -0.98, 0.13, 0.03, M['brassd'])
            mark('plate', *(m @ V((0, -0.98, 0.13))), 1.6, 0.72)
        for dz in (-0.75, 0.75):
            rod(M['brass'], 0.10, (cx + tw / 2 - 0.1, y0 + 0.35, zc + dz), (-w / 2 - fb + 0.1, 0.3, zc + dz))
    else:
        panel(1.36, 5.62, 1.16, [('round', -2.12, 0.0, 0.40, 'back'), ('pill', 0.52, 0.0, 3.8, 0.78, 'buy', 'gold')])
        legs(2.2, zb)
        box(M['aludark'], (4.4, 0.6, 1.1), (0, 0.25, 1.6), 0.05)
        zt = bz + h / 2 + fb
        m = face(-0.62, -0.45, zt + 0.95)
        housing(m, 4.0, 1.62)
        with at(m):
            ring(M['brass'], 1.36, 1.36, 0.22, 0.11, 0.05, 0.22, 0.05, -1.14, 0)
            slab(glass, 1.24, 1.24, 0.18, 0.0, 0.07, 0.01, -1.14, 0)
            with at(T4((-1.14, 0, 0.06))):
                skin('3', 0, 0, 1.0)
            slab(M['enamel'], 1.98, 1.0, 0.14, 0.05, 0.13, 0.03, 0.72, 0)
            mark('plate', *(m @ V((0.72, 0, 0.13))), 1.98, 1.0)
        for k in (-1, 1):
            rod(M['brass'], 0.12, (-0.62 + k * 1.4, -0.1, zt - 0.2), (-0.62 + k * 1.4, -0.1, zt + 0.5))
    extras()


def housing(m, tw, th):
    with at(m):
        slab(M['brassd'], tw + 0.06, th + 0.06, 0.38, -0.55, -0.1, 0.05, n=20)
        slab(M['alu'], tw, th, 0.36, -0.4, 0.06, 0.07, n=20)
        ring(M['brass'], tw - 0.02, th - 0.02, 0.35, 0.13, 0.0, 0.14, 0.05, n=20)
        slab(M['teal'], tw - 0.27, th - 0.27, 0.24, 0.0, 0.08, 0.01)
        ring(M['led'], tw + 0.03, th + 0.03, 0.37, 0.05, -0.26, -0.22, 0.01, n=20)
        for sx in (-1, 1):
            for sy in (-1, 1):
                screw(sx * (tw / 2 - 0.17), sy * (th / 2 - 0.17), 0.12, 0.05, M['brassd'])


def green():
    tree, herb = gltf('pachira_aquatica_01'), gltf('calathea_orbifolia_01')
    for m in {o.data.materials[0] for o in tree + herb}:
        for n in m.node_tree.nodes:
            if n.type == 'BSDF_PRINCIPLED':
                n.inputs['Roughness'].default_value = 0.3
                b = n.inputs['Base Color']
                if b.links:                             # fresh green
                    src = b.links[0].from_socket
                    hs = m.node_tree.nodes.new('ShaderNodeHueSaturation')
                    hs.inputs['Saturation'].default_value, hs.inputs['Value'].default_value, hs.inputs['Hue'].default_value = 1.25, 2.1, 0.49
                    m.node_tree.links.new(src, hs.inputs['Color']); m.node_tree.links.new(hs.outputs[0], b)
                    m.node_tree.links.new(hs.outputs[0], n.inputs['Emission Color'])
                    n.inputs['Emission Strength'].default_value = 0.16
                for l in list(n.inputs['Roughness'].links):
                    m.node_tree.links.remove(l)
    def put(names, x, y, z, k, *turn):
        m = T4((x, y, z))
        for a, axis in zip(turn, 'XYZ'):
            m = m @ R4(math.radians(a), 4, axis)
        for s in tree + herb:
            if any(s.name.endswith(n) for n in names):
                o = bpy.data.objects.new('leaf', s.data)
                q = s.matrix_world.copy()
                q.translation = (0, 0, 0)
                o.matrix_world = m @ Matrix.Scale(k, 4) @ q
                scene.collection.objects.link(o)
    big = ('bark_d', 'leaves_d')
    mid = ('bark_c', 'leaves_c')
    if DESK:
        put(big, -3.45, -6.0, -0.6, 1.9, 0, 0, 40)        # close to the lens, out of focus
        put(('01_a',), -2.75, -6.6, 1.55, 1.7, 0, 0, 100)
        put(mid, 3.5, -6.0, 1.0, 1.35, 0, 0, 200)
        put(big, -7.6, 2.5, 0, 2.4, 0, 0, 10)
        put(big, 9.3, 5.0, 0, 2.2, 0, 0, 120)
    else:
        put(mid, -1.45, -6.4, 1.75, 1.15, 0, 0, 30)
        put(('01_a',), 1.35, -6.6, 2.5, 1.3, 0, 0, 80)
        for x, y, t, q in ((-2.5, -1.5, 14, (0.95, 0.8, 0.72)), (2.45, -1.4, -10, (0.85, 0.8, 0.62))):
            with at(T4((x, y, 0)) @ R4(math.radians(t), 4, 'Z')):
                carton(*q, seed=int(x * 7))


if __name__ == '__main__':
    camera()
    lights()
    panes()
    hall()
    dict(game=game, result=result, shop=shop)[SCREEN]()
    green()
    f = OUT.replace('.npy', '.exr')
    scene.render.image_settings.file_format = 'OPEN_EXR'
    scene.render.image_settings.color_depth = '16'
    scene.render.filepath = f
    print('meshes', len(scene.objects), flush=True)
    bpy.ops.render.render(write_still=True)
    img = bpy.data.images.load(f)
    img.colorspace_settings.name = 'Linear Rec.709'
    a = np.empty(len(img.pixels), np.float32)
    img.pixels.foreach_get(a)
    a = a.reshape(img.size[1], img.size[0], img.channels)[::-1, :, :3]
    np.save(OUT, a.astype(np.float16))
    far = bpy.data.materials.new('far')
    far.use_nodes = True
    t = far.node_tree
    t.nodes.clear()
    cd, dv, em, ou = (t.nodes.new('ShaderNode' + k) for k in ('CameraData', 'Math', 'Emission', 'OutputMaterial'))
    dv.operation, dv.inputs[1].default_value = 'DIVIDE', 200
    t.links.new(cd.outputs['View Distance'], dv.inputs[0]); t.links.new(dv.outputs[0], em.inputs[0]); t.links.new(em.outputs[0], ou.inputs[0])
    bpy.context.view_layer.material_override = far
    bg = scene.world.node_tree.nodes['Background']
    for l in list(bg.inputs[0].links):
        scene.world.node_tree.links.remove(l)
    bg.inputs[0].default_value, bg.inputs[1].default_value = (1, 1, 1, 1), 1
    scene.cycles.samples, scene.cycles.use_denoising, scene.cycles.max_bounces = 24, False, 0
    bpy.ops.render.render(write_still=True)
    img = bpy.data.images.load(f, check_existing=False)
    img.colorspace_settings.name = 'Linear Rec.709'
    z = np.empty(len(img.pixels), np.float32)
    img.pixels.foreach_get(z)
    np.save(OUT.replace('.npy', '-z.npy'), (z.reshape(img.size[1], img.size[0], img.channels)[::-1, :, 0] * 200).astype(np.float16))
    json.dump(anchors, open(OUT.replace('.npy', '.json'), 'w'))
    os.remove(f)
    print('done', OUT, a.shape, flush=True)
