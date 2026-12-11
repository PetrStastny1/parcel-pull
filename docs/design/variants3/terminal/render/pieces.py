"""Every sprite on and around the board: python pieces.py <outDir> [name ...]
One unit is one cell. Orthographic camera from the south at 60 degrees; depth is stretched by K, so a square
cell stays square on the screen. Q=0.2 is a draft."""
import sys, fnmatch, math
sys.path.insert(0, __import__('os').path.dirname(__file__))
from kit import *

OUT, ONLY = sys.argv[1], sys.argv[2:]
EL = math.radians(60)
K = 1 / math.sin(EL)
PPC = int(os.environ.get('PPC', 200))
COLORS = {'a': (0.012, 0.075, 1.0), 'b': (1.0, 0.27, 0.0), 'c': (0.0, 0.50, 0.19)}

sky_world([(0, (0.60, 0.74, 0.98)), (0.46, (0.93, 0.97, 1)), (0.56, (0.55, 0.78, 1)), (1, (0.45, 0.68, 1))], 0.62)
key = area((-4.5, 5.5, 11), 3.0, 1500, (1, 0.97, 0.92))
win = area((-2.0, 6.0, 8), 10, 110, size_y=1.2)
win.visible_diffuse = win.visible_transmission = False
area((6, 8, 5), 0.8, 220, (0.85, 0.94, 1), 7)

ceramic = mat('ceramic', (0.86, 0.89, 0.94), 0.22, coat=1)
alu = mat('alu', (0.74, 0.78, 0.84), 0.24, 1)
steel = mat('steel', (0.20, 0.25, 0.34), 0.30, 0.85)
steel2 = mat('steel2', (0.09, 0.12, 0.19), 0.38, 0.6)
navy = mat('navy', (0.010, 0.014, 0.075), 0.25, coat=1)
led = mat('led', (0.35, 0.90, 1.0), emit=3)
white = mat('symbol', (1, 1, 1), 0.35, emit=0.35)
clear = mat('clear', (0.94, 0.98, 1), 0.02, glass=1, ior=1.35)


def stretch():
    e = bpy.data.objects.new('k', None)
    scene.collection.objects.link(e)
    for o in scene.objects:
        if o.type == 'MESH' and not o.parent:
            o.parent = e
    e.scale = (1, K, 1)
    return e


def aim(cx, cy, w, h, z=0.0):
    cam.type = 'ORTHO'
    cam.ortho_scale = max(w, h)
    d = 30
    camera.rotation_euler = (math.pi / 2 - EL, 0, 0)
    camera.location = (cx, cy * K - d * math.cos(EL), d * math.sin(EL))


def want(n):
    return not ONLY or any(fnmatch.fnmatch(n, p) for p in ONLY)


