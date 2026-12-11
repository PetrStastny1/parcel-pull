"""The harbour around the board: sky, sea, pier, cargo, crane. Everything is placed in CSS pixels of the screen (View.at)."""
from kit import *

GROUND = -3.42                                            # top of the pier
SEA = -5.2


def bounds(objs):
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for o in objs if o.type == 'MESH' for c in o.bound_box]
    return Vector(map(min, zip(*pts))), Vector(map(max, zip(*pts)))


def model(name, height=None, width=None, loc=(0, 0, 0), rot=(0, 0, 0), bright=1.0, sat=1.0, far=0, parent=None):
    """Poly Haven model (CC0), scaled to a height, standing on loc."""
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=f'{SRC}/dl/ph/{name}/{name}.gltf')
    new = [o for o in bpy.data.objects if o not in before]
    tops = [o for o in new if o.parent not in new]
    for m in {s.material for o in new if o.type == 'MESH' for s in o.material_slots if s.material}:
        t = m.node_tree
        p = next((n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        if p and p.inputs['Base Color'].links and (bright != 1 or sat != 1):
            src = p.inputs['Base Color'].links[0].from_socket
            h = t.nodes.new('ShaderNodeHueSaturation')
            h.inputs['Value'].default_value, h.inputs['Saturation'].default_value = bright, sat
            t.links.new(src, h.inputs['Color'])
            t.links.new(h.outputs[0], p.inputs['Base Color'])
        if far:
            haze(m, far)
    lo, hi = bounds(new)
    k = height / (hi.z - lo.z) if height else width / (hi.x - lo.x)
    c = (lo + hi) / 2
    e = empty(loc, rot, parent, (k,) * 3)
    inner = empty((-c.x, -c.y, -lo.z), parent=e)
    for o in tops:
        o.parent = inner
    return e


# ------------------------------------------------------------------ far away
def backdrop(V, wide, left, lift=0):
    """The sky picture: `wide` CSS pixels across, its left edge at `left`, the horizon on the horizon."""
    y = 2600
    s = V.size(1, y)
    w, h = wide * s, wide * s * 760 / 1803
    x0 = V.at(left, 0, y).x
    me = bpy.data.meshes.new('sky')
    z0 = V.eye - lift * s
    me.from_pydata([(x0, y, z0), (x0 + w, y, z0), (x0 + w, y, z0 + h), (x0, y, z0 + h)], [], [(0, 1, 2, 3)])
    uv = me.uv_layers.new()
    for i, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))):
        uv.data[i].uv = c
    m = emit('sky', (1, 1, 1), 1.0)
    t = m.node_tree
    tx = t.nodes.new('ShaderNodeTexImage')
    tx.image, tx.extension = image(f'{SRC}/sky_bg.png'), 'EXTEND'
    t.links.new(tx.outputs[0], t.nodes['Emission'].inputs[0])
    o = put(me, m)
    o.visible_shadow = False
    o.visible_diffuse = False
    return o


def sea(start):
    m = mat('sea', (0.02, 0.34, 0.46), 0.1, Specular_IOR_Level=0.6)
    t = m.node_tree
    p = t.nodes['Principled BSDF']
    geo = t.nodes.new('ShaderNodeNewGeometry')
    last = None
    for sx, sy, amount in ((0.35, 1.1, 0.5), (1.3, 3.2, 0.32), (0.06, 0.16, 0.6)):
        mp, n, b = t.nodes.new('ShaderNodeMapping'), t.nodes.new('ShaderNodeTexNoise'), t.nodes.new('ShaderNodeBump')
        mp.inputs['Scale'].default_value = (sx, sy * 0.35, 1)
        n.inputs['Scale'].default_value, n.inputs['Detail'].default_value = 1, 3
        b.inputs['Strength'].default_value, b.inputs['Distance'].default_value = amount, 0.5 / sy
        t.links.new(geo.outputs['Position'], mp.inputs[0])
        t.links.new(mp.outputs[0], n.inputs['Vector'])
        t.links.new(n.outputs[0], b.inputs['Height'])
        if last:
            t.links.new(last.outputs[0], b.inputs['Normal'])
        last = b
    t.links.new(last.outputs[0], p.inputs['Normal'])
    ramp, dist = t.nodes.new('ShaderNodeValToRGB'), t.nodes.new('ShaderNodeMapRange')
    cam_ = t.nodes.new('ShaderNodeCameraData')
    dist.inputs['From Min'].default_value, dist.inputs['From Max'].default_value = 30, 420
    el = ramp.color_ramp.elements
    el[0].color, el[1].color = (0.015, 0.40, 0.46, 1), (0.03, 0.30, 0.55, 1)
    t.links.new(cam_.outputs['View Distance'], dist.inputs[0])
    t.links.new(dist.outputs[0], ramp.inputs[0])
    t.links.new(ramp.outputs[0], p.inputs['Base Color'])
    haze(m, 2400, (0.80, 0.91, 1.0), 0.9)
    box(m, (6000, 2600, 0.1), (0, start + 1300, SEA), bevel=0)


