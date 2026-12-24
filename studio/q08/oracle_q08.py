"""Q08 common oracle: the same B01 flip shot rendered by three.js, Manim and Blender from one shared timeline.

Checks every renderer's per-frame log against numpy (A(t)·square, det, sign) and, independently of the logs, the
rendered pixels: at the centroid of the drawn square the colour must be the back face (orange) when det < 0, and the
plate must vanish (no plate colour) at the singular frames. Usage:
  python3 -I oracle_q08.py <timeline.json> <out.json> name=<log.json>:<frames_dir> [...]
"""
import colorsys, glob, json, os, sys
import numpy as np
from PIL import Image

SQUARE = np.array([[0, 0], [1, 0], [1, 1], [0, 1]], float)
A = lambda t: np.array([[1 - 2 * t, 0], [0, 1 + t]])

def patch_rgb(img, x, y, r=4):
    a = np.asarray(img)[max(0, int(y) - r):int(y) + r + 1, max(0, int(x) - r):int(x) + r + 1, :3].reshape(-1, 3)
    return np.median(a, axis=0) / 255.0

def classify(rgb):  # front teal #16a385 = hue 164 deg, back orange ~ 20-35 deg; dark/grey = no plate
    h, l, s = colorsys.rgb_to_hls(*rgb); h *= 360
    if s < 0.22 or l < 0.12 or l > 0.8: return 'none'  # lit cinema teal measured at s = 0.31  # near-white = edge stroke or text, not the plate fill
    if 150 <= h <= 185: return 'front'
    if 10 <= h <= 45: return 'back'
    return 'other'

def check_renderer(name, log_path, frames_dir, TL):
    L = json.load(open(log_path)); F = L['frames']; imgs = sorted(glob.glob(os.path.join(frames_dir, '*.jpg')))
    res = {'renderer': L['renderer'], 'version': L.get('version'), 'orientation_display': L.get('orientation_display'), 'size': [L['width'], L['height']]}
    c = {}
    c['frame_count'] = (len(F) == len(TL) == len(imgs), f'log {len(F)}, images {len(imgs)}, timeline {len(TL)}')
    c['same_timeline'] = (all(abs(f['t'] - g['t']) < 1e-12 for f, g in zip(F, TL)), 'per-frame t equals the shared timeline')
    verr = max(float(np.abs(np.array(f['vertices']) - SQUARE @ A(f['t']).T).max()) for f in F)
    c['vertices_equal_A_v'] = (verr < 1e-5, f'max |vertex - A(t)v| = {verr:.2e}')  # Blender stores float32 coordinates
    lerr = max(abs(f['det_label'] - round(0.0 if abs(np.linalg.det(A(f['t']))) < 0.005 else np.linalg.det(A(f['t'])), 2)) for f in F)
    c['det_label'] = (lerr < 0.0051, f'max label error {lerr:.4f}')
    bad_w = [f['i'] for f in F if abs(np.linalg.det(A(f['t']))) > 1e-3 and f['screen_winding'] != int(np.sign(np.linalg.det(A(f['t']))))]
    c['screen_winding_equals_sign_det'] = (not bad_w, f'bad frames {bad_w[:8]}')
    seen = {'front': 0, 'back': 0, 'none': 0, 'other': 0}; bad_px = []; sing = []
    for f, ip in zip(F, imgs):
        d = float(np.linalg.det(A(f['t']))); cx, cy = np.mean(np.array(f['screen_px']), axis=0)
        if abs(d) >= 0.2 or abs(d) < 0.01:
            img = Image.open(ip).convert('RGB'); k = classify(patch_rgb(img, cx, cy)); seen[k] += 1
            if abs(d) >= 0.2 and k != ('front' if d > 0 else 'back'): bad_px.append((f['i'], k))
            if abs(d) < 0.01 and k in ('front', 'back'): sing.append((f['i'], k))
    c['pixels_show_back_face_when_det_negative'] = (not bad_px, f'centroid colour classes {seen}; mismatches {bad_px[:6]}')
    c['plate_vanishes_at_singularity'] = (not sing, f'plate colour seen at |det| < 0.01: {sing[:6]}')
    res['checks'] = {k: {'pass': bool(v[0]), 'detail': v[1]} for k, v in c.items()}; res['pass'] = all(v[0] for v in c.values())
    res['bytes_per_frame'] = int(np.mean([os.path.getsize(p) for p in imgs]))
    return res

if __name__ == '__main__':
    TL = json.load(open(sys.argv[1]))['frames']; out = {'shot': 'B01 flip, t 0.5 -> 1, 1920x1080, 30 fps', 'frames': len(TL), 'renderers': {}}
    # classifier controls on real B01 master frames (this shot has det <= 0 only, so 'front' must be proven elsewhere)
    here = os.path.dirname(os.path.abspath(__file__)); ev = os.path.join(here, '..', 'evidence', 'b01')
    ctrl = [('frame_22s.jpg', 440, 330, 'front'), ('frame_22s.jpg', 400, 360, 'front'), ('frame_86s.jpg', 420, 330, 'back'), ('frame_22s.jpg', 640, 600, 'none')]
    got = [(f, x, y, want, classify(patch_rgb(Image.open(os.path.join(ev, f)).convert('RGB'), x, y))) for f, x, y, want in ctrl]
    out['classifier_controls'] = {'pass': all(w == g for *_, w, g in got), 'samples': got}; print('classifier controls', 'PASS' if out['classifier_controls']['pass'] else 'FAIL', got)
    for arg in sys.argv[3:]:
        name, rest = arg.split('=', 1); lp, fd = rest.split(':', 1); r = check_renderer(name, lp, fd, TL); out['renderers'][name] = r
        print(f"{name}: {'PASS' if r['pass'] else 'FAIL'}"); [print(f"  {'PASS' if v['pass'] else 'FAIL'} {k}: {v['detail']}") for k, v in r['checks'].items()]
    json.dump(out, open(sys.argv[2], 'w'), indent=1); sys.exit(0 if out['classifier_controls']['pass'] and all(r['pass'] for r in out['renderers'].values()) else 1)
