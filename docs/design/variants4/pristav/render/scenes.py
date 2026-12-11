"""python scenes.py <out dir> <game|result|shop>-<desktop|phone> ...     Q=0.2 SCALE=0.5 is a quick draft"""
import sys
from harbour import *
from board import *

OUT, NAME = sys.argv[1], sys.argv[2]
SCREEN, KIND = NAME.split('-')
MARKS = {}

GRID = [["A.#.C", ".....", ".B...", ".#..."], ["E1A", "W4B", "E3C", "N1T", "W3", "N5", "E2"]]
GRID_P = [["A...", "..B#", "#...", "....", "C..."], ["S1A", "N4B", "S3C", "W1T", "N3", "W5", "S2"]]


def light(front=1.0):
    world(0.62, 200)
    sun((0.5, 0.75, -0.62), 2.1 * front, (1.0, 0.90, 0.72), 1.2)          # warm morning sun over the left shoulder
    sun((-0.24, -1, -0.36), 1.3, (1.0, 0.80, 0.50), 1.5)                  # and its glare from the sea behind, right
    area((-9, -16, 9), (0, 0, 0), 7, 560 * front, (1.0, 0.97, 0.92), size_y=3)
    area((7, -14, 12), (0, 0, 0), 2.2, 260 * front, (1.0, 0.95, 0.88), size_y=8)
    for x, w, pw in ((-5.2, 3.2, 4.2), (-1.4, 0.8, 4.2), (6.5, 1.4, 3.0)):
        sheen((x, -25, 17.5), (w, 40), 24, pw)


def far_desktop(V):
    backdrop(V, 1620, -60)
    sea(15)
    hills(V, [(-80, 420, 150, 5), (960, 1365, 88, 8)])
    lighthouse(V, 1388, V.board_y - V.eye * V.ppu + 14, 118)
    sailboat(V, 1168, V.board_y - V.eye * V.ppu + 34, 46, turn=-1)
    for px, py, s, b, f in ((1172, 152, 46, -14, 0.4), (1228, 196, 30, 10, 0.25), (1140, 218, 22, 4, 0.42), (330, 128, 30, 12, 0.36), (296, 160, 20, -8, 0.3)):
        gull(V, px, py, s * 1.5, b, f)


