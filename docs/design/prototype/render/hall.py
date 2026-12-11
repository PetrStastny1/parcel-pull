"""Renders the bright warehouse behind the board: one hall, two framings. World 1 is enough, haze.py makes the
light of the other worlds from it.

python hall.py <outDir> <wide|tall>-<world> [...]        Q=0.1 SCALE=0.5 is a quick draft
"""
import math, os, sys

WANTED = sys.argv[2:]
sys.argv = sys.argv[:2]
from render import *
from mathutils import Vector, Euler

SCALE = float(os.environ.get('SCALE', 1))
root.scale = (1, 1, 1)
for o in list(scene.objects):
    if o.type == 'LIGHT':
        bpy.data.objects.remove(o)
scene.view_settings.view_transform = 'Khronos PBR Neutral'
scene.cycles.max_bounces = 8
scene.cycles.transmission_bounces = 4

# sky low and high, sun, strength of both, light strips; the haze is in haze.py
WORLDS = {
    1: dict(low=(0.66, 0.85, 1.0), high=(0.16, 0.42, 1.0), sun=(1.0, 0.96, 0.9), power=2.6, sky=0.95, led=(0.10, 0.62, 1.0)),
    2: dict(low=(0.72, 0.92, 1.0), high=(0.08, 0.46, 1.0), sun=(1.0, 1.0, 1.0), power=3.4, sky=1.05, led=(0.05, 0.70, 1.0)),
    3: dict(low=(1.0, 0.66, 0.58), high=(0.34, 0.34, 0.95), sun=(1.0, 0.66, 0.42), power=3.0, sky=0.9, led=(0.35, 0.45, 1.0)),
    4: dict(low=(0.52, 0.54, 1.0), high=(0.14, 0.16, 0.66), sun=(0.72, 0.74, 1.0), power=1.5, sky=0.82, led=(0.10, 0.75, 1.0)),
    5: dict(low=(0.86, 0.96, 1.0), high=(0.42, 0.72, 0.96), sun=(0.92, 0.97, 1.0), power=2.0, sky=1.1, led=(0.25, 0.85, 1.0)),
}
FRAMES = {                                              # half of the hall, conveyors, camera, picture
    'wide': dict(half=8.2, belt=5.0, eye=(0, -1.5, 3.7), at=(0, 20, 3.1), lens=21, size=(1920, 1200)),
    'tall': dict(half=5.6, belt=2.75, eye=(0, -2.0, 4.3), at=(0, 20, 4.5), lens=25, size=(1080, 2000)),
}


def obj(name, me, mat, loc=(0, 0, 0), turn=(0, 0, 0), smooth=False):
    o = bpy.data.objects.new(name, me)
    me.materials.append(mat)
    o.location, o.rotation_euler = loc, [math.radians(a) for a in turn]
    for f in me.polygons:
        f.use_smooth = smooth
    scene.collection.objects.link(o)
    return o


def box(mat, size, loc, turn=(0, 0, 0), bevel=0.03, parent=None):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co = [c * s for c, s in zip(v.co, size)]
    if bevel:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bevel, min(size) * 0.45), segments=3, affect='EDGES', profile=0.6)
    me = bpy.data.meshes.new('box')
    bm.to_mesh(me)
    bm.free()
    o = obj('box', me, mat, loc, turn)
    o.parent = parent
    return o


def rod(mat, radius, a, b, parent=None):
    a, b = Vector(a), Vector(b)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=32, radius1=radius, radius2=radius, depth=(b - a).length)
    me = bpy.data.meshes.new('rod')
    bm.to_mesh(me)
    bm.free()
    o = obj('rod', me, mat, (a + b) / 2, smooth=False)
    for f in me.polygons:
        f.use_smooth = len(f.vertices) == 4
    o.rotation_euler = (b - a).to_track_quat('Z', 'Y').to_euler()
    o.parent = parent
    return o


