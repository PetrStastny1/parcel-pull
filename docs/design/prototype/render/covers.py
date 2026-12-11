"""Renders the portal covers and the icon: big glossy blocks, not a picture of the game.

python covers.py <outDir> <wide|tall|square|poki|icon> [...]      Q=0.1 is a quick draft, SCALE=0.5 a small one
FONT=/path/Rubik[wght].ttf (OFL) is needed for the covers with the title.
"""
import math, os, sys

WANTED = sys.argv[2:]
sys.argv = sys.argv[:2]
from render import *
from mathutils import Vector
from PIL import ImageDraw, ImageFilter, ImageFont

SCALE = float(os.environ.get('SCALE', 1))
FONT = os.environ.get('FONT')
root.scale = (1, 1, 1)
scene.view_settings.view_transform = 'Khronos PBR Neutral'
for o in list(scene.objects):
    if o.type == 'LIGHT':
        bpy.data.objects.remove(o)

# colour of the glass, glow inside it, glow at the far side, rim of the symbol
HERO = {
    'A': ((0.02, 0.14, 1.0), (0.0, 0.07, 1.0), (0.0, 0.48, 1.0), (0.0, 0.008, 0.25)),
    'B': ((1.0, 0.62, 0.04), (1.0, 0.3, 0.0), (1.0, 0.55, 0.01), (0.5, 0.05, 0.0)),
    'C': ((0.02, 0.85, 0.28), (0.0, 0.5, 0.12), (0.06, 0.8, 0.2), (0.0, 0.13, 0.04)),
}


def two_tone(low, high, power, size=0.5):
    m = bpy.data.materials.new('two-tone')
    m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()
    tex = t.nodes.new('ShaderNodeTexCoord')
    dot = t.nodes.new('ShaderNodeVectorMath')
    dot.operation = 'DOT_PRODUCT'
    dot.inputs[1].default_value = (0.6, -0.8, 0)
    ramp = t.nodes.new('ShaderNodeMapRange')
    ramp.inputs['From Min'].default_value, ramp.inputs['From Max'].default_value = -size, size
    blend = t.nodes.new('ShaderNodeMix')
    blend.data_type = 'RGBA'
    blend.inputs[6].default_value, blend.inputs[7].default_value = (*low, 1), (*high, 1)
    e = t.nodes.new('ShaderNodeEmission')
    e.inputs[1].default_value = power
    out = t.nodes.new('ShaderNodeOutputMaterial')
    t.links.new(tex.outputs['Object'], dot.inputs[0])
    t.links.new(dot.outputs['Value'], ramp.inputs[0])
    t.links.new(ramp.outputs[0], blend.inputs[0])
    t.links.new(blend.outputs[2], e.inputs[0])
    t.links.new(e.outputs[0], out.inputs[0])
    return m


def group(objs, loc, turn=(0, 0, 0), size=1.0):
    e = bpy.data.objects.new('group', None)
    scene.collection.objects.link(e)
    e.location, e.rotation_euler, e.scale = loc, [math.radians(a) for a in turn], (size,) * 3
    for o in objs:
        o.parent = e
    return e


def block(key, loc, turn=(0, 0, 0), size=1.0):
    tint, low, high, dark = HERO[key]
    g = clear_glass(tint, 3.2, ior=1.45)
    p = g.node_tree.nodes['Principled BSDF']
    p.inputs['Coat Weight'].default_value = 1.0
    p.inputs['Coat Roughness'].default_value = 0.02
    body = slab(g, 0.96, 0.96, 0.26, 0.0, 0.56, 0.17, segments=24, crown=0.035)
    glow = slab(two_tone(low, high, 1.25), 0.9, 0.9, 0.23, 0.01, 0.06, 0.02, segments=4)
    white = principled('mark', Base_Color=(0.95, 0.95, 1.0), Roughness=0.15, Coat_Weight=1.0, Emission_Color=WHITE, Emission_Strength=0.42)
    mark = [puffy(emissive(dark, 1, 1), shape(key, 0.31), 0.55, 0.63, 0.03), puffy(white, shape(key, 0.255), 0.57, 0.69, 0.06)]
    return group([body, glow] + mark, loc, turn, size)


def puffy(mat, pts, z0, z1, round_):
    """A thick symbol with a rolled edge."""
    bm = bmesh.new()
    prof = [(1, z0)] + [(1 - round_ / 0.25 * (1 - math.cos(a)), z1 - round_ + round_ * math.sin(a)) for a in (i * math.pi / 20 for i in range(11))]
    rings = [[bm.verts.new((x * k, y * k, z)) for x, y in pts] for k, z in prof]
    for a, b in zip(rings, rings[1:]):
        for i in range(len(a)):
            bm.faces.new((a[i], a[(i + 1) % len(a)], b[(i + 1) % len(a)], b[i]))
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])
    for f in bm.faces:
        f.smooth = len(f.verts) == 4
    me = bpy.data.meshes.new('mark')
    bm.to_mesh(me)
    bm.free()
    return link(bpy.data.objects.new('mark', me), mat)


