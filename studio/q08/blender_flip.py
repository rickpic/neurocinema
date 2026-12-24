"""Q08 renderer comparison, Blender 5.2 LTS (EEVEE): the B01 flip shot driven by the shared timeline.

The plate is one face whose vertex order follows A(t)·square; the material picks the colour with the Backfacing input,
so the visible orientation comes from the geometry (as in three.js), not from code. Per-frame log in the common format.

  Blender -b --factory-startup -P q08/blender_flip.py -- build/q08/timeline.json build/q08/blender
"""
import bpy, json, math, os, sys, time
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

TL_PATH, OUT = sys.argv[sys.argv.index('--') + 1:][:2]
TL = json.load(open(TL_PATH))['frames']; os.makedirs(os.path.join(OUT, 'frames'), exist_ok=True)
W, H, FPS = 1920, 1080, 30
SQUARE = [(0, 0), (1, 0), (1, 1), (0, 1)]; TOP = 0.10
ARC = [(0.5 + 0.26 * math.cos(math.pi * (0.25 + 1.45 * i / 40)), 0.5 + 0.26 * math.sin(math.pi * (0.25 + 1.45 * i / 40))) for i in range(41)]
A = lambda t: ((1 - 2 * t, 0.0), (0.0, 1 + t))
mul = lambda M, v: (M[0][0] * v[0] + M[0][1] * v[1], M[1][0] * v[0] + M[1][1] * v[1])
det = lambda M: M[0][0] * M[1][1] - M[0][1] * M[1][0]

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
for eng in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT'):
    try: sc.render.engine = eng; break
    except TypeError: pass
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = W, H, 100
sc.render.fps = FPS; sc.frame_start = int(os.environ.get('Q08_FIRST', 1)); sc.frame_end = int(os.environ.get('Q08_LAST', len(TL)))
sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 92
sc.render.filepath = os.path.join(OUT, 'frames', 'f'); sc.view_settings.view_transform = 'AgX'
try: sc.eevee.taa_render_samples = 48; sc.eevee.use_shadows = True
except AttributeError: pass
world = bpy.data.worlds.new('W'); sc.world = world; world.use_nodes = True; world.node_tree.nodes['Background'].inputs[0].default_value = (0.004, 0.006, 0.012, 1); world.node_tree.nodes['Background'].inputs[1].default_value = 1.0

def mat_emit(name, rgb, strength=1.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    e = nt.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (*rgb, 1); e.inputs[1].default_value = strength
    o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0], o.inputs[0]); return m
def srgb(h): h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]; return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)
def mesh_obj(name, verts, faces, mat):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update(); ob = bpy.data.objects.new(name, me); sc.collection.objects.link(ob); me.materials.append(mat); return ob

# plate material: front / back by the Backfacing input (orientation from geometry)
pm = bpy.data.materials.new('Plate'); pm.use_nodes = True; nt = pm.node_tree; bsdf = nt.nodes['Principled BSDF']
mix = nt.nodes.new('ShaderNodeMixRGB'); geo = nt.nodes.new('ShaderNodeNewGeometry')
mix.inputs[1].default_value = (*srgb('#16a385'), 1); mix.inputs[2].default_value = (*srgb('#d97b25'), 1)
nt.links.new(geo.outputs['Backfacing'], mix.inputs[0]); nt.links.new(mix.outputs[0], bsdf.inputs['Base Color'])
bsdf.inputs['Roughness'].default_value = 0.32; bsdf.inputs['Coat Weight'].default_value = 1.0; bsdf.inputs['Coat Roughness'].default_value = 0.18
pm.use_backface_culling = False
plate = mesh_obj('Plate', [(0, 0, TOP)] * 4, [(0, 1, 2, 3)], pm)
wm = bpy.data.materials.new('Walls'); wm.use_nodes = True; b2 = wm.node_tree.nodes['Principled BSDF']; b2.inputs['Base Color'].default_value = (*srgb('#c9d3e2'), 1); b2.inputs['Metallic'].default_value = 0.85; b2.inputs['Roughness'].default_value = 0.28
walls = mesh_obj('Walls', [(0, 0, 0)] * 16, [(4 * i, 4 * i + 1, 4 * i + 2, 4 * i + 3) for i in range(4)], wm)
gm = bpy.data.materials.new('Ground'); gm.use_nodes = True; b3 = gm.node_tree.nodes['Principled BSDF']; b3.inputs['Base Color'].default_value = (*srgb('#05070c'), 1); b3.inputs['Roughness'].default_value = 0.6
mesh_obj('Ground', [(-20, -20, -0.005), (20, -20, -0.005), (20, 20, -0.005), (-20, 20, -0.005)], [(0, 1, 2, 3)], gm)