def tube(mat, pts, radius, flat=1.0, y=0.0):
    c = bpy.data.curves.new('tube', 'CURVE')
    c.dimensions, c.bevel_depth, c.bevel_resolution = '3D', radius, 4
    s = c.splines.new('POLY')
    s.points.add(len(pts) - 1)
    for p, q in zip(s.points, pts):
        p.co = (*q, 1)
    s.use_smooth = True
    o = bpy.data.objects.new('tube', c)
    o.data.materials.append(mat)
    o.location, o.scale = (0, y, 0), (1, flat, 1)
    scene.collection.objects.link(o)
    return o


def glow(color, power):
    m = emissive(color, power, power, 'glow')
    return m


def arch(half, rise, top, inset=0.0):
    """Straight legs, then a flattened vault."""
    a, b = half - inset, top - rise - inset
    pts = [(-a, 0, 0), (-a, 0, rise * 0.5), (-a, 0, rise)]
    n = 40
    for i in range(1, n):
        t = math.pi * (1 - i / n)
        c, s = math.cos(t), math.sin(t)
        pts.append((math.copysign(abs(c) ** 0.8, c) * a, 0, rise + abs(s) ** 0.85 * b))
    return pts + [(a, 0, rise), (a, 0, rise * 0.5), (a, 0, 0)]


def sky(w):
    t = world.node_tree
    t.nodes.clear()
    tex = t.nodes.new('ShaderNodeTexCoord')
    split = t.nodes.new('ShaderNodeSeparateXYZ')
    shade = t.nodes.new('ShaderNodeValToRGB')
    back = t.nodes.new('ShaderNodeBackground')
    out = t.nodes.new('ShaderNodeOutputWorld')
    e = shade.color_ramp.elements
    e[0].position, e[0].color = 0.0, (*w['low'], 1)
    e[1].position, e[1].color = 0.75, (*w['high'], 1)
    back.inputs[1].default_value = w['sky']
    t.links.new(tex.outputs['Generated'], split.inputs[0])
    t.links.new(split.outputs['Z'], shade.inputs[0])
    t.links.new(shade.outputs[0], back.inputs[0])
    t.links.new(back.outputs[0], out.inputs[0])


def floor_material():
    m = principled('hall floor', Base_Color=(0.42, 0.56, 0.78), Roughness=0.16, Coat_Weight=0.5, Coat_Roughness=0.06)
    t = m.node_tree
    tex = t.nodes.new('ShaderNodeTexCoord')
    grid = t.nodes.new('ShaderNodeTexBrick')
    grid.offset = 0
    grid.inputs['Color1'].default_value = grid.inputs['Color2'].default_value = (0.56, 0.70, 0.90, 1)
    grid.inputs['Mortar'].default_value = (0.38, 0.54, 0.80, 1)
    grid.inputs['Scale'].default_value = 1
    grid.inputs['Mortar Size'].default_value = 0.012
    grid.inputs['Brick Width'].default_value = grid.inputs['Row Height'].default_value = 2.0
    t.links.new(tex.outputs['Object'], grid.inputs['Vector'])
    t.links.new(grid.outputs['Color'], t.nodes['Principled BSDF'].inputs['Base Color'])
    return m


def parcel_box(m, size, loc, turn, parent=None):
    w, d, h = size
    e = bpy.data.objects.new('parcel', None)
    scene.collection.objects.link(e)
    e.location, e.rotation_euler, e.parent = loc, [math.radians(a) for a in turn], parent
    box(m['kraft'], size, (0, 0, h / 2), bevel=0.035, parent=e)
    box(m['tape'], (w * 0.2, d + 0.012, h + 0.012), (0, 0, h / 2), bevel=0.03, parent=e)
    box(m['label'], (w * 0.26, 0.01, h * 0.3), (w * 0.28, -d / 2 - 0.004, h * 0.34), bevel=0, parent=e)
    return e


