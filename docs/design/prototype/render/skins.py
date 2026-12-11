"""Renders the parcels of the shop, the chest and the stars.

python skins.py <outDir> [name ...]      same options as render.py
"""
import sys

NAMES = sys.argv[2:]
sys.argv = sys.argv[:2]
from render import *

BUBBLES = [(-0.25, 0.2, 0.036), (0.27, 0.05, 0.026), (-0.3, -0.12, 0.022), (0.2, 0.28, 0.03), (0.3, -0.24, 0.034), (-0.12, 0.31, 0.018),
           (-0.22, -0.28, 0.03), (0.06, -0.31, 0.022), (0.33, 0.21, 0.018), (-0.34, 0.06, 0.016)]
SECOND = {'A': (0.2, 0.12, 1.0), 'B': (1.0, 0.14, 0.1), 'C': (0.0, 0.5, 0.55)}      # the other colour of an opal


def render_one(name, make, **kw):
    if NAMES and not any(fnmatch.fnmatch(name, n) for n in NAMES):
        return
    clear()
    window.hide_render = False
    key.visible_glossy = True
    root.scale = (1, K, 1)
    table()
    objs = make()
    tone, frame_, ppc = kw.get('tone'), kw.get('frame', 1.8), kw.get('ppc', PPC)
    aim(0, kw.get('dy', 0), frame_, frame_, ppc)
    picture = cutout(objs, kw.get('samples', 320), tone)
    save(name, contact(picture, ppc) if name.startswith('parcel') else picture)


def body(mat, **kw):
    return slab(mat, BLOCK['w'], BLOCK['h'], BLOCK['r'], 0.012, TALL, BLOCK['bevel'], **{'segments': 24, 'puff': 0.02, **kw})


def base(mat, size=0.8, z=0.018):
    return slab(mat, size, size, 0.17, z, z + 0.012, 0.004, segments=2)


def gradient(first, second, power):
    """Light that turns from one colour to the other across the block."""
    m = emissive(first, power, power)
    t = m.node_tree
    e = next(n for n in t.nodes if n.type == 'EMISSION')
    ramp = next(n for n in t.nodes if n.type == 'MAP_RANGE')
    ramp.inputs['To Min'].default_value, ramp.inputs['To Max'].default_value = 0, 1
    for l in list(e.inputs[1].links):
        t.links.remove(l)
    e.inputs[1].default_value = power
    blend = t.nodes.new('ShaderNodeMix')
    blend.data_type = 'RGBA'
    blend.inputs[6].default_value, blend.inputs[7].default_value = (*first, 1), (*second, 1)
    t.links.new(ramp.outputs[0], blend.inputs[0])
    t.links.new(blend.outputs[2], e.inputs[0])
    return m


def band(mat, w, h, r, wide, z0, z1):
    ring = slab(mat, w, h, r, z0, z1, 0.015, segments=4)
    return cut(ring, [slab(None, w - 2 * wide, h - 2 * wide, r - wide, z0 - 1, z1 + 1, 0.002, segments=1)])


def opal_block(k):
    """Milky and iridescent: the colour runs into a second one, the glass shimmers."""
    tint, inner, _ = COLORS[k]
    m = clear_glass(mix(tint, WHITE, 0.35), 0.85, 0.14, name='opal')
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Thin Film Thickness'].default_value = 460
    p.inputs['Thin Film IOR'].default_value = 1.9
    p.inputs['Coat Weight'].default_value = 1
    p.inputs['Coat Roughness'].default_value = 0.03
    return [body(m), base(gradient(mix(inner, WHITE, 0.14), mix(SECOND[k], WHITE, 0.14), 0.98)), lip(mix(inner, WHITE, 0.6))] + symbol(k, 0.2, TALL + 0.012)


