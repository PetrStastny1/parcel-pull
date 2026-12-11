"""Drone, stars and the winner's platform: python extras.py <outDir> [name ...]"""
import sys, fnmatch
sys.path.insert(0, __import__('os').path.dirname(__file__))
from kit import *
import drone

OUT, ONLY = sys.argv[1], sys.argv[2:]
sky_world([(0, (0.62, 0.76, 0.98)), (0.46, (0.93, 0.97, 1)), (0.56, (0.55, 0.78, 1)), (1, (0.45, 0.68, 1))], 0.62)
scene.render.film_transparent = True
COLORS = {'a': (0.012, 0.075, 1.0), 'b': (1.0, 0.27, 0.0), 'c': (0.0, 0.50, 0.19)}


def want(n):
    return not ONLY or any(fnmatch.fnmatch(n, p) for p in ONLY)


def wipe():
    for o in list(scene.objects):
        if o is not camera:
            bpy.data.objects.remove(o)


def look(at, dist, elev, yaw, fov=None, ortho=None):
    e, y = math.radians(elev), math.radians(yaw)
    p = Vector(at) + dist * Vector((math.sin(y) * math.cos(e), -math.cos(y) * math.cos(e), math.sin(e)))
    camera.location = p
    camera.rotation_euler = (Vector(at) - p).to_track_quat('-Z', 'Y').to_euler()
    if ortho:
        cam.type, cam.ortho_scale = 'ORTHO', ortho
    else:
        cam.type, cam.angle = 'PERSP', math.radians(fov)


def save(name, im, q=90):
    Image.fromarray((np.clip(im, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{OUT}/{name}.webp', quality=q, method=6)
    print('saved', name, flush=True)


def glow(col, k, rough=0.12):
    m = mat('g', col, rough, coat=1)
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Emission Color'].default_value = (*col, 1)
    p.inputs['Emission Strength'].default_value = k
    return m


for k, col in COLORS.items():
    if want('drone-' + k):
        area((-5, -3, 9), 4, 620, (1, .97, .92))
        area((6, -4, 2), 3, 90, (.8, .9, 1))

        def cargo(z):
            slab(glow(col, .35, .08), 1.0, 1.0, .22, z - .25, z + .6, .16, seg=10)
            slab(mat('tape', (1, 1, 1), .3), .16, 1.01, .03, z - .24, z + .612, .02)
        drone.build((0, 0, 0), 1, math.radians(36), cargo, math.radians(6))
        look((0, 0, -.22), 14, 20, 0, ortho=5.5)
        save('drone-' + k, shot(760, 620, 128))
        wipe()


def star_pts(R, r, n=5):
    return [((R if i % 2 == 0 else r) * math.cos(math.pi / 2 + i * math.pi / n), (R if i % 2 == 0 else r) * math.sin(math.pi / 2 + i * math.pi / n)) for i in range(2 * n)]


def star(m, rim):
    for mm, R, z0, z1, peak in ((rim, 1.0, -.16, .06, 0), (m, .86, 0, .10, .20)):
        bm = bmesh.new()
        base = [bm.verts.new((x, y, z0)) for x, y in star_pts(R, R * .53)]
        top = [bm.verts.new((x, y, z1)) for x, y in star_pts(R, R * .53)]
        mid = bm.verts.new((0, 0, z1 + peak))
        n = len(base)
        for i in range(n):
            bm.faces.new((base[i], base[(i + 1) % n], top[(i + 1) % n], top[i]))
            bm.faces.new((top[i], top[(i + 1) % n], mid))
        bm.faces.new(list(reversed(base)))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        me = bpy.data.meshes.new('star')
        bm.to_mesh(me)
        bm.free()
        o = put(me, mm, smooth=True)
        b = o.modifiers.new('b', 'BEVEL')
        b.width, b.segments, b.limit_method, b.angle_limit = .10 if peak == 0 else .06, 6, 'ANGLE', math.radians(25)
        nn = o.modifiers.new('n', 'WEIGHTED_NORMAL')
        o.rotation_euler = (math.radians(90 - 12), 0, 0)


for name in ('star', 'star-empty'):
    if want(name):
        area((-5, -8, 8), 4, 1500, (1, .97, .92))
        area((5, -6, -1), 3, 200, (.8, .9, 1))
        w = area((-1, -9, 5), 7, 420, size_y=.8)
        if name == 'star':
            star(mat('gold', (1, .52, .04), .16, .55, coat=1), glow((1, .50, .03), .18, .25))
        else:
            star(mat('e', (.55, .70, .92), .15, coat=1), mat('er', (.80, .88, .98), .25, .3, coat=1))
        look((0, 0, 0.02), 14, 8, 0, ortho=2.3)
        save(name, shot(460, 460, 128))
        wipe()

if want('podium'):                                              # the pad the stars stand on
    sun((-.62, -.45, .62), 2.6, .04, (1, .95, .86))
    white, deck = mat('w', (.82, .86, .92), .3, coat=.6), mat('d', (.34, .50, .80), .12, coat=1)
    led, alu = mat('l', (.35, .9, 1), emit=2.5), mat('al', (.74, .78, .84), .24, 1)
    glass = mat('gl', (.02, .15, .42), .05, .3, coat=1)
    green = mat('sym', (1, 1, 1), .4)
    r = 5
    lathe([(0, 0), (r * .95, 0), (r * .985, .03), (r, -.06), (r, -.36), (r * .96, -.56), (r * .70, -.72)], white, seg=160)
    lathe([(0, .012), (r * .92, .012)], deck, seg=160)
    for q, w in ((.74, .03), (.47, .03)):
        lathe([(r * (q - w), .02), (r * q, .02)], green, seg=160)
    torus(r * .93, .05, led, (0, 0, .03), 160)
    torus(r * 1.0, .05, led, (0, 0, -.2), 160)
    for i in range(36):
        a = 2 * math.pi * i / 36
        lathe([(0, .07), (.06, .06), (.08, 0)], led, (r * .83 * math.cos(a), r * .83 * math.sin(a), .01), 32)
    lathe([(r * .70, -.72), (r * .62, -1.5)], glass, seg=160)
    for i in range(48):
        a = 2 * math.pi * i / 48
        rod((r * .705 * math.cos(a), r * .705 * math.sin(a), -.72), (r * .625 * math.cos(a), r * .625 * math.sin(a), -1.5), .035, white, 8)
    lathe([(r * .64, -1.5), (r * .64, -1.62), (r * .5, -1.85), (r * .22, -2.3), (r * .14, -3.2), (r * .12, -9)], white, seg=128)
    torus(r * .16, .16, alu, (0, 0, -3.0), 64)
    look((0, 0, -.9), 30, 17, 0, ortho=10.6)
    save('podium', shot(1060, 620, 96), 88)
    wipe()
