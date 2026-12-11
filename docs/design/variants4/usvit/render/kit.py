"""Geometry and materials of the morning sorting hall. One unit is one cell of the board."""
import math, random
import bpy, bmesh
import numpy as np
from mathutils import Matrix, Vector

V, R4, T4 = Vector, Matrix.Rotation, Matrix.Translation
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
CUR = Matrix.Identity(4)                                # every mesh is baked through this matrix


class at:
    """with at(matrix): everything built inside is moved by it."""
    def __init__(self, m): self.m = m
    def __enter__(self):
        global CUR
        self.old, CUR = CUR, CUR @ self.m
    def __exit__(self, *a):
        global CUR
        CUR = self.old


# ------------------------------------------------------------ materials
def mat(name, color, rough=0.4, metal=0.0, coat=0.0, emit=0.0, ecol=None, **kw):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*color, 1)
    p.inputs['Roughness'].default_value, p.inputs['Metallic'].default_value = rough, metal
    p.inputs['Coat Weight'].default_value, p.inputs['Coat Roughness'].default_value = coat, 0.05
    p.inputs['Emission Color'].default_value = (*(ecol or color), 1)
    p.inputs['Emission Strength'].default_value = emit
    for k, v in kw.items():
        p.inputs[k.replace('_', ' ')].default_value = v
    return m


def glow(name, color, power):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()
    e, o = t.nodes.new('ShaderNodeEmission'), t.nodes.new('ShaderNodeOutputMaterial')
    e.inputs[0].default_value, e.inputs[1].default_value = (*color, 1), power
    t.links.new(e.outputs[0], o.inputs[0])
    return m


def ramp_by_height(m, stops, emit=None):
    """Colour along the height of the part itself (attribute g, 0 at the bottom)."""
    t = m.node_tree
    p = t.nodes['Principled BSDF']
    a, r = t.nodes.new('ShaderNodeAttribute'), t.nodes.new('ShaderNodeValToRGB')
    a.attribute_name = 'g'
    e = r.color_ramp.elements
    while len(e) < len(stops):
        e.new(0.5)
    for q, (pos, col) in zip(e, stops):
        q.position, q.color = pos, (*col, 1)
    t.links.new(a.outputs['Fac'], r.inputs[0])
    t.links.new(r.outputs[0], p.inputs['Base Color'])
    if emit:
        t.links.new(r.outputs[0], p.inputs['Emission Color'])
        p.inputs['Emission Strength'].default_value = emit
    return m


def streaks(m, scale, lo, hi, tint=0.0):
    """Brushed metal: noise drawn out along one axis changes the roughness."""
    t = m.node_tree
    p = t.nodes['Principled BSDF']
    c, mp, n, r = (t.nodes.new('ShaderNode' + k) for k in ('TexCoord', 'Mapping', 'TexNoise', 'MapRange'))
    mp.inputs['Scale'].default_value = scale
    n.inputs['Scale'].default_value, n.inputs['Detail'].default_value = 1, 3
    r.inputs['From Min'].default_value, r.inputs['From Max'].default_value = 0.3, 0.7
    r.inputs['To Min'].default_value, r.inputs['To Max'].default_value = lo, hi
    t.links.new(c.outputs['Object'], mp.inputs[0]); t.links.new(mp.outputs[0], n.inputs['Vector'])
    t.links.new(n.outputs[0], r.inputs[0]); t.links.new(r.outputs[0], p.inputs['Roughness'])
    return m