def ribbon_geo(segs, w, z):
    V, F = [], []
    for (ax, ay), (bx, by) in segs:
        dx, dy = bx - ax, by - ay; L = math.hypot(dx, dy) or 1; nx, ny = -dy / L * w / 2, dx / L * w / 2; k = len(V)
        V += [(ax + nx, ay + ny, z), (bx + nx, by + ny, z), (bx - nx, by - ny, z), (ax - nx, ay - ny, z)]; F.append((k, k + 1, k + 2, k + 3))
    return V, F
def set_mesh(ob, V, F):
    me = ob.data; me.clear_geometry(); me.from_pydata(V, [], F); me.update()
GRID = [((k, -6), (k, 6)) for k in range(-6, 7)] + [((-6, k), (6, k)) for k in range(-6, 7)]
ref = mesh_obj('RefGrid', *ribbon_geo(GRID, 0.010, 0.0), mat_emit('ref', srgb('#1b2436'), 1.0))
mgrid = mesh_obj('MapGrid', *ribbon_geo(GRID, 0.012, 0.012), mat_emit('mg', srgb('#3f74b8'), 0.25))
edge = mesh_obj('Edge', [], [], mat_emit('edge', srgb('#f2f6ff'), 1.2)); e1 = mesh_obj('E1', [], [], mat_emit('e1', srgb('#ff5e7e'), 1.6)); e2 = mesh_obj('E2', [], [], mat_emit('e2', srgb('#69a0ff'), 1.6))
marker = mesh_obj('Marker', [], [], mat_emit('mk', srgb('#f5f8ff'), 1.4))
def arrow_geo(c, w, z, hl=0.16):
    L = math.hypot(*c)
    if L < 1e-4: return [], []
    ux, uy = c[0] / L, c[1] / L; h = min(hl, L * 0.45); V, F = ribbon_geo([((0, 0), (c[0] - ux * h * 0.8, c[1] - uy * h * 0.8))], w, z)
    bx, by, nx, ny = c[0] - ux * h, c[1] - uy * h, -uy * h * 0.55, ux * h * 0.55; k = len(V)
    V += [(c[0], c[1], z), (bx + nx, by + ny, z), (bx - nx, by - ny, z)]; F.append((k, k + 1, k + 2)); return V, F

# lights and camera (elevation 50 deg, fov 30, as three.js; fixed framing of the whole flip)
def light(name, kind, energy, loc, color=(1, 1, 1), size=None):
    ld = bpy.data.lights.new(name, kind); ld.energy = energy; ld.color = color
    if size: ld.size = size
    ob = bpy.data.objects.new(name, ld); ob.location = loc; sc.collection.objects.link(ob); return ob
key = light('Key', 'AREA', 900, (-3, -4, 9), (1, 0.945, 0.86), 3.0); key.rotation_euler = (Vector((0.5, 0.6, 0)) - key.location).to_track_quat('-Z', 'Y').to_euler()
rim = light('Rim', 'AREA', 400, (6, 8, 3), (0.44, 0.66, 1), 2.0); rim.rotation_euler = (Vector((0, 1, 0)) - rim.location).to_track_quat('-Z', 'Y').to_euler()
cd = bpy.data.cameras.new('Cam'); cd.lens_unit = 'FOV'; cd.angle_y = math.radians(30); cd.sensor_fit = 'VERTICAL'; cd.shift_x = -0.155
cam = bpy.data.objects.new('Cam', cd); sc.collection.objects.link(cam); sc.camera = cam
C = Vector((0.1, 1.05, 0)); D = 1.25 * 1.62 / math.tan(math.radians(15)); el = math.radians(50)
cam.location = C + Vector((0, -D * math.cos(el), D * math.sin(el))); cam.rotation_euler = (C - cam.location).to_track_quat('-Z', 'Y').to_euler()

# text in camera space (HUD), Blender's own font engine: no LaTeX
def hud(name, size, xy, rgb, strength=1.0):
    cu = bpy.data.curves.new(name, 'FONT'); cu.size = size; cu.align_x = 'LEFT'; ob = bpy.data.objects.new(name, cu); sc.collection.objects.link(ob)
    ob.parent = cam; ob.location = (xy[0], xy[1], -2.0); cu.materials.append(mat_emit(name + 'm', rgb, strength)); return ob