def conveyor(m, x, y0, y1, side):
    """A belt along the hall: white body, dark belt, a line of light on the inner side."""
    z, w, long, mid = 1.0, 1.5, y1 - y0, (y0 + y1) / 2
    box(m['belt'], (w - 0.3, long, 0.1), (x, mid, z), bevel=0.04)
    for k in (-1, 1):
        box(m['white'], (0.17, long, 0.34), (x + k * (w / 2 - 0.085), mid, z - 0.04), bevel=0.06)
        box(m['led'], (0.02, long, 0.06), (x + k * (w / 2 + 0.005), mid, z - 0.06), bevel=0)
    box(m['steel'], (w - 0.3, long, 0.22), (x, mid, z - 0.22), bevel=0.04)
    y = y0 + 0.8
    while y < y1:
        for k in (-1, 1):
            box(m['steel'], (0.13, 0.13, z - 0.2), (x + k * (w / 2 - 0.16), y, (z - 0.2) / 2), bevel=0.02)
        y += 2.6
    y = y0 + 0.11
    while y < min(y1, y0 + 26):
        box(m['seam'], (w - 0.36, 0.03, 0.012), (x, y, z + 0.052), bevel=0)
        y += 0.42


def robot(m, base, joints, hang=False, box_=True):
    """joints: shoulder, elbow, wrist, hand – points in space."""
    pts = [Vector(p) for p in joints]
    top = Vector(base)
    rod(m['white'], 0.62, top, top + Vector((0, 0, -0.35 if hang else 0.35)))
    rod(m['led'], 0.635, top + Vector((0, 0, -0.3 if hang else 0.3)), top + Vector((0, 0, -0.36 if hang else 0.36)))
    rod(m['white'], 0.4, top, pts[0])
    for a, b, r in zip(pts, pts[1:], (0.30, 0.23, 0.15)):
        rod(m['white'], r, a, b)
    for p, r in zip(pts[:3], (0.46, 0.37, 0.25)):
        rod(m['white'], r, p - Vector((0, r * 0.85, 0)), p + Vector((0, r * 0.85, 0)))
        rod(m['blue'], r * 0.62, p - Vector((0, r * 0.92, 0)), p + Vector((0, r * 0.92, 0)))
        rod(m['orange'], r * 1.04, p - Vector((0, r * 0.62, 0)), p - Vector((0, r * 0.2, 0)))
    hand = pts[-1]
    rod(m['dark'], 0.22, hand + Vector((0, 0, 0.16)), hand)
    box(m['dark'], (0.95, 0.26, 0.12), hand, bevel=0.03)
    for k in (-1, 1):
        box(m['dark'], (0.1, 0.3, 0.62), hand + Vector((k * 0.46, 0, -0.32)), bevel=0.03)
    if box_:
        parcel_box(m, (0.8, 0.8, 0.66), hand + Vector((0, 0, -0.76)), (0, 0, 0))


def rack(m, x, y, side, rnd):
    """Shelves by the wall with parcels on them."""
    for z in (0.3, 1.75, 3.2):
        box(m['steel'], (1.0, 4.6, 0.1), (x, y, z), bevel=0.02)
        q = y - 2.0
        while q < y + 2.0:
            s = rnd.uniform(0.6, 1.0)
            if rnd.random() < 0.82:
                parcel_box(m, (0.8, s, rnd.uniform(0.5, 1.0)), (x, q + s / 2, z + 0.05), (0, 0, 0))
            q += s + 0.12
    for dy in (-2.3, 2.3):
        for dx in (-0.45, 0.45):
            box(m['blue'], (0.1, 0.1, 4.2), (x + dx, y + dy, 2.1), bevel=0.02)


