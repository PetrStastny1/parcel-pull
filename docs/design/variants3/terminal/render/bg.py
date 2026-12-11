"""The sky terminal behind the board: python bg.py <outDir> <d|p>. Writes terminal-<kind>.png and its depth.
clouds.mjs then renders the clouds around it. x right, y into the distance, z up, camera at the origin."""
import sys, random
sys.path.insert(0, __import__('os').path.dirname(__file__))
from kit import *
import drone

OUT, KIND = sys.argv[1], sys.argv[2]
W, H, FOV, PITCH = {'d': (1600, 1000, 0.87, 0.30), 'p': (860, 1860, 1.15, 0.27)}[KIND]
scale = float(os.environ.get('SCALE', 1))
W, H = int(W * scale), int(H * scale)

sky_world([(0, (0.55, 0.72, 0.98)), (0.42, (0.86, 0.93, 1)), (0.5, (0.75, 0.89, 1)), (0.62, (0.30, 0.60, 1)), (1, (0.10, 0.35, 0.9))], 0.5)
sun((-0.62, -0.45, 0.62), 2.6, 0.04, (1, 0.95, 0.86))

white = mat('white', (0.82, 0.86, 0.92), 0.32, coat=0.5)
warm = mat('warm', (0.80, 0.84, 0.90), 0.5)
deck = mat('deck', (0.55, 0.66, 0.80), 0.35, coat=0.6)
mark = mat('mark', (0.97, 0.98, 1), 0.4)
glass = mat('glass', (0.02, 0.15, 0.42), 0.04, 0.3, coat=1)
alu = mat('alu2', (0.70, 0.75, 0.82), 0.28, 1)
led = mat('ledc', (0.45, 0.92, 1), emit=2)
amber = mat('amb', (1, 0.60, 0.12), emit=2.5)
rail = mat('rail', (0.7, 0.88, 1), 0.02, alpha=0.28)
pads = [mat('pa', (0.04, 0.14, 0.95), 0.2, coat=1), mat('pb', (1, 0.36, 0.02), 0.2, coat=1), mat('pc', (0.02, 0.60, 0.28), 0.2, coat=1)]
cubes = [mat('c0', (0.95, 0.97, 1), 0.2, coat=1), mat('c1', (0.62, 0.80, 1), 0.15, coat=1)]


def mullions(x, y, r0, r1, z0, z1, n, m=white, t=0.05):
    for k in range(n):
        a = 2 * math.pi * k / n
        rod((x + r0 * math.cos(a), y + r0 * math.sin(a), z0), (x + r1 * math.cos(a), y + r1 * math.sin(a), z1), t, m, 8)


def platform(x, y, z, r, col=None, stalk=True, crates=0, seed=0, hall=True):
    p = [(0, z), (r * 0.985, z), (r, z - 0.06), (r, z - 0.34), (r * 0.97, z - 0.5), (r * 0.80, z - 0.62)]
    if hall:
        p += [(r * 0.66, z - 0.66)]
    lathe(p, white, (x, y, 0), 128)
    lathe([(0, z + 0.012), (r * 0.90, z + 0.012)], deck, (x, y, 0), 128)
    torus(r * 0.90, 0.05, led, (x, y, z + 0.03), 128, 8)
    torus(r * 1.004, 0.045, led, (x, y, z - 0.2), 128, 8)
    lathe([(r * 0.60, z + 0.02), (r * 0.66, z + 0.02)], mark, (x, y, 0), 128)
    lathe([(0, z + 0.022), (r * 0.36, z + 0.022)], mark, (x, y, 0), 96)
    if col is not None:
        lathe([(0, z + 0.03), (r * 0.29, z + 0.03)], pads[col], (x, y, 0), 96)
    for k in range(28):
        a = 2 * math.pi * k / 28
        lathe([(0, 0.06), (0.05, 0.05), (0.06, 0)], amber if k % 7 == 0 else mark, (x + r * 0.78 * math.cos(a), y + r * 0.78 * math.sin(a), z + 0.01), 8)
    lathe([(r * 0.975, z), (r * 0.975, z + 0.32)], rail, (x, y, 0), 128)
    torus(r * 0.975, 0.022, alu, (x, y, z + 0.33), 128, 6)
    zz = z - 0.66
    if hall:                                                    # glazed ring under the deck
        hh = r * 0.22
        lathe([(r * 0.66, zz), (r * 0.60, zz - hh)], glass, (x, y, 0), 128)
        mullions(x, y, r * 0.665, r * 0.605, zz, zz - hh, 40, white, 0.035)
        zz -= hh
        lathe([(r * 0.62, zz), (r * 0.62, zz - 0.14), (r * 0.5, zz - 0.3), (r * 0.26, zz - r * 0.30), (r * 0.14, zz - r * 0.62), (r * 0.11, zz - r * 1.2), (r * 0.12, -42)], white, (x, y, 0), 96)
        for k in range(3):
            torus(r * 0.145 - k * 0.004 * r, 0.03 * r, alu, (x, y, zz - r * (0.62 + 0.35 * k)), 64, 8)
    elif stalk:
        lathe([(r * 0.80, z - 0.62), (r * 0.3, z - 0.62 - r * 0.2), (r * 0.12, z - 0.62 - r * 0.6), (r * 0.10, -42)], white, (x, y, 0), 96)
    rnd = random.Random(seed)
    for k in range(crates):
        a = rnd.uniform(0.3, 2.8)
        s = rnd.choice((0.5, 0.65, 0.8)) * r / 5
        d = r * rnd.uniform(0.68, 0.8)
        box(rnd.choice(cubes), s, s, s, (x + d * math.cos(a), y + d * math.sin(a), z + s / 2), 0.06, rnd.uniform(0, 1.5))


