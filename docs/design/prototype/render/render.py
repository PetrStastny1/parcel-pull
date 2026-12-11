"""Renders the glass board and every piece with Cycles.

Run:  python render.py <outDir> [name ...]        (bpy, numpy and pillow in a scratch venv)
Names are file names without .webp; "parcel-*" style wildcards work. finish.py, bake.mjs and slice.py turn the
board-* PNGs into the final pictures. Q=0.1 in the environment is a quick draft.
One unit is one cell. The orthographic camera looks from the south at 68 degrees; depth is
stretched by K, so a square cell stays square on the screen.
"""
import fnmatch, math, os, sys, tempfile
import bpy, bmesh
import numpy as np
from PIL import Image, ImageChops, ImageFilter

OUT = sys.argv[1]
ONLY = sys.argv[2:]
QUALITY = float(os.environ.get('Q', 1))
ELEVATION = math.radians(68)
K = 1 / math.sin(ELEVATION)
RIM = 0.72        # glass around the cells that holds docks and magnets
THICK = 0.85
TMP = tempfile.mkdtemp()

# tint of the glass, light inside it, shade under the white symbol
COLORS = {
    'A': ((0.05, 0.16, 1.0), (0.012, 0.055, 1.0), (0.0, 0.01, 0.3)),
    'B': ((1.0, 0.5, 0.02), (1.0, 0.3, 0.0), (0.55, 0.11, 0.0)),
    'C': ((0.06, 0.9, 0.5), (0.008, 0.56, 0.23), (0.0, 0.17, 0.075)),
}
PINK = (0.9, 0.04, 0.3)                                  # switch and gate
PEARL = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'pearl.webp')

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
if os.environ.get('DEVICE') == 'CPU':                   # for a machine whose graphics memory is taken
    scene.cycles.device = 'CPU'
    scene.render.threads_mode, scene.render.threads = 'FIXED', 5
else:
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'METAL'
    prefs.get_devices()
    for d in prefs.devices:
        d.use = d.type == 'METAL'                       # leave the processor to others
    scene.cycles.device = 'GPU'
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 24
scene.cycles.transmission_bounces = 20
scene.cycles.transparent_max_bounces = 16
scene.cycles.sample_clamp_indirect = 6
scene.cycles.blur_glossy = 0.4
scene.view_settings.view_transform = 'Standard'
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'

root = bpy.data.objects.new('root', None)
scene.collection.objects.link(root)
root.scale = (1, K, 1)


# ---------------------------------------------------------------- materials
def principled(name, **inputs):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    node = m.node_tree.nodes['Principled BSDF']
    for k, v in inputs.items():
        key = k.replace('_', ' ')
        node.inputs[key].default_value = (*v, 1) if isinstance(v, tuple) else v
    return m


def absorb(m, color, density):
    t = m.node_tree
    v = t.nodes.new('ShaderNodeVolumeAbsorption')
    v.inputs['Color'].default_value = (*color, 1)
    v.inputs['Density'].default_value = density
    t.links.new(v.outputs[0], t.nodes['Material Output'].inputs['Volume'])
    return m


def mix(a, b, t):
    return tuple(x + (y - x) * t for x, y in zip(a, b))


# ---------------------------------------------------------------- geometry
def link(obj, mat):
    scene.collection.objects.link(obj)
    obj.parent = root
    if mat:
        obj.data.materials.append(mat)
    return obj


def outline(w, h, r, n=28):
    pts = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for i in range(n + 1):
            a = math.radians(a0 + 90 * i / n)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def slab(mat, w, h, r, z0, z1, bevel, x=0, y=0, segments=6, puff=0.0, bottom=True, crown=0.0):
    """Rounded plate. The profile is a quarter circle at the rim, optionally domed on top."""
    bm = bmesh.new()
    rings = []
    prof = []
    if bottom:
        for i in range(segments + 1):
            a = math.pi / 2 * i / segments
            prof.append((bevel * (1 - math.sin(a)), z0 + bevel * (1 - math.cos(a))))
    else:
        prof.append((0, z0))
    for i in range(segments + 1):
        a = math.pi / 2 * i / segments
        prof.append((bevel * (1 - math.cos(a)), z1 - bevel + bevel * math.sin(a)))
    limit = min(w, h) / 2
    for inset, z in prof:
        rr = max(r - inset, 0.02 * (1 - inset / limit) + 0.002)
        rings.append([bm.verts.new((px, py, z)) for px, py in outline(w - 2 * inset, h - 2 * inset, rr)])
    if puff:                                            # smooth dome, no mitred corners
        hh = h / 2 - bevel
        rim_ring = rings[2 * segments + 1]
        for v in rim_ring:
            v.co.z = z1 + puff * (1 - (v.co.y / hh) ** 2)
        for i in range(1, 24):
            t = 1 - i / 24
            rings.append([bm.verts.new((v.co.x * t, v.co.y * t, z1 + puff * (1 - (v.co.y * t / hh) ** 2))) for v in rim_ring])
    if crown:                                           # the same, rounded both ways
        hw, hh = w / 2 - bevel, h / 2 - bevel
        rim_ring = rings[2 * segments + 1]
        for i in range(1, 30):
            t = 1 - i / 30
            rings.append([bm.verts.new((v.co.x * t, v.co.y * t, z1 + crown * (1 - (v.co.x * t / hw) ** 4) * (1 - (v.co.y * t / hh) ** 4))) for v in rim_ring])
    for a, b in zip(rings, rings[1:]):
        n = len(a)
        for i in range(n):
            bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])
    for f in bm.faces:
        f.smooth = len(f.verts) == 4
    me = bpy.data.meshes.new('slab')
    bm.to_mesh(me)
    bm.free()
    obj = bpy.data.objects.new('slab', me)
    obj.location = (x, y, 0)
    return link(obj, mat)