def game_desktop():
    V = View(1440, 900, 118, 428, 318)
    light()
    far_desktop(V)
    pier(-9, 15, -14, 14)
    rail(14.6, -13, 13, 3.25)
    container((0.17, 0.36, 0.40), (6.4, 3, 2.9), (-9.4, 10, GROUND), 7, 'teal')
    container((0.64, 0.30, 0.25), (6.4, 3, 2.9), (-9.8, 10.2, GROUND + 2.92), 5, 'rose')
    ship = V.at(1196, V.board_y - V.eye * V.ppu + 50, 120)
    model('ship_pinnace', height=V.size(205, 120), loc=ship, rot=(0, 0, 60), bright=2.4, sat=1.1, far=330)
    # the crane, the board on it
    z = girder(V, 60)
    board(*GRID)
    for x in (-3.0, 3.0):
        chain((x, 0.55, 2.62), (x, -0.5, z), m=BRASS, r=0.1, wire=0.028)
    for px in (330, 1112):
        p = V.at(px, 60, -0.7)
        lamp(p.x, -0.75, p.z, 0.85)
    # signs
    sign(V, 152, 113, 236, 62)
    for px in (70, 234):
        eye_chain(V, px, 60, 84)
        eye_chain(V, px, 144, 182)
    g = sign(V, 152, 340, 236, 316, r=20)
    s = V.size(1, -0.8)
    slab(NAVY, 190 * s, 46 * s, 0.1, 0.03, 0.065, 0.01, 0, 112 * s, g)
    for i in (-1, 0, 1):
        star3d(GOLD, 25 * s, 0.05, 0.12, 0.07, i * 58 * s, -70 * s, g)
    g = sign(V, 1318, 113, 160, 62)
    for px in (1270, 1366):
        eye_chain(V, px, 60, 84)
    coin(g, -42 * s, 0, 0.05, 19 * s)
    console(V, 720, 839, 584, 94, [(496, 836, 33), (602, 836, 33), (720, 830, 39), (838, 836, 33), (944, 836, 33)], y=-2.7)
    sign(V, 720, 876, 124, 32, y=-3.15, r=12, line=False, screws=False)
    # the load on the hook
    p = hook(V, 1296, 60, 278, 0.8)
    load = V.at(1296, 470, 0.8).z
    for dx in (-0.72, 0.72):
        for dy in (-0.35, 0.35):
            rod(ROPE, 0.026, p, (p.x + dx, p.y + dy, load + 0.05), seg=10)
    e = empty((p.x, p.y, load), (0, 0, -9))
    for i in (-1, 0, 1):
        box(TEAK, (1.6, 0.26, 0.07), (0, i * 0.3, 0), parent=e, bevel=0.015)
    for i in (-0.6, 0, 0.6):
        box(TEAK, (0.14, 0.86, 0.1), (i, 0, -0.08), parent=e, bevel=0.015)
    kraft_parcel((0.66, 0.6, 0.52), (-0.3, 0, 0.04), 4, e, style=1)
    kraft_parcel((0.52, 0.5, 0.4), (0.36, -0.06, 0.04), -8, e, light=True, style=2)
    kraft_parcel((0.40, 0.36, 0.28), (-0.2, 0.02, 0.56), -14, e, light=True, style=0)
    # cargo on the pier
    G = GROUND
    kraft_parcel((1.5, 1.3, 1.05), (5.35, 1.2, G), -10, style=0)
    kraft_parcel((1.15, 1.0, 0.8), (6.55, 1.9, G), 8, light=True, style=1)
    kraft_parcel((0.95, 0.8, 0.66), (5.15, 1.3, G + 1.05), 7, light=True, style=2)
    kraft_parcel((0.8, 0.7, 0.6), (4.3, 0.0, G), 12, style=1)
    model('wine_barrel_01', height=1.5, loc=(-5.75, 1.8, G), rot=(0, 0, 30), bright=1.5)
    model('lifebuoy', height=1.15, loc=(-4.75, 0.6, G), rot=(-14, 0, 8), bright=1.25)
    bollard((-4.05, -1.2, G - 0.1), 0.72)
    model('Lantern_01', height=0.8, loc=(-5.65, 1.7, G + 1.5), bright=1.6)
    tube(ROPE, [(-4.1, -1.5, G + 0.35), (-4.8, -2.4, G + 0.02), (-5.6, -3.2, G + 0.25), (-7.2, -5, G + 1.2)], 0.075, kind='NURBS')
    for i in range(4):
        torus(ROPE, 0.46 - 0.02 * i, 0.07, (-5.35, -0.9, G + 0.07 + i * 0.12), (3 * (-1) ** i, 2, 0))
    p = V.at(1424, -6, -12)
    bush(tuple(p), (0.62, 0.5, 0.42), 150, 60, 0.15, 2)
    p = V.at(4, 890, -12)
    bush(tuple(p), (0.6, 0.5, 0.45), 130, 60, 0.16, 5)
    return V


def phone(board_y=445, horizon=205, ppu=62):
    """The same harbour seen through a tall window: the horizon is just above the board, the pier under it."""
    V = View(390, 844, ppu, board_y, horizon, dist=40, fstop=2.2)
    light()
    backdrop(V, 1080, -560)
    sea(15)
    return V


def far_phone(V):
    hy = V.board_y - V.eye * V.ppu
    hills(V, [(-60, 120, 90, 5)])
    lighthouse(V, 372, hy + 8, 92)
    for px, py, n, b, f in ((352, 108, 40, -14, 0.4), (30, 112, 34, 10, 0.3), (56, 134, 20, -6, 0.36)):
        gull(V, px, py, n, b, f)