def tower(x, y, z, s, floors=5):
    """Control tower: a waisted stem with a glazed head."""
    stem = [(1.5 * s, -42), (1.35 * s, z - 11 * s), (0.82 * s, z - 6 * s), (0.72 * s, z - 3.6 * s), (0.95 * s, z - 2.1 * s), (1.9 * s, z - 1.35 * s)]
    lathe(stem, white, (x, y, 0), 96)
    for k in range(floors):                                     # window bands
        zz = z - (3.9 + k * 1.5) * s
        rr = 0.75 * s + max(0, k - 1) * 0.10 * s
        lathe([(rr, zz), (rr + 0.06 * s, zz + 0.04), (rr + 0.06 * s, zz + 0.42 * s), (rr, zz + 0.46 * s)], glass, (x, y, 0), 96)
        torus(rr + 0.05 * s, 0.05 * s, alu, (x, y, zz), 96, 8)
    lathe([(1.9 * s, z - 1.35 * s), (2.6 * s, z - 1.1 * s), (2.66 * s, z - 0.95 * s), (2.5 * s, z - 0.88 * s), (2.0 * s, z - 0.86 * s)], white, (x, y, 0), 128)
    torus(2.64 * s, 0.05 * s, led, (x, y, z - 1.02 * s), 128, 8)
    lathe([(1.75 * s, z - 0.86 * s), (2.15 * s, z + 0.1 * s)], glass, (x, y, 0), 128)
    mullions(x, y, 1.76 * s, 2.16 * s, z - 0.86 * s, z + 0.1 * s, 32, white, 0.03 * s)
    lathe([(2.15 * s, z + 0.1 * s), (2.45 * s, z + 0.16 * s), (2.45 * s, z + 0.3 * s), (1.6 * s, z + 0.5 * s), (0.5 * s, z + 0.62 * s), (0.2 * s, z + 0.9 * s), (0, z + 0.92 * s)], white, (x, y, 0), 128)
    rod((x, y, z + 0.8 * s), (x, y, z + 2.2 * s), 0.05 * s, alu)
    lathe([(0, 0.1 * s), (0.1 * s, 0), (0, -0.1 * s)], amber, (x, y, z + 2.2 * s), 16)


def bridge(a, b, r=0.5):
    """Glazed tube between two platforms."""
    a, b = Vector(a), Vector(b)
    n = 14
    pts = [a.lerp(b, i / n) + Vector((0, 0, math.sin(math.pi * i / n) * (b - a).length * 0.035)) for i in range(n + 1)]
    for p, q in zip(pts, pts[1:]):
        rod(p, q, r, glass, 24)
        o = rod(p - (q - p) * 0.06, p + (q - p) * 0.10, r * 1.08, white, 24)
    for p, q in zip(pts, pts[1:]):
        rod(p + Vector((0, 0, -r)), q + Vector((0, 0, -r)), r * 0.5, white, 16)