def hall(frame, w):
    for o in list(scene.objects):
        if o not in (root, camera):
            bpy.data.objects.remove(o)
    sky(w)
    f = FRAMES[frame]
    half, belt, long = f['half'], f['belt'], 78
    m = {
        'white': principled('white', Base_Color=(0.80, 0.86, 0.95), Roughness=0.25, Coat_Weight=0.4),
        'steel': principled('steel', Base_Color=(0.42, 0.52, 0.68), Roughness=0.35, Metallic=0.5),
        'blue': principled('blue', Base_Color=(0.06, 0.22, 0.72), Roughness=0.3, Coat_Weight=0.4),
        'dark': principled('dark', Base_Color=(0.04, 0.06, 0.14), Roughness=0.35, Coat_Weight=0.3),
        'belt': principled('belt', Base_Color=(0.07, 0.11, 0.24), Roughness=0.45),
        'seam': principled('seam', Base_Color=(0.12, 0.18, 0.36), Roughness=0.5),
        'orange': principled('orange', Base_Color=(1.0, 0.36, 0.02), Roughness=0.28, Coat_Weight=0.6),
        'kraft': principled('kraft', Base_Color=(0.96, 0.60, 0.30), Roughness=0.5),
        'tape': principled('tape', Base_Color=(0.98, 0.78, 0.48), Roughness=0.3),
        'label': principled('label', Base_Color=(0.92, 0.95, 1.0), Roughness=0.4),
        'led': glow(w['led'], 2.6),
        'city': principled('city', Base_Color=(0.20, 0.36, 0.72), Roughness=0.6),
    }
    box(floor_material(), (200, 220, 0.1), (0, 60, -0.05), bevel=0)
    rise, top = 3.6 if frame == 'wide' else 6.4, 9.2 if frame == 'wide' else 11.5
    step = 6.5
    n = int(long / step)
    for i in range(n + 1):
        y = 3.2 + i * step
        tube(m['white'], arch(half, rise, top), 0.24, 1.5, y)
        tube(m['led'], arch(half, rise, top, 0.245), 0.035, 1.0, y)
        for k in (-1, 1):
            box(m['blue'], (0.75, 0.95, 0.9), (k * half, y, 0.45), bevel=0.06)
    ring = arch(half, rise, top)
    for p in ring[2:-2:3]:
        rod(m['white'], 0.055, (p[0], -4, p[2]), (p[0], long, p[2]))
    for k in (-1, 1):                                   # a low wall under the windows
        box(m['white'], (0.2, long, 1.1), (k * (half + 0.1), long / 2, 0.55), bevel=0.04)
        box(m['led'], (0.03, long, 0.05), (k * (half - 0.02), long / 2, 1.06), bevel=0)
        for q in range(0, int(long), 2):                # thin window bars
            rod(m['white'], 0.028, (k * half, q, 1.0), (k * half, q, rise + 0.6))
    for x in (-belt + 1.15, belt - 1.15):               # lines of light in the floor
        box(m['led'], (0.05, long, 0.012), (x, long / 2 - 6, 0.004), bevel=0)
    for k in (-1, 1):
        conveyor(m, k * belt, -4, long - 20, k)
    rnd = np.random.default_rng(4)
    for k in (-1, 1):
        y = 4.2 if k > 0 else 3.4
        while y < 46:
            s = rnd.uniform(0.75, 1.1)
            parcel_box(m, (s, s * rnd.uniform(0.85, 1.15), s * rnd.uniform(0.6, 0.85)), (k * belt, y, 1.05), (0, 0, rnd.uniform(-10, 10)))
            y += rnd.uniform(2.3, 4.6)
    for i in range(5):
        for k in (-1, 1):
            rack(m, k * (half - 0.95), 10.0 + i * 13, k, rnd)
    if frame == 'wide':
        robot(m, (7.4, 7.2, 8.6), ((6.9, 7.0, 7.2), (4.7, 6.9, 7.3), (4.9, 6.8, 6.1), (4.95, 6.7, 5.6)), hang=True)
        robot(m, (-3.3, 16, 0), ((-3.3, 16, 1.0), (-3.9, 16, 3.2), (-5.0, 16, 3.4), (-5.0, 16, 2.6)))
        robot(m, (3.3, 27, 0), ((3.3, 27, 1.0), (3.9, 27, 3.2), (5.0, 27, 3.4), (5.0, 27, 2.6)))
    else:
        robot(m, (4.2, 9.6, 10.4), ((3.9, 9.4, 9.2), (2.1, 9.3, 9.5), (1.9, 9.2, 8.5), (1.9, 9.1, 8.0)), hang=True)
        robot(m, (-1.3, 22, 0), ((-1.3, 22, 1.0), (-1.7, 22, 3.2), (-2.75, 22, 3.4), (-2.75, 22, 2.6)))
    for k in (-1, 1):                                   # the city behind the windows
        for i in range(26):
            h = rnd.uniform(6, 26)
            box(m['city'], (rnd.uniform(4, 9), rnd.uniform(4, 9), h), (k * rnd.uniform(34, 70), rnd.uniform(-5, 150), h / 2), bevel=0)
    for i in range(16):
        h = rnd.uniform(8, 30)
        box(m['city'], (rnd.uniform(5, 10), 6, h), (rnd.uniform(-40, 40), rnd.uniform(120, 170), h / 2), bevel=0)
    sun = bpy.data.lights.new('sun', 'SUN')
    sun.energy, sun.color, sun.angle = w['power'], w['sun'], math.radians(1.2)
    s = bpy.data.objects.new('sun', sun)
    s.rotation_euler = Euler((math.radians(24), math.radians(-44), math.radians(12)))
    scene.collection.objects.link(s)
    cam.type, cam.lens, cam.sensor_fit, cam.clip_end = 'PERSP', f['lens'], 'AUTO', 400
    camera.location = f['eye']
    camera.rotation_euler = (Vector(f['at']) - Vector(f['eye'])).to_track_quat('-Z', 'Y').to_euler()
    cam.dof.use_dof = True
    cam.dof.focus_distance, cam.dof.aperture_fstop = 9.0, 0.35
    return f