def cracked(color, power):
    """Ice: the colour, broken by white cracks."""
    m = emissive(color, power, power)
    t = m.node_tree
    e = next(n for n in t.nodes if n.type == 'EMISSION')
    tex = t.nodes.new('ShaderNodeTexCoord')
    cells = t.nodes.new('ShaderNodeTexVoronoi')
    cells.feature = 'DISTANCE_TO_EDGE'
    cells.inputs['Scale'].default_value = 2.7
    line = t.nodes.new('ShaderNodeMapRange')
    line.inputs['From Min'].default_value, line.inputs['From Max'].default_value = 0.0, 0.035
    blend = t.nodes.new('ShaderNodeMix')
    blend.data_type = 'RGBA'
    blend.inputs[6].default_value, blend.inputs[7].default_value = (*mix(color, WHITE, 0.45), 1), (*color, 1)
    t.links.new(tex.outputs['Object'], cells.inputs['Vector'])
    t.links.new(cells.outputs['Distance'], line.inputs[0])
    t.links.new(line.outputs[0], blend.inputs[0])
    t.links.new(blend.outputs[2], e.inputs[0])
    return m


def ice_block(k):
    """A frosted white shell around a cracked coloured core."""
    tint, inner, _ = COLORS[k]
    shell = clear_glass((0.72, 0.9, 1.0), 0.42, 0.1, name='ice')
    t = shell.node_tree
    grain = t.nodes.new('ShaderNodeTexNoise')
    grain.inputs['Scale'].default_value = 9
    bump = t.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.12
    bump.inputs['Distance'].default_value = 0.03
    t.links.new(grain.outputs[0], bump.inputs['Height'])
    t.links.new(bump.outputs[0], t.nodes['Principled BSDF'].inputs['Normal'])
    core = slab(cracked(mix(inner, WHITE, 0.04), 1.0), 0.66, 0.66, 0.15, 0.05, TALL - 0.1, 0.07, segments=8)
    return [body(shell), base(emissive((0.75, 0.9, 1.0), 0.75, 1.0), 0.81), core] + symbol(k, 0.2, TALL + 0.012)


def ball(mat, x, y, z, r):
    me = bpy.data.meshes.new('ball')
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=12, radius=r)
    for f in bm.faces:
        f.smooth = True
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new('ball', me)
    o.location = (x, y, z)
    return link(o, mat)


def amber_block(k):
    """A jewel in an amber collar with air bubbles; the sides keep the colour, only warmed."""
    tint, inner, _ = COLORS[k]
    warm = mix(inner, (1.0, 0.45, 0.03), 0.1)
    side = slab(clear_glass(tint, 2.4), 0.88, 0.88, 0.22, 0.012, TALL - 0.15, 0.06, segments=20)
    glow = base(emissive(warm, 0.8, 1.25), 0.84)
    honey = slab(clear_glass((1.0, 0.62, 0.12), 2.0, name='honey'), 0.9, 0.9, 0.23, TALL - 0.195, TALL - 0.1, 0.04, segments=20)
    gold = slab(emissive((1.0, 0.45, 0.03), 0.95, 1.35), 0.87, 0.87, 0.22, TALL - 0.192, TALL - 0.184, 0.003, segments=2)
    jewel = slab(clear_glass(tint, 2.6), 0.76, 0.76, 0.17, TALL - 0.18, TALL, 0.07, segments=20, puff=0.02)
    light = slab(emissive(inner, 0.75, 1.2), 0.73, 0.73, 0.15, TALL - 0.176, TALL - 0.168, 0.003, segments=2)
    air = principled('air', Base_Color=WHITE, Transmission_Weight=1.0, IOR=0.69, Roughness=0)
    bubbles = [ball(air, x, y, TALL - 0.08, r) for x, y, r in BUBBLES]
    return [side, glow, honey, gold, jewel, light] + bubbles + symbol(k, 0.18, TALL + 0.012)


