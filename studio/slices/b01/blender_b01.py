"""B01 3D layer in Blender 5.2 EEVEE, driven frame by frame by the three.js log (render.html?layer=overlay).

The log carries, per frame, the map (A / R / Q and its parameter), the mapped vertices and the three.js camera
(world matrix, vertical fov, view offset). Blender rebuilds the same geometry from the matrix, uses the same camera,
renders the lit plate, grids, basis and orientation marker, and logs its own projection of the plate so the
compositing can be checked against the 2D layer (labels, ghost square) to the pixel.

  Blender -b --factory-startup -P slices/b01/blender_b01.py -- <overlay log.json> <out dir> [first last]
"""
import bpy, json, math, os, sys, time
from mathutils import Matrix, Vector
from bpy_extras.object_utils import world_to_camera_view

args = sys.argv[sys.argv.index('--') + 1:]; LOG_PATH, OUT = args[0], args[1]
L = json.load(open(LOG_PATH)); F = L['frames']; W, H, FPS = L['width'], L['height'], L['fps']
FIRST, LAST = (int(args[2]), int(args[3])) if len(args) >= 4 else (1, len(F))
os.makedirs(os.path.join(OUT, 'frames'), exist_ok=True)
SQUARE = [(0, 0), (1, 0), (1, 1), (0, 1)]; TOP = 0.10; EDGE_W = 0.018
ARC = [(0.5 + 0.26 * math.cos(math.pi * (0.25 + 1.45 * i / 40)), 0.5 + 0.26 * math.sin(math.pi * (0.25 + 1.45 * i / 40))) for i in range(41)]
def Mof(f):
    if f['map'] == 'A': t = f['t']; return ((1 - 2 * t, 0.0), (0.0, 1 + t))
    if f['map'] == 'R': c, s = math.cos(f['theta']), math.sin(f['theta']); return ((c, -s), (s, c))
    t = f['t']; return ((1.0, 2 * t), (2 * t, 1.0))
mul = lambda M, v: (M[0][0] * v[0] + M[0][1] * v[1], M[1][0] * v[0] + M[1][1] * v[1])

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
for eng in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT'):
    try: sc.render.engine = eng; break
    except TypeError: pass
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = W, H, 100
sc.render.fps = FPS; sc.frame_end = 10 ** 6; sc.frame_start = FIRST; sc.frame_end = LAST  # end first: Blender clamps start to end
sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 95
sc.render.filepath = os.path.join(OUT, 'frames', 'f'); sc.view_settings.view_transform = 'AgX'
try: sc.eevee.taa_render_samples = 48; sc.eevee.use_shadows = True
except AttributeError: pass
world = bpy.data.worlds.new('W'); sc.world = world; world.use_nodes = True
bg = world.node_tree.nodes['Background']; bg.inputs[0].default_value = (0.0035, 0.005, 0.010, 1); bg.inputs[1].default_value = 1.0

def srgb(h): h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]; return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)
def mat_emit(name, hexcol, strength=1.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    e = nt.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (*srgb(hexcol), 1); e.inputs[1].default_value = strength
    o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0], o.inputs[0]); return m
def mesh_obj(name, verts, faces, mat):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update(); ob = bpy.data.objects.new(name, me); sc.collection.objects.link(ob); me.materials.append(mat); return ob
def set_mesh(ob, V, Fc): me = ob.data; me.clear_geometry(); me.from_pydata(V, [], Fc); me.update()
def ribbon(segs, w, z):
    V, Fc = [], []
    for (ax, ay), (bx, by) in segs:
        dx, dy = bx - ax, by - ay; Ln = math.hypot(dx, dy) or 1; nx, ny = -dy / Ln * w / 2, dx / Ln * w / 2; k = len(V)
        V += [(ax + nx, ay + ny, z), (bx + nx, by + ny, z), (bx - nx, by - ny, z), (ax - nx, ay - ny, z)]; Fc.append((k, k + 1, k + 2, k + 3))
    return V, Fc
def arrow(c, w, z, hl=0.16):
    Ln = math.hypot(*c)
    if Ln < 1e-4: return [], []
    ux, uy = c[0] / Ln, c[1] / Ln; h = min(hl, Ln * 0.45); V, Fc = ribbon([((0, 0), (c[0] - ux * h * 0.8, c[1] - uy * h * 0.8))], w, z)
    bx, by, nx, ny = c[0] - ux * h, c[1] - uy * h, -uy * h * 0.55, ux * h * 0.55; k = len(V)
    V += [(c[0], c[1], z), (bx + nx, by + ny, z), (bx - nx, by - ny, z)]; Fc.append((k, k + 1, k + 2)); return V, Fc