def tiles(x0, x1, y0, y1, skip=()):
    """The board: violet glossy cells, brighter in the middle of the picture."""
    m = principled('cell', Base_Color=(0.22, 0.05, 0.95), Roughness=0.4, Specular_IOR_Level=0.12)
    t = m.node_tree
    p = t.nodes['Principled BSDF']
    geo = t.nodes.new('ShaderNodeNewGeometry')
    grad = t.nodes.new('ShaderNodeVectorMath')
    grad.operation = 'LENGTH'
    ramp = t.nodes.new('ShaderNodeValToRGB')
    far = t.nodes.new('ShaderNodeMath')
    far.operation = 'DIVIDE'
    far.inputs[1].default_value = 4.2
    t.links.new(geo.outputs['Position'], grad.inputs[0])
    t.links.new(grad.outputs['Value'], far.inputs[0])
    t.links.new(far.outputs[0], ramp.inputs[0])
    el = ramp.color_ramp.elements
    el[0].position, el[0].color = 0.0, (0.62, 0.015, 0.55, 1)
    el[1].position, el[1].color = 1.0, (0.012, 0.0, 0.1, 1)
    mid = el.new(0.5)
    mid.color = (0.16, 0.004, 0.42, 1)
    t.links.new(ramp.outputs[0], p.inputs['Base Color'])
    t.links.new(ramp.outputs[0], p.inputs['Emission Color'])
    p.inputs['Emission Strength'].default_value = 0.35
    base = principled('base', Base_Color=(0.04, 0.005, 0.2), Roughness=0.6, Specular_IOR_Level=0.1, Emission_Color=(0.10, 0.02, 0.36), Emission_Strength=0.3)
    slab(base, 30, 30, 0.2, -0.3, -0.07, 0.02, segments=2)
    for x in range(x0, x1 + 1):
        for y in range(y0, y1 + 1):
            if (x, y) not in skip:
                slab(m, 0.93, 0.93, 0.2, -0.12, 0.0, 0.035, x, y, segments=5)


def streak(key, loc, length, turn, wide=1.1):
    """Light on the board behind a moving block: fades along its length and towards the sides."""
    m = bpy.data.materials.new('streak')
    m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()
    tex = t.nodes.new('ShaderNodeTexCoord')
    sep = t.nodes.new('ShaderNodeSeparateXYZ')
    along = t.nodes.new('ShaderNodeMapRange')
    along.inputs['From Min'].default_value, along.inputs['From Max'].default_value = -length, 0
    stretch = t.nodes.new('ShaderNodeMapping')
    stretch.inputs['Scale'].default_value = (0.12, 5.5, 1)
    noise = t.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 1.4
    lines = t.nodes.new('ShaderNodeMapRange')
    lines.inputs['From Min'].default_value, lines.inputs['From Max'].default_value = 0.38, 0.6
    lines.inputs['To Min'].default_value = 0.15
    both = t.nodes.new('ShaderNodeMath')
    both.operation = 'MULTIPLY'
    e = t.nodes.new('ShaderNodeEmission')
    e.inputs[0].default_value = (*mix(HERO[key][2], WHITE, 0.12), 1)
    e.inputs[1].default_value = 1.5
    clear_ = t.nodes.new('ShaderNodeBsdfTransparent')
    blend = t.nodes.new('ShaderNodeMixShader')
    out = t.nodes.new('ShaderNodeOutputMaterial')
    t.links.new(tex.outputs['Object'], sep.inputs[0])
    t.links.new(sep.outputs['X'], along.inputs[0])
    t.links.new(tex.outputs['Object'], stretch.inputs['Vector'])
    t.links.new(stretch.outputs[0], noise.inputs['Vector'])
    t.links.new(noise.outputs[0], lines.inputs[0])
    t.links.new(along.outputs[0], both.inputs[0])
    t.links.new(lines.outputs[0], both.inputs[1])
    t.links.new(both.outputs[0], blend.inputs[0])
    t.links.new(clear_.outputs[0], blend.inputs[1])
    t.links.new(e.outputs[0], blend.inputs[2])
    t.links.new(blend.outputs[0], out.inputs[0])
    me = bpy.data.meshes.new('streak')
    me.from_pydata([(-length, -wide * 0.4, 0), (0, -wide / 2, 0), (0, wide / 2, 0), (-length, wide * 0.4, 0)], [], [(0, 1, 2, 3)])
    return group([link(bpy.data.objects.new('streak', me), m)], loc, (0, 0, turn))


