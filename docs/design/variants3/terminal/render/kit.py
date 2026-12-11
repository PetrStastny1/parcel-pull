"""Shared Blender helpers: scene set-up, materials and simple rounded shapes. Needs bpy, numpy, pillow."""
import math, os, tempfile
import bpy, bmesh
import numpy as np
from mathutils import Vector
from PIL import Image

TMP = tempfile.mkdtemp()
QUALITY = float(os.environ.get('Q', 1))
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.render.threads_mode, scene.render.threads = 'FIXED', 4
prefs = bpy.context.preferences.addons['cycles'].preferences
prefs.compute_device_type = 'METAL'
prefs.get_devices()
for d in prefs.devices:
    d.use = d.type == 'METAL'
c = scene.cycles
c.device, c.use_denoising = os.environ.get('DEV', 'GPU'), True
c.max_bounces, c.transmission_bounces, c.transparent_max_bounces = 16, 14, 16
c.sample_clamp_indirect, c.blur_glossy = 6, 0.4
scene.view_settings.view_transform = 'Standard'
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'


def mat(name, color=(0.9, 0.9, 0.9), rough=0.4, metal=0.0, emit=0.0, glass=0.0, ior=1.45, coat=0.0, alpha=1.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*color, 1)
    p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metal
    p.inputs['Transmission Weight'].default_value = glass
    p.inputs['IOR'].default_value = ior
    p.inputs['Coat Weight'].default_value = coat
    p.inputs['Coat Roughness'].default_value = 0.05
    p.inputs['Alpha'].default_value = alpha
    if emit:
        p.inputs['Emission Color'].default_value = (*color, 1)
        p.inputs['Emission Strength'].default_value = emit
    return m


def absorb(m, color, density):
    t = m.node_tree
    v = t.nodes.new('ShaderNodeVolumeAbsorption')
    v.inputs['Color'].default_value = (*color, 1)
    v.inputs['Density'].default_value = density
    t.links.new(v.outputs[0], t.nodes['Material Output'].inputs['Volume'])
    return m


def put(me, m, loc=(0, 0, 0), smooth=None):
    o = bpy.data.objects.new('o', me)
    o.location = loc
    if m:
        me.materials.append(m)
    if smooth is not None:
        for f in me.polygons:
            f.use_smooth = smooth
    scene.collection.objects.link(o)
    return o


