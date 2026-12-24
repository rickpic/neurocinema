# Independent inspection of the exported companion GLB in Blender (A02):
# imports it with Blender's own glTF importer, lists armature / bones / shape keys / materials / animation,
# finds the most open-mouthed frame of the imported speech clip, and renders front, 3/4, side and back views.
# Usage: bl.sh --python inspect_glb.py -- <in.glb> <out_dir>
import bpy, sys, json, math, os
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:]
src, out = argv[0], argv[1]
os.makedirs(out, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
sc = bpy.context.scene
rep = {'objects': [], 'armatures': [], 'shape_keys': {}, 'materials': sorted(m.name for m in bpy.data.materials), 'actions': []}
for o in bpy.data.objects:
    d = {'name': o.name, 'type': o.type}
    if o.type == 'MESH':
        me = o.data
        d.update(vertices=len(me.vertices), edges=len(me.edges), faces=len(me.polygons), materials=len(me.materials),
                 armature_modifier=any(m.type == 'ARMATURE' for m in o.modifiers), vertex_groups=len(o.vertex_groups))
        if me.shape_keys: rep['shape_keys'][o.name] = [k.name for k in me.shape_keys.key_blocks]
    if o.type == 'ARMATURE':
        rep['armatures'].append({'name': o.name, 'bones': [(b.name, b.parent.name if b.parent else None) for b in o.data.bones]})
    rep['objects'].append(d)
for a in bpy.data.actions:
    rep['actions'].append({'name': a.name, 'frame_range': list(a.frame_range)})
# most open-mouth frame of the imported clip
head = next((o for o in bpy.data.objects if o.type == 'MESH' and o.data.shape_keys and 'jawOpen' in o.data.shape_keys.key_blocks), None)
best = (0, -1)
if head:
    kb = head.data.shape_keys.key_blocks
    f0, f1 = (int(x) for x in (bpy.data.actions[0].frame_range if bpy.data.actions else (1, 1)))
    trace = []
    for f in range(f0, f1 + 1, 2):
        sc.frame_set(f); v = kb['jawOpen'].value; trace.append((f, round(v, 3), round(kb['mouthClose'].value, 3)))
        if v > best[1]: best = (f, v)
    rep['jawOpen_trace_every_2_frames'] = trace
rep['max_jawOpen'] = {'frame': best[0], 'value': best[1]}
# framing: bounding box of all meshes
mn, mx = Vector((1e9,) * 3), Vector((-1e9,) * 3)
sc.frame_set(1)
for o in bpy.data.objects:
    if o.type != 'MESH': continue
    for c in o.bound_box:
        w = o.matrix_world @ Vector(c); mn = Vector(map(min, mn, w)); mx = Vector(map(max, mx, w))
rep['bbox'] = [list(mn), list(mx)]
cen = (mn + mx) / 2
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.lens = 85
# EEVEE with the imported node materials (Workbench would show the shirt normal map as colour)
sc.render.engine = 'BLENDER_EEVEE'
try: sc.eevee.taa_render_samples = 32
except Exception: pass
sc.render.resolution_x, sc.render.resolution_y = 900, 1100
sc.view_settings.view_transform = 'AgX'
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs[0].default_value = (0.05, 0.055, 0.08, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1.0
def light(name, kind, loc, energy, size=None, color=(1, 1, 1)):
    L = bpy.data.lights.new(name, kind); L.energy = energy; L.color = color
    if size: L.size = size
    o = bpy.data.objects.new(name, L); sc.collection.objects.link(o); o.location = loc
    o.rotation_euler = (cen - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o
H = mx.z - mn.z
light('key', 'AREA', (cen.x - 0.9 * H, -1.9 * H, mx.z + 0.3 * H), 9.0e4, 0.8 * H, (1.0, 0.95, 0.9))
light('fill', 'AREA', (cen.x + 1.1 * H, -1.6 * H, cen.z + 0.4 * H), 4.0e4, 1.0 * H, (0.92, 0.94, 1.0))
light('rim', 'AREA', (cen.x + 0.3 * H, 1.6 * H, mx.z + 0.4 * H), 5.0e4, 0.6 * H)
target = Vector((cen.x, cen.y, mx.z - 0.33 * (mx.z - mn.z)))
dist = 2.9 * (mx.z - mn.z)
views = [('front', 0, 1), ('q45', 45, 1), ('side', 90, 1), ('back', 180, 1), ('front_speaking', 0, best[0] or 1)]
for name, az, frame in views:
    sc.frame_set(frame)
    a = math.radians(az)
    # glTF +Z forward imports as Blender -Y
    cam.location = target + Vector((dist * math.sin(a), -dist * math.cos(a), 0.04 * dist))
    cam.rotation_euler = (target - cam.location).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = os.path.join(out, f'blender_{name}.png')
    bpy.ops.render.render(write_still=True)
json.dump(rep, open(os.path.join(out, 'blender_import_report.json'), 'w'), indent=1)
print('INSPECT', json.dumps({k: (v if k in ('armatures', 'actions', 'max_jawOpen', 'bbox') else len(v)) for k, v in rep.items() if k != 'jawOpen_trace_every_2_frames'}))
for o in rep['objects']:
    if o['type'] == 'MESH': print('  MESH', o['name'], o['vertices'], 'v', o['faces'], 'f', o['edges'], 'e', 'skinned' if o['armature_modifier'] else '')
for k, v in rep['shape_keys'].items(): print('  SHAPEKEYS', k, len(v) - 1, v[1:8], '...')
