"""The glass deck, its magnets and docks, and the parcels on it."""
from kit import *

RIM = 0.82
TALL = 0.6
LEAN = 17
NORMAL = (90 - LEAN, 0, 0)
SIDES = {'N': (0, 1), 'S': (0, -1), 'E': (1, 0), 'W': (-1, 0)}
TURN = {'N': 0, 'S': 180, 'E': -90, 'W': 90}


def frosted(name='frosted', low=(0.08, 0.50, 0.80), high=(0.55, 0.85, 1.0)):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    m = mat(name, (0.86, 0.97, 1.0), 0.17, Transmission_Weight=1.0, IOR=1.22)
    t = m.node_tree
    out = t.nodes['Material Output']
    p = t.nodes['Principled BSDF']
    p.inputs['Coat Weight'].default_value = 1.0
    p.inputs['Coat Roughness'].default_value = 0.02
    d = t.nodes.new('ShaderNodeBsdfPrincipled')
    d.inputs['Base Color'].default_value = (0.50, 0.80, 0.98, 1)
    d.inputs['Roughness'].default_value = 0.15
    d.inputs['Coat Weight'].default_value = 1.0
    d.inputs['Coat Roughness'].default_value = 0.02
    d.inputs['Emission Color'].default_value = (0.50, 0.82, 1.0, 1)
    d.inputs['Emission Strength'].default_value = 0.20
    x = t.nodes.new('ShaderNodeMixShader')
    x.inputs[0].default_value = 0.46
    t.links.new(p.outputs[0], x.inputs[1])
    t.links.new(d.outputs[0], x.inputs[2])
    t.links.new(x.outputs[0], out.inputs[0])
    tc, sp = t.nodes.new('ShaderNodeTexCoord'), t.nodes.new('ShaderNodeSeparateXYZ')        # lighter towards the sky
    mr, rp = t.nodes.new('ShaderNodeMapRange'), t.nodes.new('ShaderNodeValToRGB')
    mr.inputs['From Min'].default_value, mr.inputs['From Max'].default_value = -2.6, 2.6
    rp.color_ramp.elements[0].color, rp.color_ramp.elements[1].color = (*low, 1), (*high, 1)
    t.links.new(tc.outputs['Object'], sp.inputs[0])
    t.links.new(sp.outputs['Y'], mr.inputs[0])
    t.links.new(mr.outputs[0], rp.inputs[0])
    t.links.new(rp.outputs[0], d.inputs['Base Color'])
    t.links.new(rp.outputs[0], d.inputs['Emission Color'])
    return m


def film(color=(0.14, 0.50, 0.88)):
    """Tint on the floor of a cell."""
    m = mat(f'film {color}', color, 0.2, Coat_Weight=1.0, Coat_Roughness=0.02, Emission_Color=color, Emission_Strength=0.10)
    m.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = 0.34
    return m


def glass(name, color, density):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    return absorb(mat(name, (1, 1, 1), 0.0, Transmission_Weight=1.0, IOR=1.46), color, density)


def lit(name, color, low, high):
    """Flat light inside a parcel, brighter at the lower right."""
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    m = emit(name, color, 1)
    t = m.node_tree
    tc, dot, mr = t.nodes.new('ShaderNodeTexCoord'), t.nodes.new('ShaderNodeVectorMath'), t.nodes.new('ShaderNodeMapRange')
    dot.operation = 'DOT_PRODUCT'
    dot.inputs[1].default_value = (0.5, -0.9, 0)
    mr.inputs['From Min'].default_value, mr.inputs['From Max'].default_value = -0.5, 0.5
    mr.inputs['To Min'].default_value, mr.inputs['To Max'].default_value = low, high
    t.links.new(tc.outputs['Object'], dot.inputs[0])
    t.links.new(dot.outputs['Value'], mr.inputs[0])
    t.links.new(mr.outputs[0], t.nodes['Emission'].inputs[1])
    return m


def mix(a, b, t):
    return tuple(x + (y - x) * t for x, y in zip(a, b))


def mark(key, size, z, x, y, parent):
    flat(emit('shade ' + key, COLORS[key][2], 1), symbol_pts(key, size * 1.17), z - 0.03, z + 0.012, x, y, parent)
    flat(mat('mark', (0.95, 0.96, 1), 0.3, Emission_Color=(1, 1, 1), Emission_Strength=0.42), symbol_pts(key, size), z, z + 0.04, x, y, parent)