if KIND == 'd':
    tower(-17.0, 31, 1.6, 1.25)
    platform(-24.5, 37, -3.6, 5.0, None, crates=9, seed=2)
    platform(-12.8, 24, -8.6, 2.7, 2, crates=0, hall=False)
    bridge((-20.5, 36, -4.2), (-17.4, 31.6, -4.3), 0.45)
    platform(18.6, 30, -5.2, 4.6, 0, crates=6, seed=5)
    platform(23.4, 44, 0.4, 5.0, 1, crates=8, seed=8)
    platform(13.4, 22, -8.2, 2.0, None, hall=False)
    bridge((19.6, 33.4, -5.7), (22.6, 41, -0.6), 0.45)
    tower(40, 92, 5.6, 2.0)
    platform(27, 88, 2.2, 6.0)
    tower(-52, 120, 6.5, 2.0)
    platform(-36, 116, 2.5, 7)
    platform(2, 150, 3.4, 7)
    tower(16, 165, 7.5, 2.2)
    platform(-16, 140, 2.0, 5)
    drone.build((-11.6, 34, 1.7), 0.5, -0.5, lambda z: slab(cubes[1], .9, .9, .16, z, z + .8, .12))
    drone.build((-5, 70, 6.6), 0.7, -0.9)
else:
    tower(-11.4, 47, 3.4, 1.35)
    platform(-16.5, 56, -2.2, 5.2, None, crates=8, seed=2)
    platform(11.2, 45, 0.6, 4.0, 1, crates=7, seed=5)
    platform(6.9, 36, -4.6, 2.6, 0, hall=False)
    bridge((-15.0, 54, -2.8), (-12, 48, -3.0), 0.45)
    tower(17, 110, 8, 2.0)
    platform(10, 120, 4, 6)
    platform(-8, 130, 4, 6)
    tower(-22, 150, 9, 2.0)
    platform(0.5, 150, 5, 5)
    drone.build((-5.2, 60, 11.4), 0.7, -0.6, lambda z: slab(pads[1], .9, .9, .16, z, z + .8, .12))

cam.type, cam.sensor_fit, cam.angle_y = 'PERSP', 'VERTICAL', FOV
cam.sensor_height = 24
cam.angle = FOV
camera.rotation_euler = (math.pi / 2, 0, 0)
cam.shift_y = -PITCH
scene.render.film_transparent = True
rgba = shot(W, H, 96)
Image.fromarray((rgba * 255).astype(np.uint8)).save(f'{OUT}/terminal-{KIND}.png')

dm = bpy.data.materials.new('depth')
dm.use_nodes = True
t = dm.node_tree
t.nodes.clear()
cd, dv, em, oo = (t.nodes.new(n) for n in ('ShaderNodeCameraData', 'ShaderNodeMath', 'ShaderNodeEmission', 'ShaderNodeOutputMaterial'))
dv.operation = 'DIVIDE'
dv.inputs[1].default_value = 300
t.links.new(cd.outputs['View Z Depth'], dv.inputs[0])
t.links.new(dv.outputs[0], em.inputs[0])
t.links.new(em.outputs[0], oo.inputs[0])
scene.view_layers[0].material_override = dm
scene.view_settings.view_transform = 'Raw'
scene.render.image_settings.color_depth = '16'
scene.cycles.use_denoising = False
scene.cycles.device = 'CPU'
scene.cycles.filter_width = 0.01
scene.cycles.samples = 1
f = TMP + '/dep.png'
scene.render.filepath = f
bpy.ops.render.render(write_still=True)
im = bpy.data.images.load(f)
im.colorspace_settings.name = 'Non-Color'
px = np.array(im.pixels[:], np.float32).reshape(H, W, 4)[::-1]
v = (np.clip(px[..., 0] / np.maximum(px[..., 3], 1e-3), 0, 1) * 65535).astype(np.uint32)
v[px[..., 3] < 0.5] = 65535
rg = np.stack([v >> 8, v & 255, np.zeros_like(v)], -1).astype(np.uint8)
Image.fromarray(rg).save(f'{OUT}/depth-{KIND}.png')
