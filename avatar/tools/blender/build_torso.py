# Blender 5.2 (headless): build the upper-body mannequin from blended metaballs, measured against the reference
# (shoulder slope ~24 deg, neck ~11.5 cm, shirt top at |x|=9.2 cm -> y=-10.7) and render QA views.
# Runtime frame: cm, y up, z forward, x = subject left.  Blender frame: X = x, Y = -z, Z = y.
# usage: bl.sh --python build_torso.py -- <rest_scene.glb> <out_dir>
import bpy, bmesh, sys, os, math, json
from mathutils import Vector, Matrix
argv = sys.argv[sys.argv.index('--') + 1:]
SCENE, OUT = argv[0], argv[1]
os.makedirs(OUT, exist_ok=True)
B = lambda x, y, z: Vector((x, -z, y))

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SCENE)
for o in list(bpy.data.objects):
    if o.name.endswith('_old'): bpy.data.objects.remove(o)

# ---------------- mannequin: union of anatomical ellipsoids (voxel remesh) + smoothing as fillets
parts = []
def ell(name, c, ax, rot_deg=(0, 0, 0)):
    """ellipsoid at runtime centre c with runtime semi-axes ax=(x,y,z), rotated (deg) about runtime x,y,z"""
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=1.0)
    o = bpy.context.active_object; o.name = name
    o.scale = (ax[0], ax[2], ax[1])  # Blender axes: X=x, Y=z(depth), Z=y(up)
    o.rotation_euler = (math.radians(-rot_deg[0]), math.radians(rot_deg[2]), math.radians(rot_deg[1]))
    o.location = B(*c); parts.append(o); return o
def cyl(name, c, rx, rz, h):
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=1.0, depth=h)
    o = bpy.context.active_object; o.name = name; o.scale = (rx, rz, 1); o.location = B(*c); parts.append(o); return o
cyl('neck', (0.3, -11.0, -0.6), 4.75, 4.55, 9.0)
for s in (-1, 1):
    ell('trap', (s * 10.6, -14.1, -1.6), (7.4, 3.0, 4.6), (0, 0, -s * 23))
    ell('delt', (s * 17.0, -17.6, -1.2), (4.9, 5.6, 5.3))
    ell('arm', (s * 18.4, -28.5, -1.4), (4.3, 10.5, 4.7), (0, 0, s * 5))
    ell('pec', (s * 5.9, -20.8, 5.4), (6.3, 4.6, 3.6), (0, 0, -s * 8))
ell('clav', (0, -16.0, -0.4), (12.0, 4.0, 7.6))
ell('ribs', (0, -25.0, 0.2), (13.6, 11.5, 10.0))
ell('back', (0, -20.0, -3.6), (12.4, 8.0, 6.4))
ell('abdo', (0, -38.5, 0.0), (13.0, 10.5, 9.6))
for o in parts: o.select_set(True)
bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join()
torso = bpy.context.active_object; torso.name = 'Torso'
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
m = torso.modifiers.new('rm', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = 0.4
bpy.ops.object.modifier_apply(modifier='rm')
m2 = torso.modifiers.new('sm', 'LAPLACIANSMOOTH'); m2.lambda_factor = 1.6; m2.iterations = 12; m2.use_volume_preserve = True
bpy.ops.object.modifier_apply(modifier='sm')
bm = bmesh.new(); bm.from_mesh(torso.data)
bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -45.0 or v.co.z > -7.0], context='VERTS')
bm.to_mesh(torso.data); bm.free()
bpy.ops.object.shade_smooth()

# ---------------- report cross-sections in runtime coordinates
rep = {}
V = [v.co.copy() for v in torso.data.vertices]
for y0 in (-9, -10.7, -12, -13.3, -15, -18, -24, -30):
    sl = [v for v in V if abs(v.z - y0) < 0.3]
    if sl: rep[y0] = dict(x=[round(min(v.x for v in sl), 2), round(max(v.x for v in sl), 2)], z=[round(-max(v.y for v in sl), 2), round(-min(v.y for v in sl), 2)])
# shoulder top line: highest torso point for |x| bins
top = {}
for xb in (6, 8, 9.2, 11, 12.3, 14, 15.4, 17, 19):
    c = [v for v in V if abs(abs(v.x) - xb) < 0.3 and abs(v.y) < 6]
    if c: top[xb] = round(max(v.z for v in c), 2)
print('SECTIONS', json.dumps(rep)); print('SHOULDER_TOP', json.dumps(top))

# ---------------- QA renders (workbench)
sc = bpy.context.scene; sc.render.engine = 'BLENDER_WORKBENCH'; sc.display.shading.light = 'STUDIO'; sc.display.shading.color_type = 'OBJECT'
sc.render.resolution_x, sc.render.resolution_y = 900, 900; sc.render.film_transparent = False
sc.world = bpy.data.worlds.new('w'); sc.world.color = (0.03, 0.035, 0.06)
for o in sc.objects:
    if o.type == 'MESH': o.color = (0.75, 0.55, 0.45, 1) if o.name in ('Head', 'Torso') else (0.12, 0.08, 0.06, 1)
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = 'ORTHO'; cam.data.ortho_scale = 62
for name, az in (('front', 0), ('side', 90), ('back', 180), ('q45', 45)):
    a = math.radians(az); p = B(80 * math.sin(a), -12, 80 * math.cos(a)); cam.location = p
    cam.rotation_euler = (B(0, -12, 0) - p).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = os.path.join(OUT, f'torso_{name}.png'); bpy.ops.render.render(write_still=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'torso.blend'))
print('DONE')