def opal():
    """Milky stone with soft rainbow patches."""
    if 'opal' in bpy.data.materials:
        return bpy.data.materials['opal']
    m = mat('opal', (1, 1, 1), 0.14, Coat_Weight=1.0, Coat_Roughness=0.02)
    t = m.node_tree
    p = t.nodes['Principled BSDF']
    tc, n, r = t.nodes.new('ShaderNodeTexCoord'), t.nodes.new('ShaderNodeTexNoise'), t.nodes.new('ShaderNodeValToRGB')
    n.inputs['Scale'].default_value, n.inputs['Detail'].default_value, n.inputs['Distortion'].default_value = 2.3, 1.5, 1.2
    e = r.color_ramp.elements
    e[0].position, e[0].color = 0.28, (0.30, 0.45, 1.0, 1)
    e[1].position, e[1].color = 0.74, (0.45, 0.95, 0.82, 1)
    for at, c in ((0.40, (0.72, 0.60, 1.0, 1)), (0.50, (0.96, 0.95, 1.0, 1)), (0.58, (1.0, 0.62, 0.80, 1)), (0.66, (0.95, 0.92, 0.75, 1))):
        x = e.new(at)
        x.color = c
    t.links.new(tc.outputs['Object'], n.inputs['Vector'])
    t.links.new(n.outputs[0], r.inputs[0])
    t.links.new(r.outputs[0], p.inputs['Base Color'])
    t.links.new(r.outputs[0], p.inputs['Emission Color'])
    p.inputs['Emission Strength'].default_value = 0.28
    return m


def parcel(key, x, y, parent, k=1.0, z=0.0, skin='sklo', shop=False):
    g = empty((x, y, z), parent=parent, scale=(k,) * 3)
    tint, inner, _ = COLORS[key]
    low, high = 0.7, 1.25
    body = glass('glass ' + key, tint, 2.0)
    tape = mat('tape ' + key, mix(inner, (1, 1, 1), 0.025), 0.25, Coat_Weight=1.0, Coat_Roughness=0.04, Emission_Color=mix(inner, (1, 1, 1), 0.02), Emission_Strength=0.26)
    edge = emit('lip ' + key, mix(inner, (1, 1, 1), 0.5), 1.0)
    if skin == 'opal':
        body = opal()
        tape = mat('pearl', (0.95, 0.93, 0.97), 0.15, Coat_Weight=1.0)
        edge = emit('opal lip', (1.0, 0.97, 1.0), 1.0)
    elif skin == 'led':
        body = absorb(mat('ice ' + key, (1, 1, 1), 0.42, Transmission_Weight=1.0, IOR=1.31), mix(tint, (1, 1, 1), 0.25), 1.2)
        tape = mat('frost', (0.88, 0.96, 1.0), 0.5, Emission_Color=(0.8, 0.95, 1), Emission_Strength=0.25)
        edge = emit('ice lip', (0.85, 0.97, 1.0), 1.5)
        low, high = 0.9, 1.0
    elif skin == 'jantar':
        tape, edge = GOLD, emit('amber lip', (1.0, 0.80, 0.35), 1.2)
        if shop:
            body, inner = glass('amber', (1.0, 0.50, 0.06), 2.2), (0.95, 0.36, 0.01)
        low, high = 0.5, 1.3
    elif skin == 'obsidian':
        body = mat('obsidian', (0.012, 0.014, 0.022), 0.08, Coat_Weight=1.0, Coat_Roughness=0.02)
        tape = emit('vein ' + key, inner, 1.2)
    slab(body, 0.86, 0.86, 0.2, 0.012, TALL, 0.085, parent=g, seg=14, puff=0.02)
    if skin not in ('opal', 'obsidian'):
        slab(lit('lit ' + key + skin, inner, low, high), 0.82, 0.82, 0.18, 0.016, 0.03, 0.004, parent=g, seg=2)
    if skin != 'obsidian':
        slab(tape, 0.22, 0.885, 0.04, 0.0, TALL + 0.028, 0.1, parent=g, seg=12)
    ring(edge, 0.80, 0.80, 0.17, 0.016, TALL - 0.05, TALL - 0.04 + (0.02 if skin in ('obsidian', 'jantar') else 0), 0.002, parent=g)
    mark(key, 0.235, TALL + 0.03, 0, 0, g)
    if k == 1:                                            # its colour on the glass around
        for py, pw in ((-0.6, 4),):
            l = bpy.data.lights.new('spill', 'POINT')
            l.energy, l.color, l.shadow_soft_size = pw, inner, 0.15
            o = bpy.data.objects.new('spill', l)
            o.location, o.parent = (0, py, 0.16), g
            o.visible_glossy = False
            scene.collection.objects.link(o)
    return g


