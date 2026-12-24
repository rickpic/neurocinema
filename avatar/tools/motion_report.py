"""Motion report for A04 / A13 from the per-frame logs written by companion.html?capture (log.json).

Per state segment: head pitch / yaw / roll (total of neck + head, degrees), peak angular speed, jitter (RMS of the
second difference, deg/frame^2), blinks (lid crossing 0.8 upward), jaw activity. Gesture checks: nod amplitude and
frequency in 'agreement' (pitch), shake in 'disagreement' (yaw). Neutrality: head angles in silent idle.
Also draws a timeline plot with PIL (no matplotlib).
Usage: python -I tools/motion_report.py evidence/frames/states/log.json evidence/video/motion_states
"""
import json, sys, math
import numpy as np
from PIL import Image, ImageDraw, ImageFont

src, out = sys.argv[1], sys.argv[2]
L = json.load(open(src))
F = L['frames']; fps = L['fps']
t = np.array([f['t'] for f in F]); st = [f['state'] for f in F]
deg = 180 / math.pi
P = np.array([f['pitch'] for f in F]) * deg; Y = np.array([f['yaw'] for f in F]) * deg; R = np.array([f['roll'] for f in F]) * deg
BL = np.array([f['blinkL'] for f in F]); BR = np.array([f['blinkR'] for f in F]); J = np.array([f['jaw'] for f in F]); C = np.array([f['close'] for f in F])
SP = np.array([f['speaking'] for f in F])

def segs():
    s0 = 0
    for i in range(1, len(st) + 1):
        if i == len(st) or st[i] != st[s0] or SP[i] != SP[s0]:
            yield s0, i, st[s0], bool(SP[s0]); s0 = i

def dom_freq(x):
    x = x - x.mean()
    if len(x) < 8 or np.allclose(x, 0): return 0.0
    sp = np.abs(np.fft.rfft(x * np.hanning(len(x)))); fr = np.fft.rfftfreq(len(x), 1 / fps)
    k = 1 + np.argmax(sp[1:]); return float(fr[k])

rep = {'source': src, 'fps': fps, 'frames': len(F), 'duration_s': float(t[-1] - t[0] + 1 / fps), 'segments': []}
for a, b, s, spk in segs():
    sl = slice(a, b); n = b - a
    seg = {'state': s, 'speaking': spk, 't0': float(t[a]), 't1': float(t[b - 1] + 1 / fps), 'frames': n}
    for name, x in (('pitch', P), ('yaw', Y), ('roll', R)):
        xs = x[sl]
        seg[name] = {'mean': round(float(xs.mean()), 2), 'min': round(float(xs.min()), 2), 'max': round(float(xs.max()), 2),
                     'peak_speed_deg_s': round(float(np.abs(np.diff(xs)).max() * fps) if n > 1 else 0.0, 2),
                     'jitter_rms_deg_f2': round(float(np.sqrt(np.mean(np.diff(xs, 2) ** 2))) if n > 2 else 0.0, 4)}
    up = (BL[a:b - 1] < 0.8) & (BL[a + 1:b] >= 0.8)
    seg['blinks'] = int(up.sum()); seg['blink_rate_per_min'] = round(60 * seg['blinks'] / max(n / fps, 1e-6), 1)
    seg['jaw_max'] = round(float(J[sl].max()), 3); seg['jaw_mean'] = round(float(J[sl].mean()), 3)
    if s == 'agreement': seg['nod'] = {'pitch_peak_to_peak_deg': round(float(P[sl].max() - P[sl].min()), 2), 'freq_hz': round(dom_freq(P[sl]), 2)}
    if s == 'disagreement': seg['shake'] = {'yaw_peak_to_peak_deg': round(float(Y[sl].max() - Y[sl].min()), 2), 'freq_hz': round(dom_freq(Y[sl]), 2)}
    rep['segments'].append(seg)
