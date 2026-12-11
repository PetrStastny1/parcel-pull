"""The courier drone. build(origin, scale, parcel) adds it to the scene; z is up, the nose points to -y."""
import math
from kit import *

_m = {}


def mats():
    if not _m:
        _m.update(shell=mat('shell', (0.93, 0.95, 0.98), 0.22, coat=1), alu=mat('alu', (0.72, 0.76, 0.82), 0.25, 1),
                  visor=mat('visor', (0.01, 0.10, 0.42), 0.05, coat=1), dark=mat('dark', (0.10, 0.13, 0.22), 0.35),
                  led=mat('led', (0.25, 0.85, 1.0), emit=5), blade=mat('blade', (0.75, 0.83, 0.95), 0.2, alpha=0.30),
                  amber=mat('amber', (1.0, 0.55, 0.05), emit=2.5))
    return _m


def build(origin=(0, 0, 0), s=1.0, yaw=0.0, cargo=None, tilt=0.0):
    m = mats()
    parts = []
    before = set(scene.objects)
    slab(m['shell'], 1.15, 1.5, 0.48, 0.0, 0.42, 0.2, seg=10, crown=0.12)                  # body
    slab(m['dark'], 0.95, 1.25, 0.4, -0.1, 0.02, 0.04)
    v = slab(m['visor'], 0.82, 0.5, 0.22, 0.1, 0.47, 0.17, (0, -0.52), 10, 0.06)            # nose glass
    slab(m['led'], 0.5, 0.05, 0.024, 0.5, 0.545, 0.015, (0, 0.35))
    for sx in (-1, 1):
        for sy in (-1, 1):
            cx, cy = sx * 1.28, sy * 1.12
            rod((sx * 0.35, sy * 0.4, 0.22), (cx, cy, 0.3), 0.095, m['shell'])
            R = 0.72
            lathe([(R, 0.12), (R + 0.09, 0.14), (R + 0.12, 0.28), (R + 0.09, 0.42), (R, 0.44), (R - 0.03, 0.28), (R, 0.12)], m['shell'], (cx, cy, 0))
            torus(R + 0.115, 0.018, m['led'] if sy < 0 else m['amber'], (cx, cy, 0.28), rs=8)
            lathe([(0, 0.2), (0.14, 0.2), (0.14, 0.36), (0.09, 0.42), (0, 0.43)], m['alu'], (cx, cy, 0), 32)
            lathe([(0.1, 0.33), (R - 0.04, 0.335)], m['blade'], (cx, cy, 0), 64)
            for k in range(3):
                a = k * 2.094 + sx * 0.6 + sy
                rod((cx, cy, 0.34), (cx + (R - 0.06) * math.cos(a), cy + (R - 0.06) * math.sin(a), 0.34), 0.022, m['shell'], 8)
    if cargo:
        for sx in (-1, 1):
            rod((sx * 0.35, 0, -0.05), (sx * 0.53, 0, -0.42), 0.045, m['alu'])
            rod((sx * 0.53, 0, -0.4), (sx * 0.53, 0, -0.95), 0.045, m['alu'])
        cargo(-1.24)
    e = bpy.data.objects.new('drone', None)
    scene.collection.objects.link(e)
    for o in set(scene.objects) - before - {e}:
        o.parent = e
    e.location, e.scale, e.rotation_euler = origin, (s, s, s), (tilt, 0, yaw)
    return e