def distance():
    """Metres from the camera, for the haze."""
    far = bpy.data.materials.new('far')
    far.use_nodes = True
    t = far.node_tree
    t.nodes.clear()
    data = t.nodes.new('ShaderNodeCameraData')
    div = t.nodes.new('ShaderNodeMath')
    div.operation, div.inputs[1].default_value = 'DIVIDE', 100
    e = t.nodes.new('ShaderNodeEmission')
    out = t.nodes.new('ShaderNodeOutputMaterial')
    t.links.new(data.outputs['View Distance'], div.inputs[0])
    t.links.new(div.outputs[0], e.inputs[0])
    t.links.new(e.outputs[0], out.inputs[0])
    layer = bpy.context.view_layer
    layer.material_override = far
    back = next(x for x in world.node_tree.nodes if x.type == 'BACKGROUND')
    link_ = back.inputs[0].links[0]
    source = link_.from_socket
    world.node_tree.links.remove(link_)
    old, back.inputs[0].default_value, back.inputs[1].default_value = back.inputs[1].default_value, (1, 1, 1, 1), 1
    scene.view_settings.view_transform = 'Raw'
    d = shot(32)[..., :1] * 100
    scene.view_settings.view_transform = 'Khronos PBR Neutral'
    back.inputs[1].default_value = old
    world.node_tree.links.new(source, back.inputs[0])
    layer.material_override = None
    return d


def film(name):
    frame, number = name.rsplit('-', 1)
    w = WORLDS[int(number)]
    f = hall(frame, w)
    scene.render.resolution_x, scene.render.resolution_y = (round(v * SCALE) for v in f['size'])
    img = shot(256)[..., :3]
    d = distance()
    np.savez_compressed(os.path.join(OUT, name + '.npz'), img=(img * 255).astype(np.uint8), far=d.astype(np.float16))
    print('saved', name, flush=True)


if __name__ == '__main__':
    for wanted in WANTED:
        film(wanted)