# plate: one face, colour from the Backfacing input (orientation from geometry, not from code)
pm = bpy.data.materials.new('Plate'); pm.use_nodes = True; nt = pm.node_tree; bsdf = nt.nodes['Principled BSDF']
mix = nt.nodes.new('ShaderNodeMixRGB'); geo = nt.nodes.new('ShaderNodeNewGeometry')
mix.inputs[1].default_value = (*srgb('#16a385'), 1); mix.inputs[2].default_value = (*srgb('#d97b25'), 1)
nt.links.new(geo.outputs['Backfacing'], mix.inputs[0]); nt.links.new(mix.outputs[0], bsdf.inputs['Base Color'])
bsdf.inputs['Roughness'].default_value = 0.30; bsdf.inputs['Coat Weight'].default_value = 1.0; bsdf.inputs['Coat Roughness'].default_value = 0.15
pm.use_backface_culling = False
plate = mesh_obj('Plate', [(0, 0, TOP)] * 4, [(0, 1, 2, 3)], pm)
wm = bpy.data.materials.new('Walls'); wm.use_nodes = True; b2 = wm.node_tree.nodes['Principled BSDF']
b2.inputs['Base Color'].default_value = (*srgb('#c9d3e2'), 1); b2.inputs['Metallic'].default_value = 0.9; b2.inputs['Roughness'].default_value = 0.25
walls = mesh_obj('Walls', [(0, 0, 0)] * 16, [(4 * i, 4 * i + 1, 4 * i + 2, 4 * i + 3) for i in range(4)], wm)
gm = bpy.data.materials.new('Ground'); gm.use_nodes = True; b3 = gm.node_tree.nodes['Principled BSDF']
b3.inputs['Base Color'].default_value = (*srgb('#06080d'), 1); b3.inputs['Roughness'].default_value = 0.55; b3.inputs['Metallic'].default_value = 0.2
mesh_obj('Ground', [(-30, -30, -0.005), (30, -30, -0.005), (30, 30, -0.005), (-30, 30, -0.005)], [(0, 1, 2, 3)], gm)
N = 6; GRID = [((k, -N), (k, N)) for k in range(-N, N + 1)] + [((-N, k), (N, k)) for k in range(-N, N + 1)]
mesh_obj('RefGrid', *ribbon(GRID, 0.010, 0.0), mat_emit('ref', '#1b2436', 0.9))
mesh_obj('Axes', *ribbon([((-N, 0), (N, 0)), ((0, -N), (0, N))], 0.018, 0.001), mat_emit('axes', '#2d3a55', 1.0))
mgrid = mesh_obj('MapGrid', [], [], mat_emit('mg', '#3f74b8', 0.35))
edge = mesh_obj('Edge', [], [], mat_emit('edge', '#f2f6ff', 1.3))
e1 = mesh_obj('E1', [], [], mat_emit('e1', '#ff5e7e', 1.8)); e2 = mesh_obj('E2', [], [], mat_emit('e2', '#69a0ff', 1.8))
marker = mesh_obj('Marker', [], [], mat_emit('mk', '#f5f8ff', 1.5))

# lights: as the three.js stage (warm key from front-left above, cool rim from behind-right), soft sun shadows
def sun(name, energy, direction_from, color, angle_deg):
    ld = bpy.data.lights.new(name, 'SUN'); ld.energy = energy; ld.color = color; ld.angle = math.radians(angle_deg)
    ob = bpy.data.objects.new(name, ld); sc.collection.objects.link(ob); ob.rotation_euler = (-Vector(direction_from)).to_track_quat('-Z', 'Y').to_euler(); return ob
sun('Key', 3.2, (-3, -4, 9), (1.0, 0.945, 0.86), 8)
sun('Rim', 1.4, (6, 8, 3), (0.44, 0.66, 1.0), 4)

# camera: the three.js camera of each frame (same conventions: looks down -Z, +Y up, z-up world)
cd = bpy.data.cameras.new('Cam'); cd.lens_unit = 'FOV'; cd.sensor_fit = 'VERTICAL'
cam = bpy.data.objects.new('Cam', cd); sc.collection.objects.link(cam); sc.camera = cam

