"""Materials and building blocks of the harbour. Blender units: one unit is one cell of the board."""
import json, math, os
import bpy, bmesh
import numpy as np
from mathutils import Vector, Euler, Matrix

SRC = os.environ.get('SRC', '/private/tmp/claude-501/s/589985524449/scratchpad/pristav')   # downloads (see ../ASSETS.md)
QUALITY = float(os.environ.get('Q', 1))
SCALE = float(os.environ.get('SCALE', 1))
PI = math.pi
rnd = np.random.default_rng(7)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.render.threads_mode, scene.render.threads = 'FIXED', int(os.environ.get('THREADS', 5))
scene.cycles.use_denoising = True
scene.cycles.use_adaptive_sampling = True
scene.cycles.adaptive_threshold = 0.02
scene.cycles.max_bounces = 10
scene.cycles.transmission_bounces = 8
scene.cycles.diffuse_bounces = 3
scene.cycles.glossy_bounces = 4
scene.cycles.transparent_max_bounces = 8
scene.cycles.caustics_refractive = False
scene.cycles.caustics_reflective = False
scene.cycles.sample_clamp_indirect = 5
scene.cycles.sample_clamp_direct = 20
scene.cycles.blur_glossy = 0.5
scene.render.use_persistent_data = False
scene.view_settings.view_transform = 'Khronos PBR Neutral'
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB'

BLUE, ORANGE, GREEN = 'A', 'B', 'C'
COLORS = {'A': ((0.05, 0.16, 1.0), (0.015, 0.07, 1.0), (0.0, 0.01, 0.35)),
          'B': ((1.0, 0.5, 0.02), (1.0, 0.34, 0.0), (0.62, 0.12, 0.0)),
          'C': ((0.06, 0.9, 0.45), (0.01, 0.58, 0.20), (0.0, 0.2, 0.07))}
HAZE = (0.78, 0.89, 1.0)


# ------------------------------------------------------------------ materials
def mat(name, color=(1, 1, 1), rough=0.5, **kw):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*color, 1)
    p.inputs['Roughness'].default_value = rough
    for k, v in kw.items():
        p.inputs[k.replace('_', ' ')].default_value = (*v, 1) if isinstance(v, tuple) else v
    return m


def emit(name, color, power):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()
    e, o = t.nodes.new('ShaderNodeEmission'), t.nodes.new('ShaderNodeOutputMaterial')
    e.inputs[0].default_value, e.inputs[1].default_value = (*color, 1), power
    t.links.new(e.outputs[0], o.inputs[0])
    return m


def image(path, data=False):
    i = bpy.data.images.load(path, check_existing=True)
    if data:
        i.colorspace_settings.name = 'Non-Color'
    return i