def hills(V, spans):
    """A soft coast with a small town, hazed."""
    y = 760
    s = V.size(1, y)
    green = haze(mat('coast', (0.14, 0.42, 0.24), 0.9), 1000, (0.62, 0.82, 0.95), 0.62)
    wall = haze(mat('house', (0.95, 0.86, 0.72), 0.8), 1000, HAZE, 0.6)
    wall2 = haze(mat('house2', (0.92, 0.70, 0.55), 0.8), 1000, HAZE, 0.6)
    roof = haze(mat('roof', (0.80, 0.32, 0.18), 0.8), 1000, HAZE, 0.6)
    for x0, x1, high, seed in spans:
        r = np.random.default_rng(seed)
        ph = r.uniform(0, 6, 4)

        def top(u):
            return high * (math.sin(PI * min(max(u, 0), 1)) ** 0.6) * (0.62 + 0.2 * math.sin(5 * u + ph[0]) + 0.1 * math.sin(13 * u + ph[1]) + 0.04 * math.sin(37 * u + ph[2]))
        n = 80
        a, b = V.at(x0, 0, y).x, V.at(x1, 0, y).x
        for depth, k, mt in ((y + 160, 1.0, green), (y, 0.55, green)):
            pts = [(a + (b - a) * i / n, depth, SEA + max(0, top(i / n + (0.07 if k < 1 else 0)) * k * s)) for i in range(n + 1)]
            v = pts + [(p[0], depth, SEA) for p in pts]
            me = bpy.data.meshes.new('hill')
            me.from_pydata(v, [], [(i, i + 1, n + 2 + i, n + 1 + i) for i in range(n)])
            put(me, mt)
        for _ in range(70):
            u = r.uniform(0.06, 0.94)
            z = r.uniform(0, 0.85) ** 1.6 * top(u) * 0.75 * s
            w, h = r.uniform(5, 11) * s, r.uniform(4, 8) * s
            x = a + (b - a) * u
            box(wall if r.random() < 0.7 else wall2, (w, 4, h), (x, y - 12, SEA + z + h / 2), bevel=0)
            box(roof, (w * 1.1, 5, h * 0.3), (x, y - 12, SEA + z + h), bevel=0)


def lighthouse(V, px, py, high, y=210):
    """Base at CSS pixel (px, horizon-ish), `high` CSS pixels tall."""
    s = V.size(1, y) * high / 100
    white = haze(mat('far white', (0.95, 0.94, 0.90), 0.5), 600, HAZE, 0.55)
    red = haze(mat('far coral', (0.84, 0.20, 0.13), 0.5), 600, HAZE, 0.45)
    dark = haze(mat('far dark', (0.08, 0.12, 0.2), 0.5), 600, HAZE, 0.5)
    stone = haze(mat('far stone', (0.62, 0.55, 0.47), 0.9), 600, HAZE, 0.5)
    p = V.at(px, py, y)
    e = empty((p.x, y, p.z), scale=(s,) * 3)
    r = np.random.default_rng(3)
    for i in range(46):
        k = r.uniform(4, 9)
        o = ball(stone, k, (r.uniform(-34, 34), r.uniform(-8, 8), r.uniform(-9, -2)), e, (1, 1, r.uniform(0.5, 0.8)), seg=8)
        for f in o.data.polygons:
            f.use_smooth = False
    box(stone, (90, 12, 8), (40, 0, -5), parent=e)
    lathe(white, [(11.5, 0), (10, 8), (8.6, 30), (7, 70)], parent=e)
    for a, b in ((14, 29), (44, 58)):
        ra, rb = 10.8 - a * 0.054, 10.8 - b * 0.054
        lathe(red, [(ra, a), (rb, b)], parent=e)
    lathe(dark, [(10, 70), (10, 72), (9.5, 72.5)], parent=e)
    torus(dark, 9.6, 0.4, (0, 0, 76), parent=e)
    for i in range(10):
        a = i * PI / 5
        rod(dark, 0.35, (9.6 * math.cos(a), 9.6 * math.sin(a), 72), (9.6 * math.cos(a), 9.6 * math.sin(a), 76), e, seg=6)
    lathe(emit('beacon', (1, 0.85, 0.5), 4), [(5, 72), (5, 83)], parent=e)
    lathe(red, [(7, 83), (5.5, 88), (2.5, 92), (0.6, 93), (0.6, 99)], parent=e)
    box(white, (16, 10, 12), (20, 0, 4), bevel=0, parent=e)
    box(red, (18, 11, 4), (20, 0, 11), bevel=0, parent=e)


def sailboat(V, px, py, high, y=260, turn=1):
    s = V.size(1, y) * high / 100
    sail = haze(mat('sail', (0.98, 0.95, 0.88), 0.7), 700, HAZE, 0.5)
    hull = haze(mat('hull', (0.95, 0.93, 0.9), 0.4), 700, HAZE, 0.5)
    p = V.at(px, py, y)
    e = empty((p.x, y, p.z), (0, 4 * turn, 0), scale=(s * turn, s, s))
    for pts in (((0, 8), (2, 100), (44, 12)), ((-3, 10), (-1, 92), (-32, 12))):
        me = bpy.data.meshes.new('sail')
        me.from_pydata([(a, 0, b) for a, b in pts], [], [(0, 1, 2)])
        put(me, sail, parent=e)
    me = bpy.data.meshes.new('hull')
    me.from_pydata([(-40, -8, 6), (42, -8, 6), (34, -6, -6), (-28, -6, -6), (-40, 8, 6), (42, 8, 6), (34, 6, -6), (-28, 6, -6)], [], [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4)])
    put(me, hull, parent=e)