OUTLOG = {}
def update(scene, *_):
    k = min(max(scene.frame_current - 1, 0), len(F) - 1); f = F[k]; M = Mof(f)
    e = f['cam']['matrixWorld']; cam.matrix_world = Matrix(((e[0], e[4], e[8], e[12]), (e[1], e[5], e[9], e[13]), (e[2], e[6], e[10], e[14]), (e[3], e[7], e[11], e[15])))
    cd.angle_y = math.radians(f['cam']['fov']); cd.shift_x = f['cam']['viewOffsetX'] * W / H;  # with a VERTICAL sensor fit Blender's shift is a fraction of the image height
    cd.clip_start, cd.clip_end = f['cam']['near'], f['cam']['far']
    V = [mul(M, v) for v in SQUARE]
    for i, (x, y) in enumerate(V): plate.data.vertices[i].co = (x, y, TOP)
    plate.data.update()
    Q = []
    for i in range(4): (x, y), (u, v) = V[i], V[(i + 1) % 4]; Q += [(x, y, 0.004), (u, v, 0.004), (u, v, TOP), (x, y, TOP)]
    for i, c in enumerate(Q): walls.data.vertices[i].co = c
    walls.data.update()
    set_mesh(edge, *ribbon([(V[i], V[(i + 1) % 4]) for i in range(4)], EDGE_W, TOP + 0.004))
    set_mesh(mgrid, *ribbon([(mul(M, a), mul(M, b)) for a, b in GRID], 0.012, 0.012))
    set_mesh(e1, *arrow(mul(M, (1, 0)), EDGE_W * 1.9, TOP + 0.01)); set_mesh(e2, *arrow(mul(M, (0, 1)), EDGE_W * 1.9, TOP + 0.012))
    arc = [mul(M, p) for p in ARC]; mv, mf = ribbon(list(zip(arc[:-1], arc[1:])), EDGE_W * 1.2 * (1 + 1.6 * f.get('mark', 0)), TOP + 0.008)
    (x, y), (px, py) = arc[-1], arc[-4]; dx, dy = x - px, y - py; Ln = math.hypot(dx, dy)
    if Ln > 1e-4:
        dx, dy = dx / Ln, dy / Ln; hh = 0.11; kk = len(mv)
        mv += [(x + dx * hh * 0.6, y + dy * hh * 0.6, TOP + 0.009), (x - dy * hh * 0.5, y + dx * hh * 0.5, TOP + 0.009), (x + dy * hh * 0.5, y - dx * hh * 0.5, TOP + 0.009)]; mf.append((kk, kk + 1, kk + 2))
    set_mesh(marker, mv, mf)
    bpy.context.view_layer.update()
    spx = []
    for i in range(4):
        co = world_to_camera_view(scene, cam, plate.matrix_world @ plate.data.vertices[i].co); spx.append([round(co.x * W, 2), round((1 - co.y) * H, 2)])
    a = sum(spx[i][0] * spx[(i + 1) % 4][1] - spx[(i + 1) % 4][0] * spx[i][1] for i in range(4))
    OUTLOG[k] = {'i': k, 'map': f['map'], 't': f['t'], 'theta': f['theta'], 'vertices': [[plate.data.vertices[i].co.x, plate.data.vertices[i].co.y] for i in range(4)],
                 'screen_px': spx, 'screen_winding': 0 if abs(a) < 1e-6 else (1 if a < 0 else -1)}
bpy.app.handlers.frame_change_pre.append(update)
T0 = time.time()
if os.environ.get('B01_LOG_ONLY') == '1':  # recompute the per-frame log without rendering (e.g. after an interrupted chunk)
    for fr in range(FIRST, LAST + 1): sc.frame_set(fr)
else: bpy.ops.render.render(animation=True)
dt = time.time() - T0
json.dump({'renderer': 'blender', 'version': bpy.app.version_string, 'engine': sc.render.engine, 'samples': 48, 'fps': FPS, 'width': W, 'height': H,
           'range': [FIRST, LAST], 'render_seconds': round(dt, 1), 'frames': [OUTLOG[k] for k in sorted(OUTLOG)]},
          open(os.path.join(OUT, f'blender_log_{FIRST}_{LAST}.json'), 'w'))
print(f'B01 blender: frames {FIRST}-{LAST} in {dt:.1f} s')