def cut(obj, cutters):
    for c in cutters:
        mod = obj.modifiers.new('cut', 'BOOLEAN')
        mod.operation = 'DIFFERENCE'
        mod.object = c
        mod.solver = 'EXACT'
        c.hide_render = True
        c.hide_viewport = False
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(obj.evaluated_get(dg))
    obj.modifiers.clear()
    obj.data = me
    for c in cutters:
        bpy.data.objects.remove(c)
    return obj


def join(objs):
    bm = bmesh.new()
    for o in objs:
        n = len(bm.verts)
        bm.from_mesh(o.data)
        bm.verts.ensure_lookup_table()
        for v in bm.verts[n:]:
            v.co.x += o.location.x
            v.co.y += o.location.y
    bm.to_mesh(objs[0].data)
    objs[0].location = (0, 0, 0)
    for o in objs[1:]:
        bpy.data.objects.remove(o)
    return objs[0]


def clear():
    for o in list(scene.objects):
        if o not in (root, camera) and o.type != 'LIGHT':
            bpy.data.objects.remove(o)


# ---------------------------------------------------------------- light
world = bpy.data.worlds.new('studio')
scene.world = world
world.use_nodes = True
wt = world.node_tree
bg = wt.nodes['Background']
tc = wt.nodes.new('ShaderNodeTexCoord')
sep = wt.nodes.new('ShaderNodeSeparateXYZ')
ramp = wt.nodes.new('ShaderNodeValToRGB')
wt.links.new(tc.outputs['Generated'], sep.inputs[0])
wt.links.new(sep.outputs['Z'], ramp.inputs[0])
wt.links.new(ramp.outputs[0], bg.inputs[0])
el = ramp.color_ramp.elements
el[0].position, el[0].color = 0.0, (0.16, 0.2, 0.28, 1)
el[1].position, el[1].color = 1.0, (1.0, 1.0, 1.0, 1)
for pos, col in ((0.22, (0.12, 0.16, 0.24, 1)), (0.42, (0.75, 0.82, 0.92, 1)), (0.7, (0.5, 0.54, 0.6, 1))):
    e = el.new(pos)
    e.color = col
bg.inputs[1].default_value = 0.5


def area(loc, size, power, color=(1, 1, 1), size_y=None):
    l = bpy.data.lights.new('area', 'AREA')
    l.energy, l.size, l.color = power, size, color
    if size_y:
        l.shape, l.size_y = 'RECTANGLE', size_y
    o = bpy.data.objects.new('area', l)
    o.location = loc
    d = -np.array(loc, float)
    from mathutils import Vector
    o.rotation_euler = Vector(d).to_track_quat('-Z', 'Y').to_euler()
    scene.collection.objects.link(o)
    return o


key = area((-4.8, 5.8, 12), 3.2, 1750)                     # key softbox, upper left
window = area((-2.4, 5.0, 10.5), 16, 260, size_y=1.5)  # only a reflection: a sheen across the domed tops
window.visible_diffuse = window.visible_transmission = False
area((5, 9, 6), 0.8, 260, (1, 0.96, 0.9), 7)           # thin strip for the edges
area((-9, -2, 4), 1.0, 240, (0.9, 0.96, 1), 8)

cam = bpy.data.cameras.new('cam')
cam.type = 'ORTHO'
camera = bpy.data.objects.new('cam', cam)
scene.collection.objects.link(camera)
scene.camera = camera
camera.rotation_euler = (math.pi / 2 - ELEVATION, 0, 0)


def aim(cx, cy, w, h, ppc):
    dist = 30
    camera.location = (cx, cy * K - dist * math.cos(ELEVATION), dist * math.sin(ELEVATION))
    cam.ortho_scale = max(w, h)
    cam.clip_end = 100
    scene.render.resolution_x, scene.render.resolution_y = round(w * ppc), round(h * ppc)


def shot(samples):
    scene.cycles.samples = max(16, int(samples * QUALITY))
    f = os.path.join(TMP, 's.png')
    scene.render.filepath = f
    bpy.ops.render.render(write_still=True)
    return np.asarray(Image.open(f).convert('RGBA')).astype(np.float32) / 255