M = dict(
    alu=streaks(mat('alu', (0.47, 0.49, 0.52), 0.3, 1.0), (1.2, 60, 60), 0.2, 0.42),
    aludark=mat('aludark', (0.36, 0.36, 0.38), 0.35, 1.0),
    brass=streaks(mat('brass', (0.95, 0.66, 0.24), 0.2, 1.0), (40, 40, 2), 0.13, 0.3),
    brassd=mat('brassd', (0.62, 0.38, 0.11), 0.3, 1.0),
    cream=mat('cream', (0.80, 0.70, 0.54), 0.22, 0, 0.8),
    white=mat('white', (0.93, 0.92, 0.89), 0.25, 0, 0.6),
    enamel=mat('enamel', (0.86, 0.82, 0.73), 0.12, 0, 1.0, emit=0.05),
    navy=mat('navy', (0.008, 0.018, 0.055), 0.5, 0, 0.0, Specular_IOR_Level=0.12),
    teal=mat('teal', (0.03, 0.20, 0.24), 0.28, 0, 0.6),
    dark=mat('dark', (0.03, 0.03, 0.035), 0.5),
    rubber=mat('rubber', (0.045, 0.048, 0.055), 0.55),
    seam=mat('seam', (0.10, 0.105, 0.12), 0.5),
    kraft=mat('kraft', (0.62, 0.33, 0.13), 0.6),
    kraft2=mat('kraft2', (0.76, 0.47, 0.22), 0.6),
    tape=mat('tape', (0.80, 0.58, 0.32), 0.25, 0, 0.5),
    paper=mat('paper', (0.93, 0.90, 0.83), 0.6),
    ink=mat('ink', (0.10, 0.12, 0.2), 0.6),
    red=mat('red', (0.75, 0.10, 0.05), 0.4, 0, 0.4),
    blue=mat('blue', (0.04, 0.16, 0.65), 0.35, 0, 0.5),
    orange=mat('orange', (0.95, 0.32, 0.02), 0.35, 0, 0.5),
    led=glow('led', (1.0, 0.58, 0.13), 3.0),
    ledsoft=glow('ledsoft', (1.0, 0.70, 0.28), 1.8),
    bulb=glow('bulb', (1.0, 0.78, 0.42), 14),
    steel=mat('steel', (0.03, 0.24, 0.27), 0.35, 0, 0.4),
    rack=mat('rack', (0.05, 0.22, 0.30), 0.4, 0, 0.3),
    city=mat('city', (0.60, 0.52, 0.52), 0.9),
)


# ------------------------------------------------------------ meshes
def place(me, material, smooth=None, g=True):
    if g and len(me.vertices):
        ys = np.empty(len(me.vertices) * 3, np.float32)
        me.vertices.foreach_get('co', ys)
        ys = ys.reshape(-1, 3)
        ax = 1
        lo, hi = ys[:, ax].min(), ys[:, ax].max()
        a = me.attributes.new('g', 'FLOAT', 'POINT')
        a.data.foreach_set('value', (ys[:, ax] - lo) / max(hi - lo, 1e-6))
    me.transform(CUR)
    if material:
        me.materials.append(material)
    if smooth is not None:
        for f in me.polygons:
            f.use_smooth = smooth(f) if callable(smooth) else smooth
    o = bpy.data.objects.new('o', me)
    scene.collection.objects.link(o)
    return o


def finish(bm, material, smooth=None):
    me = bpy.data.meshes.new('m')
    bm.to_mesh(me)
    bm.free()
    return place(me, material, smooth)


def outline(w, h, r, n=14, x=0, y=0):
    r = max(min(r, w / 2 - 1e-4, h / 2 - 1e-4), 1e-3)
    pts = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for i in range(n + 1):
            a = math.radians(a0 + 90 * i / n)
            pts.append((x + cx + r * math.cos(a), y + cy + r * math.sin(a)))
    return pts


def shell(bm, rings, close=True):
    rr = [[bm.verts.new(p) for p in ring] for ring in rings]
    for a, b in zip(rr, rr[1:]):
        n = len(a)
        for i in range(n):
            bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    if close:
        bm.faces.new(list(reversed(rr[0])))
        bm.faces.new(rr[-1])