def save(name, rgba, q=90):
    Image.fromarray((np.clip(rgba, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{OUT}/{name}.webp', quality=q, method=6)
    print('saved', name, flush=True)


def wipe():
    for o in list(scene.objects):
        if o is not camera and o.type != 'LIGHT':
            bpy.data.objects.remove(o)


def catcher(z=0.0):
    """Invisible floor that keeps only the shadow."""
    me = bpy.data.meshes.new('f')
    me.from_pydata([(-20, -20, z), (20, -20, z), (20, 20, z), (-20, 20, z)], [], [(0, 1, 2, 3)])
    o = put(me, mat('floor', (0.75, 0.86, 1), 0.9))
    o.is_shadow_catcher = True
    return o


def sprite(name, size=1.8, samples=160, cy=0.0):
    stretch()
    catcher()
    aim(0, cy, size, size)
    scene.render.film_transparent = True
    n = int(size * PPC)
    im = shot(n, n, samples)
    a = im[..., 3:]                                             # a blue shadow instead of a black one
    lum = im[..., :3].max(-1, keepdims=True)
    k = np.clip((a < .97) * (1 - lum * 3), 0, 1)
    im[..., :3] = im[..., :3] * (1 - k) + np.array([.07, .20, .50]) * k
    im[..., 3] = np.where(im[..., 3] < .97, np.clip((im[..., 3] - .05) / .95, 0, 1), im[..., 3])
    yy, xx = np.mgrid[0:n, 0:n]
    edge = np.minimum.reduce([xx, n - 1 - xx, yy, n - 1 - yy]) / (.08 * n)
    im[..., 3] *= np.clip(edge, 0, 1) * np.where(im[..., 3] < .97, .78, 1)
    save(name, im)
    wipe()


def symbol(k, s, z0, z1, m, bevel=0.012):
    if k == 'a':
        lathe([(0, z0), (s / 2, z0), (s / 2, z1 - bevel), (s / 2 - bevel, z1), (0, z1)], m)
    elif k == 'b':
        rr = []
        R, r = s * 0.60, s * 0.09
        for i in range(3):
            a = math.pi / 2 + i * 2 * math.pi / 3
            c = ((R - 2 * r) * math.cos(a), (R - 2 * r) * math.sin(a) - s * 0.10)
            rr += [(c[0] + r * math.cos(a + t), c[1] + r * math.sin(a + t)) for t in np.linspace(-math.pi / 3, math.pi / 3, 9)]
        prism(rr, m, z0, z1, bevel)
    else:
        rr = []
        R, r = s * 0.62, s * 0.08
        for i in range(4):
            a = math.pi / 2 + i * math.pi / 2
            c = ((R - 1.41 * r) * math.cos(a), (R - 1.41 * r) * math.sin(a))
            rr += [(c[0] + r * math.cos(a + t), c[1] + r * math.sin(a + t)) for t in np.linspace(-math.pi / 4, math.pi / 4, 9)]
        prism(rr, m, z0, z1, bevel)


def lit(color, k=0.5, rough=0.12):
    m = mat('lit', color, rough, coat=1)
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Emission Color'].default_value = (*color, 1)
    p.inputs['Emission Strength'].default_value = k
    return m


# ------------------------------------------------------------------ parcels and blocks
key.visible_glossy = False                                      # no white glare next to the white symbols
H = 0.52
for k, col in COLORS.items():
    if want('parcel-' + k):
        slab(absorb(clear.copy(), tuple(min(1, x * .5 + .5) for x in col), 0.5), 0.86, 0.86 / K * K, 0.20, 0.02, H, 0.13, seg=10, crown=0.03)
        slab(lit(col, 0.55), 0.72, 0.72, 0.15, 0.06, H - 0.07, 0.10, seg=8)
        slab(lit(tuple(x * .85 for x in col), .5), 0.56, 0.56, 0.16, H - 0.08, H - 0.06, 0.008)
        symbol(k, 0.36, H - 0.06, H + 0.055, white)
        sprite('parcel-' + k, cy=0.03)
key.visible_glossy = True
if want('crate'):                                               # aluminium flight case, no symbol
    body = mat('case', (0.30, 0.37, 0.48), 0.34, 0.25, coat=0.5)
    slab(body, 0.80, 0.80, 0.12, 0.02, H - 0.02, 0.05, seg=5)
    slab(alu, 0.86, 0.86, 0.15, 0.02, 0.10, 0.03, hole=(0.76, 0.76, 0.10))
    slab(alu, 0.86, 0.86, 0.15, H - 0.10, H, 0.03, hole=(0.70, 0.70, 0.08))
    for x in (-1, 1):
        for y in (-1, 1):
            slab(alu, 0.15, 0.15, 0.06, 0.02, H + 0.03, 0.04, (x * .36, y * .36), 5)
        slab(alu, 0.07, 0.86, 0.02, 0.02, H - 0.01, 0.015, (x * .16, 0))
    slab(navy, 0.22, 0.05, 0.02, H - 0.01, H + 0.04, 0.015)
    slab(steel, 0.14, 0.05, 0.02, 0.22, 0.34, 0.02, (0, -0.41))
    sprite('crate', cy=0.03)
if want('wall'):                                                # a roof fan unit, part of the deck
    slab(steel, 0.97, 0.97, 0.16, 0.0, 0.30, 0.05, seg=6)
    slab(steel2, 0.80, 0.80, 0.12, 0.27, 0.31, 0.01)
    torus(0.335, 0.035, alu, (0, 0, 0.32), 96, 12)
    lathe([(0, 0.312), (0.33, 0.312)], mat('hole', (0.02, 0.03, 0.06), 0.5), (0, 0, 0))
    for i in range(7):
        a = i * 2 * math.pi / 7
        prism([(0.06 * math.cos(a - .5), 0.06 * math.sin(a - .5)), (0.31 * math.cos(a - .18), 0.31 * math.sin(a - .18)), (0.31 * math.cos(a + .30), 0.31 * math.sin(a + .30)), (0.07 * math.cos(a + .5), 0.07 * math.sin(a + .5))], steel, 0.318, 0.33, 0.004)
    lathe([(0, 0.37), (0.09, 0.36), (0.10, 0.32)], alu, (0, 0, 0), 48)
    for x in (-1, 1):
        for y in (-1, 1):
            lathe([(0, 0.335), (0.03, 0.33), (0.035, 0.3)], alu, (x * .40, y * .40, 0), 24)
    sprite('wall', cy=0.02)
# ------------------------------------------------------------------ landing pads and magnets
key.visible_glossy = win.visible_glossy = False
for k, col in COLORS.items():
    if want('dock-' + k):
        R = 0.43
        lathe([(0, -0.02), (R * .8, -0.02), (R, 0.04), (R, 0.13), (R - 0.03, 0.17), (R - 0.07, 0.175), (R - 0.07, 0.10), (0, 0.10)], ceramic)
        torus(R - 0.035, 0.028, lit(tuple(min(1, x + .05) for x in col), 0.45), (0, 0, 0.172))
        lathe([(0, 0.13), (R - 0.10, 0.13), (R - 0.075, 0.115)], lit(tuple(x * .9 for x in col), 0.16, 0.35), seg=128)
        torus(R - 0.125, 0.008, white, (0, 0, 0.134))
        symbol(k, 0.34, 0.12, 0.17, white, 0.008)
        for i in range(12):
            a = math.pi / 12 + i * math.pi / 6
            rod((R * .99 * math.cos(a), R * .99 * math.sin(a), 0.085), (R * 1.006 * math.cos(a), R * 1.006 * math.sin(a), 0.085), 0.018, led, 12)
        sprite('dock-' + k, 1.4)
key.visible_glossy = win.visible_glossy = True
if want('magnet'):                                              # a key: white cap in an aluminium collar
    R = 0.36
    lathe([(0, 0), (R + .055, 0), (R + .06, 0.05), (R + .045, 0.11), (R + .02, 0.12), (R, 0.10), (R, 0.03)], alu)
    torus(R + .012, 0.013, led, (0, 0, 0.115))
    lathe([(0, 0.03), (R - .01, 0.03), (R - .01, 0.17), (R - .025, 0.21), (R - .06, 0.232), (R * .5, 0.222), (0, 0.216)], ceramic, seg=128)
    sprite('magnet', 1.4)
if want('button'):                                              # HUD key
    R = 0.43
    lathe([(0, 0), (R + .05, 0), (R + .06, 0.05), (R + .045, 0.12), (R + .015, 0.135), (R, 0.11), (R, 0.03)], alu)
    lathe([(0, 0.03), (R - .008, 0.03), (R - .008, 0.20), (R - .03, 0.25), (R - .08, 0.275), (R * .5, 0.268), (0, 0.262)], ceramic, seg=128)
    sprite('button', 1.4)
# ------------------------------------------------------------------ the board


def board(cols, rows, name, deck=(0.40, 0.62, 0.92), accent=alu, tint=(0.34, 0.60, 0.94), glassy=(0.30, 0.72, 1.0), ppc=None):
    RIM = 0.74
    w, h = cols + 2 * RIM, rows + 2 * RIM
    # a plate of pale blue glass with a deeper window for every cell
    base = slab(mat('deck', deck, 0.30, coat=0.35), w - .16, h - .16, 0.58, -0.30, 0.0, 0.04, seg=6)
    base.modifiers.clear()
    cells = [(i - (cols - 1) / 2, j - (rows - 1) / 2) for i in range(cols) for j in range(rows)]
    for x, y in cells:
        q = slab(None, 0.92, 0.92, 0.19, -0.6, 0.5, 0.001, (x, y), 2)
        q.modifiers.clear()
        md = base.modifiers.new('cut', 'BOOLEAN')
        md.operation, md.object, md.solver = 'DIFFERENCE', q, 'EXACT'
        q.hide_render = True
    sp = base.modifiers.new('n', 'EDGE_SPLIT')
    sp.split_angle = math.radians(25)
    win_m = mat('window', tint, 0.28, alpha=0.56)
    rim_m = mat('rimcell', (0.92, 0.97, 1), 0.2, coat=1)
    for x, y in cells:
        slab(win_m, 0.94, 0.94, 0.19, -0.20, -0.14, 0.01, (x, y), 3)
        slab(rim_m, 0.945, 0.945, 0.205, -0.05, 0.018, 0.014, (x, y), 4, hole=(0.885, 0.885, 0.175))
    # thick glass around the plate, aluminium keel under it
    g = absorb(mat('rimglass', (0.92, 0.98, 1), 0.03, glass=1, ior=1.38), glassy, 0.8)
    slab(g, w, h, 0.66, -0.60, 0.13, 0.11, seg=8, hole=(w - .30, h - .30, 0.52))
    slab(accent, w - .10, h - .10, 0.60, -0.82, -0.36, 0.10, seg=6)
    slab(accent, w - .28, h - .28, 0.53, -0.02, 0.05, 0.03, hole=(w - .40, h - .40, 0.48))
    slab(led, w - .40, h - .40, 0.48, -0.02, 0.022, 0.008, hole=(w - .45, h - .45, 0.46))
    for sx in (-1, 1):                                          # engines
        for sy in (-1, 1):
            x, y = sx * (w / 2 - .80), sy * (h / 2 - .40)
            lathe([(0.2, -0.70), (0.40, -0.78), (0.44, -0.90), (0.44, -1.14), (0.38, -1.24), (0.30, -1.22), (0.30, -0.8)], mat('pod', (0.34, 0.42, 0.56), 0.25, 0.6), (x, y, 0), 64)
            torus(0.38, 0.05, mat('jet', (0.05, 0.62, 1), emit=1.6), (x, y, -1.2), 64, 8)
            torus(0.445, 0.02, accent, (x, y, -1.0), 64, 8)
    for sx in (-1, 1):                                          # corner bolts
        for sy in (-1, 1):
            x, y = sx * (w / 2 - .44), sy * (h / 2 - .44)
            torus(0.075, 0.022, accent, (x, y, 0.005), 32, 8)
            lathe([(0, 0.03), (0.04, 0.026), (0.055, 0)], led, (x, y, 0), 24)
    stretch()
    pw, ph = w + .5, h + 1.1
    aim(0, -0.34, pw, ph)
    scene.render.film_transparent = True
    scene.cycles.film_transparent_glass = True
    n = ppc or PPC
    im = shot(round(pw * n), round(ph * n), 128)
    scene.cycles.film_transparent_glass = False
    save(name, im, 88)
    wipe()


B = int(os.environ.get('BPPC', 160))
if want('board-d'):
    board(5, 4, 'board-d', ppc=B)
if want('board-p'):
    board(4, 5, 'board-p', ppc=B)
if want('board-s'):
    board(3, 2, 'board-s', ppc=B)
if want('shop-board'):
    for n, args in enumerate([(),
                              ((0.90, 0.50, 0.56), mat('rg', (0.95, 0.62, 0.50), .2, 1), (0.85, 0.30, 0.42), (1, 0.45, 0.55)),
                              ((0.12, 0.16, 0.24), steel, (0.04, 0.07, 0.14), (0.25, 0.35, 0.5)),
                              ((0.40, 0.62, 0.92), mat('gold', (1, 0.62, 0.14), .18, 1), (0.34, 0.60, 0.94), (1, 0.75, 0.3))]):
        board(2, 2, f'shop-board-{n + 1}', *args, ppc=64)