def textured(name, folder, scale, tint=None, mix=0.0, bright=1.0, rough=None, bump=0.5, turn=0.0, coat=0.0, jitter=True, sat=1.0):
    """Box-projected photo texture (CC0) in object space; every object gets its own piece of it."""
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    m = mat(name)
    t = m.node_tree
    p = t.nodes['Principled BSDF']
    tc = t.nodes.new('ShaderNodeTexCoord')
    mp = t.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (1 / scale,) * 3
    mp.inputs['Rotation'].default_value = (0, 0, math.radians(turn))
    t.links.new(tc.outputs['Object'], mp.inputs['Vector'])
    vec = mp.outputs[0]
    oi = t.nodes.new('ShaderNodeObjectInfo')
    if jitter:
        add = t.nodes.new('ShaderNodeVectorMath')
        mul = t.nodes.new('ShaderNodeVectorMath')
        mul.operation = 'SCALE'
        mul.inputs['Scale'].default_value = 7.3
        t.links.new(oi.outputs['Random'], mul.inputs[0])
        t.links.new(vec, add.inputs[0])
        t.links.new(mul.outputs[0], add.inputs[1])
        vec = add.outputs[0]

    def tex(file, data):
        n = t.nodes.new('ShaderNodeTexImage')
        n.image = image(f'{SRC}/dl/ph/{folder}/{file}.jpg', data)
        n.projection, n.projection_blend = 'BOX', 0.15
        t.links.new(vec, n.inputs[0])
        return n.outputs[0]
    col = tex('Diffuse', False)
    hs = t.nodes.new('ShaderNodeHueSaturation')
    hs.inputs['Saturation'].default_value = sat
    hs.inputs['Value'].default_value = bright
    t.links.new(col, hs.inputs['Color'])
    col = hs.outputs[0]
    if jitter:
        var = t.nodes.new('ShaderNodeMapRange')
        var.inputs['To Min'].default_value, var.inputs['To Max'].default_value = bright * 0.82, bright * 1.15
        t.links.new(oi.outputs['Random'], var.inputs[0])
        t.links.new(var.outputs[0], hs.inputs['Value'])
    if tint:
        x = t.nodes.new('ShaderNodeMix')
        x.data_type = 'RGBA'
        x.inputs['Factor'].default_value = mix
        x.inputs['B'].default_value = (0, 0, 0, 1)
        x.inputs[7].default_value = (*tint, 1)
        t.links.new(col, x.inputs[6])
        col = x.outputs[2]
    t.links.new(col, p.inputs['Base Color'])
    if rough is None:
        t.links.new(tex('Rough', True), p.inputs['Roughness'])
    else:
        p.inputs['Roughness'].default_value = rough
    p.inputs['Coat Weight'].default_value = coat
    if bump:
        b = t.nodes.new('ShaderNodeBump')
        b.inputs['Strength'].default_value, b.inputs['Distance'].default_value = bump, 0.05
        g = t.nodes.new('ShaderNodeRGBToBW')
        t.links.new(col, g.inputs[0])
        t.links.new(g.outputs[0], b.inputs['Height'])
        t.links.new(b.outputs[0], p.inputs['Normal'])
    return m


def speckle(m, scale, amount, dist=0.02, stretch=(1, 1, 1)):
    """A little unevenness, so paint and metal are not computer-smooth."""
    t = m.node_tree
    p = t.nodes['Principled BSDF']
    tc = t.nodes.new('ShaderNodeTexCoord')
    mp = t.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = stretch
    n = t.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value, n.inputs['Detail'].default_value = scale, 4
    b = t.nodes.new('ShaderNodeBump')
    b.inputs['Strength'].default_value, b.inputs['Distance'].default_value = amount, dist
    t.links.new(tc.outputs['Object'], mp.inputs[0])
    t.links.new(mp.outputs[0], n.inputs['Vector'])
    t.links.new(n.outputs[0], b.inputs['Height'])
    t.links.new(b.outputs[0], p.inputs['Normal'])
    r = t.nodes.new('ShaderNodeMapRange')
    base = p.inputs['Roughness'].default_value
    r.inputs['From Min'].default_value, r.inputs['From Max'].default_value = 0.3, 0.7
    r.inputs['To Min'].default_value, r.inputs['To Max'].default_value = max(0.05, base - 0.1), base + 0.14
    t.links.new(n.outputs[0], r.inputs[0])
    t.links.new(r.outputs[0], p.inputs['Roughness'])
    return m


def haze(m, length=420.0, color=HAZE, most=0.85):
    """Air between the camera and a distant thing."""
    t = m.node_tree
    if 'haze' in t.nodes:
        return m
    out = next(n for n in t.nodes if n.type == 'OUTPUT_MATERIAL')
    src = out.inputs[0].links[0].from_socket
    cam_ = t.nodes.new('ShaderNodeCameraData')
    f = t.nodes.new('ShaderNodeMapRange')
    f.name = 'haze'
    f.inputs['From Min'].default_value, f.inputs['From Max'].default_value = 24, 24 + length
    f.inputs['To Max'].default_value = most
    e = t.nodes.new('ShaderNodeEmission')
    e.inputs[0].default_value = (*color, 1)
    mx = t.nodes.new('ShaderNodeMixShader')
    t.links.new(cam_.outputs['View Distance'], f.inputs[0])
    t.links.new(f.outputs[0], mx.inputs[0])
    t.links.new(src, mx.inputs[1])
    t.links.new(e.outputs[0], mx.inputs[2])
    t.links.new(mx.outputs[0], out.inputs[0])
    return m