def slab(material, w, h, r, z0, z1, bevel=0.04, x=0, y=0, seg=5, crown=0.0, n=14):
    """Rounded plate lying in x, y with rolled edges; crown domes its top."""
    prof = [(0, z0)] if z0 < z1 - bevel else []
    for i in range(seg + 1):
        a = math.pi / 2 * i / seg
        prof.append((bevel * (1 - math.cos(a)), z1 - bevel + bevel * math.sin(a)))
    rings = [[(px, py, z) for px, py in outline(w - 2 * k, h - 2 * k, max(r - k, 0.01), n, x, y)] for k, z in prof]
    if crown:
        hw, hh = w / 2 - bevel, h / 2 - bevel
        for i in range(1, 12):
            t = 1 - i / 12
            rings.append([(x + (px - x) * t, y + (py - y) * t, z1 + crown * (1 - abs((px - x) * t / hw) ** 3) * (1 - abs((py - y) * t / hh) ** 3)) for px, py, _ in rings[len(prof) - 1]])
    bm = bmesh.new()
    shell(bm, rings)
    return finish(bm, material, lambda f: len(f.vertices) == 4 and bevel > 0.004)


def ring(material, w, h, r, band, z0, z1, bevel=0.03, x=0, y=0, n=20):
    """Rounded frame: a closed strip, round on both upper edges."""
    b = min(bevel, band / 2 - 1e-3)
    prof = [(0, z0)] + [(b * (1 - math.cos(a)), z1 - b + b * math.sin(a)) for a in (math.pi / 2 * i / 5 for i in range(6))]
    prof += [(band - k, z) for k, z in reversed(prof)]
    bm = bmesh.new()
    rr = [[bm.verts.new((px, py, z)) for px, py in outline(w - 2 * k, h - 2 * k, max(r - k, 0.02), n, x, y)] for k, z in prof]
    rr.append(rr[0])
    for a, c in zip(rr, rr[1:]):
        for i in range(len(a)):
            j = (i + 1) % len(a)
            bm.faces.new((a[i], a[j], c[j], c[i]))
    return finish(bm, material, lambda f: True)


def poly(material, pts, z0, z1, bevel=0.015):
    """A flat shape cut from a plate; pts anticlockwise."""
    n = len(pts)
    cx, cy = sum(p[0] for p in pts) / n, sum(p[1] for p in pts) / n
    size = max(max(abs(p[0] - cx), abs(p[1] - cy)) for p in pts)
    prof = [(0, z0), (0, z1 - bevel)] + [(bevel * (1 - math.cos(a)), z1 - bevel + bevel * math.sin(a)) for a in (0.5, 1.0, 1.57)]
    bm = bmesh.new()
    shell(bm, [[(cx + (px - cx) * (1 - k / size), cy + (py - cy) * (1 - k / size), z) for px, py in pts] for k, z in prof])
    return finish(bm, material, lambda f: False)


def soften(pts, corner=0.13, times=3):
    for _ in range(times):
        pts = [q for a, b in zip(pts, pts[1:] + pts[:1]) for q in (
            (a[0] + (b[0] - a[0]) * corner, a[1] + (b[1] - a[1]) * corner), (b[0] + (a[0] - b[0]) * corner, b[1] + (a[1] - b[1]) * corner))]
    return pts


def shape(key, size):
    if key == 'A':
        return [(0.94 * size * math.cos(t), 0.94 * size * math.sin(t)) for t in (i * math.pi / 24 for i in range(48))]
    if key == 'B':
        return soften([(1.22 * size * math.cos(t), 1.22 * size * math.sin(t) - 0.16 * size) for t in (math.pi / 2 + i * 2 * math.pi / 3 for i in range(3))])
    return soften([(0, 1.15 * size), (-1.15 * size, 0), (0, -1.15 * size), (1.15 * size, 0)])


def starpts(radius, inner=0.5, times=3):
    pts = []
    for i in range(10):
        a = math.pi / 2 + i * math.pi / 5
        rr = radius * (1 if i % 2 == 0 else inner)
        pts.append((rr * math.cos(a), rr * math.sin(a)))
    return soften(pts, 0.14, times)


