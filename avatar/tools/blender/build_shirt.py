# Blender 5.2 (headless): upper body + white dress shirt for the Gabriele companion, exported as GLB for the runtime.
#   mannequin  = union of anatomical ellipsoids (voxel remesh) + Laplacian smoothing (acts as fillets)
#   shirt body = the same volumes inflated (ease) + a straight drape below the chest, kept outside mannequin and ICT neck,
#                cut along a saddle neckline (back -10.4, sides -10.7, front band ends -13.6) and a V down to the 2nd button
#   collar     = stand (band) hugging the neck + fold-over leaf whose outer edge rests on the shirt, points on the chest
# Measured on the approved reference through the fit camera, symmetrised about the neck axis (cm, runtime frame):
#   shoulder top line |x| 7.75 -> y -10.1, 10.85 -> -11.5, 13.95 -> -12.75, 17.3 -> -14.5 (about 23 deg);
#   collar top seen at |x| 4.95, y -6.6; leaf meets band at |x| 4.2, y -11.4; band ends |x| 3.2, y -12.4 (button);
#   collar points |x| 7.9, y -15.3; second button y -15.7.  Back and sides are inferred (not visible in the reference).
# Runtime frame: cm, y up, z forward, x = subject left.  Blender frame: X = x, Y = -z, Z = y.
# usage: bl.sh --python build_shirt.py -- <rest_scene.glb> <out.glb> <qa_dir>
import bpy, bmesh, sys, os, math, json
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
argv = sys.argv[sys.argv.index('--') + 1:]
SCENE, OUT_GLB, QA = argv[0], argv[1], argv[2]
os.makedirs(QA, exist_ok=True)
B = lambda x, y, z: Vector((x, -z, y))
R = lambda v: (v.x, v.z, -v.y)  # Blender -> runtime
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, (x - a) / (b - a))))
X0, Z0 = 0.3, -0.6  # neck axis (runtime)

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SCENE)
for o in list(bpy.data.objects):
    if o.name.endswith('_old'): bpy.data.objects.remove(o)
head = bpy.data.objects['Head']
dg = bpy.context.evaluated_depsgraph_get()

def apply_all(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)

