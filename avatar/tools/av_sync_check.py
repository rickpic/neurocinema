"""A03 audio/visual sync check, independent of the TTS duration predictor.

Pause frames (broadband energy within 40 dB of the loudest 5% excluded) are not candidate closures.
Visual events: frames where the mesh inner-lip gap (exported by web/lipsync.html, exact for linear morphs) is closed.
Acoustic oracle: for each visual closure, the minimum of 1.5-6 kHz band energy in the audio (stop/nasal closure
suppresses high-frequency energy) inside a +-120 ms window. Offset = visual closure centre - acoustic minimum.
Usage: python -I tools/av_sync_check.py evidence/lipsync/<id>_gap.json build/speech/<id>.wav [out.json]
Limits: the acoustic minimum approximates closure timing (nasals keep low-frequency energy; /b/ voicing bar);
10 ms analysis hop; reported as an engineering check, not a perceptual study.
"""
import json, sys, wave
import numpy as np

def band_energy(wav_path, hop=0.01, win=0.025, lo=1500, hi=6000, broad=(80, 8000)):
    with wave.open(wav_path) as w:
        sr = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), dtype='<i2').astype(np.float32) / 32768
    n, h = int(win * sr), int(hop * sr); win_f = np.hanning(n); freqs = np.fft.rfftfreq(n, 1 / sr); band = (freqs >= lo) & (freqs <= hi)
    bb = (freqs >= broad[0]) & (freqs <= broad[1])
    t, e, eb = [], [], []
    for s in range(0, len(x) - n, h):
        spec = np.abs(np.fft.rfft(x[s:s + n] * win_f)) ** 2
        e.append(10 * np.log10(spec[band].sum() + 1e-10)); eb.append(10 * np.log10(spec[bb].sum() + 1e-10)); t.append((s + n / 2) / sr)
    return np.array(t), np.array(e), np.array(eb)

def main(gap_path, wav_path, out_path=None):
    g = json.load(open(gap_path)); fps = g['fps']; gap = np.array(g['gap']); tv = np.arange(len(gap)) / fps
    closed = gap <= g.get('closedThreshold', 0.02)
    # closure intervals (>= 1 frame) restricted to bilabial segments the track reports
    events = []
    for c in g['bilabial']:
        k = int(round(c['tVisual'] * fps)); a = b = k
        if not closed[min(k, len(closed) - 1)]: continue
        while a > 0 and closed[a - 1]: a -= 1
        while b < len(closed) - 1 and closed[b + 1]: b += 1
        events.append({'ph': c['ph'], 'tTts': c['t'], 'visual0': a / fps, 'visual1': (b + 1) / fps, 'visualC': (a + b + 1) / 2 / fps})
    ta, ea, eb = band_energy(wav_path)
    # pauses are not closures: frames whose broadband energy is near the silence floor are excluded (audio-only rule)
    speech = eb > np.percentile(eb, 95) - 40
    W = 0.12
    for e in events:
        m = (ta > e['visualC'] - W) & (ta < e['visualC'] + W) & speech
        if m.sum() < 3: e['acoustic'] = None; continue
        i = np.argmin(np.where(m, ea, np.inf)); e['acoustic'] = float(ta[i]); e['offsetMs'] = round(1000 * (e['visualC'] - ta[i]), 1)
        e['dipDb'] = round(float(np.median(ea[m]) - ea[i]), 1); e['edge'] = bool(abs(ta[i] - e['visualC']) > W - 0.015)
    offs = [abs(e['offsetMs']) for e in events if e.get('acoustic') is not None]
    ambiguous = sum(1 for e in events if e.get('edge'))
    res = {'utterance': g.get('utterance'), 'method': __doc__.strip().splitlines()[2:6], 'events': events,
           'medianAbsOffsetMs': float(np.median(offs)) if offs else None, 'maxAbsOffsetMs': float(max(offs)) if offs else None,
           'n': len(offs), 'ambiguousWindowEdge': ambiguous, 'targetMs': 80, 'pass': bool(offs) and float(np.median(offs)) <= 80}
    print(json.dumps({k: res[k] for k in ['utterance', 'n', 'ambiguousWindowEdge', 'medianAbsOffsetMs', 'maxAbsOffsetMs', 'pass']}))
    for e in events: print(f"  {e['ph']}: visual {e['visual0']:.3f}-{e['visual1']:.3f}s centre {e['visualC']:.3f}, acoustic min {e.get('acoustic')}, offset {e.get('offsetMs')} ms, dip {e.get('dipDb')} dB{' EDGE' if e.get('edge') else ''}")
    if out_path: json.dump(res, open(out_path, 'w'), indent=1)

if __name__ == '__main__':
    main(*sys.argv[1:4])