def absorb(m, color, density):
    t = m.node_tree
    v = t.nodes.new('ShaderNodeVolumeAbsorption')
    v.inputs['Color'].default_value, v.inputs['Density'].default_value = (*color, 1), density
    t.links.new(v.outputs[0], t.nodes['Material Output'].inputs['Volume'])
    return m


CREAM = speckle(mat('cream enamel', (0.90, 0.84, 0.70), 0.24, Coat_Weight=0.7, Coat_Roughness=0.08), 5, 0.10)
NAVY = speckle(mat('navy enamel', (0.012, 0.045, 0.14), 0.26, Coat_Weight=0.7, Coat_Roughness=0.06), 6, 0.10)
WHITE = speckle(mat('white paint', (0.86, 0.87, 0.86), 0.32, Coat_Weight=0.4), 3, 0.12)
PORCELAIN = mat('porcelain', (0.95, 0.95, 0.93), 0.14, Coat_Weight=0.8, Coat_Roughness=0.03, Emission_Color=(1.0, 0.98, 0.94), Emission_Strength=0.16)
BRASS = mat('brass', (0.98, 0.70, 0.30), 0.2, Metallic=1.0)
STEEL = mat('steel', (0.60, 0.64, 0.70), 0.26, Metallic=1.0)
BRUSHED = speckle(mat('brushed', (0.50, 0.54, 0.60), 0.34, Metallic=1.0), 2.2, 0.02, stretch=(1, 22, 1))
DARK = mat('dark iron', (0.05, 0.06, 0.075), 0.4, Metallic=0.5)
CORAL = speckle(mat('coral paint', (0.74, 0.17, 0.11), 0.35, Coat_Weight=0.3), 4, 0.1)
KRAFT = speckle(mat('kraft', (0.66, 0.43, 0.24), 0.75), 14, 0.16, 0.03)
KRAFT2 = speckle(mat('kraft light', (0.80, 0.60, 0.38), 0.75), 14, 0.16, 0.03)
PAPER = mat('paper', (0.95, 0.91, 0.82), 0.7)
INK = mat('ink', (0.03, 0.06, 0.16), 0.6)
STAMPRED = mat('stamp red', (0.70, 0.12, 0.10), 0.6)
STAMPTEAL = mat('stamp teal', (0.10, 0.42, 0.45), 0.6)
ROPE = speckle(mat('rope', (0.78, 0.64, 0.42), 0.85), 30, 0.7, 0.04, (1, 1, 1))
GOLD = mat('gold', (1.0, 0.60, 0.07), 0.16, Metallic=0.85, Coat_Weight=0.6, Emission_Color=(1.0, 0.5, 0.03), Emission_Strength=0.16)
TEAK = textured('teak', 'raw_plank_wall', 3.2, tint=(0.46, 0.22, 0.09), mix=0.35, bright=1.0, rough=0.38, bump=0.5, coat=0.25)
DECK = textured('deck', 'raw_plank_wall', 5.0, tint=(0.80, 0.42, 0.16), mix=0.40, bright=1.08, rough=0.55, bump=0.6, coat=0.15)
WARM = emit('warm lamp', (1.0, 0.74, 0.38), 9)
AQUA = emit('aqua light', (0.10, 0.84, 1.0), 3.2)
EDGE = emit('edge light', (0.50, 0.93, 1.0), 4.0)