def obsidian_block(k):
    """Black glass with a burning edge; the colour is in the edge and around the symbol."""
    _, inner, _ = COLORS[k]
    bright = mix(inner, WHITE, 0.06)
    black = principled('obsidian', Base_Color=(0.012, 0.013, 0.03), Roughness=0.12, Coat_Weight=1.0, Coat_Roughness=0.02)
    edge = band(emissive(bright, 1.15, 1.35), 0.76, 0.76, 0.15, 0.06, TALL - 0.04, TALL + 0.007)
    foot = band(emissive(bright, 1.1, 1.3), 0.87, 0.87, 0.21, 0.06, 0.02, 0.07)
    white = principled('white', Base_Color=(0.95, 0.96, 1.0), Roughness=0.3, Emission_Color=WHITE, Emission_Strength=0.42)
    return [body(black, puff=0.0), edge, foot, plate(emissive(bright, 1.15, 1.15), shape(k, 0.27), TALL - 0.02, TALL + 0.012),
            plate(emissive(COLORS[k][2], 1, 1), shape(k, 0.215), TALL + 0.012, TALL + 0.022), plate(white, shape(k, 0.185), TALL + 0.022, TALL + 0.045)]


LOOKS = {2: opal_block, 3: ice_block, 4: amber_block, 5: obsidian_block}


