# Blender: import the rest scene exported from the runtime and print neck/shoulder cross-sections (runtime cm, y up, z forward)
import bpy, sys, math
from mathutils import Vector
argv = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=argv[0])
head = bpy.data.objects['Head']
V = [head.matrix_world @ v.co for v in head.data.vertices]
P = [(v.x, v.z, -v.y) for v in V]  # back to runtime frame
ys = [p[1] for p in P]
print('HEAD verts', len(P), 'y range', min(ys), max(ys))
for y0 in [-6, -8, -10, -11, -12, -13, -14, -15, -16, -18]:
    sl = [p for p in P if abs(p[1] - y0) < 0.25]
    if not sl: print('y', y0, 'none'); continue
    xs = [p[0] for p in sl]; zs = [p[2] for p in sl]
    print('y %5.1f n %4d x[%6.2f %6.2f] z[%6.2f %6.2f]' % (y0, len(sl), min(xs), max(xs), min(zs), max(zs)))
for o in bpy.data.objects:
    if o.type == 'MESH':
        bb = [o.matrix_world @ Vector(c) for c in o.bound_box]
        print('OBJ', o.name, len(o.data.vertices), 'x[%.1f %.1f] y[%.1f %.1f] z[%.1f %.1f]' % (min(b.x for b in bb), max(b.x for b in bb), min(b.z for b in bb), max(b.z for b in bb), min(-b.y for b in bb), max(-b.y for b in bb)))