def lathe(profile, m, loc=(0, 0, 0), seg=96, arc=None, flat=()):
    """Surface of revolution of (radius, z) points. Radius 0 closes the shape."""
    bm = bmesh.new()
    rings = []
    for r, z in profile:
        if r <= 1e-6:
            rings.append([bm.verts.new((0, 0, z))])
        else:
            rings.append([bm.verts.new((r * math.cos(2 * math.pi * i / seg), r * math.sin(2 * math.pi * i / seg), z)) for i in range(seg)])
    for a, b in zip(rings, rings[1:]):
        if len(a) == 1 and len(b) == 1:
            continue
        for i in range(seg):
            j = (i + 1) % seg
            if len(a) == 1:
                bm.faces.new((a[0], b[j], b[i]))
            elif len(b) == 1:
                bm.faces.new((a[i], a[j], b[0]))
            else:
                bm.faces.new((a[i], a[j], b[j], b[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new('lathe')
    bm.to_mesh(me)
    bm.free()
    o = put(me, m, loc, True)
    sm = o.modifiers.new('n', 'EDGE_SPLIT')
    sm.split_angle = math.radians(38)
    return o


def torus(R, r, m, loc=(0, 0, 0), seg=96, rs=14):
    prof = [(R + r * math.cos(2 * math.pi * k / rs), r * math.sin(2 * math.pi * k / rs)) for k in range(rs + 1)]
    return lathe(prof, m, loc, seg)


def outline(w, h, r, n=16):
    pts = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for i in range(n + 1):
            a = math.radians(a0 + 90 * i / n)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def slab(m, w, h, r, z0, z1, bevel, loc=(0, 0), seg=6, crown=0.0, hole=None):
    """Rounded plate with a quarter-round edge; crown domes the top; hole=(w,h,r) makes a frame."""
    bm = bmesh.new()
    prof = []
    for i in range(seg + 1):
        a = math.pi / 2 * i / seg
        prof.append((bevel * (1 - math.sin(a)), z0 + bevel * (1 - math.cos(a))))
    for i in range(seg + 1):
        a = math.pi / 2 * i / seg
        prof.append((bevel * (1 - math.cos(a)), z1 - bevel + bevel * math.sin(a)))
    ring = lambda ww, hh, rr, inset, z: [bm.verts.new((x, y, z)) for x, y in outline(ww - 2 * inset, hh - 2 * inset, max(rr - inset, 0.004))]
    rings = [ring(w, h, r, i, z) for i, z in prof]
    if crown:
        hw, hh = w / 2 - bevel, h / 2 - bevel
        rim = rings[-1]
        for i in range(1, 24):
            t = 1 - i / 24
            rings.append([bm.verts.new((v.co.x * t, v.co.y * t, z1 + crown * (1 - (v.co.x * t / hw) ** 4) * (1 - (v.co.y * t / hh) ** 4))) for v in rim])
    n = len(rings[0])

    def bridge(a, b):
        for i in range(n):
            bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    for a, b in zip(rings, rings[1:]):
        bridge(a, b)
    if hole:
        inner = [ring(hole[0], hole[1], hole[2], -i, z) for i, z in prof]
        for a, b in zip(inner, inner[1:]):
            bridge(b, a)
        bridge(rings[-1], inner[-1])
        bridge(inner[0], rings[0])
    else:
        bm.faces.new(list(reversed(rings[0])))
        bm.faces.new(rings[-1])
    for f in bm.faces:
        f.smooth = True
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new('slab')
    bm.to_mesh(me)
    bm.free()
    o = put(me, m, (loc[0], loc[1], 0))
    e = o.modifiers.new('n', 'EDGE_SPLIT')
    e.split_angle = math.radians(50)
    return o


def prism(pts, m, z0, z1, bevel=0.02, loc=(0, 0, 0)):
    """Extruded flat polygon with a small bevel."""
    bm = bmesh.new()
    f = bm.faces.new([bm.verts.new((x, y, z0)) for x, y in pts])
    r = bmesh.ops.extrude_face_region(bm, geom=[f])
    for v in [g for g in r['geom'] if isinstance(g, bmesh.types.BMVert)]:
        v.co.z = z1
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new('prism')
    bm.to_mesh(me)
    bm.free()
    o = put(me, m, loc)
    b = o.modifiers.new('b', 'BEVEL')
    b.width, b.segments, b.limit_method = bevel, 4, 'ANGLE'
    return o


def rod(a, b, r, m, seg=20):
    a, b = Vector(a), Vector(b)
    o = lathe([(0, 0), (r, 0), (r, (b - a).length), (0, (b - a).length)], m, a, seg)
    o.rotation_euler = (b - a).to_track_quat('Z', 'Y').to_euler()
    return o


def box(m, sx, sy, sz, loc, bevel=0.05, rot=0):
    o = slab(m, sx, sy, min(sx, sy) * 0.12, loc[2] - sz / 2, loc[2] + sz / 2, min(bevel, sz / 2.1), (loc[0], loc[1]), 3)
    o.rotation_euler[2] = rot
    return o


def area(loc, size, power, color=(1, 1, 1), size_y=None, at=(0, 0, 0)):
    l = bpy.data.lights.new('area', 'AREA')
    l.energy, l.size, l.color = power, size, color
    if size_y:
        l.shape, l.size_y = 'RECTANGLE', size_y
    o = bpy.data.objects.new('area', l)
    o.location = loc
    o.rotation_euler = (Vector(at) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    scene.collection.objects.link(o)
    return o


def sun(direction, power, angle=0.03, color=(1, 1, 1)):
    l = bpy.data.lights.new('sun', 'SUN')
    l.energy, l.angle, l.color = power, angle, color
    o = bpy.data.objects.new('sun', l)
    o.rotation_euler = (-Vector(direction)).to_track_quat('-Z', 'Y').to_euler()
    scene.collection.objects.link(o)
    return o


def sky_world(stops, strength=1.0):
    """World colour by height: [(0..1, rgb)], 0.5 is the horizon."""
    w = bpy.data.worlds.new('sky')
    scene.world = w
    w.use_nodes = True
    t = w.node_tree
    tc, sep, ramp = (t.nodes.new(n) for n in ('ShaderNodeTexCoord', 'ShaderNodeSeparateXYZ', 'ShaderNodeValToRGB'))
    mr = t.nodes.new('ShaderNodeMapRange')
    mr.inputs['From Min'].default_value = -1
    t.links.new(tc.outputs['Generated'], sep.inputs[0])
    t.links.new(sep.outputs['Z'], mr.inputs[0])
    t.links.new(mr.outputs[0], ramp.inputs[0])
    t.links.new(ramp.outputs[0], t.nodes['Background'].inputs[0])
    el = ramp.color_ramp.elements
    el[0].position, el[0].color = stops[0][0], (*stops[0][1], 1)
    el[1].position, el[1].color = stops[-1][0], (*stops[-1][1], 1)
    for p, col in stops[1:-1]:
        el.new(p).color = (*col, 1)
    t.nodes['Background'].inputs[1].default_value = strength


cam = bpy.data.cameras.new('cam')
camera = bpy.data.objects.new('cam', cam)
scene.collection.objects.link(camera)
scene.camera = camera
cam.clip_end = 1000


def shot(w, h, samples, path=None):
    scene.render.resolution_x, scene.render.resolution_y = w, h
    scene.cycles.samples = max(12, int(samples * QUALITY))
    f = path or os.path.join(TMP, 's.png')
    scene.render.filepath = f
    try:
        bpy.ops.render.render(write_still=True)
    except RuntimeError:                                        # the graphics card is out of memory
        scene.cycles.device = 'CPU'
        bpy.ops.render.render(write_still=True)
    return np.asarray(Image.open(f).convert('RGBA')).astype(np.float32) / 255


def clear(keep_lights=True):
    for o in list(scene.objects):
        if o is camera or (keep_lights and o.type == 'LIGHT'):
            continue
        bpy.data.objects.remove(o)