# ---------------------------------------------------------------- chest, seen from a lower place so that the lid reads
def chest_parts(opened):
    blue = clear_glass((0.16, 0.26, 1.0), 1.5, name='chest')
    gold = principled('gold', Base_Color=(1.0, 0.58, 0.1), Metallic=1.0, Roughness=0.2, Emission_Color=(1.0, 0.45, 0.03), Emission_Strength=0.16)
    dark = principled('hole', Base_Color=(0.25, 0.08, 0.0), Roughness=0.6)
    W, D, H = 1.5, 1.06, 0.62

    def box(mat, w, d, z0, z1, r, bevel, x=0, y=0):
        return slab(mat, w, d, r, z0, z1, bevel, x, y, segments=10)
    objs = []
    tub = box(blue, W, D, 0.02, H, 0.16, 0.06)
    cut(tub, [box(None, W - 0.2, D - 0.2, 0.14, 2, 0.1, 0.02)])
    objs += [tub, box(emissive((0.05, 0.09, 1.0), 0.6, 1.1), W - 0.06, D - 0.06, 0.03, 0.05, 0.14, 0.004)]
    for x in (-0.5, 0.5):                               # straps
        strap = box(gold, 0.15, D + 0.05, 0.015, H + 0.01, 0.05, 0.03, x)
        cut(strap, [box(None, 2, D - 0.14, 0.1, 2, 0.05, 0.02)])
        objs.append(strap)
    rim_ = band(gold, W + 0.05, D + 0.05, 0.18, 0.1, H - 0.08, H + 0.02)
    objs.append(rim_)
    coins = []
    if opened:
        coin = principled('coin', Base_Color=(1.0, 0.66, 0.08), Metallic=0.85, Roughness=0.22, Emission_Color=(1.0, 0.5, 0.0), Emission_Strength=0.3)
        rnd = np.random.default_rng(7)
        for i in range(64):
            x, y = rnd.uniform(-0.56, 0.56), rnd.uniform(-0.34, 0.34)
            top = 0.16 * (1 - (x / 0.75) ** 2) * (1 - (y / 0.5) ** 2)
            o = slab(coin, 0.3, 0.3, 0.149, 0, 0.05, 0.018, segments=4)
            o.location = (x, y, 0.42 + top + rnd.uniform(0, 0.1))
            o.rotation_euler = [math.radians(a) for a in (rnd.uniform(-32, 32), rnd.uniform(-32, 32), 0)]
            coins.append(o)
        objs.append(box(emissive((1.0, 0.55, 0.06), 1.2, 1.4), W - 0.24, D - 0.24, 0.3, 0.4, 0.08, 0.01))

    # the lid: half a barrel along x, hinged at the back edge
    def barrel(mat, w, radius, x=0, hollow=0.0):
        pts = [(radius * math.cos(a), 0.62 * radius * math.sin(a)) for a in (i * math.pi / 40 for i in range(41))]
        if hollow:
            q = radius - hollow
            pts += [(q * math.cos(a), 0.62 * q * math.sin(a)) for a in (math.pi - i * math.pi / 40 for i in range(41))]
        bm = bmesh.new()
        e = min(0.05, w / 3)
        rings = []
        for dx, k in ((-w / 2, 0.93), (-w / 2 + e * 0.3, 0.98), (-w / 2 + e, 1), (w / 2 - e, 1), (w / 2 - e * 0.3, 0.98), (w / 2, 0.93)):
            rings.append([bm.verts.new((x + dx, py * k, pz * k)) for py, pz in pts])
        for a, b in zip(rings, rings[1:]):
            for i in range(len(a)):
                bm.faces.new((a[i], a[(i + 1) % len(a)], b[(i + 1) % len(a)], b[i]))
        for end in (rings[0], rings[-1]):
            if hollow:
                n = len(end) // 2
                for i in range(n - 1):
                    bm.faces.new((end[i], end[i + 1], end[2 * n - 2 - i], end[2 * n - 1 - i]))
            else:
                bm.faces.new(end)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        me = bpy.data.meshes.new('barrel')
        bm.to_mesh(me)
        bm.free()
        for f in me.polygons:
            f.use_smooth = abs(f.normal.x) < 0.5
        return link(bpy.data.objects.new('barrel', me), mat)
    R_ = D / 2
    lid = [barrel(blue, W - 0.02, R_, hollow=0.1), barrel(emissive((0.05, 0.09, 1.0), 0.55, 0.9), W - 0.14, R_ - 0.12, hollow=0.02)]
    lid += [barrel(gold, 0.15, R_ + 0.035, x, 0.14) for x in (-0.5, 0.5)]
    lid.append(band(gold, W + 0.05, D + 0.05, 0.18, 0.1, 0.0, 0.1))
    hinge = bpy.data.objects.new('hinge', None)
    scene.collection.objects.link(hinge)
    hinge.parent = root
    hinge.location = (0, R_, H + 0.02)
    hinge.rotation_euler = (math.radians(-68 if opened else 0), 0, 0)
    for o in lid:
        o.parent = hinge
        o.location.y -= R_
    lock = box(gold, 0.3, 0.12, H - 0.2, H + 0.16 if not opened else H + 0.0, 0.05, 0.04, 0, -R_ - 0.04)
    hole = slab(dark, 0.09, 0.02, 0.009, H - 0.1, H + 0.06, 0.004, 0, -R_ - 0.1, segments=2)
    objs += lid + [lock] + ([hole] if not opened else []) + coins
    return objs


def chest_shot(name, opened):
    if NAMES and not any(fnmatch.fnmatch(name, n) for n in NAMES):
        return
    clear()
    window.hide_render = True
    key.visible_glossy = True
    root.scale = (1, 1, 1)
    table()
    objs = chest_parts(opened)
    up = math.radians(34)
    camera.rotation_euler = (math.pi / 2 - up, 0, 0)
    side, mid = 2.5, 0.62
    camera.location = (0, -30 * math.cos(up) + 0.1, 30 * math.sin(up) + mid)
    cam.ortho_scale, cam.clip_end = side, 100
    scene.render.resolution_x = scene.render.resolution_y = 640
    save(name, cutout(objs, 320))
    camera.rotation_euler = (math.pi / 2 - ELEVATION, 0, 0)


for n_, make_ in LOOKS.items():
    for k_ in COLORS:
        render_one(f'parcel-{n_}-{k_.lower()}', lambda: make_(k_), tone=COLORS[k_][1])
render_one('star', lambda: star(True), frame=2.7, ppc=640 / 2.7, tone=(1.0, 0.5, 0.05))
render_one('star-empty', lambda: star(False), frame=2.7, ppc=320 / 2.7)
chest_shot('chest', False)
chest_shot('chest-open', True)