def floor(strong=True, blobs=True):
    m = bpy.data.materials.new('floor')
    m.use_nodes = True
    t = m.node_tree
    p = t.nodes['Principled BSDF']
    p.inputs['Roughness'].default_value = 1
    p.inputs['Specular IOR Level'].default_value = 0
    if blobs:
        geo = t.nodes.new('ShaderNodeNewGeometry')
        place = t.nodes.new('ShaderNodeMapping')
        place.inputs['Location'].default_value = (0.5, 0.5, 0)
        place.inputs['Scale'].default_value = (1 / 10, 1 / 10 / K, 1)
        tex = t.nodes.new('ShaderNodeTexImage')
        tex.image = bpy.data.images.load(PEARL)
        tex.extension = 'MIRROR'
        t.links.new(geo.outputs['Position'], place.inputs['Vector'])
        t.links.new(place.outputs[0], tex.inputs['Vector'])
        t.links.new(tex.outputs['Color'], p.inputs['Base Color'])
        t.links.new(tex.outputs['Color'], p.inputs['Emission Color'])
        p.inputs['Emission Strength'].default_value = 0.5
    else:
        p.inputs['Base Color'].default_value = (0.8, 0.83, 0.88, 1)
    me = bpy.data.meshes.new('floor')
    s = 40
    me.from_pydata([(-s, -s, 0), (s, -s, 0), (s, s, 0), (-s, s, 0)], [], [(0, 1, 2, 3)])
    o = bpy.data.objects.new('floor', me)
    return link(o, m)


FLAT = bpy.data.materials.new('flat')
FLAT.use_nodes = True
FLAT.node_tree.nodes.clear()
_e = FLAT.node_tree.nodes.new('ShaderNodeEmission')
_o = FLAT.node_tree.nodes.new('ShaderNodeOutputMaterial')
FLAT.node_tree.links.new(_e.outputs[0], _o.inputs[0])


def cutout(objs, samples, tone=None):
    """Final sprite: the object as rendered, plus its real shadow and caustics as a tint."""
    with_obj = shot(samples)[..., :3]
    for o in objs:
        o.hide_render = True
    without = shot(samples)[..., :3]
    others = [o for o in scene.objects if o.type == 'MESH' and o not in objs and not o.hide_render]
    for o in others:
        o.is_holdout = True
    saved = []
    for o in objs:
        o.hide_render = False
        saved.append(list(o.data.materials))
        o.data.materials.clear()
        o.data.materials.append(FLAT)
    scene.render.film_transparent = True
    scene.cycles.use_denoising = False
    mask = shot(64)[..., 3:]
    scene.cycles.use_denoising = True
    scene.render.film_transparent = False
    for o, mats in zip(objs, saved):
        o.data.materials.clear()
        for m in mats:
            o.data.materials.append(m)
    for o in others:
        o.is_holdout = False
    tint = np.clip(with_obj / np.maximum(without, 0.02), 0, 1)
    tint = np.where(tint > 0.985, 1, tint)
    a = 1 - tint.min(-1, keepdims=True)
    h, w = a.shape[:2]                                  # fade out at the sprite border
    yy, xx = np.mgrid[0:h, 0:w]
    edge = np.minimum.reduce([xx, w - 1 - xx, yy, h - 1 - yy]) / (0.1 * min(w, h))
    a = a * np.clip(edge, 0, 1)[..., None]
    c = np.where(a > 0.004, (tint - (1 - (1 - tint.min(-1, keepdims=True)))) / np.maximum(1 - tint.min(-1, keepdims=True), 1e-3), 0)
    if tone is not None:                                # coloured glass throws a coloured shadow
        c = c * 0.35 + np.array(tone) ** (1 / 2.2) * 0.65 * np.clip(0.35 + c.mean(-1, keepdims=True), 0, 1)
    alpha = mask + (1 - mask) * a
    rgb = (with_obj * mask + c * a * (1 - mask)) / np.maximum(alpha, 1e-4)
    return np.concatenate([np.clip(rgb, 0, 1), np.clip(alpha, 0, 1)], -1)


def save(name, rgba, quality=90):
    Image.fromarray((rgba * 255 + 0.5).astype(np.uint8)).save(os.path.join(OUT, name + '.webp'), quality=quality, method=6, exact=False)
    print('saved', name, flush=True)


# ---------------------------------------------------------------- the board
def glass(name='glass', tint=(0.965, 0.985, 1.0), density=0.0, rough=0.0):
    m = principled(name, Base_Color=tint, Transmission_Weight=1.0, IOR=1.5, Roughness=rough)
    return absorb(m, (0.45, 0.72, 0.9), density) if density else m


BOARD_LIFT = 0.28


def board(cols, rows, wells=True):
    g = glass('board', density=0.36)
    b = slab(g, cols + 2 * RIM, rows + 2 * RIM, 0.5, -THICK, 0, 0.13, segments=10)
    if wells:
        cs = []
        for r in range(rows):
            for c in range(cols):
                cs.append(slab(None, 0.93, 0.93, 0.2, -0.085, 0.3, 0.08, c - (cols - 1) / 2, (rows - 1) / 2 - r, segments=5))
        cut(b, [join(cs)])
    return b


PPC = 288         # pixels per cell; 1440x900 at DPR 2 shows 294, a phone at DPR 3 shows 204
RIM_PPC = 264


def want(name):
    return __name__ == '__main__' and (not ONLY or any(fnmatch.fnmatch(name, o) for o in ONLY))