# ------------------------------------------------------------------ geometry
def empty(loc=(0, 0, 0), rot=(0, 0, 0), parent=None, scale=(1, 1, 1)):
    o = bpy.data.objects.new('empty', None)
    o.location, o.scale = loc, scale
    o.rotation_euler = [math.radians(a) for a in rot]
    o.parent = parent
    scene.collection.objects.link(o)
    return o


def put(me, m, loc=(0, 0, 0), rot=(0, 0, 0), parent=None, smooth=None):
    o = bpy.data.objects.new('o', me)
    if m and not me.materials:
        me.materials.append(m)
    o.location = loc
    o.rotation_euler = [math.radians(a) for a in rot]
    o.parent = parent
    if smooth is not None:
        for f in me.polygons:
            f.use_smooth = smooth
    scene.collection.objects.link(o)
    return o


def mesh(bm):
    me = bpy.data.meshes.new('m')
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    return me


def box(m, size, loc=(0, 0, 0), rot=(0, 0, 0), bevel=0.03, parent=None, seg=2):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co = [c * s for c, s in zip(v.co, size)]
    if bevel:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bevel, min(size) * 0.45), segments=seg, affect='EDGES', profile=0.6)
    return put(mesh(bm), m, loc, rot, parent)


def rod(m, r, a, b, parent=None, r2=None, seg=24, caps=True):
    a, b = Vector(a), Vector(b)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=caps, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=(b - a).length)
    o = put(mesh(bm), m, (a + b) / 2, parent=parent)
    for f in o.data.polygons:
        f.use_smooth = len(f.vertices) == 4
    o.rotation_euler = (b - a).to_track_quat('Z', 'Y').to_euler()
    return o


def lathe(m, profile, loc=(0, 0, 0), rot=(0, 0, 0), parent=None, seg=48):
    """Turned piece around local Z: list of (radius, z)."""
    bm = bmesh.new()
    rings = [[bm.verts.new((max(r, 1e-4) * math.cos(2 * PI * i / seg), max(r, 1e-4) * math.sin(2 * PI * i / seg), z)) for i in range(seg)] for r, z in profile]
    for a, b in zip(rings, rings[1:]):
        for i in range(seg):
            bm.faces.new((a[i], a[(i + 1) % seg], b[(i + 1) % seg], b[i])).smooth = True
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])
    o = put(mesh(bm), m, loc, rot, parent)
    return o


def torus(m, R, r, loc=(0, 0, 0), rot=(0, 0, 0), parent=None, seg=48, n=12):
    bm = bmesh.new()
    rings = [[bm.verts.new(((R + r * math.cos(2 * PI * j / n)) * math.cos(2 * PI * i / seg), (R + r * math.cos(2 * PI * j / n)) * math.sin(2 * PI * i / seg), r * math.sin(2 * PI * j / n))) for j in range(n)] for i in range(seg)]
    for i in range(seg):
        for j in range(n):
            bm.faces.new((rings[i][j], rings[(i + 1) % seg][j], rings[(i + 1) % seg][(j + 1) % n], rings[i][(j + 1) % n])).smooth = True
    return put(mesh(bm), m, loc, rot, parent)


def ball(m, r, loc=(0, 0, 0), parent=None, scale=(1, 1, 1), seg=24, rot=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=r)
    o = put(mesh(bm), m, loc, rot, parent, smooth=True)
    o.scale = scale
    return o


def tube(m, pts, r, parent=None, loc=(0, 0, 0), cyclic=False, kind='POLY', res=4):
    c = bpy.data.curves.new('tube', 'CURVE')
    c.dimensions, c.bevel_depth, c.bevel_resolution, c.resolution_u = '3D', r, res, 8
    c.use_fill_caps = True
    s = c.splines.new('NURBS' if kind == 'NURBS' else 'POLY')
    s.points.add(len(pts) - 1)
    for p, q in zip(s.points, pts):
        p.co = (*q, 1)
    s.use_cyclic_u, s.use_smooth = cyclic, True
    if kind == 'NURBS':
        s.order_u, s.use_endpoint_u = 4, True
    o = bpy.data.objects.new('tube', c)
    c.materials.append(m)
    o.location, o.parent = loc, parent
    scene.collection.objects.link(o)
    return o