def volumes(name, ease=0.0, drape=False):
    parts = []
    def ell(c, ax, rz=0.0):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=56, ring_count=28, radius=1.0)
        o = bpy.context.active_object
        o.scale = (ax[0] + ease, ax[2] + ease, ax[1] + ease)
        o.rotation_euler = (0, math.radians(-rz), 0)  # rotation about runtime z == about Blender -Y
        o.location = B(*c); parts.append(o)
    def cyl(c, rx, rz, h):
        bpy.ops.mesh.primitive_cylinder_add(vertices=56, radius=1.0, depth=h)
        o = bpy.context.active_object; o.scale = (rx + ease, rz + ease, 1); o.location = B(*c); parts.append(o)
    cyl((X0, -11.5, Z0), 4.75, 4.55, 8.0)                               # neck column (inside the ICT neck)
    for s in (-1, 1):
        ell((s * 10.3, -15.0, -1.4), (6.8, 3.0, 4.4), -s * 23.9)       # trapezius slope
        ell((s * 15.8, -19.4, -1.1), (3.5, 4.4, 4.2))                   # deltoid (slim build)
        ell((s * 17.6, -29.5, -1.3), (3.7 + (0.6 if drape else 0), 10.6, 4.1 + (0.6 if drape else 0)), s * 6)  # upper arm (sleeve looser)
    ell((0, -16.4, -0.6), (11.0, 4.0, 6.0))                             # clavicles / upper chest (front meets the scan's sternal notch)
    ell((0, -22.0, 4.0), (11.5, 5.5, 4.4))                              # sternum fill / taut shirt front
    ell((0, -25.0, 0.1), (12.6, 11.5, 9.3))                             # rib cage
    ell((0, -20.0, -3.6), (11.8, 8.0, 6.0))                             # scapulae
    if drape:
        bpy.ops.mesh.primitive_cylinder_add(vertices=56, radius=1.0, depth=26)
        o = bpy.context.active_object; o.scale = (13.1 + ease, 9.8 + ease, 1); o.location = B(0, -39.0, 0.2); parts.append(o)  # shirt falls straight from the chest
    else:
        ell((0, -38.5, 0.0), (12.6, 10.5, 9.2))                         # abdomen
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts: o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join()
    o = bpy.context.active_object; o.name = name
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    m = o.modifiers.new('rm', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = 0.42
    m2 = o.modifiers.new('sm', 'LAPLACIANSMOOTH'); m2.lambda_factor = 1.8; m2.iterations = 16 if drape else 12; m2.use_volume_preserve = True
    apply_all(o)
    return o

torso = volumes('Torso')
shirt = volumes('ShirtBody', ease=0.7, drape=True)
# keep the shirt outside the mannequin and the ICT neck/shoulder scan
# open boundary of the ICT scan (pushing along the normals of its last faces makes spikes)
_bm = bmesh.new(); _bm.from_mesh(head.data); _bm.transform(head.matrix_world)
_bd = [v.co.copy() for v in _bm.verts if v.is_boundary and v.co.z < -6]; _bm.free()
kd_edge = KDTree(len(_bd))
for i, c in enumerate(_bd): kd_edge.insert(c, i)
kd_edge.balance()
def near_scan_edge(q, r=1.2): return kd_edge.find(q)[2] < r

m = shirt.modifiers.new('sw', 'SHRINKWRAP'); m.target = torso; m.wrap_method = 'NEAREST_SURFACEPOINT'; m.wrap_mode = 'OUTSIDE'; m.offset = 0.35
apply_all(shirt)
# the ICT scan is an open surface: push shirt vertices out of it only where they are close to it (no open-edge pulls)
bvh_h = BVHTree.FromObject(head, bpy.context.evaluated_depsgraph_get()); pushed = 0
for v in shirt.data.vertices:
    if v.co.z < -19.5: continue
    q, n, _, dist = bvh_h.find_nearest(v.co)
    if q is None or dist > 1.2 or near_scan_edge(q): continue
    dd = (v.co - q).dot(n)
    if dd < 0.4: v.co = v.co + n * (0.4 - dd); pushed += 1
print('PUSHED', pushed)
m = shirt.modifiers.new('sm2', 'LAPLACIANSMOOTH'); m.lambda_factor = 0.6; m.iterations = 3; m.use_volume_preserve = True; apply_all(shirt)

bvh_head = BVHTree.FromObject(head, bpy.context.evaluated_depsgraph_get())
def head_hit(th, y):
    d = Vector((math.sin(th), 0, math.cos(th))); o = Vector((X0, y, Z0)) + d * 30
    return bvh_head.ray_cast(B(*o), B(*(-d)) - B(0, 0, 0))[0]
def head_radius(th, y, default=None):  # outermost ICT surface along a horizontal ray from the neck axis
    h = head_hit(th, y)
    if h is None: return default
    p = R(h); return math.hypot(p[0] - X0, p[2] - Z0)
# ---------------- neckline + V (runtime): saddle neckline, V closes at the second button
TH_E = 0.62  # band front ends (rad from the front, about |x| 3.2)
def theta(x, z): return math.atan2(x - X0, z - Z0)
def y_neck(th):
    a = abs(th); return -13.6 + (-10.7 + 13.6) * sm(TH_E, 1.7, a) + (-10.4 + 10.7) * sm(2.0, 2.8, a)
V_TAB = [(-13.6, 3.2), (-14.6, 2.3), (-15.6, 1.1), (-16.6, 0.0)]  # (y, half width of the opening)
def v_half(y):
    if y >= V_TAB[0][0]: return V_TAB[0][1]
    for (y0, w0), (y1, w1) in zip(V_TAB, V_TAB[1:]):
        if y >= y1: return w0 + (w1 - w0) * (y - y0) / (y1 - y0)
    return 0.0
def removed(x, y, z):
    if y < -45.5: return True
    th = theta(x, z)
    if y > y_neck(th): return True
    return z > Z0 and y > -16.6 and abs(x - X0) < v_half(y)
# neck radius profile r(theta, y) from the scan, continued below its open edge with a gentle outward slope and
# smoothed, so pulling the shirt in near the neckline has no step where the scan ends
NT, Y0, DYP, NYP = 240, -8.5, 0.25, 48
PR = [[None] * NYP for _ in range(NT)]
for i in range(NT):
    th = -math.pi + 2 * math.pi * i / NT; last = None; lasty = None
    for j in range(NYP):
        y = Y0 - j * DYP; r = head_radius(th, y)
        if r is not None and (last is None or abs(r - last) < 1.2): last, lasty = r, y; PR[i][j] = r
        else: PR[i][j] = (last if last is not None else 5.0) + 0.35 * ((lasty if lasty is not None else y) - y)
for _ in range(3):
    PR = [[(PR[(i - 1) % NT][j] + 2 * PR[i][j] + PR[(i + 1) % NT][j]) / 4 for j in range(NYP)] for i in range(NT)]
    PR = [[(PR[i][max(0, j - 1)] + 2 * PR[i][j] + PR[i][min(NYP - 1, j + 1)]) / 4 for j in range(NYP)] for i in range(NT)]
def neck_profile(th, y):
    fi = (th + math.pi) / (2 * math.pi) * NT; fj = min(NYP - 1.001, max(0, (Y0 - y) / DYP))
    i0 = int(math.floor(fi)) % NT; i1 = (i0 + 1) % NT; ti = fi - math.floor(fi); j0 = int(fj); tj = fj - j0
    a = PR[i0][j0] * (1 - tj) + PR[i0][j0 + 1] * tj; b = PR[i1][j0] * (1 - tj) + PR[i1][j0 + 1] * tj
    return a * (1 - ti) + b * ti

# a shirt rises to its collar: near the neckline (and along the V) the body is pulled in onto the scan + ease,
# so the band is sewn to it instead of floating 2-3 cm inside a scooped opening
bm = bmesh.new(); bm.from_mesh(shirt.data); pulled = 0
for v in bm.verts:
    x, y, z = R(v.co); th = theta(x, z); a = abs(th); yn = y_neck(th)
    wb = 1 - sm(0.0, 3.5, yn - y)                         # band region
    wv = (1 - sm(-15.0, -17.5, y)) * (1 - sm(TH_E - 0.1, TH_E + 0.6, a)) if z > Z0 else 0.0  # top of the V / placket region
    w = max(wb, wv)
    if w <= 0: continue
    rh = neck_profile(th, y)
    r = math.hypot(x - X0, z - Z0); rt = rh + 0.38
    if r <= rt: continue
    k = (r - (r - rt) * w) / r; v.co.x = X0 + (x - X0) * k; v.co.y = -(Z0 + (z - Z0) * k); pulled += 1
bm.to_mesh(shirt.data); bm.free(); print('PULLED', pulled)
for v in shirt.data.vertices:  # re-clear the scan after pulling
    if v.co.z < -19.5: continue
    q, n, _, dist = bvh_head.find_nearest(v.co)
    if q is None or dist > 1.2 or near_scan_edge(q): continue
    dd = (v.co - q).dot(n)
    if dd < 0.4: v.co = v.co + n * (0.4 - dd)

# soft cloth folds (v2, 26/12): the reference shows a smooth poplin with a few broad tension folds, not a rigid shell.
#   - two diagonal pulls per side from the collar points toward the armpit, 1.5-2.5 cm wide
#   - gentle vertical drape folds below the chest; nothing within 2 cm of the neckline (the collar is sewn there)
# Amplitudes 1.5-3.5 mm along the vertex normal; front and sides only (the back is not in the reference).
def fold_lines():
    L = []
    for s_ in (-1, 1):
        L += [((s_ * 8.3, -16.0), (s_ * 15.5, -24.5), 1.0, 0.30), ((s_ * 6.0, -18.5), (s_ * 13.0, -29.0), 1.2, 0.22),
              ((s_ * 11.5, -14.0), (s_ * 17.0, -18.0), 0.8, 0.18)]
    for x_ in (-9.0, -4.5, 4.0, 9.5):
        L.append(((x_, -27.0), (x_ * 1.05 + 0.6, -44.0), 1.4, 0.16))
    return L
FL = fold_lines()
def fold_offset(x, y, z):
    if z < Z0 - 2.0: return 0.0
    d = 0.0
    for (ax, ay), (bx, by), w, amp in FL:
        vx, vy = bx - ax, by - ay; ll = vx * vx + vy * vy; t = max(0.0, min(1.0, ((x - ax) * vx + (y - ay) * vy) / ll))
        px, py = ax + t * vx, ay + t * vy; dist = math.hypot(x - px, y - py)
        taper = math.sin(math.pi * t) ** 0.6
        d += 1.7 * amp * taper * math.exp(-(dist / w) ** 2) * (1 if (int(t * 3) % 2 == 0) else 0.85)
    th = theta(x, z)
    return d * sm(1.0, 3.0, y_neck(th) - y)  # zero within 1 cm of the neckline, full from 3 cm
shirt.data.update()
folded = 0
for v in shirt.data.vertices:
    x, y, z = R(v.co); o = fold_offset(x, y, z)
    if o > 1e-3: v.co = v.co + v.normal * o; folded += 1
print('FOLDED', folded)

bm = bmesh.new(); bm.from_mesh(shirt.data)
bmesh.ops.delete(bm, geom=[v for v in bm.verts if removed(*R(v.co))], context='VERTS')
# snap the jagged voxel boundary onto the neckline / V curves
bm.verts.ensure_lookup_table()
for v in bm.verts:
    if not v.is_boundary: continue
    x, y, z = R(v.co)
    if y < -44: v.co.z = -45.5; continue
    th = theta(x, z); yn = y_neck(th)
    dn = abs(y - yn); dv = abs(abs(x - X0) - v_half(y)) if (z > Z0 and y > -16.8) else 9
    if min(dn, dv) > 1.6: continue
    if dn <= dv: v.co.z = yn
    else: v.co.x = X0 + math.copysign(v_half(y), x - X0)
# relax the boundary as a curve (voxel steps left a saw-tooth edge at the V), keeping it on the neckline / V
bnd = [v for v in bm.verts if v.is_boundary and R(v.co)[1] > -44]
for _ in range(12):
    new = {}
    for v in bnd:
        nb = [e.other_vert(v) for e in v.link_edges if e.is_boundary]
        if len(nb) == 2: new[v] = v.co * 0.5 + (nb[0].co + nb[1].co) * 0.25
    for v, c in new.items(): v.co = c
for v in bnd:
    x, y, z = R(v.co); th = theta(x, z); yn = y_neck(th)
    dn = abs(y - yn); dv = abs(abs(x - X0) - v_half(y)) if (z > Z0 and y > -16.8) else 9
    if min(dn, dv) > 1.6: continue
    if dn <= dv: v.co.z = yn
    else: v.co.x = X0 + math.copysign(v_half(y), x - X0)
# iron the band of fabric just below the neckline and along the V: the pull onto the neck left small crumples there
iron = [v for v in bm.verts if not v.is_boundary and (lambda x, y, z: y_neck(theta(x, z)) - y < 3.2 and y > -19.5)(*R(v.co))]
for _ in range(10):
    new = {v: sum((e.other_vert(v).co for e in v.link_edges), Vector()) / len(v.link_edges) for v in iron if v.link_edges}
    for v, c in new.items(): v.co = v.co * 0.4 + c * 0.6
bm.to_mesh(shirt.data); bm.free()
m = shirt.modifiers.new('so', 'SOLIDIFY'); m.thickness = 0.16; m.offset = -1; m.use_rim = True; apply_all(shirt)

bpy.data.objects.remove(torso)

# ---------------- collar
bvh_shirt = BVHTree.FromObject(shirt, bpy.context.evaluated_depsgraph_get())
def shirt_hit(o, d):
    hit = bvh_shirt.ray_cast(B(*o), B(*d) - B(0, 0, 0))
    return (Vector(R(hit[0])), Vector(R(hit[1]))) if hit[0] is not None else (None, None)
def walk_down(th, dist):
    """surface point reached by walking `dist` cm on the shirt from the neckline, away from the neck, in the plane of th"""
    d = Vector((math.sin(th), 0, math.cos(th))); up = Vector((0, 1, 0)); pn = up.cross(d)
    p, n = shirt_hit(Vector((X0, y_neck(th) - 0.3, Z0)) + d * 40, -d)
    if p is None: return None, None
    for _ in range(int(dist / 0.1)):
        t = pn.cross(n); t = t if t.dot(d) - t.y > 0 else -t
        q = p + t.normalized() * 0.1; nb = bvh_shirt.find_nearest(B(*q))
        if nb[0] is None: break
        p, n = Vector(R(nb[0])), Vector(R(nb[1]))
    return p, n

def ring(th, y, r): return Vector((X0 + r * math.sin(th), y, Z0 + r * math.cos(th)))

def band_rows(th):
    a = abs(th); yb = y_neck(th) - 0.5            # 5 mm below the neckline (overlap, hidden by the leaf)
    hb = 2.7 + 0.9 * sm(TH_E, 2.4, a)              # 2.7 cm at the front ends, 3.6 cm at the back
    rows = []
    for k in range(5):
        h = (hb + 0.5) * k / 4; y = yb + h
        r = max(head_radius(th, y + 0.1, 5.0), head_radius(th, min(y + 0.6, yb + hb + 0.5), 5.0)) + 0.12 + 0.20 * sm(yb + 0.2, yb + 0.7, y)  # sewn part tucks inside the shirt
        rows.append(ring(th, y, r))
    return rows

NU = 72
band_cols = []
for i in range(NU + 1):
    u = i / NU; phi = TH_E + u * (2 * math.pi - 2 * TH_E); th = math.atan2(math.sin(phi), math.cos(phi))
    band_cols.append(band_rows(th))
# leaf: fold above the band top, outer edge resting on the shirt; front ends sweep to the points
TH_F = 0.86; TIP = (8.6, -15.6)  # measured 7.9/-15.3; subdivision still rounds the point slightly inward
leaf_cols = []
for i in range(NU + 1):
    u = i / NU; phi = TH_F + u * (2 * math.pi - 2 * TH_F); th = math.atan2(math.sin(phi), math.cos(phi)); a = abs(th); side = 1 if th > 0 else -1
    br = band_rows(th); top = br[-1]; rT = math.hypot(top.x - X0, top.z - Z0)
    F = ring(th, top.y + 0.15, rT + 0.2)
    end = sm(0.0, 0.22, min(u, 1 - u))            # 0 at the front ends, 1 around the back
    # outer edge on the shirt: back/sides ~1.2-1.6 cm below the neckline, front ends at the collar points
    d = Vector((math.sin(th), 0, math.cos(th)))
    Oside, n1 = walk_down(th, 2.0 + 0.2 * sm(1.0, 2.0, a))
    tx = X0 + side * TIP[0]; Otip, n2 = shirt_hit(Vector((tx, TIP[1], 40)), Vector((0, 0, -1)))
    if Oside is None: Oside, n1 = ring(th, yo, rT + 2), d
    if Otip is None: Otip, n2 = Vector((tx, TIP[1], 8)), Vector((0, 0, 1))
    O = Oside.lerp(Otip, 1 - end); n = n1.lerp(n2, 1 - end).normalized(); O = O + n * (0.22 + 0.25 * (1 - end))
    rows = []
    NV = 10
    for k in range(NV + 1):
        v = k / NV; P = F.lerp(O, v)
        # roll: the leaf bulges away from the band near the fold, then lies on the shirt
        out = Vector((P.x - X0, 0, P.z - Z0)).normalized()
        P = P + out * (0.55 * math.sin(math.pi * min(1, v * 1.15)) * (0.7 + 0.3 * end)) + Vector((0, 0.25 * math.sin(math.pi * v), 0))
        rows.append(P)
    # keep every leaf row clear of the shirt and band
    for k in range(1, NV + 1):
        P = rows[k]; nb = bvh_shirt.find_nearest(B(*P))
        if nb[0] is not None:
            q = Vector(R(nb[0])); nn = Vector(R(nb[1])); dd = (P - q).dot(nn)
            if dd < 0.2: rows[k] = P + nn * (0.2 - dd)
    leaf_cols.append(rows)

def grid_mesh(name, cols):
    me = bpy.data.meshes.new(name); bm = bmesh.new(); vv = [[bm.verts.new(B(*p)) for p in col] for col in cols]
    for i in range(len(cols) - 1):
        for k in range(len(cols[0]) - 1):
            bm.faces.new((vv[i][k], vv[i + 1][k], vv[i + 1][k + 1], vv[i][k + 1]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o
band = grid_mesh('CollarBand', band_cols)
leaf = grid_mesh('CollarLeaf', leaf_cols)
for o, th in ((band, 0.14), (leaf, 0.13)):
    m = o.modifiers.new('so', 'SOLIDIFY'); m.thickness = th; m.offset = 0; m.use_rim = True
    m = o.modifiers.new('ss', 'SUBSURF'); m.levels = 2; m.render_levels = 2; m.boundary_smooth = 'PRESERVE_CORNERS'  # crisp collar points
    apply_all(o); bpy.ops.object.shade_smooth()
bpy.ops.object.select_all(action='DESELECT'); band.select_set(True); leaf.select_set(True); bpy.context.view_layer.objects.active = leaf
bpy.ops.object.join(); collar = bpy.context.active_object; collar.name = 'ShirtCollar'
for o in (shirt,):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.shade_smooth()

# ---------------- UVs (fabric weave) and buttons
for o in (shirt, collar):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.002); bpy.ops.object.mode_set(mode='OBJECT')
buttons = []
bt = band_rows(-TH_E - 0.12)[2]; buttons.append(dict(p=list(bt), n=[math.sin(-TH_E), 0, math.cos(-TH_E)], kind='band'))
for y in (-17.2, -24.0, -30.8, -37.6):
    p, n = shirt_hit(Vector((X0 - 0.35, y, 40)), Vector((0, 0, -1)))
    if p is not None: buttons.append(dict(p=list(p + n * 0.1), n=list(n), kind='placket'))

# ---------------- report + QA renders
def rows_of(o):
    return [R(o.matrix_world @ v.co) for v in o.data.vertices]
rep = dict(shirt=len(shirt.data.vertices), collar=len(collar.data.vertices), buttons=buttons)
S = rows_of(shirt)
for xb in (7.75, 10.85, 13.95, 17.3):
    c = [p for p in S if abs(abs(p[0] - X0) - xb) < 0.3 and abs(p[2] - Z0) < 7]
    if c: rep['top_%g' % xb] = round(max(p[1] for p in c), 2)
print('REPORT', json.dumps(rep))
json.dump(rep, open(os.path.join(QA, 'shirt_report.json'), 'w'), indent=1)

sc = bpy.context.scene; sc.render.engine = 'BLENDER_WORKBENCH'; sc.display.shading.light = 'STUDIO'; sc.display.shading.color_type = 'OBJECT'
sc.display.shading.show_cavity = True
sc.render.resolution_x, sc.render.resolution_y = 800, 800
sc.world = bpy.data.worlds.new('w'); sc.world.color = (0.03, 0.035, 0.06)
for o in sc.objects:
    if o.type != 'MESH': continue
    o.color = (0.93, 0.93, 0.92, 1) if o.name == 'ShirtBody' else (0.55, 0.75, 0.95, 1) if o.name == 'ShirtCollar' else (0.72, 0.5, 0.38, 1) if o.name == 'Head' else (0.10, 0.07, 0.05, 1)
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = 'ORTHO'; cam.data.ortho_scale = 46
for name, az, el in (('front', 0, 0), ('q45', 45, 8), ('side', 90, 0), ('back', 180, 0), ('top', 20, 50)):
    a, e = math.radians(az), math.radians(el); p = B(80 * math.sin(a) * math.cos(e), -10 + 80 * math.sin(e), 80 * math.cos(a) * math.cos(e)); cam.location = p
    cam.rotation_euler = (B(0, -10, 0) - p).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = os.path.join(QA, f'shirt_{name}.png'); bpy.ops.render.render(write_still=True)

# ---------------- export
bpy.ops.object.select_all(action='DESELECT')
for o in (shirt, collar): o.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT_GLB, export_format='GLB', use_selection=True, export_apply=True, export_yup=True, export_materials='NONE')
json.dump(buttons, open(OUT_GLB.replace('.glb', '_buttons.json'), 'w'))
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(QA, 'shirt.blend'))
print('DONE')