def grade(rgba):
    """Clear glass takes light away; give the colours behind it back."""
    rgb = rgba[..., :3]
    grey = rgb.mean(-1, keepdims=True)
    rgba[..., :3] = 1 - (1 - np.clip(grey + (rgb - grey) * 1.08, 0, 1)) ** 1.2
    return rgba


BOARDS = {
    'clear': dict(color=(0.45, 0.72, 0.9), density=0.21),
    'rose': dict(color=(0.93, 0.42, 0.56), density=0.44),
    'smoke': dict(color=(0.42, 0.44, 0.56), density=0.65),
}
MARGIN = 0.8      # room for the shadow around the board
BOARD_PPC = 200
NEAR, FAR = np.array((0.2, 0.27, 0.36)), np.array((0.07, 0.1, 0.14))      # two floors, linear colours, lit below white


def flat_floor(color):
    f = floor(blobs=False)
    p = f.data.materials[0].node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = p.inputs['Emission Color'].default_value = (*color, 1)
    p.inputs['Emission Strength'].default_value = 0.5
    f.location.z = -THICK - BOARD_LIFT
    return f


def render_board(skin):
    """A 3x3 board as real transparent glass: the same shot over two floors gives its colour and its alpha."""
    name = f'board-{skin}'
    if not want(name):
        return
    lights = [o for o in scene.objects if o.type == 'LIGHT']
    for o in lights:                                    # far lights are the same for every cell
        o.location = o.location * 4
        o.data.size *= 4
        o.data.size_y *= 4
        o.data.energy *= 16
    window.hide_render = True
    key.visible_glossy = key.visible_transmission = False                     # its mirror image would burn a hole in the flat glass
    side = 3 + 2 * RIM + 2 * MARGIN
    views, floors, mask = [], [], None
    for tone in (NEAR, FAR):
        clear()
        flat_floor(tone)
        aim(0, 0, side, side, BOARD_PPC)
        empty = shot(96)[..., :3]
        g = principled('board', Base_Color=(0.965, 0.985, 1.0), Transmission_Weight=1.0, IOR=1.5, Roughness=0.0)
        v = BOARDS[skin]
        absorb(g, v['color'], v['density'])
        b = slab(g, 3 + 2 * RIM, 3 + 2 * RIM, 0.5, -THICK, 0, 0.13, segments=10)
        cut(b, [join([slab(None, 0.93, 0.93, 0.2, -0.085, 0.3, 0.08, c - 1, 1 - r, segments=5) for r in range(3) for c in range(3)])])
        full = shot(320)[..., :3]
        views.append(full)
        floors.append(empty)
        if mask is None:
            mats = {o: list(o.data.materials) for o in [b]}
            for o in mats:
                o.data.materials.clear()
                o.data.materials.append(FLAT)
            bpy.data.objects.remove(next(o for o in scene.objects if o.name.startswith('floor')))
            scene.render.film_transparent = True
            mask = shot(64)[..., 3:]
            scene.render.film_transparent = False
    page = [f.reshape(-1, 3).mean(0) for f in floors]
    out = []
    for v, f, p in zip(views, floors, page):
        n = np.clip(v / np.maximum(f, 0.02) * p, 0, 1)
        g = grade(np.concatenate([n, np.ones_like(mask)], -1).copy())[..., :3]
        out.append(n * (1 - mask) + g * mask)
    through = np.clip(((out[0] - out[1]) / (page[0] - page[1])).mean(-1, keepdims=True), 0, 1)
    ink = np.clip(out[0] - through * page[0], 0, 1)
    alpha = np.maximum(1 - through, ink.max(-1, keepdims=True))
    alpha = np.where(alpha < 0.012, 0, alpha)
    rgba = np.concatenate([np.clip(ink / np.maximum(alpha, 1e-3), 0, 1), alpha], -1)
    Image.fromarray((rgba * 255 + 0.5).astype(np.uint8)).save(os.path.join(OUT, name + '.png'))
    print('saved', name, 'page', page, flush=True)
    for o in lights:
        o.location = o.location / 4
        o.data.size /= 4
        o.data.size_y /= 4
        o.data.energy /= 16


