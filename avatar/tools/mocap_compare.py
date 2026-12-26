"""Compare face-motion statistics of two MediaPipe extractions (web/mocap.html) during speech (D79).
usage: python3 -I tools/mocap_compare.py A_mocap.json A.wav A_offset_s  B_mocap.json B.wav B_offset_s  [out.json]
offset: seconds to add to audio time to get video time (the companion renders start speech 0.3 s in)."""
import json, sys, wave, numpy as np

def env_db(wav, hop):
    w = wave.open(wav); sr = w.getframerate(); a = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
    if w.getnchannels() > 1: a = a.reshape(-1, w.getnchannels()).mean(1)
    n = int(len(a) / (sr * hop)); h = int(sr * hop)
    return np.array([10 * np.log10(np.mean(a[i * h:(i + 1) * h] ** 2) + 1e-10) for i in range(n)])

def stats(mj, wav, off, t_min=0.0):
    d = json.load(open(mj)); fps = d['fps']; names = d['names']; n = d['n']
    e = env_db(wav, 1 / fps); thr = np.percentile(e, 90) - 25  # voiced frames: within 25 dB of the loud speech level
    idx = []
    for f in range(n):
        ta = f / fps - off; k = int(ta * fps)
        if f / fps >= t_min and 0 <= k < len(e) and d['detected'][f] and e[k] > thr: idx.append(f)
    idx = np.array(idx); B = np.array([d['blendshapes'][f] for f in idx]); P = np.array([d['pose'][f] for f in idx]); L = np.array([d['lip'][f] for f in idx])
    allf = [f for f in range(n) if d['detected'][f] and f / fps >= t_min]
    Ball = np.array([d['blendshapes'][f] for f in allf])
    c = lambda k: names.index(k)
    blink = (Ball[:, c('eyeBlinkLeft')] + Ball[:, c('eyeBlinkRight')]) / 2; bl = int(np.sum((blink[1:] > 0.5) & (blink[:-1] <= 0.5)))
    en = np.array([e[int((f / fps - off) * fps)] for f in idx])
    pct = lambda x: [round(float(v), 3) for v in np.percentile(x, [10, 50, 90])]
    vel = np.abs(np.diff(L[:, 0])) * fps
    return {'speechFrames': len(idx), 'seconds': round(len(idx) / fps, 1),
        'lipGap_over_eye_p10_50_90': pct(L[:, 0]), 'mouthWidth_over_eye_p10_50_90': pct(L[:, 1]),
        'lipGap_speed_p50_90 (eye/s)': [round(float(v), 3) for v in np.percentile(vel, [50, 90])],
        'jawOpen_p10_50_90': pct(B[:, c('jawOpen')]), 'mouthFunnel_p90': round(float(np.percentile(B[:, c('mouthFunnel')], 90)), 3), 'mouthPucker_p90': round(float(np.percentile(B[:, c('mouthPucker')], 90)), 3),
        'mouthSmile_mean': round(float(B[:, [c('mouthSmileLeft'), c('mouthSmileRight')]].mean()), 3),
        'browInnerUp_std': round(float(B[:, c('browInnerUp')].std()), 3), 'browOuterUp_std': round(float(B[:, [c('browOuterUpLeft'), c('browOuterUpRight')]].mean(1).std()), 3),
        'cheekSquint_mean': round(float(B[:, [c('cheekSquintLeft'), c('cheekSquintRight')]].mean()), 3),
        'head_std_deg (pitch,yaw,roll)': [round(float(np.degrees(P[:, i].std())), 2) for i in range(3)],
        'head_speed_p90_deg_s (pitch,yaw)': [round(float(np.percentile(np.abs(np.diff(np.degrees(P[:, i]))) * fps, 90)), 1) for i in range(2)],
        'corr_lipGap_loudness': round(float(np.corrcoef(L[:, 0], en)[0, 1]), 3),
        'blinks_per_min': round(bl / (len(allf) / fps) * 60, 1)}

a = stats(sys.argv[1], sys.argv[2], float(sys.argv[3]), t_min=13.0)
b = stats(sys.argv[4], sys.argv[5], float(sys.argv[6]))
out = {'human (Riccardo)': a, 'companion': b}
print(json.dumps(out, indent=1, ensure_ascii=False))
if len(sys.argv) > 7: json.dump(out, open(sys.argv[7], 'w'), indent=1, ensure_ascii=False)