TXT_M = hud('Mat', 0.036, (0.08, 0.24), srgb('#eef2f9')); TXT_T = hud('T', 0.03, (0.08, 0.15), srgb('#a3aec4')); TXT_D = hud('Det', 0.07, (0.08, 0.02), srgb('#3fe0bb'), 1.4)
fmt = lambda x: f"{(0.0 if abs(x) < 0.005 else x):.2f}".replace('-', '−').replace('.', ',')

LOG = {}
def update(scene, *_):
    f = scene.frame_current; k = min(max(f - 1, 0), len(TL) - 1); t = TL[k]['t']; M = A(t); d = det(M)
    V = [mul(M, v) for v in SQUARE]
    for i, (x, y) in enumerate(V): plate.data.vertices[i].co = (x, y, TOP)
    plate.data.update()
    Vw = []
    for i in range(4): (x, y), (u, v) = V[i], V[(i + 1) % 4]; Vw += [(x, y, 0.004), (u, v, 0.004), (u, v, TOP), (x, y, TOP)]
    for i, c in enumerate(Vw): walls.data.vertices[i].co = c
    walls.data.update()
    set_mesh(edge, *ribbon_geo([(V[i], V[(i + 1) % 4]) for i in range(4)], 0.018, TOP + 0.004))
    set_mesh(mgrid, *ribbon_geo([(mul(M, a), mul(M, b)) for a, b in GRID], 0.012, 0.012))
    set_mesh(e1, *arrow_geo(mul(M, (1, 0)), 0.034, TOP + 0.01)); set_mesh(e2, *arrow_geo(mul(M, (0, 1)), 0.034, TOP + 0.012))
    arc = [mul(M, p) for p in ARC]; mv, mf = ribbon_geo(list(zip(arc[:-1], arc[1:])), 0.022, TOP + 0.008)
    (x, y), (px, py) = arc[-1], arc[-4]; dx, dy = x - px, y - py; L = math.hypot(dx, dy)
    if L > 1e-4: dx, dy = dx / L, dy / L; hh = 0.11; kk = len(mv); mv += [(x + dx * hh * 0.6, y + dy * hh * 0.6, TOP + 0.009), (x - dy * hh * 0.5, y + dx * hh * 0.5, TOP + 0.009), (x + dy * hh * 0.5, y - dx * hh * 0.5, TOP + 0.009)]; mf.append((kk, kk + 1, kk + 2))
    set_mesh(marker, mv, mf)
    TXT_M.data.body = f"A(t) = [{fmt(M[0][0])}  {fmt(M[0][1])} ; {fmt(M[1][0])}  {fmt(M[1][1])}]"; TXT_T.data.body = f"t = {fmt(t)}"
    TXT_D.data.body = f"det = {fmt(d)}"; TXT_D.data.materials[0].node_tree.nodes['Emission'].inputs[0].default_value = (*srgb('#3fe0bb' if d > 0.005 else '#ffad45' if d < -0.005 else '#ffffff'), 1)
    bpy.context.view_layer.update()
    spx = []
    for i in range(4):
        co = world_to_camera_view(scene, cam, plate.matrix_world @ plate.data.vertices[i].co); spx.append([round(co.x * W, 2), round((1 - co.y) * H, 2)])
    a = sum(spx[i][0] * spx[(i + 1) % 4][1] - spx[(i + 1) % 4][0] * spx[i][1] for i in range(4))
    rec = {'i': k, 't': t, 'vertices': [[plate.data.vertices[i].co.x, plate.data.vertices[i].co.y] for i in range(4)], 'det_label': round(0.0 if abs(d) < 0.005 else d, 2),
           'screen_px': spx, 'screen_winding': 0 if abs(a) < 1e-6 else (1 if a < 0 else -1), 'cam_elevation_deg': 50.0}
    LOG[k] = rec
bpy.app.handlers.frame_change_pre.append(update)
T0 = time.time(); bpy.ops.render.render(animation=True); dt = time.time() - T0
json.dump({'renderer': 'blender', 'version': bpy.app.version_string, 'engine': sc.render.engine, 'fps': FPS, 'width': W, 'height': H, 'front_face': '#16a385', 'back_face': '#d97b25',
           'orientation_display': 'single face, colour from the Backfacing shader input (geometry-driven)', 'render_seconds': round(dt, 1), 'frames': [LOG[k] for k in sorted(LOG)]}, open(os.path.join(OUT, 'log.json'), 'w'))
print(f'Q08 blender: {len(LOG)} frames in {dt:.1f} s')