idle = np.array([s == 'idle' for s in st]) & ~SP
rep['silence_neutral'] = {'frames': int(idle.sum()), 'abs_pitch_max': round(float(np.abs(P[idle]).max()), 2) if idle.any() else None,
                          'abs_yaw_max': round(float(np.abs(Y[idle]).max()), 2) if idle.any() else None,
                          'abs_roll_max': round(float(np.abs(R[idle]).max()), 2) if idle.any() else None,
                          'jaw_max': round(float(J[idle].max()), 3) if idle.any() else None}
lim = {'pitch': 25, 'yaw': 35, 'roll': 15}
rep['limits_deg'] = lim
rep['within_limits'] = bool(np.abs(P).max() < lim['pitch'] and np.abs(Y).max() < lim['yaw'] and np.abs(R).max() < lim['roll'])
rep['global'] = {'abs_max': {'pitch': round(float(np.abs(P).max()), 2), 'yaw': round(float(np.abs(Y).max()), 2), 'roll': round(float(np.abs(R).max()), 2)},
                 'jitter_rms_deg_f2': {k: round(float(np.sqrt(np.mean(np.diff(x, 2) ** 2))), 4) for k, x in (('pitch', P), ('yaw', Y), ('roll', R))},
                 'max_frame_step_deg': {k: round(float(np.abs(np.diff(x)).max()), 3) for k, x in (('pitch', P), ('yaw', Y), ('roll', R))},
                 'blinks_total': int(((BL[:-1] < 0.8) & (BL[1:] >= 0.8)).sum()), 'blink_LR_corr': round(float(np.corrcoef(BL, BR)[0, 1]), 3)}
json.dump(rep, open(out + '.json', 'w'), indent=1)

# ---- plot
W, H = 1600, 760; im = Image.new('RGB', (W, H), (13, 15, 28)); d = ImageDraw.Draw(im)
try: font = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf', 15)
except Exception: font = ImageFont.load_default()
x0, x1 = 70, W - 20; T0, T1 = float(t[0]), float(t[-1])
X = lambda tt: x0 + (tt - T0) / (T1 - T0 + 1e-9) * (x1 - x0)
cols = {'idle': (40, 44, 60), 'listening': (30, 60, 70), 'thinking': (60, 45, 70), 'agreement': (35, 70, 45), 'disagreement': (80, 40, 40), 'discovery': (80, 70, 35), 'speaking': (45, 55, 90)}
for a, b, s, spk in segs():
    d.rectangle([X(t[a]), 30, X(t[b - 1]), H - 40], fill=cols.get(s, (40, 40, 40)))
    d.text((X(t[a]) + 4, 34), s + (' (voce)' if spk else ''), fill=(220, 225, 240), font=font)
def lane(y0, h, x, lo, hi, col, label):
    d.line([(x0, y0 + h / 2), (x1, y0 + h / 2)], fill=(80, 85, 100))
    pts = [(X(tt), y0 + h - (v - lo) / (hi - lo) * h) for tt, v in zip(t, x)]
    d.line(pts, fill=col, width=2); d.text((6, y0 + h / 2 - 8), label, fill=col, font=font)
lane(60, 130, P, -12, 12, (255, 170, 90), 'pitch °')
lane(200, 130, Y, -12, 12, (120, 200, 255), 'yaw °')
lane(340, 110, R, -8, 8, (200, 160, 255), 'roll °')
lane(460, 110, BL, 0, 1, (240, 240, 240), 'blink L')
lane(580, 130, J, 0, 0.6, (255, 120, 140), 'jaw')
for k in range(int(T0), int(T1) + 1, 2): d.text((X(k) - 6, H - 30), f'{k}s', fill=(160, 165, 180), font=font)
d.text((x0, 8), f'Gabriele · avatar AI — log di movimento ({src}) — fps {fps}', fill=(230, 233, 240), font=font)
im.save(out + '.png')
print(json.dumps({k: rep[k] for k in ('duration_s', 'within_limits', 'silence_neutral', 'global')}, indent=1))
for s in rep['segments']: print(s['state'], 'voce' if s['speaking'] else '', f"{s['t0']:.1f}-{s['t1']:.1f}s", 'pitch', s['pitch']['min'], s['pitch']['max'], 'yaw', s['yaw']['min'], s['yaw']['max'], 'blinks', s['blinks'], s.get('nod', ''), s.get('shake', ''))
