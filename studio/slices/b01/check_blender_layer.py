"""B01 compositing check: the Blender 3D layer must match the three.js log it was driven by.

  python3 -I check_blender_layer.py <overlay log.json> <blender dir> <out.json>

Checks per frame: same map and parameter, plate vertices = A·v (float32 tolerance), Blender's projection of the plate
within 1 px of the three.js projection (so 2D labels and the ghost square sit on the 3D geometry), screen winding equal
to sign(det), and in the rendered pixels the back face (orange) at the plate centroid whenever det <= -0.2 and the
front face (teal) whenever det >= 0.2 (on frames not faded or dimmed).
"""
import glob, json, os, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'q08'))
from oracle_q08 import classify, patch_rgb

SQ = np.array([[0, 0], [1, 0], [1, 1], [0, 1]], float)
def M(f):
    if f['map'] == 'A': t = f['t']; return np.array([[1 - 2 * t, 0], [0, 1 + t]])
    if f['map'] == 'R': c, s = np.cos(f['theta']), np.sin(f['theta']); return np.array([[c, -s], [s, c]])
    t = f['t']; return np.array([[1, 2 * t], [2 * t, 1]])

def main(log_path, bdir, out):
    L = json.load(open(log_path)); T = L['frames']
    B = {}
    # oldest first: a frame re-rendered later (new voice timing, EN cut built on the IT frames) overrides the earlier entry
    for p in sorted(glob.glob(os.path.join(bdir, '*blender_log_*.json')), key=os.path.getmtime):
        for f in json.load(open(p))['frames']: B[f['i']] = f
    imgs = sorted(glob.glob(os.path.join(bdir, 'frames', '*.jpg')))
    c = {}; missing = [k for k in range(len(T)) if k not in B]
    c['all_frames_rendered'] = (not missing and len(imgs) == len(T), f'{len(B)} logged, {len(imgs)} images, {len(T)} expected; missing {missing[:5]}')
    same = all(B[k]['map'] == T[k]['map'] and B[k]['t'] == T[k]['t'] and B[k]['theta'] == T[k]['theta'] for k in B)
    c['same_parameters'] = (same, 'map and parameter per frame equal to the three.js log')
    verr = max(float(np.abs(np.array(B[k]['vertices']) - SQ @ M(T[k]).T).max()) for k in B)
    c['vertices_equal_M_v'] = (verr < 1e-5, f'max |vertex - M v| = {verr:.2e} (float32)')
    perr = max(float(np.abs(np.array(B[k]['screen_px']) - np.array(T[k]['screen_px'])).max()) for k in B)
    c['projection_matches_2d_layer'] = (perr <= 1.0, f'max |Blender px - three.js px| = {perr:.3f} px')
    bad_w = [k for k in B if abs(np.linalg.det(M(T[k]))) > 1e-3 and B[k]['screen_winding'] != int(np.sign(np.linalg.det(M(T[k]))))]
    c['winding_equals_sign_det'] = (not bad_w, f'bad frames {bad_w[:6]}')
    # 5 interior points (bilinear in the projected square, inset from the edges): the centroid alone can be covered by
    # the arrowheads or the orientation marker when the plate is thin. Fail on any point showing the opposite face;
    # frames where no point shows the plate at all must stay below 0.5 % of the frames tested.
    UV = [(0.5, 0.5), (0.3, 0.3), (0.7, 0.7), (0.3, 0.7), (0.7, 0.3)]; seen = {}; bad_px = []; unseen = []; tested = 0
    for k, ip in enumerate(imgs):
        f = T[k]; d = float(np.linalg.det(M(f)))
        if abs(d) < 0.2 or f['fade'] < 0.999 or f['beat'] == 'close': continue
        V = np.array(B[k]['screen_px']); want = 'front' if d > 0 else 'back'; opp = 'back' if d > 0 else 'front'; tested += 1
        img = Image.open(ip).convert('RGB'); got = []
        for u, v in UV:
            x, y = (1 - u) * (1 - v) * V[0] + u * (1 - v) * V[1] + u * v * V[2] + (1 - u) * v * V[3]; g = classify(patch_rgb(img, x, y, r=2)); got.append(g); seen[g] = seen.get(g, 0) + 1
        if opp in got: bad_px.append((k, want, got))
        elif want not in got: unseen.append(k)
    c['pixels_show_correct_face'] = (not bad_px and len(unseen) <= 0.005 * max(tested, 1),
        f'{tested} frames x 5 points, classes {seen}; opposite face in {len(bad_px)} frames {bad_px[:3]}; plate not visible at any point in {len(unseen)} frames {unseen[:6]}')
    rep = {'checks': {k: {'pass': bool(v[0]), 'detail': v[1]} for k, v in c.items()}, 'pass': all(v[0] for v in c.values())}
    json.dump(rep, open(out, 'w'), indent=1)
    for k, v in rep['checks'].items(): print(('PASS ' if v['pass'] else 'FAIL ') + k + ': ' + v['detail'])
    return rep['pass']

if __name__ == '__main__': sys.exit(0 if main(*sys.argv[1:4]) else 1)