def word(img, text, size, at, top, bottom):
    """One word of the title: rounded dark shell with a thick lower edge, letters shaded from top to bottom.
    size is a part of the picture height, at = (x, y) of its middle as a part of the picture."""
    w, h = img.size
    over = 3                                            # drawn larger for clean edges
    px = round(size * h * over)
    font = ImageFont.truetype(FONT, px)
    font.set_variation_by_axes([850])
    cx, cy = at[0] * w * over, at[1] * h * over
    ring, drop = round(px * 0.085), round(px * 0.075)
    layer = Image.new('L', (w * over, h * over))
    draw = ImageDraw.Draw(layer)
    for d in range(0, drop + 1, 2):
        draw.text((cx, cy + d), text, 255, font, 'mm', stroke_width=ring)
    shadow = layer.filter(ImageFilter.GaussianBlur(px * 0.09))
    img.paste((20, 0, 70), (0, round(px * 0.05 / over)), shadow.resize((w, h), Image.LANCZOS).point(lambda v: v * 0.55))
    img.paste((34, 8, 110), None, layer.resize((w, h), Image.LANCZOS))
    letters = Image.new('L', (w * over, h * over))
    ImageDraw.Draw(letters).text((cx, cy), text, 255, font, 'mm')
    letters = letters.resize((w, h), Image.LANCZOS)
    t = np.clip((np.arange(h) / h - at[1]) / size / 0.75 + 0.5, 0, 1)[:, None]
    t = np.clip((t - 0.35) / 0.5, 0, 1)
    shade = np.array(top) * (1 - t) + np.array(bottom) * t
    img.paste(Image.fromarray(np.broadcast_to(shade[:, None], (h, w, 3)).astype(np.uint8).copy()), None, letters)


def stage():
    for o in list(scene.objects):
        if o not in (root, camera):
            bpy.data.objects.remove(o)
    bg.inputs[1].default_value = 0.55
    for e in ramp.color_ramp.elements:                  # no dark band to mirror in the rolled edges
        e.color = tuple(max(v, 0.55) for v in e.color)
    for loc, size, power, color, long in (
            ((-4, 2.5, 7), 2.6, 620, (1, 1, 1), 5), ((5, 4, 5), 1.2, 520, (1.0, 0.75, 0.95), 6),
            ((0, -7, 4), 6, 130, (0.75, 0.8, 1.0), 2)):
        area(loc, size, power, color, long)


def look(eye, at, lens, roll=0):
    cam.type, cam.lens, cam.clip_end = 'PERSP', lens, 200
    camera.location = eye
    q = (Vector(at) - Vector(eye)).to_track_quat('-Z', 'Y')
    camera.rotation_euler = q.to_euler()
    camera.rotation_euler.rotate_axis('Z', math.radians(roll))


def trio(x=0, y=0):
    block('A', (x - 0.12, y - 0.42, 0.2), (18, -10, 10), 1.42)
    block('B', (x + 0.98, y + 0.62, 0.05), (10, 8, -14), 1.26)
    streak('A', (x + 0.1, y - 0.42, 0.02), 3.2, 168, 1.15)
    block('C', (x - 0.56, y + 1.12, 0.0), (8, -2, 6), 1.26)


LIGHT = ((255, 255, 255), (214, 214, 255))
GOLDEN = ((255, 221, 64), (255, 168, 0))


def poki(img=None):
    if img:
        return
    tiles(-4, 5, -4, 6)
    trio()
    look((0.1, -3.2, 5.6), (0.22, 0.28, 0.3), 78, 8)


def square(img=None):
    if img:
        word(img, 'Parcel', 0.21, (0.5, 0.7), *LIGHT)
        word(img, 'Pull', 0.21, (0.5, 0.872), *GOLDEN)
        return
    tiles(-4, 5, -5, 6)
    trio()
    look((0.1, -3.2, 5.6), (0.16, -0.14, 0.1), 61, 8)


def tall(img=None):
    if img:
        word(img, 'Parcel', 0.163, (0.5, 0.725), *LIGHT)
        word(img, 'Pull', 0.163, (0.5, 0.86), *GOLDEN)
        return
    tiles(-4, 5, -5, 7)
    trio()
    look((0.1, -3.2, 5.6), (0.26, -0.2, 0.1), 52, 8)


def wide(img=None):
    if img:
        word(img, 'Parcel', 0.255, (0.268, 0.52), *LIGHT)
        word(img, 'Pull', 0.255, (0.268, 0.75), *GOLDEN)
        return
    tiles(-8, 7, -5, 7)
    trio()
    look((-0.45, -3.2, 5.6), (-0.76, 0.26, 0.2), 46, 4)


def icon(img=None):
    if img:
        return
    tiles(-3, 3, -3, 3)
    block('A', (0, -0.1, 0.1), (14, -8, 12), 1.5)
    look((0.1, -3.2, 5.6), (0.03, 0.0, 0.4), 118, 4)


SHOTS = {'icon': (512, 512, icon), 'poki': (1024, 1024, poki), 'square': (800, 800, square), 'tall': (800, 1200, tall), 'wide': (1920, 1080, wide)}


def film(name):
    """The render is kept, so RETITLE=1 only draws the title again."""
    w, h, make = SHOTS[name]
    raw = os.path.join(OUT, name + '.raw.png')
    if not os.environ.get('RETITLE'):
        stage()
        scene.render.resolution_x, scene.render.resolution_y = round(w * SCALE), round(h * SCALE)
        make()
        Image.fromarray((shot(512)[..., :3] * 255 + 0.5).astype(np.uint8)).save(raw)
    img = Image.open(raw).resize((w, h), Image.LANCZOS)
    make(img)
    img.save(os.path.join(OUT, name + '.png'))
    print('saved', name, flush=True)


for wanted in WANTED:
    film(wanted)