def game_phone():
    V = phone()
    G = -5.45
    far_phone(V)
    sailboat(V, 24, 222, 50)
    pier(-11, 15, -8, 8, G)
    girder(V, 36)
    board(GRID_P[0], GRID_P[1], lean=20)
    sign(V, 103, 69, 178, 46, r=11)
    sign(V, 318, 69, 120, 46, r=11)
    for px in (32, 174, 276, 360):
        eye_chain(V, px, 36, 50)
    for px in (80, 160, 290):
        eye_chain(V, px, 90, 112)
    s = V.size(1, -0.8)
    coin(empty(V.at(318, 69, -0.8), (90, 0, 0)), -30 * s, 0, 0.05, 14 * s)
    g = sign(V, 195, 152, 316, 88, r=15)
    for i in (-1, 0, 1):
        star3d(GOLD, 18 * s, 0.05, 0.12, 0.07, (80 + i * 42) * s, 14 * s, g)
    slab(NAVY, 2 * s, 52 * s, 0.01, 0.05, 0.062, 0.004, 4 * s, 0, g, seg=1)
    console(V, 195, 742, 372, 82, [(x, 739, 27 if x != 195 else 31) for x in (49, 122, 195, 268, 341)], y=-2.7)
    sign(V, 195, 779, 96, 28, y=-3.2, r=11, line=False, screws=False)
    kraft_parcel((0.95, 0.5, 0.75), (2.35, -3.6, G), -8, style=0)
    kraft_parcel((0.75, 0.5, 0.5), (1.35, -3.7, G), 10, light=True, style=1)
    bollard((-2.35, -3.8, G), 0.6)
    tube(ROPE, [(-2.3, -4.2, G + 0.3), (-1.7, -4.6, G + 0.05), (-0.9, -4.5, G + 0.08), (-0.1, -5.2, G + 0.06)], 0.07, kind='NURBS')
    for px, py, seed in ((392, 4, 2), (-4, 846, 5)):
        bush(tuple(V.at(px, py, -12)), (0.5, 0.4, 0.45), 90, 40, 0.15, seed)
    return V


def stars(V, cx, cy, big, small, gap, y=-1.1):
    for i, (dx, dy, r, turn) in enumerate(((-gap, -big * 0.28, small, 12), (gap, -big * 0.28, small, -12), (0, 0, big, 0))):
        s = V.size(1, y - i * 0.1)
        g = empty(V.at(cx + dx, cy - dy, y - i * 0.1), (96, 0, 0))
        star3d(GOLD, r * s, 0, r * s * 0.26, r * s * 0.2, 0, 0, g, turn)


def note(V, cx, cy, w, h, k=1.0):
    """The sheet with its stamps; the words are HTML."""
    g = sheet(V, cx, cy, w, h)
    s = V.size(1, -0.6)
    x, y = (w / 2 - 58 * k) * s, (h / 2 - 78 * k) * s
    stamp(x, y, 0.003, 66 * k * s, 80 * k * s, STAMPTEAL, g, -4)
    postmark(x - 62 * k * s, y + 4 * s, 0.006, 32 * k * s, g)
    return g