def star(material, radius, z0, z1, dome, x=0, y=0):
    pts = starpts(radius * 1.06)
    prof = [(0.96, z0), (1.0, z0 + 0.02), (1.0, z1)] + [(1 - 0.12 * (1 - math.cos(t)), z1 + 0.05 * radius * math.sin(t)) for t in (0.5, 1.0, 1.57)]
    prof += [(0.88 * (1 - i / 8), z1 + 0.05 * radius + dome * (i / 8) ** 0.8) for i in range(1, 8)]
    bm = bmesh.new()
    shell(bm, [[(x + px * k, y + py * k, z) for px, py in pts] for k, z in prof])
    return finish(bm, material, lambda f: len(f.vertices) == 4)


def stroke(material, pts, width, z0, z1):
    """Round-ended line on a plate."""
    for a, b in zip(pts, pts[1:]):
        a, b = V((*a, 0)), V((*b, 0))
        d = b - a
        with at(T4((a + b) / 2) @ R4(math.atan2(d.y, d.x), 4, 'Z')):
            slab(material, d.length + width, width, width / 2, z0, z1, 0.008, seg=2, n=8)


def box(material, size, loc=(0, 0, 0), bevel=0.03, turn=0, seg=2):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co = [c * s for c, s in zip(v.co, size)]
    if bevel:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bevel, min(size) * 0.45), segments=seg, affect='EDGES', profile=0.6)
    with at(T4(loc) @ R4(math.radians(turn), 4, 'Z')):
        return finish(bm, material, False)


def lathe(material, prof, n=40, smooth=True):
    """prof: (radius, height) pairs, axis z."""
    bm = bmesh.new()
    shell(bm, [[(max(r, 1e-4) * math.cos(2 * math.pi * i / n), max(r, 1e-4) * math.sin(2 * math.pi * i / n), z) for i in range(n)] for r, z in prof])
    return finish(bm, material, lambda f: len(f.vertices) == 4 and smooth)


def along(a, b):
    """Matrix that puts the z axis on the line a-b."""
    a, b = V(a), V(b)
    return T4(a) @ (b - a).to_track_quat('Z', 'Y').to_matrix().to_4x4(), (b - a).length


def rod(material, r, a, b, n=20, cap=0.0):
    m, L = along(a, b)
    with at(m):
        c = min(cap, r * 0.6)
        prof = [(r - c, 0), (r, c), (r, L - c), (r - c, L)] if c else [(r, 0), (r, L)]
        return lathe(material, prof, n)


def tubes(material, lines, r, smooth=True, res=2):
    c = bpy.data.curves.new('t', 'CURVE')
    c.dimensions, c.bevel_depth, c.bevel_resolution, c.use_fill_caps = '3D', r, res, True
    for pts in lines:
        s = c.splines.new('POLY')
        s.points.add(len(pts) - 1)
        for p, q in zip(s.points, pts):
            p.co = (*q, 1)
        s.use_smooth = smooth
    o = bpy.data.objects.new('t', c)
    o.matrix_world = CUR
    c.materials.append(material)
    scene.collection.objects.link(o)
    return o


def cable(material, pts, r):
    """Smooth hose through the points."""
    out = []
    P = [V(pts[0])] + [V(p) for p in pts] + [V(pts[-1])]
    for i in range(1, len(P) - 2):
        for k in range(10):
            t = k / 10
            out.append(0.5 * ((2 * P[i]) + (P[i + 1] - P[i - 1]) * t + (2 * P[i - 1] - 5 * P[i] + 4 * P[i + 1] - P[i + 2]) * t * t + (3 * P[i] - P[i - 1] - 3 * P[i + 1] + P[i + 2]) * t ** 3))
    out.append(P[-1])
    return tubes(material, [out], r)


def screw(x, y, z, r=0.045, material=None):
    with at(T4((x, y, z))):
        lathe(material or M['aludark'], [(r * 1.25, -0.01), (r * 1.25, 0.008), (r, 0.012), (r, r * 0.55), (r * 0.75, r * 0.8)], 18)
        box(M['dark'], (r * 1.1, r * 0.22, 0.01), (0, 0, r * 0.8), 0, turn=35)