def gull(V, px, py, span, bank=0.0, flap=0.35):
    y = 60
    s = V.size(1, y) * span / 2
    white = mat('gull', (0.97, 0.97, 0.97), 0.7, Emission_Color=(0.9, 0.95, 1), Emission_Strength=0.25)
    grey = mat('gull tip', (0.22, 0.26, 0.32), 0.7)
    p = V.at(px, py, y)
    e = empty((p.x, y, p.z), (0, bank, 12), scale=(s,) * 3)
    for k in (-1, 1):
        pts = [(0.0, 0.0), (0.35, flap), (0.7, flap * 0.95), (1.0, flap * 0.6)]
        wide = [0.17, 0.15, 0.1, 0.01]
        v, f = [], []
        for (x, z), w in zip(pts, wide):
            v += [(k * x, -w, z + w * 0.35), (k * x, w, z - w * 0.15)]
        me = bpy.data.meshes.new('wing')
        me.from_pydata(v, [], [(0, 1, 3, 2), (2, 3, 5, 4), (4, 5, 7, 6)])
        me.materials.append(white)
        me.materials.append(grey)
        me.polygons[2].material_index = 1
        put(me, None, parent=e)
    ball(white, 0.12, parent=e, scale=(0.9, 2.6, 0.9), seg=16)


# ------------------------------------------------------------------ cargo
def container(color, size, loc, turn=0, name='c'):
    w, d, h = size
    m = speckle(mat('container ' + name, color, 0.42, Coat_Weight=0.25), 1.2, 0.10)
    e = empty(loc, (0, 0, turn))
    pitch, deep = 0.42, 0.07
    n = int((w - 0.3) / pitch)
    xs = []
    for i in range(n):
        a = -w / 2 + 0.15 + i * (w - 0.3) / n
        q = (w - 0.3) / n
        xs += [(a, 0), (a + q * 0.32, 0), (a + q * 0.5, deep), (a + q * 0.82, deep)]
    xs.append((w / 2 - 0.15, 0))
    v = [(x, -d / 2 + y + 0.03, 0.16) for x, y in xs] + [(x, -d / 2 + y + 0.03, h - 0.16) for x, y in xs]
    k = len(xs)
    me = bpy.data.meshes.new('side')
    me.from_pydata(v, [], [(i, i + 1, k + i + 1, k + i) for i in range(k - 1)])
    put(me, m, parent=e)
    box(m, (w - 0.1, d - 0.3, h - 0.1), (0, 0.1, h / 2), bevel=0, parent=e)
    for z in (0.09, h - 0.09):
        box(m, (w, 0.14, 0.18), (0, -d / 2 + 0.05, z), bevel=0.02, parent=e)
    for x in (-w / 2 + 0.08, w / 2 - 0.08):
        box(m, (0.16, 0.16, h), (x, -d / 2 + 0.05, h / 2), bevel=0.02, parent=e)
        for z in (0.1, h - 0.1):
            box(STEEL, (0.24, 0.2, 0.2), (x, -d / 2 + 0.03, z), bevel=0.02, parent=e)
    return e


def postmark(x, y, z, r, parent):
    """Round cancel with wavy lines, flat on a local XY face."""
    for k in (1, 0.72):
        ring_ = torus(INK, r * k, r * 0.035, (x, y, z), parent=parent, seg=40, n=6)
    for i in range(4):
        yy = y - r * 0.6 + i * r * 0.4
        tube(INK, [(x + r * 1.1 + t * r * 0.16, yy + math.sin(t * 1.6) * r * 0.08, z) for t in range(9)], r * 0.03, parent, res=1)
    flat(INK, symbol_pts('C', r * 0.3), z - 0.01, z + 0.004, x, y, parent, bevel=0.001)


def stamp(x, y, z, w, h, color, parent, turn=0):
    g = empty((x, y, z), (0, 0, turn), parent)
    s = slab(PAPER, w, h, 0.01, 0, 0.008, 0.002, parent=g)
    n, m_ = 6, 8
    for i in range(n):                                    # perforation
        for yy in (-h / 2, h / 2):
            lathe(KRAFT, [(w / n * 0.26, 0.004), (w / n * 0.26, 0.010)], (-w / 2 + w * (i + 0.5) / n, yy, 0), parent=g, seg=10)
    slab(color, w * 0.8, h * 0.82, 0.01, 0.006, 0.012, 0.001, parent=g)
    flat(PAPER, [(px, py - h * 0.04) for px, py in symbol_pts('A', w * 0.24)], 0.01, 0.016, 0, h * 0.1, g, bevel=0.001)
    for dy, ww in ((-0.18, 0.5), (-0.28, 0.34)):
        slab(PAPER, w * ww, h * 0.05, 0.004, 0.01, 0.015, 0.001, 0, h * dy, g, seg=1)
    return g