def result_desktop():
    V = View(1440, 900, 118, 428, 318)
    light()
    far_desktop(V)
    G = GROUND
    pier(-9, 15, -14, 14)
    rail(14.6, -13, 13, 3.25)
    container((0.17, 0.36, 0.40), (6.4, 3, 2.9), (-9.4, 10, G), 7, 'teal')
    container((0.64, 0.30, 0.25), (6.4, 3, 2.9), (-9.8, 10.2, G + 2.92), 5, 'rose')
    girder(V, 60)
    for px in (330, 1112):
        p = V.at(px, 60, -0.7)
        lamp(p.x, -0.75, p.z, 0.85)
    note(V, 720, 440, 600, 640)
    for px in (510, 930):
        eye_chain(V, px, 60, 112, -0.6)
    stars(V, 720, 178, 84, 62, 152)
    plate_button(V, 720, 552, 420, 84, GREEN_ENAMEL, r=26)
    plate_button(V, 720, 652, 420, 72, CREAM, r=24, rim=NAVY)
    console(V, 720, 841, 330, 88, [(614, 838, 33), (720, 838, 33), (826, 838, 33)], y=-2.7)
    s = V.size(1, -0.8)
    # what comes next, on enamel plates
    g = sign(V, 152, 250, 236, 250, r=20)
    for px in (70, 234):
        eye_chain(V, px, 60, 125)
    parcel('A', 0, 16 * s, g, k=0.74, z=0.05, skin='opal')
    slab(NAVY, 180 * s, 20 * s, 10 * s, 0.04, 0.07, 0.01, 0, -62 * s, g)
    slab(GOLD, 158 * s, 14 * s, 7 * s, 0.06, 0.10, 0.02, -8 * s, -62 * s, g)
    sign(V, 1288, 250, 236, 250, r=20)
    for px in (1206, 1370):
        eye_chain(V, px, 60, 125)
    e = empty(V.at(1288, 284, -1.5), (14, 0, 0))
    chest(e, 1.08)
    # delivered: the cargo of this level on a pallet, ready to sail
    for i in range(5):
        box(TEAK, (3.0, 0.34, 0.1), (-4.85, 0.2 + i * 0.4, G + 0.2))
    for x in (-6.1, -4.85, -3.6):
        box(TEAK, (0.2, 2.0, 0.15), (x, 1.0, G + 0.08))
    for key, x, y, k, t in (('A', -5.55, 0.75, 1.25, 8), ('C', -4.2, 0.65, 1.25, -7), ('B', -4.85, 0.95, 1.1, 4)):
        up = G + 0.25 + (0.86 * 1.25 if key == 'B' else 0)
        c = empty((x, y, up + 0.43 * k), (90, 0, t))
        parcel(key, 0, 0, c, k=k, z=-0.3 * k)
    kraft_parcel((1.5, 1.3, 1.05), (5.35, 1.2, G), -10, style=0)
    kraft_parcel((1.15, 1.0, 0.8), (6.55, 1.9, G), 8, light=True, style=1)
    kraft_parcel((0.95, 0.8, 0.66), (5.15, 1.3, G + 1.05), 7, light=True, style=2)
    kraft_parcel((0.8, 0.7, 0.6), (4.3, 0.0, G), 12, style=1)
    ship = V.at(1150, V.board_y - V.eye * V.ppu + 50, 120)
    model('ship_pinnace', height=V.size(205, 120), loc=ship, rot=(0, 0, 60), bright=2.4, sat=1.1, far=330)
    for px, py, seed in ((1424, -6, 2), (4, 890, 5)):
        bush(tuple(V.at(px, py, -12)), (0.62, 0.5, 0.42), 150, 60, 0.155, seed)
    return V


def result_phone():
    V = phone(430, 330)
    G = -5.8
    hills(V, [(-60, 420, 110, 5)])
    pier(-11, 15, -8, 8, G)
    girder(V, 32)
    note(V, 195, 384, 344, 614, 0.72)
    for px in (70, 320):
        eye_chain(V, px, 32, 74, -0.6)
    stars(V, 195, 124, 56, 42, 98)
    plate_button(V, 195, 372, 300, 68, GREEN_ENAMEL, r=20)
    plate_button(V, 195, 452, 300, 60, CREAM, r=18, rim=NAVY)
    g = empty(V.at(195, 545, -0.7), (90, 0, 0))
    s = V.size(1, -0.7)
    parcel('A', -118 * s, 0, g, k=0.72, z=0.0, skin='opal')
    slab(NAVY, 200 * s, 16 * s, 8 * s, 0.0, 0.05, 0.01, 46 * s, -14 * s, g)
    slab(GOLD, 174 * s, 11 * s, 5 * s, 0.02, 0.08, 0.02, 36 * s, -14 * s, g)
    e = empty(V.at(77, 655, -0.9), (14, 0, 0))
    chest(e, 0.84)
    console(V, 195, 776, 300, 84, [(x, 773, 29) for x in (107, 195, 283)], y=-2.7)
    for px, py, seed in ((392, 4, 2), (-4, 846, 5)):
        bush(tuple(V.at(px, py, -12)), (0.5, 0.4, 0.45), 90, 40, 0.15, seed)
    return V