# ---------------------------------------------------------------- pieces
def emissive(color, low, high, name='light'):
    """Flat light: dim at the upper left, bright at the lower right, as if the key light came out there."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()
    tex = t.nodes.new('ShaderNodeTexCoord')
    dot = t.nodes.new('ShaderNodeVectorMath')
    dot.operation = 'DOT_PRODUCT'
    dot.inputs[1].default_value = (0.5, -0.9, 0)
    ramp = t.nodes.new('ShaderNodeMapRange')
    ramp.inputs['From Min'].default_value, ramp.inputs['From Max'].default_value = -0.5, 0.5
    ramp.inputs['To Min'].default_value, ramp.inputs['To Max'].default_value = low, high
    e = t.nodes.new('ShaderNodeEmission')
    e.inputs[0].default_value = (*color, 1)
    out = t.nodes.new('ShaderNodeOutputMaterial')
    t.links.new(tex.outputs['Object'], dot.inputs[0])
    t.links.new(dot.outputs['Value'], ramp.inputs[0])
    t.links.new(ramp.outputs[0], e.inputs[1])
    t.links.new(e.outputs[0], out.inputs[0])
    return m


def clear_glass(color, density, rough=0.0, ior=1.46, name='glass'):
    return absorb(principled(name, Base_Color=(1.0, 1.0, 1.0), Transmission_Weight=1.0, IOR=ior, Roughness=rough), color, density)


WHITE = (1.0, 1.0, 1.0)
TALL = 0.6                                               # height of a block
BLOCK = dict(w=0.84, h=0.84, r=0.2, bevel=0.085, segments=24, puff=0.02)


def soften(pts, corner, times=3):
    for _ in range(times):
        pts = [q for a, b in zip(pts, pts[1:] + pts[:1]) for q in (
            (a[0] + (b[0] - a[0]) * corner, a[1] + (b[1] - a[1]) * corner), (b[0] + (a[0] - b[0]) * corner, b[1] + (a[1] - b[1]) * corner))]
    return pts


def shape(key, size):
    if key == 'A':
        return [(0.92 * size * math.cos(t), 0.92 * size * math.sin(t)) for t in (i * math.pi / 32 for i in range(64))]
    if key == 'B':
        return soften([(1.2 * size * math.cos(t), 1.2 * size * math.sin(t) - 0.16 * size) for t in (math.pi / 2 + i * 2 * math.pi / 3 for i in range(3))], 0.13)
    return soften([(0, 1.15 * size), (-1.15 * size, 0), (0, -1.15 * size), (1.15 * size, 0)], 0.13)


def plate(mat, pts, z0, z1, x=0, y=0):
    bm = bmesh.new()
    rings = [[bm.verts.new((px * k, py * k, z)) for px, py in pts] for k, z in ((1, z0), (1, z1 - 0.014), (0.985, z1 - 0.004), (0.95, z1))]
    for a, b in zip(rings, rings[1:]):
        for i in range(len(a)):
            bm.faces.new((a[i], a[(i + 1) % len(a)], b[(i + 1) % len(a)], b[i]))
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])
    me = bpy.data.meshes.new('plate')
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new('plate', me)
    o.location = (x, y, 0)
    return link(o, mat)


def symbol(key, size, z, x=0, y=0):
    """White mark with a darker shade of the block around it, so it reads on orange and green too."""
    white = principled('white', Base_Color=(0.95, 0.96, 1.0), Roughness=0.3, Emission_Color=WHITE, Emission_Strength=0.42)
    return [plate(emissive(COLORS[key][2], 1, 1), shape(key, size * 1.17), z - 0.03, z + 0.012, x, y),
            plate(white, shape(key, size), z, z + 0.035, x, y)]


def lip(color):
    """A thin bright line along the upper edge, so a block stands out from the glass."""
    ring = slab(emissive(color, 1.0, 1.0), 0.8, 0.8, 0.18, TALL - 0.052, TALL - 0.044, 0.002, segments=2)
    return cut(ring, [slab(None, 0.765, 0.765, 0.163, 0, 1, 0.001, segments=1)])


def parcel(key):
    tint, inner, _ = COLORS[key]
    body = slab(clear_glass(tint, 2.0), BLOCK['w'], BLOCK['h'], BLOCK['r'], 0.012, TALL, BLOCK['bevel'], segments=BLOCK['segments'], puff=0.02)
    light = slab(emissive(inner, 0.7, 1.2), 0.8, 0.8, 0.17, 0.018, 0.03, 0.004, segments=2)
    return [body, light, lip(mix(inner, WHITE, 0.45))] + symbol(key, 0.2, TALL + 0.012)


def crate():
    """Milk glass: the body of a parcel, but no colour and no symbol."""
    body = slab(clear_glass((0.86, 0.9, 1.0), 1.2, 0.22), 0.84, 0.84, 0.2, 0.012, TALL, 0.085, segments=24, puff=0.02)
    light = slab(emissive((0.8, 0.84, 0.98), 0.5, 0.95), 0.8, 0.8, 0.17, 0.018, 0.03, 0.004, segments=2)
    core = slab(principled('milk', Base_Color=(0.86, 0.88, 0.97), Roughness=0.5), 0.6, 0.6, 0.15, 0.05, TALL - 0.1, 0.06, segments=6)
    return [body, light, core]


def wall():
    """A plate of the same brushed metal as the brackets, screwed to the glass."""
    metal = slab(brushed(), 0.95, 0.95, 0.17, 0.0, 0.2, 0.05, segments=8)
    cut(metal, [slab(None, 0.6, 0.6, 0.1, 0.15, 0.5, 0.004, segments=2)])
    inner = slab(brushed(), 0.54, 0.54, 0.08, 0.1, 0.178, 0.03, segments=5)
    out = [metal, inner]
    head = principled('screw', Base_Color=(0.5, 0.52, 0.57), Metallic=1.0, Roughness=0.25)
    for a in (-0.385, 0.385):
        for d in (-0.385, 0.385):
            out.append(slab(head, 0.08, 0.08, 0.0395, 0.15, 0.212, 0.01, a, d, segments=3))
    return out


def gate(closed):
    out = []
    for i in range(4):
        x = (i - 1.5) * 0.21
        if closed:
            out.append(slab(clear_glass((0.95, 0.2, 0.5), 1.5), 0.13, 0.86, 0.06, 0.0, 0.34, 0.055, x, 0, segments=6))
            out.append(slab(emissive(mix(PINK, WHITE, 0.06), 0.8, 1.5), 0.12, 0.85, 0.04, 0.004, 0.01, 0.002, x, 0, segments=2))
        else:
            out.append(slab(emissive(mix(PINK, WHITE, 0.04), 0.8, 1.2), 0.1, 0.82, 0.05, 0.0, 0.008, 0.004, x, 0, segments=2))
    return out


def switch():
    ring = cut(slab(clear_glass((0.95, 0.2, 0.5), 2), 0.66, 0.66, 0.329, 0.0, 0.09, 0.04, segments=6), [slab(None, 0.42, 0.42, 0.209, -0.5, 0.5, 0.01)])
    base = cut(slab(emissive(mix(PINK, WHITE, 0.04), 0.8, 1.4), 0.62, 0.62, 0.309, 0.002, 0.006, 0.001, segments=2), [slab(None, 0.46, 0.46, 0.229, -0.5, 0.5, 0.01)])
    return [ring, base]


def table(z=0.0):
    f = floor(blobs=False)
    f.location.z = z
    return f


def contact(rgba, ppc):
    """A dark line of shadow where the piece touches the glass."""
    solid = Image.fromarray(((rgba[..., 3] > 0.98) * 255).astype(np.uint8))
    down = ImageChops.offset(solid, round(0.02 * ppc), round(0.05 * ppc)).filter(ImageFilter.GaussianBlur(0.045 * ppc))
    dark = (np.asarray(down).astype(np.float32) / 255 * 0.5)[..., None]
    a = rgba[..., 3:]
    out = a + (1 - a) * dark
    rgb = (rgba[..., :3] * a + np.array((0.08, 0.10, 0.32)) * dark * (1 - a)) / np.maximum(out, 1e-4)
    return np.concatenate([rgb, out], -1)


def sprite(name, make, frame=1.8, samples=384, dy=0.0, ppc=PPC, tone=None, post=lambda rgba: rgba):
    if not want(name):
        return
    clear()
    key.visible_glossy = name != 'wall'
    table()
    objs = make()
    aim(0, dy, frame, frame, ppc)
    save(name, post(contact(cutout(objs, samples, tone), ppc)))


SIDES = {'N': (0, 1), 'S': (0, -1), 'E': (1, 0), 'W': (-1, 0)}


def silver(rgba):
    """Lift the brushed metal so it does not read as a wall."""
    rgb = rgba[..., :3]
    lo, hi = rgb.min(-1, keepdims=True), rgb.max(-1, keepdims=True)
    grey = np.clip(1 - (hi - lo) / np.maximum(hi, 1e-3) / 0.3, 0, 1) * (rgba[..., 3:] > 0.9)
    rgba[..., :3] = rgb + (np.clip(rgb ** 0.45, 0, 1) - rgb) * grey
    return rgba


def rim_piece(name, side, make, samples=384):
    """The corner of a plain board with the piece in its rim; the frame is centred on the slot."""
    if not want(name):
        return
    clear()
    window.hide_render = True
    key.visible_glossy = False                          # the same metal on all four sides
    if side == 'S':
        table(-THICK - BOARD_LIFT)
        plain = principled('plain', Base_Color=(0.8, 0.84, 0.9), Roughness=0.6)
        slab(plain, 9, 3 + 2 * RIM, 0.5, -THICK, 0, 0.1)
    else:
        table()
    dx, dy = SIDES[side]
    far = 1.5 + RIM / 2
    objs = make(dx * far, dy * far, side)
    aim(dx * far, dy * far, 1.5, 1.5, RIM_PPC)
    img = silver(cutout(objs, samples))
    save(name, glow(corners(img) if name.startswith('holder-s') else img))


def brushed():
    m = principled('brushed', Base_Color=(0.56, 0.58, 0.64), Metallic=1.0, Roughness=0.34, Anisotropic=0.6)
    t = m.node_tree
    tex = t.nodes.new('ShaderNodeTexCoord')
    stretch = t.nodes.new('ShaderNodeMapping')
    stretch.inputs['Scale'].default_value = (3, 150, 3)
    noise = t.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 1
    ramp = t.nodes.new('ShaderNodeMapRange')
    ramp.inputs['From Min'].default_value, ramp.inputs['From Max'].default_value = 0.3, 0.7
    ramp.inputs['To Min'].default_value, ramp.inputs['To Max'].default_value = 0.24, 0.5
    t.links.new(tex.outputs['Object'], stretch.inputs['Vector'])
    t.links.new(stretch.outputs[0], noise.inputs['Vector'])
    t.links.new(noise.outputs[0], ramp.inputs[0])
    t.links.new(ramp.outputs[0], t.nodes['Principled BSDF'].inputs['Roughness'])
    return m


def frame(x, y, side):
    """Local axes of the rim: a runs along the edge, d points away from the board."""
    dx, dy = SIDES[side]

    def piece(mat, a, d, along, deep, *rest, **kw):
        w, h = (along, deep) if dx == 0 else (deep, along)
        px, py = (x + a, y + d * dy) if dx == 0 else (x + d * dx, y + a)
        return slab(mat, w, h, *rest, px, py, **kw)

    def at(a, d):
        return (x + a, y + d * dy) if dx == 0 else (x + d * dx, y + a)
    return piece, at


def screws(piece, spots):
    head = principled('screw', Base_Color=(0.5, 0.52, 0.57), Metallic=1.0, Roughness=0.25)
    return [piece(head, a, d, 0.072, 0.072, 0.0355, 0.1, TOP + 0.01, 0.01, segments=3) for a, d in spots]


TOP = 0.3
HANG = {'N': -0.34, 'S': -0.34, 'E': -0.03, 'W': -0.03}         # only the front edge is seen hanging over the glass


def lamp(x, y, side, deep):
    """The light bar on the front of a bracket. A dock on the upper edge has its mouth there instead."""
    front = {'N': deep - 0.07, 'S': deep, 'E': 0.45, 'W': 0.45}[side]
    if deep == 0.5:
        if side == 'N':
            return []
        front = 0.5 if side == 'S' else 0.48
    x += SIDES[side][0] * (deep - 0.41 + 0.035)
    return [slab(emissive((0.1, 0.85, 1.0), 1.0, 2.0), 0.34, 0.05, 0.02, TOP - 0.195, TOP - 0.14, 0.01, x, y - front, segments=2)]


def glow(rgba):
    """The light of the bar on what is around it."""
    r, g, b = rgba[..., 0], rgba[..., 1], rgba[..., 2]
    bar = Image.fromarray(((r < 0.72) & (g > 0.78) & (b > 0.88) & (rgba[..., 3] > 0.9) & (g - r > 0.2)).astype(np.uint8) * 255)
    bar = bar.filter(ImageFilter.MedianFilter(5))
    core = np.asarray(bar.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(2))).astype(np.float32)[..., None] / 255
    rgba[..., :3] += (1 - rgba[..., :3]) * core * 0.6
    near = np.asarray(bar.filter(ImageFilter.GaussianBlur(0.035 * RIM_PPC))).astype(np.float32) / 255
    wide = np.asarray(bar.filter(ImageFilter.GaussianBlur(0.1 * RIM_PPC))).astype(np.float32) / 255
    power = np.clip(near * 0.75 + wide * 0.9, 0, 0.85)[..., None]
    alpha = power + rgba[..., 3:] * (1 - power)
    rgb = (np.array([0.45, 0.93, 1.0]) * power + rgba[..., :3] * rgba[..., 3:] * (1 - power)) / np.maximum(alpha, 1e-4)
    return np.concatenate([rgb, alpha], -1)


def corners(rgba):
    """Below the edge of the board the lower holder loses its sides; draws them down to a rounded end."""
    solid = rgba[..., 3] > 0.8
    rows = np.where(solid.any(1))[0]
    end, start = rows[-1], rows[-1] - 64
    span = [np.where(solid[y])[0][[0, -1]] for y in rows]
    left, right = span[start - rows[0]]
    for y in range(start, end + 1):
        dip = max(0, 28 - (end + 1 - y))
        cut = round(28 - math.sqrt(28 * 28 - dip * dip)) if dip else 0
        a, b = span[y - rows[0]]
        x = np.arange(left + cut, right - cut + 1)
        at = np.interp(x, [x[0], x[0] + 40, x[-1] - 40, x[-1]], [a + 1, x[0] + 40, x[-1] - 40, b - 1])
        rgba[y, x] = np.stack([np.interp(at, np.arange(rgba.shape[1]), rgba[y, :, c]) for c in range(4)], -1)
        rgba[y, x, 3] = 1
    return rgba


def dock(key):
    """Metal bracket over the glass edge; its lit window opens towards the board like a mouth."""
    def make(x, y, side):
        tint, inner, _ = COLORS[key]
        piece, at = frame(x, y, side)
        metal = piece(brushed(), 0, 0.075, 0.96, 0.85, 0.17, HANG[side], TOP, 0.1, segments=3)
        cut(metal, [piece(None, 0, -0.31, 0.62, 0.98, 0.11, 0.0, 0.5, 0.004, segments=2)])
        pad = piece(clear_glass(tint, 2.0), 0, -0.1, 0.59, 0.57, 0.12, 0.002, 0.36, 0.06, segments=8)
        light = piece(emissive(inner, 0.8, 1.15), 0, -0.1, 0.57, 0.55, 0.09, 0.004, 0.012, 0.001, segments=1)
        px, py = at(0, -0.09)
        return [metal, pad, light] + symbol(key, 0.17, 0.36, px, py) + lamp(x, y, side, 0.5) + screws(piece, [(-0.375, 0.395), (0.375, 0.395), (-0.375, -0.24), (0.375, -0.24)])
    return make


def holder(x, y, side, down=False):
    """The same bracket without a colour: a raised white button for a big arrow, in a lit recess."""
    piece, at = frame(x, y, side)
    metal = piece(brushed(), 0, 0.035, 0.9, 0.75, 0.17, HANG[side], TOP, 0.1, segments=3)
    cut(metal, [piece(None, 0, 0.035, 0.66, 0.55, 0.12, 0.1, 0.6, 0.004, segments=2)])
    dark = piece(principled('recess', Base_Color=(0.06, 0.08, 0.16), Roughness=0.4), 0, 0.035, 0.66, 0.55, 0.12, 0.1, 0.106, 0.002, segments=1)
    pad = principled('pad', Base_Color=(0.6, 0.64, 0.7), Roughness=0.2, Coat_Weight=0.6)
    cap = piece(pad, 0, 0.035, 0.62, 0.51, 0.11, 0.1, 0.29 if down else 0.42, 0.06, segments=10)
    cap.location.y -= 0.04                              # half of its height on the screen, so the arrow sits on its face
    return [metal, dark, cap] + lamp(x, y, side, 0.375 + 0.035) + screws(piece, [(-0.36, 0.32), (0.36, 0.32), (-0.36, -0.25), (0.36, -0.25)])


# ---------------------------------------------------------------- rewards
GOLD = (1.0, 0.56, 0.03)


def star_plate(mat, radius, z0, z1, dome):
    pts = []
    for i in range(10):
        a = math.pi / 2 + i * math.pi / 5
        rr = radius * (1.08 if i % 2 == 0 else 0.47)
        pts.append((rr * math.cos(a), rr * math.sin(a)))
    for _ in range(3):                                  # round the corners
        pts = [q for a, b in zip(pts, pts[1:] + pts[:1]) for q in (
            (a[0] * 0.88 + b[0] * 0.12, a[1] * 0.88 + b[1] * 0.12), (a[0] * 0.12 + b[0] * 0.88, a[1] * 0.12 + b[1] * 0.88))]
    prof = [(0.93, z0), (0.98, z0 + 0.03), (1.0, z0 + 0.08), (1.0, z1 - 0.1)]
    prof += [(1 - 0.1 * (1 - math.cos(t)), z1 - 0.1 + 0.1 * math.sin(t)) for t in (i * math.pi / 16 for i in range(1, 8))]
    prof += [(0.9 * (1 - i / 10), z1 + dome * i / 10) for i in range(1, 10)]
    bm = bmesh.new()
    rings = [[bm.verts.new((x * k, y * k, z)) for x, y in pts] for k, z in prof]
    for a, b in zip(rings, rings[1:]):
        for i in range(len(a)):
            bm.faces.new((a[i], a[(i + 1) % len(a)], b[(i + 1) % len(a)], b[i]))
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])
    for q in bm.faces:
        q.smooth = len(q.verts) == 4
    me = bpy.data.meshes.new('star')
    bm.to_mesh(me)
    bm.free()
    return link(bpy.data.objects.new('star', me), mat)


def star(on):
    if on:
        return [star_plate(clear_glass((1.0, 0.6, 0.04), 1.6), 1.0, 0.01, 0.36, 0.2),
                star_plate(emissive((1.0, 0.62, 0.06), 0.75, 1.5), 0.93, 0.012, 0.13, 0.0)]
    return [star_plate(clear_glass((0.75, 0.88, 1.0), 1.0), 1.0, 0.01, 0.36, 0.2)]


def chest():
    return [slab(clear_glass((0.75, 0.9, 1.0), 0.5), 0.84, 0.84, 0.2, 0.012, 0.6, 0.085, segments=10, puff=0.02),
            slab(principled('core', Base_Color=GOLD, Roughness=0.3, Emission_Color=GOLD, Emission_Strength=0.7), 0.42, 0.42, 0.1, 0.1, 0.4, 0.06, segments=6)]


def opal():
    return [slab(clear_glass((0.86, 0.8, 1.0), 0.6), 0.84, 0.84, 0.2, 0.012, 0.44, 0.085, segments=10, puff=0.02),
            slab(emissive((0.5, 0.75, 1.0), 0.9, 0.9), 0.8, 0.8, 0.17, 0.018, 0.03, 0.004, segments=2),
            slab(emissive((1.0, 0.45, 0.75), 0.2, 1.1), 0.7, 0.7, 0.16, 0.031, 0.034, 0.001, 0.04, -0.04, segments=2)]


# ---------------------------------------------------------------- run
for key_ in COLORS:
    sprite('parcel-' + key_.lower(), lambda k=key_: parcel(k), tone=COLORS[key_][1])
sprite('crate', crate)
sprite('wall', wall, post=silver)
sprite('gate-closed', lambda: gate(True))
sprite('gate-open', lambda: gate(False))
sprite('switch', switch)
for side in SIDES:
    for key_ in COLORS:
        rim_piece(f'dock-{key_.lower()}-{side.lower()}', side, dock(key_))
    rim_piece(f'holder-{side.lower()}', side, holder)
    rim_piece(f'holder-{side.lower()}-down', side, lambda x, y, side_: holder(x, y, side_, True))
sprite('star', lambda: star(True), frame=2.7, ppc=240, tone=(1.0, 0.5, 0.05))
sprite('chest', chest, frame=1.5, ppc=200)
for skin_ in BOARDS:
    render_board(skin_)