def kraft_parcel(size, loc, turn=0, parent=None, light=False, style=0, rope=True):
    """Wrapped in brown paper, tied with string, stamped. The front is -Y."""
    w, d, h = size
    m = KRAFT2 if light else KRAFT
    e = empty(loc, (0, 0, turn), parent)
    box(m, size, (0, 0, h / 2), bevel=0.045, parent=e, seg=3)
    if rope:
        for dx in ((0.0,) if style % 2 else (-0.14 * w, )):
            tube(ROPE, [(dx, -d / 2 - 0.012, 0.0), (dx, -d / 2 - 0.012, h + 0.012), (dx, d / 2 + 0.012, h + 0.012), (dx, d / 2 + 0.012, 0)], 0.022, e)
        zz = h * 0.56
        tube(ROPE, [(-w / 2 - 0.012, -d / 2 - 0.014, zz), (w / 2 + 0.012, -d / 2 - 0.014, zz), (w / 2 + 0.014, d / 2, zz), (-w / 2 - 0.014, d / 2, zz)], 0.022, e, cyclic=True)
        dx = 0.0 if style % 2 else -0.14 * w
        for k in (-1, 1):
            tube(ROPE, [(dx, -d / 2 - 0.03, zz), (dx + k * 0.10, -d / 2 - 0.06, zz + 0.10), (dx + k * 0.2, -d / 2 - 0.05, zz + 0.04), (dx + k * 0.1, -d / 2 - 0.05, zz - 0.02), (dx, -d / 2 - 0.03, zz)], 0.018, e, kind='NURBS')
            tube(ROPE, [(dx, -d / 2 - 0.04, zz), (dx + k * 0.06, -d / 2 - 0.06, zz - 0.1), (dx + k * 0.11, -d / 2 - 0.05, zz - 0.22)], 0.018, e, kind='NURBS')
    f = empty((0, -d / 2 - 0.004, 0), (90, 0, 0), e)       # local XY on the front face
    u = min(w, h)
    if style % 3 == 0:
        stamp(w * 0.30, h * 0.79, 0, u * 0.24, u * 0.28, STAMPTEAL, f, 3)
        postmark(w * 0.12, h * 0.80, 0.004, u * 0.115, f)
        slab(PAPER, w * 0.46, h * 0.28, 0.02, 0, 0.008, 0.003, w * 0.16, h * 0.25, f)
        for i, k in enumerate((0.8, 0.6, 0.7)):
            slab(INK, w * 0.40 * k, 0.018, 0.004, 0.006, 0.011, 0.001, w * 0.16 - w * 0.2 * (1 - k), h * (0.33 - i * 0.075), f, seg=1)
    elif style % 3 == 1:
        slab(PAPER, w * 0.36, h * 0.34, 0.02, 0, 0.008, 0.003, w * 0.24, h * 0.27, f)
        for i, (k, hh) in enumerate(((0.7, 1.8), (0.9, 1), (0.6, 1))):
            slab(INK, w * 0.28 * k, 0.018 * hh, 0.004, 0.006, 0.011, 0.001, w * 0.24 - w * 0.14 * (1 - k), h * (0.36 - i * 0.075), f, seg=1)
        postmark(-w * 0.30, h * 0.30, 0.002, u * 0.13, f)
        stamp(-w * 0.30, h * 0.80, 0, u * 0.2, u * 0.24, STAMPRED, f, -4)
    else:
        stamp(w * 0.31, h * 0.78, 0, u * 0.24, u * 0.28, STAMPRED, f, -3)
        stamp(w * 0.12, h * 0.79, 0, u * 0.2, u * 0.24, STAMPTEAL, f, 2)
        postmark(-w * 0.1, h * 0.28, 0.002, u * 0.15, f)
    return e


def bollard(loc, k=1.0, rope_to=None):
    e = empty(loc, scale=(k,) * 3)
    lathe(STEEL, [(0.62, 0), (0.62, 0.07), (0.56, 0.1)], parent=e)
    for i in range(8):
        a = i * PI / 4 + 0.2
        lathe(BRASS, [(0.045, 0.1), (0.045, 0.14), (0.03, 0.15)], (0.5 * math.cos(a), 0.5 * math.sin(a), 0), parent=e, seg=6)
    lathe(NAVY, [(0.40, 0.08), (0.34, 0.16), (0.31, 0.3), (0.31, 0.85), (0.36, 0.95), (0.5, 1.02), (0.54, 1.1), (0.52, 1.18), (0.4, 1.25), (0.2, 1.28)], parent=e)
    torus(BRASS, 0.535, 0.03, (0, 0, 1.1), parent=e)
    for i in range(4):
        torus(ROPE, 0.385, 0.075, (0, 0, 0.33 + i * 0.135), (2 * (-1) ** i, 3, 0), e)
    return e