# ------------------------------------------------------------ props
def carton(w, d, h, m=None, tape=True, label=True, seed=0):
    """A parcel standing on z = 0, its front faces -y: kraft, tape, a label with a printed code, a string sometimes."""
    rnd = random.Random(seed)
    m = m or M['kraft' if rnd.random() < 0.6 else 'kraft2']
    box(m, (w, d, h), (0, 0, h / 2), 0.02)
    if tape:
        box(M['tape'], (w * 0.17, d + 0.012, h + 0.012), (0, 0, h / 2), 0.015)
    if label:
        lw, lh = w * 0.30, h * 0.36
        x, z = w * 0.28, h * 0.34
        box(M['paper'], (lw, 0.01, lh), (x, -d / 2 - 0.004, z), 0)
        for i in range(9):
            if rnd.random() < 0.8:
                box(M['ink'], (lw * 0.05, 0.006, lh * 0.28), (x - lw * 0.4 + i * lw * 0.1, -d / 2 - 0.009, z - lh * 0.22), 0)
        for k, ln in ((0.34, 0.7), (0.2, 0.5), (0.06, 0.6)):
            box(M['ink'], (lw * ln, 0.006, lh * 0.05), (x - lw * (0.9 - ln) / 2, -d / 2 - 0.009, z + lh * k), 0)
        sx, sz, sw = -w * 0.30, h * 0.70, min(w, h) * 0.22      # stamp with a white border, postmark across it
        box(M['paper'], (sw, 0.008, sw * 1.2), (sx, -d / 2 - 0.004, sz), 0)
        box(M[rnd.choice(('red', 'blue', 'teal', 'orange'))], (sw * 0.8, 0.008, sw), (sx, -d / 2 - 0.007, sz), 0)
        box(M['paper'], (sw * 0.34, 0.008, sw * 0.34), (sx, -d / 2 - 0.010, sz + sw * 0.1), 0)
        cx, cz_ = sx + sw * 0.75, sz - sw * 0.25
        rr = [[(cx + sw * q * math.cos(a), -d / 2 - 0.013, cz_ + sw * q * math.sin(a)) for a in (i * math.pi / 16 for i in range(33))] for q in (0.55, 0.36)]
        tubes(M['ink'], rr + [[(cx + sw * (0.5 + t * 0.15), -d / 2 - 0.013, cz_ + sw * (k * 0.2 + 0.05 * math.sin(t * 1.6))) for t in range(9)] for k in (-1, 0, 1)], min(w, h) * 0.006)
    if rnd.random() < 0.35:
        box(M['paper'], (w * 0.28, d * 0.4, 0.008), (w * 0.26, 0, h + 0.004), 0)


def conveyor(a, b, width, z, led=True, parcels=(), legs=True):
    """Belt from a to b (x, y) at height z. parcels: (distance, size, turn)."""
    a, b = V((*a, 0)), V((*b, 0))
    d = b - a
    L = d.length
    with at(T4(a) @ R4(math.atan2(d.y, d.x), 4, 'Z')):      # local x runs along the belt
        box(M['rubber'], (L, width - 0.2, 0.12), (L / 2, 0, z - 0.06), 0.03)
        x = 0.12
        while x < L:
            box(M['seam'], (0.03, width - 0.24, 0.012), (x, 0, z + 0.003), 0)
            x += 0.3
        for k in (-1, 1):
            y = k * (width / 2)
            box(M['alu'], (L, 0.13, 0.30), (L / 2, y, z - 0.06), 0.04)
            box(M['brass'], (L, 0.05, 0.05), (L / 2, y, z + 0.10), 0.02)
            if led:
                box(M['led'], (L, 0.02, 0.045), (L / 2, y + k * 0.068, z - 0.06), 0)
            box(M['navy'], (L, 0.08, 0.12), (L / 2, y, z - 0.26), 0.02)
            x = 0.5
            while x < L:
                screw_side(x, y + k * 0.07, z + 0.03, k)
                x += 0.6
        if legs:
            x = 0.6
            while x < L:
                for k in (-1, 1):
                    box(M['aludark'], (0.12, 0.12, z - 0.2), (x, k * (width / 2 - 0.06), (z - 0.2) / 2), 0.02)
                    box(M['brassd'], (0.24, 0.24, 0.06), (x, k * (width / 2 - 0.06), 0.03), 0.02)
                box(M['aludark'], (0.07, width - 0.2, 0.07), (x, 0, z * 0.45), 0.01)
                x += 2.4
        for n, (t, s, turn) in enumerate(parcels):
            with at(T4((t, 0, z + 0.01)) @ R4(math.radians(turn), 4, 'Z')):
                carton(*s, seed=n * 7 + int(t * 10))


