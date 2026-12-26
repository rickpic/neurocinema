"""Skin albedo v2 (D80): remove the flat 'plastic' fill outside the projected face.

The bake projects the reference only on the face; the rest of the atlas (sides of the head, ears, neck, scalp) is one
flat orange, which reads as plastic and leaves a visible seam on the cheeks. This tool
  1. finds the projected (textured) region from its local variance,
  2. moves the fill's colour to the median tone of the face border ring,
  3. synthesises skin grain on the fill from high-pass patches of clean reference skin (cheeks, forehead), with
     random offsets, flips and feathered quilting, plus low-frequency mottling,
  4. feathers the seam over ~40 px of signed distance.
Usage: python3 -I tools/skin_texture.py build/tex/skin_albedo.png build/tex/skin_albedo_v2.png [report.json]
"""
import sys, json
import numpy as np
from PIL import Image, ImageFilter

def blur(a, r):
    return np.asarray(Image.fromarray(np.clip(a * 255, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32) / 255

def fblur(a, r):  # float-preserving blur for single-channel masks
    lo, hi = float(a.min()), float(a.max()); n = (a - lo) / max(hi - lo, 1e-6)
    return blur(n, r) * (hi - lo) + lo

def main(src, dst, rep=None):
    A = np.asarray(Image.open(src).convert('RGB')).astype(np.float32) / 255; H, W, _ = A.shape
    g = A.mean(2)
    # 1. textured region: local std of luminance over 7 px
    m1 = fblur(g, 3); m2 = fblur(g * g, 3); sd = np.sqrt(np.maximum(m2 - m1 * m1, 0))
    tex = (fblur((sd > 0.006).astype(np.float32), 12) > 0.35).astype(np.float32)
    # keep the largest blob in the left half (the face); small textured islands elsewhere (lip copy, ear marks) stay as they are
    face = np.zeros_like(tex); face[:, :W // 2] = tex[:, :W // 2]
    # signed-ish distance via repeated blur: 1 deep inside the face, 0 far outside
    soft = fblur(face, 20); soft = np.clip((soft - 0.15) / 0.7, 0, 1); soft = soft * soft * (3 - 2 * soft)
    # 2. tone: median of the ring just inside the face border vs the flat fill
    ring = (soft > 0.35) & (soft < 0.75); fill = (fblur(face, 20) < 0.02)
    tgt = np.median(A[ring], 0); cur = np.median(A[fill], 0); gain = tgt / np.maximum(cur, 1e-4)
    base = np.clip(A * gain, 0, 1)
    # de-light the face (D80): the projected reference keeps its own key light, so the face patch is about 10 % brighter than
    # the surrounding skin and the 3D light adds on top (a bright band on the cheek). Low frequencies that differ only a little
    # from the skin tone (baked light) are pulled to it; strong ones (lips, brows, lids, nostrils) are kept.
    L16 = blur(A, 16); r = np.log(np.maximum(L16, 1e-3) / np.maximum(tgt, 1e-3)); dev = np.abs(r).max(2)
    wl = np.clip((0.22 - dev) / 0.10, 0, 1)[..., None] * soft[..., None]
    A = np.clip(A * np.exp(-r * wl * 0.85), 0, 1)
    # under-eye (D80): the reference's lower-lid shading reads as dark bags once the 3D lid shadow is added on top
    yy, xx = np.mgrid[0:H, 0:W]
    for (ex, ey) in [(360, 296), (680, 296)]:  # eye centres in atlas px (as in tools/albedo_fix.py)
        q = np.sqrt(((xx - ex) / 120.0) ** 2 + ((yy - (ey + 40)) / 40.0) ** 2); m = np.clip((1 - q) / 0.5, 0, 1); m = (m * m * (3 - 2 * m))[..., None]
        Lb = blur(A, 12); corr = np.clip(A * (tgt / np.maximum(Lb, 1e-3)), 0, 1); A = A * (1 - 0.65 * m) + corr * 0.65 * m
    # 3. grain: high-pass of clean reference skin, quilted over the atlas
    low = blur(A, 6); hp = A / np.maximum(low, 1e-3)  # multiplicative detail around 1
    # clean skin only: windows fully inside the face whose detail is fine-grained (no brow hairs, lids, lips, nostrils)
    cand = []
    for y0 in range(0, H - 64, 16):
        for x0 in range(0, W // 2 - 64, 16):
            if face[y0:y0 + 64, x0:x0 + 64].min() < 1: continue
            P = hp[y0:y0 + 64, x0:x0 + 64]; L = low[y0:y0 + 64, x0:x0 + 64]
            e = float(P.std()); dark = float((P.mean(2) < 0.9).mean()); grad = float(np.ptp(L.mean(2)))
            cand.append((e, dark, grad, x0, y0))
    cand = np.array(cand); es = np.percentile(cand[:, 0], [25, 60])
    ok = cand[(cand[:, 0] > es[0]) & (cand[:, 0] < es[1]) & (cand[:, 1] < 0.004) & (cand[:, 2] < 0.05)]
    rng0 = np.random.default_rng(3); pick = ok[rng0.choice(len(ok), size=min(24, len(ok)), replace=False)]
    patches = [hp[int(y):int(y) + 64, int(x):int(x) + 64] for _, _, _, x, y in pick]
    patch_xy = [(int(x), int(y)) for _, _, _, x, y in pick]
    rng = np.random.default_rng(5); S = 64; step = 40; G = np.ones((H, W, 3), np.float32); wsum = np.zeros((H, W, 1), np.float32)
    win = np.outer(np.hanning(S), np.hanning(S)).astype(np.float32)[..., None] + 1e-3
    for y in range(-S // 2, H, step):
        for x in range(-S // 2, W, step):
            P = patches[rng.integers(len(patches))]
            if rng.random() < 0.5: P = P[:, ::-1]
            if rng.random() < 0.5: P = P[::-1]
            ys, xs = max(0, y), max(0, x); ye, xe = min(H, y + S), min(W, x + S)
            G[ys:ye, xs:xe] = G[ys:ye, xs:xe] if False else G[ys:ye, xs:xe]
            sub = P[ys - y:ye - y, xs - x:xe - x]; ww = win[ys - y:ye - y, xs - x:xe - x]
            if 'acc' not in locals(): acc = np.zeros((H, W, 3), np.float32)
            acc[ys:ye, xs:xe] += (sub - 1) * ww; wsum[ys:ye, xs:xe] += ww
    grain = 1 + acc / np.maximum(wsum, 1e-3) * 1.0
    # low-frequency mottling (redness / melanin variation, a few % only)
    n = rng.random((H // 32 + 2, W // 32 + 2, 3)).astype(np.float32)
    mott = np.asarray(Image.fromarray((n * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC)).astype(np.float32) / 255
    mott = 1 + (mott - 0.5) * np.array([0.05, 0.07, 0.07], np.float32)
    synth = np.clip(base * grain * mott, 0, 1)
    # keep the original only where it really carries detail: the bake's smooth extension near the border gets grain too
    det = np.clip((fblur(sd, 10) - 0.004) / 0.008, 0, 1); det = det * det * (3 - 2 * det)
    k = (soft * det)[..., None]; out = A * k + synth * (1 - k)
    Image.fromarray((out * 255 + 0.5).astype(np.uint8)).save(dst)
    r = {'faceFraction': round(float(face.mean()), 3), 'patches': len(patches), 'patchXY': patch_xy, 'fillTone_before': [round(float(v), 3) for v in cur],
         'faceRingTone': [round(float(v), 3) for v in tgt], 'gain': [round(float(v), 3) for v in gain],
         'fillStd_before': round(float(A[fill].std(0).mean()), 4), 'fillStd_after': round(float(out[fill].std(0).mean()), 4)}
    print(json.dumps(r))
    if rep: json.dump(r, open(rep, 'w'), indent=1)

if __name__ == '__main__':
    main(*sys.argv[1:4])