def bush(loc, spread, leaves, flowers, size=0.3, seed=1, hang=False):
    """Bougainvillea for the edges of the screen, out of focus."""
    r = np.random.default_rng(seed)
    greens = [mat(f'leaf {i}', c, 0.45, Coat_Weight=0.3, Subsurface_Weight=0.0) for i, c in enumerate(((0.10, 0.30, 0.06), (0.20, 0.42, 0.08), (0.06, 0.22, 0.08)))]
    pinks = [mat(f'petal {i}', c, 0.6) for i, c in enumerate(((0.95, 0.30, 0.36), (1.0, 0.46, 0.42)))]
    shape_ = [(0, 0, 0), (0.3, 0.12, 0.05), (0.62, 0.17, 0.0), (1, 0, -0.1), (0.62, -0.17, 0.0), (0.3, -0.12, 0.05)]
    g = empty(loc)
    mids = [r.normal(0, 1, 3) * np.array(spread) * 0.5 for _ in range(6)]
    for i in range(leaves + flowers):
        c = mids[int(r.integers(6))] + r.normal(0, 0.22, 3) * np.array(spread)
        me = bpy.data.meshes.new('leaf')
        k = size * r.uniform(0.7, 1.3) * (1 if i < leaves else 0.8)
        me.from_pydata([(x * k, y * k * (1 if i < leaves else 1.9), z * k) for x, y, z in shape_], [], [(0, 1, 2, 3), (0, 3, 4, 5)])
        put(me, (greens if i < leaves else pinks)[int(r.integers(3 if i < leaves else 2))], tuple(c), tuple(r.uniform(0, 360, 3)), g, smooth=True)


def lantern_post(loc, high, k=1.0):
    e = empty(loc)
    rod(NAVY, 0.06 * k, (0, 0, 0), (0, 0, high), e)


def rail(y, x0, x1, step, z=GROUND):
    """Posts with a rope along the far edge of the pier."""
    n = round((x1 - x0) / step)
    tops = []
    for i in range(n + 1):
        x = x0 + i * step
        rod(TEAK, 0.16, (x, y, z - 0.6), (x, y, z + 1.0))
        lathe(WHITE, [(0.18, 0), (0.18, 0.1), (0.05, 0.16)], (x, y, z + 1.0))
        tops.append((x, y - 0.17, z + 0.78))
    for a, b in zip(tops, tops[1:]):
        tube(ROPE, sag(a, b, 0.24), 0.055)


def pier(y0, y1, x0, x1, ground=GROUND):
    x = x0
    while x < x1:
        w = float(rnd.uniform(0.52, 0.72))
        box(DECK, (y1 - y0, w - 0.035, 0.16), (x + w / 2, (y0 + y1) / 2, ground - 0.08 + float(rnd.uniform(-0.012, 0.012))), (0, 0, 90), 0.02)
        x += w
    box(TEAK, (x1 - x0, 0.36, 0.34), (0, y1 + 0.1, ground - 0.02), bevel=0.05)


# ------------------------------------------------------------------ the crane above and the signs
def girder(V, bottom, y=-0.7, x0=None, x1=None):
    """Riveted crane beam across the top of the screen; bottom edge at this CSS pixel."""
    z = V.at(0, bottom, y).z
    half = V.size(V.width / 2 + 60, y)
    box(CREAM, (2 * half, 0.5, 0.14), (0, y, z + 0.07), bevel=0.03)
    box(WHITE, (2 * half, 0.22, 2.4), (0, y, z + 1.3), bevel=0)
    box(NAVY, (2 * half, 0.24, 0.10), (0, y, z + 0.34), bevel=0.01)
    box(BRASS, (2 * half, 0.52, 0.03), (0, y, z + 0.005), bevel=0.01)
    step = V.size(27, y)
    x = -half
    while x < half:
        ball(CREAM, 0.035, (x, y - 0.25, z + 0.075), seg=12)
        x += step
    x = -half
    while x < half:
        box(WHITE, (0.09, 0.44, 2.4), (x, y, z + 1.3), bevel=0.01)
        x += step * 6
    return z


def lamp(x, y, z, k=1.0):
    """Ship's caged lamp hanging from the beam."""
    e = empty((x, y, z), scale=(k,) * 3)
    lathe(BRASS, [(0.05, 0), (0.06, -0.1), (0.22, -0.16), (0.24, -0.2), (0.13, -0.21)][::-1], parent=e)
    lathe(WARM, [(0.02, -0.46), (0.12, -0.42), (0.135, -0.3), (0.11, -0.2)], parent=e)
    for i in range(6):
        a = i * PI / 3
        tube(BRASS, [(0.16 * math.cos(a), 0.16 * math.sin(a), -0.2), (0.17 * math.cos(a), 0.17 * math.sin(a), -0.36), (0.1 * math.cos(a), 0.1 * math.sin(a), -0.5), (0, 0, -0.52)], 0.013, e, kind='NURBS', res=2)
    torus(BRASS, 0.168, 0.013, (0, 0, -0.34), parent=e)
    l = bpy.data.lights.new('lamp', 'POINT')
    l.energy, l.color, l.shadow_soft_size = 14 * k, (1, 0.7, 0.35), 0.12
    o = bpy.data.objects.new('lamp', l)
    o.location, o.parent = (0, -0.2, -0.45), e
    scene.collection.objects.link(o)