SKINS = [('A', 'sklo'), ('A', 'opal'), ('A', 'led'), ('A', 'jantar'), ('A', 'obsidian')]
TINTS = [(('frosted',), BRASS), (('rose glass', (0.95, 0.42, 0.52), (1.0, 0.78, 0.82)), BRASS),
         (('smoke glass', (0.16, 0.18, 0.24), (0.42, 0.46, 0.55)), STEEL), (('frosted',), GOLD)]


def goods(V, xs, y1, size, xb, y2, bsize, y=1.7):
    """Parcels on the first shelf, small boards on the second. Sizes in CSS pixels."""
    for (key, skin), x in zip(SKINS, xs):
        k = V.size(size, y) / 0.86
        c = empty(V.at(x, y1 - size / 2 - 1, y), (82, 0, 0))
        parcel(key, 0, 0, c, k=k, z=-0.3, skin=skin, shop=True)
    for (tint, metal), x in zip(TINTS, xb):
        k = V.size(bsize, y) / (2 + 2 * RIM)
        board(['..', '..'], [], tuple(V.at(x, y2 - bsize / 2 - 4, y + 0.1)), k, lean=12, tint=tint, metal=metal)


def spot(V, px, py, w, y=1.6):
    """Brass tray under the chosen thing, and a light on it."""
    s = V.size(1, y)
    p = V.at(px, py, y)
    lathe(BRASS, [(w / 2 * s, 0), (w / 2 * s, 0.05), (w / 2 * s - 0.05, 0.08)], (p.x, p.y, p.z))
    l = bpy.data.lights.new('spot', 'SPOT')
    l.energy, l.color, l.spot_size, l.spot_blend = 120, (1, 0.9, 0.65), math.radians(38), 0.7
    o = bpy.data.objects.new('spot', l)
    o.location = p + Vector((0, -1.2, 2.6))
    o.rotation_euler = Vector((0, 1.2, -2.2)).to_track_quat('-Z', 'Y').to_euler()
    scene.collection.objects.link(o)


def chosen(V, px, py, w, y=2.0):
    """Golden frame behind the chosen thing."""
    s = V.size(1, y)
    g = empty(V.at(px, py, y), (84, 0, 0))
    ring(GOLD, w * s, w * s, 0.3 * w * s, 0.06 * w * s, -0.05, 0.1, 0.03, parent=g)
    slab(emit('halo', (1.0, 0.86, 0.5), 1.1), w * 0.9 * s, w * 0.9 * s, 0.27 * w * s, -0.06, -0.02, 0.01, parent=g, seg=1)


def shop_desktop():
    V = View(1440, 900, 118, 428, 318)
    light()
    far_desktop(V)
    G = GROUND
    pier(-9, 15, -14, 14)
    rail(14.6, -13, 13, 3.25)
    girder(V, 60)
    p = V.at(1180, 60, -0.7)
    lamp(p.x, -0.75, p.z, 0.85)
    sign(V, 200, 113, 260, 70, r=16)
    sign(V, 1318, 113, 160, 62)
    s = V.size(1, -0.8)
    for px in (110, 290, 1270, 1366):
        eye_chain(V, px, 60, 82)
    coin(empty(V.at(1318, 113, -0.8), (90, 0, 0)), -42 * s, 0, 0.05, 19 * s)
    knob(empty(V.at(112, 113, -0.8), (90, 0, 0)), 0, 0, 30 * s, 0.06)
    stall(V, 56, 172, 940, 838, (452, 742))
    xs, xb = (176, 337, 498, 659, 820), (204, 400, 596, 792)
    goods(V, xs, 452, 118, xb, 742, 150)
    spot(V, 498, 452, 150)
    chosen(V, 498, 392, 146)
    for x in xs:
        wooden_tag(V, x, 486, 132, 54, y=1.2, turn=float(rnd.uniform(-2, 2)))
    for x in xb:
        wooden_tag(V, x, 775, 140, 52, y=1.2, turn=float(rnd.uniform(-2, 2)))
    for px, py, w in ((142, 252, 120), (132, 560, 100)):
        sign(V, px, py, w, 34, y=1.2, r=9, face=NAVY, edge=BRASS, line=False, screws=False)
    # the thing being tried on
    q = V.at(1196, 372, 0)
    board(['...', 'ABC'], ['N1A', 'N2B', 'N3C', 'E1', 'W2'], tuple(q), 0.64, skin='led')
    for dx in (-1.28, 1.28):
        chain((q.x + dx, 0.45, q.z + 1.1), (q.x + dx, -0.5, V.at(0, 60, -0.5).z), m=BRASS, r=0.09, wire=0.025)
    sign(V, 1196, 694, 376, 208, y=-0.9, r=24)
    for px in (1040, 1352):
        eye_chain(V, px, 540, 592, -0.9)
    plate_button(V, 1196, 734, 324, 78, GREEN_ENAMEL, y=-1.05, r=24)
    bollard((6.6, 0.4, G), 0.8)
    for px, py, seed in ((1424, -6, 2), (4, 890, 5)):
        bush(tuple(V.at(px, py, -12)), (0.62, 0.5, 0.42), 150, 60, 0.155, seed)
    return V


