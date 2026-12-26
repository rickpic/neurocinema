"""Skin tone check (D80): mean sRGB in matched boxes of the reference and the fitted render (evidence/compare/*).
usage: python3 -I tools/skin_tone.py evidence/compare/reference_vs_render_dark.png"""
import sys, json, numpy as np
from PIL import Image
im = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float) / 255; H, W, _ = im.shape; half = W // 2
ref, ren = im[:, :half], im[:, half:half * 2]
# boxes as fractions of each half (x0, y0, x1, y1): forehead, cheek L, cheek R, chin, neck
B = {'forehead': (.44, .30, .54, .34), 'cheekL': (.33, .52, .40, .60), 'cheekR': (.60, .52, .67, .60), 'chin': (.45, .73, .53, .77), 'neck': (.43, .84, .55, .88)}
def m(a, b): h, w, _ = a.shape; x0, y0, x1, y1 = b; return a[int(y0 * h):int(y1 * h), int(x0 * w):int(x1 * w)].reshape(-1, 3).mean(0)
out = {}
for k, b in B.items():
    r, s = m(ref, b), m(ren, b); out[k] = {'ref': [round(v, 3) for v in r], 'render': [round(v, 3) for v in s], 'ratio': [round(float(a / max(c, 1e-3)), 3) for a, c in zip(r, s)]}
R = np.array([v['ref'] for v in out.values()]).mean(0); S = np.array([v['render'] for v in out.values()]).mean(0)
sat = lambda c: (c.max() - c.min()) / max(c.max(), 1e-3)
out['mean'] = {'ref': R.round(3).tolist(), 'render': S.round(3).tolist(), 'ratio': (R / S).round(3).tolist(), 'satRef': round(float(sat(R)), 3), 'satRender': round(float(sat(S)), 3)}
print(json.dumps(out, indent=1))