def screw_side(x, y, z, k):
    with at(T4((x, y, z)) @ R4(math.radians(90 * k), 4, 'X')):
        pass


def robot(base, pts, carry=True, r=0.34, seed=3):
    """Arm in cream enamel with brass joints, dark hoses and a two-finger hand. pts: joints in space."""
    P = [V(base)] + [V(p) for p in pts]
    radii = [r * 1.15, r, r * 0.8, r * 0.55, r * 0.5]
    for i, (a, b) in enumerate(zip(P, P[1:])):
        m, L = along(a, b)
        q, w = radii[i], radii[i + 1] if i + 1 < len(radii) else radii[-1]
        with at(m):
            lathe(M['cream'], [(q * 0.72, 0), (q * 0.86, L * 0.1), (q * 0.80, L * 0.4), (w * 0.7, L * 0.8), (w * 0.62, L)], 28)
            lathe(M['brass'], [(q * 0.90, L * 0.16), (q * 0.93, L * 0.18), (q * 0.90, L * 0.20)], 28)
            lathe(M['navy'], [(q * 0.84, L * 0.62), (q * 0.86, L * 0.63), (q * 0.82, L * 0.74), (q * 0.80, L * 0.75)], 28)
    for i, p in enumerate(P[:-1]):
        q = radii[i]
        rod(M['cream'], q * 1.02, p + V((0, -q * 0.95, 0)), p + V((0, q * 0.95, 0)), 32, 0.06)
        rod(M['brass'], q * 1.07, p + V((0, -q * 0.55, 0)), p + V((0, -q * 0.35, 0)), 32, 0.02)
        rod(M['brass'], q * 0.72, p + V((0, -q * 1.04, 0)), p + V((0, -q * 0.9, 0)), 32, 0.03)
        rod(M['navy'], q * 0.50, p + V((0, -q * 1.08, 0)), p + V((0, -q * 1.0, 0)), 32, 0.02)
        for k in range(6):
            a = k * math.pi / 3
            rod(M['brassd'], q * 0.08, p + V((q * 0.61 * math.cos(a), -q * 1.10, q * 0.61 * math.sin(a))), p + V((q * 0.61 * math.cos(a), -q, q * 0.61 * math.sin(a))), 8)
    for side in (-1, 1):
        cable(M['dark'], [P[0] + V((0, -r * side, r)), (P[0] + P[1]) / 2 + V((0, -r * 1.1 * side, r * 1.35)), P[1] + V((0, -r * 1.1 * side, r * 1.25)), (P[1] + P[2]) / 2 + V((0, -r * side, r * 1.3)), P[2] + V((0, -r * 0.8 * side, r * 1.0)), P[-1] + V((0, -0.1 * side, 0.2))], 0.045)
    hand = P[-1]
    rod(M['navy'], r * 0.62, hand + V((0, 0, 0.05)), hand + V((0, 0, -0.14)), 28, 0.03)
    rod(M['led'], r * 0.64, hand + V((0, 0, -0.03)), hand + V((0, 0, -0.06)), 28)
    box(M['cream'], (1.22, 0.34, 0.16), hand + V((0, 0, -0.2)), 0.05)
    for k in (-1, 1):
        box(M['brass'], (0.09, 0.42, 0.62), hand + V((k * 0.56, 0, -0.50)), 0.03)
        box(M['dark'], (0.06, 0.36, 0.40), hand + V((k * 0.51, 0, -0.58)), 0.02)
    if carry:
        with at(T4(hand + V((0, 0, -1.04))) @ R4(math.radians(0), 4, 'Z')):
            carton(0.96, 0.8, 0.74, seed=seed)