def shop_phone():
    V = phone(430, 240)
    G = -5.8
    far_phone(V)
    pier(-11, 15, -8, 8, G)
    girder(V, 34)
    sign(V, 128, 70, 226, 50, r=12)
    sign(V, 322, 70, 112, 46, r=11)
    s = V.size(1, -0.8)
    for px in (60, 210, 284, 360):
        eye_chain(V, px, 34, 48)
    coin(empty(V.at(322, 70, -0.8), (90, 0, 0)), -30 * s, 0, 0.05, 14 * s)
    knob(empty(V.at(43, 70, -0.8), (90, 0, 0)), 0, 0, 23 * s, 0.06)
    q = V.at(195, 234, 0)
    board(['...', 'ABC'], ['N1A', 'N2B', 'N3C', 'E1', 'W2'], tuple(q), 0.80, skin='led', lean=20)
    for dx in (-1.62, 1.62):
        chain((q.x + dx, 0.45, q.z + 1.35), (q.x + dx, -0.5, V.at(0, 34, -0.5).z), m=BRASS, r=0.085, wire=0.023)
    stall(V, 6, 376, 384, 722, (512, 664), y=1.0, deep=2.2)
    xs, xb = (58, 127, 195, 263, 332), (70, 153, 237, 320)
    goods(V, xs, 512, 58, xb, 664, 72, y=0.8)
    spot(V, 195, 512, 70, y=0.7)
    chosen(V, 195, 482, 72, y=1.1)
    for x in xs:
        wooden_tag(V, x, 535, 66, 38, y=0.4, turn=float(rnd.uniform(-2, 2)))
    for x in xb:
        wooden_tag(V, x, 687, 80, 38, y=0.4, turn=float(rnd.uniform(-2, 2)))
    sign(V, 195, 780, 366, 92, y=-3.4, r=18)
    plate_button(V, 276, 780, 178, 66, GREEN_ENAMEL, y=-3.55, r=18)
    return V


BUILD = {f.__name__.replace('_', '-'): f for f in (game_desktop, game_phone, result_desktop, result_phone, shop_desktop, shop_phone)}

if __name__ == '__main__':
    V = BUILD[NAME]()
    if os.environ.get('CROP'):                            # x0,y0,x1,y1 in CSS pixels
        a = [float(v) for v in os.environ['CROP'].split(',')]
        r = scene.render
        r.use_border, r.use_crop_to_border = True, True
        r.border_min_x, r.border_max_x = a[0] / V.width, a[2] / V.width
        r.border_min_y, r.border_max_y = 1 - a[3] / V.height, 1 - a[1] / V.height
    samples = int(os.environ.get('SPP', 160))
    render(os.path.join(OUT, NAME + '.png'), samples)
    print('saved', NAME)