def sag(a, b, drop, n=24):
    a, b = Vector(a), Vector(b)
    return [tuple(a.lerp(b, i / n) - Vector((0, 0, drop * 4 * (i / n) * (1 - i / n)))) for i in range(n + 1)]


def outline(w, h, r, n=10):
    pts = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for i in range(n + 1):
            a = math.radians(a0 + 90 * i / n)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def loft(m, pts, prof, loc=(0, 0, 0), parent=None, smooth=True):
    """A closed outline lifted through (scale or inset function, z) steps."""
    bm = bmesh.new()
    rings = [[bm.verts.new((x * k, y * k, z)) for x, y in pts] for k, z in prof]
    for a, b in zip(rings, rings[1:]):
        for i in range(len(a)):
            bm.faces.new((a[i], a[(i + 1) % len(a)], b[(i + 1) % len(a)], b[i])).smooth = smooth
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])
    return put(mesh(bm), m, loc, parent=parent)


def slab(m, w, h, r, z0, z1, bevel, x=0, y=0, parent=None, seg=5, puff=0.0):
    """Rounded plate lying in local XY with a quarter-round edge; puff domes the top."""
    bm = bmesh.new()
    prof = [(bevel * (1 - math.sin(PI / 2 * i / seg)), z0 + bevel * (1 - math.cos(PI / 2 * i / seg))) for i in range(seg + 1)]
    prof += [(bevel * (1 - math.cos(PI / 2 * i / seg)), z1 - bevel + bevel * math.sin(PI / 2 * i / seg)) for i in range(seg + 1)]
    rings = [[bm.verts.new((px, py, z)) for px, py in outline(w - 2 * i, h - 2 * i, max(r - i, 0.004))] for i, z in prof]
    if puff:
        hw, hh = w / 2 - bevel, h / 2 - bevel
        last = rings[-1]
        for i in range(1, 12):
            t = 1 - i / 12
            rings.append([bm.verts.new((v.co.x * t, v.co.y * t, z1 + puff * (1 - (v.co.x * t / hw) ** 4) * (1 - (v.co.y * t / hh) ** 4))) for v in last])
    for a, b in zip(rings, rings[1:]):
        n = len(a)
        for i in range(n):
            bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i])).smooth = True
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])
    return put(mesh(bm), m, (x, y, 0), parent=parent)


def cut(obj, cutters):
    for c in cutters:
        mod = obj.modifiers.new('cut', 'BOOLEAN')
        mod.operation, mod.object, mod.solver = 'DIFFERENCE', c, 'EXACT'
        c.hide_render = True
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(obj.evaluated_get(dg))
    obj.modifiers.clear()
    obj.data = me
    for c in cutters:
        bpy.data.objects.remove(c)
    return obj


def joined(objs):
    bm = bmesh.new()
    for o in objs:
        n = len(bm.verts)
        bm.from_mesh(o.data)
        bm.verts.ensure_lookup_table()
        for v in bm.verts[n:]:
            v.co += o.location
    bm.to_mesh(objs[0].data)
    bm.free()
    objs[0].location = (0, 0, 0)
    for o in objs[1:]:
        bpy.data.objects.remove(o)
    return objs[0]


def ring(m, w, h, r, width, z0, z1, bevel, x=0, y=0, parent=None):
    o = slab(m, w, h, r, z0, z1, bevel, parent=None)
    c = slab(None, w - 2 * width, h - 2 * width, max(r - width, 0.01), z0 - 1, z1 + 1, 0.004)
    cut(o, [c])
    o.location, o.parent = (x, y, 0), parent
    return o