def sign(V, px, py, w, h, y=-0.8, r=14, face=CREAM, edge=NAVY, line=True, tilt=0, screws=True, scale_=1.0):
    """Enamel plate; px, py is its centre in CSS pixels. Returns the group (local XY = plate, Z to the camera)."""
    s = V.size(1, y)
    w, h, r = w * s, h * s, r * s
    g = empty(V.at(px, py, y), (90, 0, tilt))
    slab(edge, w, h, r, -0.09, 0.02, 0.03, parent=g)
    slab(face, w - 0.09, h - 0.09, max(r - 0.045, 0.03), -0.02, 0.05, 0.03, parent=g, puff=0.012)
    if line:
        o = [(a, b, 0.056) for a, b in outline(w - 0.19, h - 0.19, max(r - 0.09, 0.03))]
        tube(edge, o, 0.010, g, cyclic=True, res=2)
    if screws:
        for a in (-1, 1):
            for b in (-1, 1):
                screw(a * (w / 2 - 0.16), b * (h / 2 - 0.16), 0.055, g, 0.042)
    return g


def eye_chain(V, px, top, bottom, y=-0.8):
    """Chain between two CSS heights."""
    a, b = V.at(px, top, y), V.at(px, bottom, y)
    chain(b, a, r=0.085, m=BRASS, wire=0.022)


def coin(parent, x, y, z, r):
    lathe(GOLD, [(r * 0.96, z), (r, z + r * 0.08), (r, z + r * 0.2), (r * 0.94, z + r * 0.27), (r * 0.82, z + r * 0.27), (r * 0.78, z + r * 0.2), (r * 0.3, z + r * 0.2)], (x, y, 0), parent=parent)
    star3d(GOLD, r * 0.5, z + r * 0.18, z + r * 0.28, r * 0.1, x, y, parent)


def star3d(m, radius, z0, z1, dome, x=0, y=0, parent=None, turn=0):
    pts = []
    for i in range(10):
        a = PI / 2 + i * PI / 5 + math.radians(turn)
        rr = radius * (1.08 if i % 2 == 0 else 0.53)
        pts.append((rr * math.cos(a), rr * math.sin(a)))
    pts = rounded(pts, 0.13)
    b = (z1 - z0) * 0.45
    prof = [(0.95, z0), (1.0, z0 + b * 0.4), (1.0, z1 - b)]
    prof += [(1 - 0.1 * (1 - math.cos(t)), z1 - b + b * math.sin(t)) for t in (i * PI / 16 for i in range(1, 8))]
    prof += [(0.9 * (1 - i / 10), z1 + dome * i / 10) for i in range(1, 10)]
    o = loft(m, pts, prof, (x, y, 0), parent, smooth=True)
    return o


def knob(parent, x, y, r, z=0.0, big=False):
    """Round ship's button: brass ring, porcelain dome."""
    lathe(NAVY, [(r * 1.2, z - 0.05), (r * 1.2, z + 0.02), (r * 1.14, z + 0.04)], (x, y, 0), parent=parent)
    torus(BRASS, r * 1.04, r * 0.13, (x, y, z + 0.05), parent=parent)
    lathe(PORCELAIN, [(r * 0.95, z), (r * 0.95, z + 0.06), (r * 0.9, z + 0.105), (r * 0.78, z + 0.135), (r * 0.5, z + 0.155), (r * 0.2, z + 0.162)], (x, y, 0), parent=parent)


def console(V, px, py, w, h, knobs, y=-1.5):
    """Teak control rail with round buttons. knobs: (px, py, radius px). Returns nothing; HTML draws the icons."""
    s = V.size(1, y)
    c = V.at(px, py, y)
    g = empty(c, (90 - 6, 0, 0))
    W, H = w * s, h * s
    slab(TEAK, W, H, 0.16, -0.5, 0, 0.07, parent=g)
    ring(BRASS, W + 0.02, H + 0.02, 0.17, 0.05, -0.07, 0.025, 0.02, parent=g)
    for a in (-1, 1):
        for b in (-1, 1):
            screw(a * (W / 2 - 0.17), b * (H / 2 - 0.17), 0.01, g, 0.05)
    for x, yy, r in knobs:
        knob(g, (x - px) * s, (py - yy) * s, r * s)
    return g


def hook(V, px, top, bottom, y=0.6):
    """Crane cables, hook block and hook; returns the point where the load hangs."""
    a, b = V.at(px, top, y), V.at(px, bottom, y)
    x, z = b.x, b.z
    for k in (-0.17, -0.06, 0.06, 0.17):
        rod(STEEL, 0.016, (x + k, y, z + 0.9), (x + k * 1.2, y, a.z), seg=8)
    e = empty((x, y, z))
    slab_ = empty((0, 0, 0.62), (90, 0, 0), e)
    slab(CREAM, 0.62, 0.72, 0.16, -0.16, 0.16, 0.05, parent=slab_)
    for i in (-1, 0, 1):
        box(NAVY, (0.13, 1.1, 0.332), (i * 0.3, 0, 0), (0, 0, -32), 0.0, slab_).hide_render = True
    lathe(STEEL, [(0.2, -0.2), (0.2, 0.2)], (0, 0.06, 0), parent=slab_)
    lathe(BRASS, [(0.09, -0.23), (0.09, 0.23)], (0, 0.06, 0), parent=slab_)
    for a in (-1, 1):
        for b_ in (-1, 1):
            screw(a * 0.22, b_ * 0.26, 0.17, slab_, 0.04)
    box(NAVY, (0.64, 0.34, 0.11), (0, 0, 0.3), bevel=0.02, parent=e)
    rod(STEEL, 0.05, (0, 0, 0.0), (0, 0, 0.28), e)
    tube(STEEL, [(0, 0, 0.1), (0.02, 0, 0.0), (0.16, 0, -0.1), (0.19, 0, -0.24), (0.06, 0, -0.36), (-0.1, 0, -0.32), (-0.17, 0, -0.2)], 0.048, e, kind='NURBS')
    return Vector((x, y, z - 0.34))


