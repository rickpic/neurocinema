"""Post-bake albedo correction (local frequency separation).

The projected reference carries lighting baked into the skin: the lower-lid shadow and the dark hairline line at the
top of the forehead. Rendering adds 3D shading on top, so these read as dark circles. In soft masks under each eye and
along the forehead hairline, the low-frequency colour is replaced with the tone of nearby clean skin while the
high-frequency detail (pores, fine texture) is kept: out = albedo * target / blur(albedo).
Usage: python3 tools/albedo_fix.py build/tex/skin_albedo_bake.png build/tex/skin_albedo.png
Eye centres are given in atlas pixels (2048x1024 atlas, face in the left half) and were read off the bake.
"""
import sys
import numpy as np
from PIL import Image, ImageFilter

EYES = [(360, 296), (680, 296)]          # atlas px, measured on the baked atlas (face half = 1024 px)
HAIRLINE_BAND = (220, 830, 128, 178)     # x0, x1, y0, y1 (atlas px)

def soft_ellipse(h, w, cx, cy, rx, ry, feather=0.45):
    y, x = np.mgrid[0:h, 0:w]; q = np.sqrt(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2)
    t = np.clip((1 - q) / feather, 0, 1); return t * t * (3 - 2 * t)

def main(src, dst):
    im = Image.open(src).convert('RGB'); A = np.asarray(im).astype(np.float32) / 255; H, W, _ = A.shape
    low = np.asarray(im.filter(ImageFilter.GaussianBlur(10))).astype(np.float32) / 255
    out = A.copy(); report = []
    for (cx, cy) in EYES:
        m = np.maximum(soft_ellipse(H, W, cx, cy + 34, 112, 34), 0.7 * soft_ellipse(H, W, cx, cy + 20, 90, 14))  # lower-lid crescent + tear trough
        ref = A[cy + 105:cy + 135, cx - 60:cx + 60].reshape(-1, 3); tgt = np.median(ref, 0)
        corr = np.clip(A * (tgt / np.maximum(low, 1e-3)), 0, 1)
        k = (m * 0.35)[..., None]; out = out * (1 - k) + corr * k  # v3 bake already removes most lid shading (SH delight)
        before = A[cy + 40:cy + 64, cx - 50:cx + 50].reshape(-1, 3).mean(0); after = out[cy + 40:cy + 64, cx - 50:cx + 50].reshape(-1, 3).mean(0)
        report.append({'eye': (cx, cy), 'target': tgt.round(3).tolist(), 'before': before.round(3).tolist(), 'after': after.round(3).tolist()})
    x0, x1, y0, y1 = HAIRLINE_BAND
    m = np.zeros((H, W), np.float32); m[y0:y1, x0:x1] = 1
    m = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(14))).astype(np.float32) / 255
    ref = A[y1 + 30:y1 + 70, x0 + 100:x1 - 100].reshape(-1, 3); tgt = np.median(ref, 0)
    corr = np.clip(A * (tgt / np.maximum(low, 1e-3)), 0, 1); k = (m * 0.9)[..., None]; out = out * (1 - k) + corr * k
    Image.fromarray((out * 255 + 0.5).astype(np.uint8)).save(dst)
    for r in report: print(r)
    print('hairline target', tgt.round(3).tolist())

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