def rounded(pts, c=0.14, times=3):
    for _ in range(times):
        pts = [q for a, b in zip(pts, pts[1:] + pts[:1]) for q in (
            (a[0] + (b[0] - a[0]) * c, a[1] + (b[1] - a[1]) * c), (b[0] + (a[0] - b[0]) * c, b[1] + (a[1] - b[1]) * c))]
    return pts


def flat(m, pts, z0, z1, x=0, y=0, parent=None, turn=0, bevel=0.014):
    a = math.radians(turn)
    pts = [(px * math.cos(a) - py * math.sin(a), px * math.sin(a) + py * math.cos(a)) for px, py in pts]
    return loft(m, pts, [(1, z0), (1, z1 - bevel), (0.985, z1 - bevel * 0.3), (0.95, z1)], (x, y, 0), parent, smooth=False)


def symbol_pts(key, s):
    if key == 'A':
        return [(0.94 * s * math.cos(t), 0.94 * s * math.sin(t)) for t in (i * PI / 32 for i in range(64))]
    if key == 'B':
        return rounded([(1.22 * s * math.cos(t), 1.22 * s * math.sin(t) - 0.16 * s) for t in (PI / 2 + i * 2 * PI / 3 for i in range(3))], 0.13)
    return rounded([(0, 1.18 * s), (-1.18 * s, 0), (0, -1.18 * s), (1.18 * s, 0)], 0.13)


def arrow_pts(s, shaft=True):
    """Points up."""
    w = 0.17 * s
    h = [(0, 0.9), (-0.82, 0.08), (-0.56, -0.18), (-0.17, 0.2), (-0.17, -0.88), (0.17, -0.88), (0.17, 0.2), (0.56, -0.18), (0.82, 0.08)]
    if not shaft:
        h = [(0, 0.5), (-0.85, -0.3), (-0.6, -0.56), (0, 0.02), (0.6, -0.56), (0.85, -0.3)]
    return rounded([(x * s, y * s) for x, y in h], 0.12, 2)


def screw(x, y, z, parent, r=0.045, m=None):
    lathe(m or BRASS, [(r, z - 0.02), (r, z + 0.008), (r * 0.7, z + 0.022)], (x, y, 0), parent=parent, seg=20)
    box(DARK, (r * 1.25, r * 0.22, 0.006), (x, y, z + 0.022), (0, 0, float(rnd.uniform(0, 180))), 0, parent)


def chain(a, b, parent=None, r=0.09, m=None, wire=0.026):
    """Oval links from a to b."""
    a, b = Vector(a), Vector(b)
    step = r * 1.36
    n = max(2, round((b - a).length / step))
    q = (b - a).to_track_quat('Z', 'Y')
    pts = []
    me = None
    for i in range(n):
        if me is None:
            o = torus(m or STEEL, r * 0.72, wire, parent=parent, seg=20, n=8)
            for v in o.data.vertices:
                v.co.y *= 1.45
            me = o.data
        else:
            o = put(me, None, parent=parent)
        o.location = a.lerp(b, (i + 0.5) / n)
        o.rotation_mode = 'QUATERNION'
        o.rotation_quaternion = q @ Euler((0, 0, (i % 2) * PI / 2)).to_quaternion() @ Euler((PI / 2, 0, 0)).to_quaternion()