def plate_button(V, px, py, w, h, face, y=-0.95, rim=None, r=22):
    """Raised enamel button with a metal rim."""
    s = V.size(1, y)
    W, H, R = w * s, h * s, r * s
    g = empty(V.at(px, py, y), (90, 0, 0))
    slab(rim or BRASS, W, H, R, -0.1, 0.05, 0.04, parent=g)
    slab(NAVY, W - 0.07, H - 0.07, R - 0.035, 0.0, 0.06, 0.01, parent=g, seg=2)
    slab(face, W - 0.11, H - 0.11, max(R - 0.055, 0.02), 0.02, 0.15, 0.06, parent=g, seg=8, puff=0.03)
    return g


GREEN_ENAMEL = mat('green enamel', (0.012, 0.36, 0.14), 0.2, Coat_Weight=1.0, Coat_Roughness=0.04, Emission_Color=(0.01, 0.4, 0.14), Emission_Strength=0.12)
SHEET = speckle(mat('sheet', (0.96, 0.91, 0.80), 0.75), 7, 0.10, 0.02)


def sheet(V, px, py, w, h, y=-0.6):
    """Delivery note: thick paper with a perforated lower edge, held by a teak bar with brass clips."""
    s = V.size(1, y)
    W, H = w * s, h * s
    g = empty(V.at(px, py, y), (90, 0, 0))
    n = round(w / 13)
    pts = [(-W / 2, H / 2), (-W / 2, -H / 2)]
    for i in range(n):                                    # torn along the holes
        for t in range(7):
            a = PI - PI * t / 6
            pts.append((-W / 2 + W * (i + 0.5) / n + math.cos(a) * W / n * 0.32, -H / 2 + math.sin(a) * W / n * 0.32))
    pts += [(W / 2, -H / 2), (W / 2, H / 2)]
    loft(SHEET, pts, [(1, -0.03), (1, 0)], parent=g, smooth=False)
    back = empty((0.06, -0.08, -0.06), (0, 0, -1.3), g)
    slab(KRAFT2, W, H, 0.03, -0.03, 0, 0.01, parent=back, seg=1)
    for yy in (H / 2 - 0.12, -H / 2 + 0.16):              # printed airmail stripes
        m = 30
        for i in range(m):
            c = STAMPRED if i % 2 else INK
            x = -W / 2 + 0.14 + (W - 0.28) * (i + 0.5) / m
            d = (W - 0.28) / m * 0.36
            me = bpy.data.meshes.new('stripe')
            me.from_pydata([(x - d - 0.03, yy - 0.04, 0.004), (x + d - 0.03, yy - 0.04, 0.004), (x + d + 0.03, yy + 0.04, 0.004), (x - d + 0.03, yy + 0.04, 0.004)], [], [(0, 1, 2, 3)])
            put(me, c, parent=g)
    rod(TEAK, 0.15, (-W / 2 - 0.25, H / 2 + 0.02, 0.02), (W / 2 + 0.25, H / 2 + 0.02, 0.02), g)
    for k in (-1, 1):
        lathe(BRASS, [(0.16, 0), (0.18, 0.05), (0.12, 0.14), (0.02, 0.18)], (k * (W / 2 + 0.23), H / 2 + 0.02, 0.02), (0, 90 * k, 0), g)
        slab(BRASS, 0.34, 0.42, 0.06, 0.12, 0.2, 0.03, k * W * 0.36, H / 2 - 0.02, g)
        screw(k * W * 0.36, H / 2 - 0.02, 0.2, g, 0.06, STEEL)
    return g


def wooden_tag(V, px, py, w, h, y=-0.9, turn=0):
    """Paper price tag on a string."""
    s = V.size(1, y)
    W, H = w * s, h * s
    g = empty(V.at(px, py, y), (90, 0, turn))
    c = H * 0.28
    pts = [(-W / 2 + c, H / 2), (-W / 2, H / 2 - c), (-W / 2, -H / 2 + c), (-W / 2 + c, -H / 2), (W / 2, -H / 2), (W / 2, H / 2)]
    loft(PAPER, pts, [(1, -0.03), (1, 0)], parent=g, smooth=False)
    torus(BRASS, 0.04, 0.012, (-W / 2 + c, 0, 0.005), parent=g, seg=20, n=8)
    tube(ROPE, [(-W / 2 + c, 0, 0.02), (-W / 2 + c * 0.4, H * 0.5, 0.04), (-W / 2 + c, H * 0.95, 0.0)], 0.012, g, kind='NURBS')
    return g


