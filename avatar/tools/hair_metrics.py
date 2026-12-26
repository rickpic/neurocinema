#!/usr/bin/env python3
"""Hair shape metrics: reference vs the fitted render (same camera, evidence/compare/render_fitted_light.png).

- outline IoU: per image row, the span [left, right] of the hair outline. Reference spans come from
  build/fit/hair_silhouette.json (measured on the reference); render spans from dark pixels on the light background.
- fringe edge: for each column across the forehead, the first skin row below the hair. Reported as mean row
  and roughness (std of row-to-row differences, px): a straight "bowl cut" edge has low roughness.
- curl scale: median run length (px) of dark/bright alternation along horizontal scanlines inside the hair mass,
  a proxy for ringlet size (bigger, looser curls give longer runs).
Usage: python3 tools/hair_metrics.py [render.png] > json
"""
import json, sys
import numpy as np
from PIL import Image

ROOT = __file__.rsplit('/tools/', 1)[0]
ref = np.asarray(Image.open(f'{ROOT}/../assets/gabriele_avatar_reference.png').convert('RGB')).astype(float) / 255
ren_path = sys.argv[1] if len(sys.argv) > 1 else f'{ROOT}/evidence/compare/render_fitted_light.png'
ren = np.asarray(Image.open(ren_path).convert('RGB')).astype(float) / 255
sil = json.load(open(f'{ROOT}/build/fit/hair_silhouette.json'))
H, W = ref.shape[:2]
lum = lambda a: 0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2]

# render hair mask: dark pixels on a light background (the skin is much brighter than hair)
Lr = lum(ren); hair_r = Lr < 0.16
rows = range(0, 640)
inter = union = 0; spans = []
for r in rows:
    a, b = sil['left'][r], sil['right'][r]
    xs = np.where(hair_r[r])[0]
    if a is None and not len(xs): continue
    c, d = (xs.min(), xs.max()) if len(xs) else (None, None)
    if a is None or c is None: union += (b - a) if a is not None else (d - c); continue
    inter += max(0, min(b, d) - max(a, c)); union += max(b, d) - min(a, c); spans.append((r, a, b, int(c), int(d)))
iou = inter / union if union else 0

def skin(a):  # warm, fairly bright: forehead skin in both images
    L = lum(a); return (L > 0.22) & (a[..., 0] > a[..., 2] * 1.25) & (a[..., 0] > a[..., 1] * 1.05)

def fringe(img, x0, x1, y0=250, y1=520):
    S = skin(img); edge = []
    for x in range(x0, x1):
        col = S[y0:y1, x]
        # first row where 6 consecutive skin pixels start (below the hair)
        run = np.convolve(col.astype(int), np.ones(6, int), 'valid')
        k = np.argmax(run >= 6) if (run >= 6).any() else None
        edge.append(y0 + k if k is not None else np.nan)
    e = np.array(edge, float); d = np.diff(e[~np.isnan(e)])
    return {'mean_row': round(float(np.nanmean(e)), 1), 'min_row': float(np.nanmin(e)), 'max_row': float(np.nanmax(e)),
            'span_px': float(np.nanmax(e) - np.nanmin(e)), 'roughness_px': round(float(np.std(d)), 2), 'profile': [None if np.isnan(v) else int(v) for v in e[::10]]}

def curl_scale(img, mask, y0=120, y1=330):
    L = lum(img); runs = []
    for y in range(y0, y1, 4):
        xs = np.where(mask[y])[0]
        if len(xs) < 40: continue
        seg = L[y, xs.min() + 10: xs.max() - 10]
        if len(seg) < 20: continue
        b = seg > np.median(seg); ch = np.where(np.diff(b.astype(int)) != 0)[0]
        runs += list(np.diff(ch))
    return round(float(np.median(runs)), 2) if runs else None

# reference hair mask from the outline spans (the reference background is dark, so dark pixels inside the spans)
ref_mask = np.zeros((H, W), bool)
for r in rows:
    a, b = sil['left'][r], sil['right'][r]
    if a is not None: ref_mask[r, int(a):int(b)] = lum(ref[r, int(a):int(b)]) < 0.30
# face columns from the fit: forehead between the brows (reference x ~ 460..840)
def texture(img, boxes=((560, 120), (700, 140), (420, 200), (820, 220)), n=128):
    # dominant wavelength (px) of the hair texture from the radially averaged power spectrum, and luminance contrast
    wl, con = [], []
    for (x, y) in boxes:
        P = lum(img[y:y + n, x:x + n]); con.append(float(P.std() / max(1e-6, P.mean())))
        F = np.abs(np.fft.fftshift(np.fft.fft2((P - P.mean()) * np.outer(np.hanning(n), np.hanning(n))))) ** 2
        yy, xx = np.indices(F.shape); rr = np.hypot(yy - n / 2, xx - n / 2).astype(int)
        prof = np.bincount(rr.ravel(), F.ravel()) / np.maximum(1, np.bincount(rr.ravel()))
        k = 3 + int(np.argmax(prof[3:n // 4] * np.arange(3, n // 4)))  # weight by k to undo the 1/f slope
        wl.append(n / k)
    return {'wavelength_px': round(float(np.median(wl)), 1), 'contrast': round(float(np.median(con)), 3)}

out = {'render': ren_path.rsplit('/', 1)[-1], 'outline_iou': round(iou, 3),
       'fringe_ref': fringe(ref, 470, 830), 'fringe_render': fringe(ren, 470, 830),
       'texture': {'ref': texture(ref), 'render': texture(ren)},
       'width_at_rows': {r: {'ref': [a, b], 'render': [c, d]} for (r, a, b, c, d) in spans if r % 100 == 50}}
print(json.dumps(out, indent=1))