# ------------------------------------------------------------------ light and camera
def area(loc, at, size, power, color=(1, 1, 1), size_y=None, glossy=True):
    l = bpy.data.lights.new('area', 'AREA')
    l.energy, l.size, l.color = power, size, color
    if size_y:
        l.shape, l.size_y = 'RECTANGLE', size_y
    o = bpy.data.objects.new('area', l)
    o.location = loc
    o.rotation_euler = (Vector(at) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    o.visible_glossy = glossy
    scene.collection.objects.link(o)
    return o


def sun(direction, power, color, angle=1.0):
    l = bpy.data.lights.new('sun', 'SUN')
    l.energy, l.color, l.angle = power, color, math.radians(angle)
    o = bpy.data.objects.new('sun', l)
    o.rotation_euler = Vector(direction).to_track_quat('-Z', 'Y').to_euler()
    scene.collection.objects.link(o)
    return o


def world(strength=0.8, turn=0):
    w = bpy.data.worlds.new('w')
    scene.world = w
    w.use_nodes = True
    t = w.node_tree
    e = t.nodes.new('ShaderNodeTexEnvironment')
    e.image = image(f'{SRC}/env.hdr')
    tc, mp = t.nodes.new('ShaderNodeTexCoord'), t.nodes.new('ShaderNodeMapping')
    mp.inputs['Rotation'].default_value = (0, 0, math.radians(turn))
    t.links.new(tc.outputs['Generated'], mp.inputs[0])
    t.links.new(mp.outputs[0], e.inputs[0])
    t.links.new(e.outputs[0], t.nodes['Background'].inputs[0])
    t.nodes['Background'].inputs[1].default_value = strength


class View:
    """Long lens looking straight at the board; the horizon is moved by shifting the lens, so verticals stay vertical."""
    def __init__(self, width, height, ppu, board_y, horizon_y, dist=24.0, fstop=1.2):
        self.width, self.height, self.ppu, self.board_y, self.dist = width, height, ppu, board_y, dist
        self.eye = (board_y - horizon_y) / ppu
        self.units = height / ppu
        self.mid = (board_y - height / 2) / ppu
        cam = bpy.data.cameras.new('cam')
        self.cam = cam
        cam.sensor_fit, cam.sensor_height = 'VERTICAL', 24
        cam.lens = 24 * dist / self.units
        cam.shift_y = (self.mid - self.eye) / self.units
        cam.clip_end = 6000
        cam.dof.use_dof, cam.dof.focus_distance, cam.dof.aperture_fstop = True, dist - 0.3, fstop
        o = bpy.data.objects.new('cam', cam)
        o.location = (0, -dist, self.eye)
        o.rotation_euler = (PI / 2, 0, 0)
        scene.collection.objects.link(o)
        scene.camera = o
        scene.render.resolution_x, scene.render.resolution_y = width, height
        scene.render.resolution_percentage = round(100 * SCALE)

    def at(self, px, py, y=0.0):
        """World point on the plane at depth y that shows at this CSS pixel."""
        k = (self.dist + y) / self.dist
        return Vector(((px - self.width / 2) / self.ppu * k, y, self.eye + ((self.board_y - py) / self.ppu - self.eye) * k))

    def size(self, px, y=0.0):
        return px / self.ppu * (self.dist + y) / self.dist

    def px(self, p):
        x, y, z = p
        k = self.dist / (self.dist + y)
        return self.width / 2 + x * k * self.ppu, self.board_y - (self.eye + (z - self.eye) * k) * self.ppu


def render(path, samples):
    scene.cycles.samples = max(8, int(samples * QUALITY))
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)


def sheen(loc, size, roll, power, at=(0, 0, 0), color=(1, 0.98, 0.94)):
    """A bright card that only shows as a reflection."""
    q = (Vector(at) - Vector(loc)).to_track_quat('-Z', 'Y') @ Euler((0, 0, math.radians(roll))).to_quaternion()
    me = bpy.data.meshes.new('card')
    w, h = size[0] / 2, size[1] / 2
    me.from_pydata([(-w, -h, 0), (w, -h, 0), (w, h, 0), (-w, h, 0)], [], [(0, 1, 2, 3)])
    o = put(me, emit(f'card{power}', color, power), loc)
    o.rotation_mode, o.rotation_quaternion = 'QUATERNION', q
    o.visible_camera = o.visible_diffuse = o.visible_shadow = o.visible_transmission = False
    return o