def stall(V, x0, y0, x1, y1, shelves, y=2.0, deep=2.6, color=(0.17, 0.38, 0.42)):
    """An open container used as a shop. x0..y1 is the front frame in CSS pixels; shelves are the CSS heights of their tops."""
    m = speckle(mat('container teal', color, 0.42, Coat_Weight=0.25), 1.2, 0.10)
    a, b = V.at(x0, y1, y), V.at(x1, y0, y)
    cx, w, h = (a.x + b.x) / 2, b.x - a.x, b.z - a.z
    f = 0.3
    for x in (a.x + f / 2, b.x - f / 2):
        box(m, (f, 0.4, h), (x, y, a.z + h / 2), bevel=0.05)
        for z in (a.z + 0.2, b.z - 0.2):
            box(STEEL, (f + 0.06, 0.5, 0.38), (x, y, z), bevel=0.04)
    for z in (a.z + f / 2, b.z - f / 2):
        box(m, (w, 0.4, f), (cx, y, z), bevel=0.05)
    wall = mat('inside', (0.62, 0.74, 0.74), 0.6)
    n = int(w / 0.5)
    for i in range(n):                                    # back wall of boards
        box(TEAK, (w / n - 0.03, 0.08, h), (a.x + w * (i + 0.5) / n, y + deep, a.z + h / 2), bevel=0.02)
    box(DARK, (w, 0.1, h), (cx, y + deep + 0.1, a.z + h / 2), bevel=0)
    for x in (a.x + 0.06, b.x - 0.06):
        box(m, (0.1, deep, h), (x, y + deep / 2, a.z + h / 2), bevel=0)
    box(m, (w, deep, 0.1), (cx, y + deep / 2, b.z - 0.08), bevel=0)
    box(TEAK, (w, deep, 0.1), (cx, y + deep / 2, a.z + 0.1), bevel=0)
    for z in shelves:
        zz = V.at(0, z, y).z
        box(TEAK, (w - 2 * f + 0.1, 1.5, 0.16), (cx, y + 0.55, zz - 0.08), bevel=0.03)
        box(BRASS, (w - 2 * f + 0.1, 0.03, 0.05), (cx, y - 0.21, zz - 0.02), bevel=0.01)
        area((cx, y + 0.9, zz + h / len(shelves) * 0.78), (cx, y + 0.5, zz), w * 0.8, 150 * w / 7, (1, 0.80, 0.52), size_y=0.3)
    k = int(w / 0.75)
    for i in range(k):                                    # a string of lamps under the roof
        x = a.x + f + (w - 2 * f) * (i + 0.5) / k
        ball(WARM, 0.065, (x, y + 0.1, b.z - 0.46 - 0.05 * (i % 2)), seg=12)
        lathe(BRASS, [(0.05, 0), (0.05, 0.09)], (x, y + 0.1, b.z - 0.42 - 0.05 * (i % 2)), seg=12)
    for k, x in ((-1, a.x), (1, b.x)):                    # doors, wide open
        e = empty((x, y - 0.1, a.z), (0, 0, -k * 62 if k > 0 else 62))
        d = empty((k * 0.0, 0, 0), parent=e)
        box(m, (1.9, 0.1, h - 0.1), (k * 0.98, 0, h / 2), bevel=0.03, parent=d)
        for q in (0.5, 1.45):
            rod(STEEL, 0.045, (k * q, -0.12, 0.1), (k * q, -0.12, h - 0.2), d)
            for zz in (0.15, 0.5, 0.85):
                box(STEEL, (0.16, 0.14, 0.12), (k * q, -0.1, h * zz), bevel=0.02, parent=d)
    return a, b


def chest(parent, width=1.0):
    """Teak sea chest with brass bands."""
    e = empty((0, 0, 0), (0, 0, -20), parent, (width,) * 3)
    box(TEAK, (1.0, 0.62, 0.42), (0, 0, 0.23), bevel=0.03, parent=e)
    rod(TEAK, 0.31, (-0.5, 0, 0.45), (0.5, 0, 0.45), e, seg=40)
    box(NAVY, (1.02, 0.64, 0.05), (0, 0, 0.45), bevel=0.01, parent=e)
    box(BRASS, (1.04, 0.66, 0.06), (0, 0, 0.04), bevel=0.02, parent=e)
    for x in (-0.36, 0.36):
        rod(BRASS, 0.322, (x - 0.055, 0, 0.45), (x + 0.055, 0, 0.45), e, seg=40)
        box(BRASS, (0.11, 0.645, 0.42), (x, 0, 0.23), bevel=0.015, parent=e)
        for z in (0.14, 0.32):
            ball(CREAM, 0.022, (x, -0.325, z), e, seg=10)
    for x in (-0.5, 0.5):
        rod(BRASS, 0.318, (x - 0.02, 0, 0.45), (x + 0.02, 0, 0.45), e, seg=40)
    box(BRASS, (0.2, 0.06, 0.22), (0, -0.325, 0.43), bevel=0.03, parent=e)
    ball(NAVY, 0.035, (0, -0.36, 0.45), e, (1, 0.4, 1), seg=12)
    return e