def seat(x, y, parent):
    """Steel plate of a magnet or a dock: enamel face, screws, a light on the front edge."""
    g = empty((x, y, 0), parent=parent)
    slab(STEEL, 0.97, 0.97, 0.2, -0.16, 0.19, 0.075, parent=g, seg=6)
    ring(BRASS, 0.86, 0.86, 0.16, 0.035, 0.15, 0.205, 0.012, parent=g)
    slab(NAVY, 0.80, 0.80, 0.13, 0.1, 0.2, 0.012, parent=g, seg=3)
    slab(AQUA, 0.36, 0.03, 0.014, 0.1, 0.205, 0.008, 0, -0.452, g, seg=2)
    return g


def magnet(side, x, y, parent, toggle=False):
    g = seat(x, y, parent)
    torus(BRASS, 0.335, 0.045, (0, 0, 0.22), parent=g)
    z = 0.345
    prof = [(0.30, 0.15), (0.30, 0.26), (0.285, 0.31), (0.25, 0.335), (0.1, z)]
    for a in (-1, 1):
        for b in (-1, 1):
            screw(a * 0.325, b * 0.325, 0.2, g, 0.034)
    t = TURN[side]
    if toggle:                                            # pulls now, pushes next time
        lathe(PORCELAIN, prof, parent=g)
        h = empty((0, 0, 0), (0, 0, t), g)
        half = [(0.262 * math.cos(a), 0.262 * math.sin(a)) for a in (-PI / 2 + PI * i / 24 for i in range(25))]
        me_pts = [(px + 0.0, py) for px, py in half]
        flat(NAVY, me_pts, z - 0.02, z + 0.012, 0, 0, h, bevel=0.004)
        flat(INK, arrow_pts(0.15), z - 0.01, z + 0.02, -0.125, 0, h)
        dim = mat('dim arrow', (0.62, 0.72, 0.86), 0.4, Emission_Color=(0.6, 0.75, 0.95), Emission_Strength=0.25)
        flat(dim, arrow_pts(0.13), z + 0.005, z + 0.026, 0.118, 0, h, turn=180)
    else:
        lathe(PORCELAIN, prof, parent=g)
        flat(INK, arrow_pts(0.215), z - 0.02, z + 0.02, 0, 0, g, turn=t)
    return g


def dock(side, key, x, y, parent):
    g = seat(x, y, parent)
    dx, dy = SIDES[side]
    tint, inner, _ = COLORS[key]
    ox, oy = -dx * 0.12, -dy * 0.12
    ring(STEEL, 0.64, 0.64, 0.14, 0.04, 0.15, 0.26, 0.02, ox, oy, g)
    slab(glass('glass ' + key, tint, 2.0), 0.57, 0.57, 0.12, 0.15, 0.36, 0.06, ox, oy, g, seg=8)
    slab(lit('lit ' + key, inner, 0.7, 1.25), 0.55, 0.55, 0.1, 0.205, 0.215, 0.002, ox, oy, g, seg=1)
    mark(key, 0.175, 0.365, ox, oy, g)
    flat(mat('chevron', (0.97, 0.97, 0.95), 0.4, Emission_Color=(1, 1, 1), Emission_Strength=0.5), arrow_pts(0.16, False), 0.19, 0.225, dx * 0.335, dy * 0.335, g, turn=TURN[side])
    return g


def hatch(x, y, parent):
    """Wall: a bolted ship's hatch with a wheel. It clearly does not move."""
    g = empty((x, y, 0), parent=parent)
    slab(BRUSHED, 0.95, 0.95, 0.18, 0, 0.2, 0.06, parent=g, seg=6)
    slab(BRUSHED, 0.70, 0.70, 0.22, 0.18, 0.27, 0.04, parent=g, seg=5)
    for a in (-1, 1):
        for b in (-1, 1):
            screw(a * 0.375, b * 0.375, 0.2, g, 0.045, STEEL)
    torus(WHITE, 0.215, 0.036, (0, 0, 0.37), parent=g)
    for i in range(4):
        a = i * PI / 2 + 0.5
        rod(WHITE, 0.022, (0, 0, 0.37), (0.215 * math.cos(a), 0.215 * math.sin(a), 0.37), g, seg=10)
    lathe(BRASS, [(0.08, 0.26), (0.07, 0.40), (0.04, 0.42)], parent=g)
    return g


def board(grid, docks, loc=(0, 0, 0), k=1.0, rail=True, lean=LEAN, tint=('frosted',), metal=None, skin='sklo'):
    """grid: rows of text, docks as in the levels (N2A, W3, N1T). Returns the group."""
    rows, cols = len(grid), len(grid[0])
    B = empty(loc, (90 - lean, 0, 0), scale=(k, k / math.cos(math.radians(lean - 2)), k))
    W, H = cols + 2 * RIM, rows + 2 * RIM
    metal = metal or BRASS
    b = slab(frosted(*tint), W, H, 0.55, -0.62, 0, 0.17, seg=10)
    cut(b, [joined([slab(None, 0.93, 0.93, 0.2, -0.085, 0.3, 0.08, c - (cols - 1) / 2, (rows - 1) / 2 - r, seg=5) for r in range(rows) for c in range(cols)])])
    b.parent = B
    for px, py in ((c - (cols - 1) / 2, (rows - 1) / 2 - r) for r in range(rows) for c in range(cols)):
        slab(film(*tint[1:2]), 0.86, 0.86, 0.17, -0.082, -0.078, 0.001, px, py, B, seg=1)
        tube(EDGE_SOFT, [(a + px, d + py, 0.004) for a, d in outline(0.94, 0.94, 0.2, 6)], 0.009, B, cyclic=True, res=1)
    tube(EDGE, [(a, d, -0.03) for a, d in outline(W - 0.12, H - 0.12, 0.5)], 0.034, B, cyclic=True, res=2)
    tube(EDGE_SOFT, [(a, d, 0.004) for a, d in outline(W - 0.44, H - 0.44, 0.42)], 0.012, B, cyclic=True, res=1)
    tube(AQUA, [(a, d, -0.5) for a, d in outline(W - 0.02, H - 0.02, 0.55)], 0.03, B, cyclic=True, res=2)
    if rail:
        tube(metal, [(a, d, -0.3) for a, d in outline(W + 0.16, H + 0.16, 0.62)], 0.055, B, cyclic=True)
        tube(metal, [(a, d, -0.62) for a, d in outline(W + 0.04, H + 0.04, 0.57)], 0.05, B, cyclic=True)
        for x in (-1, 1):                                 # lifting lugs at the corners
            for y in (-1, 1):
                g = empty((x * (W / 2 - 0.36), y * (H / 2 - 0.36), 0), parent=B)
                slab(STEEL, 0.5, 0.5, 0.2, -0.04, 0.07, 0.04, parent=g)
                torus(BRASS, 0.13, 0.035, (0, 0, 0.09), parent=g)
                lathe(BRASS, [(0.07, 0.05), (0.07, 0.12), (0.04, 0.15)], parent=g)
                for a in (-1, 1):
                    for d in (-1, 1):
                        screw(a * 0.18, d * 0.18, 0.07, g, 0.026)
    for d in docks:
        side, i, rest = d[0], int(d[1]), d[2:]
        dx, dy = SIDES[side]
        x = dx * (cols / 2 + 0.5) if dx else i - 1 - (cols - 1) / 2
        y = dy * (rows / 2 + 0.5) if dy else (rows - 1) / 2 - (i - 1)
        dock(side, rest, x, y, B) if rest and rest in COLORS else magnet(side, x, y, B, rest == 'T')
    for r, line in enumerate(grid):
        for c, what in enumerate(line):
            x, y = c - (cols - 1) / 2, (rows - 1) / 2 - r
            if what == '#':
                hatch(x, y, B)
            elif what in COLORS:
                parcel(what, x, y, B, z=-0.085, skin=skin)
    return B


EDGE_SOFT = emit('edge soft', (0.75, 0.96, 1.0), 1.15)
