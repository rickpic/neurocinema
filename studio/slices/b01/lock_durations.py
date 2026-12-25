"""Swap the B01 narration for a new take without changing the film's timeline.

Each new line is padded or trimmed at its tail to the duration of the line it replaces, so beat boundaries (which come
from the audio durations), the matrix path and the Blender frames already rendered stay valid. Trimming is refused if
the removed tail carries speech (RMS above -45 dBFS). Old take kept in <old>_prev/.

  python3 -I lock_durations.py <old speech dir> <new speech dir>
"""
import json, os, shutil, sys, wave
import numpy as np

def rd(p):
    with wave.open(p) as w: return np.frombuffer(w.readframes(w.getnframes()), '<i2').astype(np.float32) / 32768, w.getframerate()
def wr(p, x, sr):
    with wave.open(p, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())

MAX_OVERFLOW = float(os.environ.get('MAX_OVERFLOW', '0'))   # seconds of speech allowed past the locked duration, into the beat's pause
overflow = {}

def main(old, new):
    ids = sorted(f[:-5] for f in os.listdir(new) if f.endswith('.json')); bak = old.rstrip('/') + '_prev'
    if not os.path.exists(bak): shutil.copytree(old, bak)
    report = []
    for i in ids:
        mo = json.load(open(os.path.join(bak, i + '.json'))); mn = json.load(open(os.path.join(new, i + '.json'))); x, sr = rd(os.path.join(new, i + '.wav'))
        n = int(round(mo['duration'] * sr))
        if len(x) > n:
            tail = x[n:]; db = 20 * np.log10(np.sqrt(np.mean(tail ** 2)) + 1e-9)
            if db > -45:
                # speech in the tail: keep it if it only spills into the pause after the line (every beat has >= 0.75 s, B01 log 25/12)
                if len(tail) / sr > MAX_OVERFLOW: raise SystemExit(f'{i}: refusing to trim {len(tail) / sr:.3f} s of audio at {db:.1f} dBFS (speech)')
                overflow[i] = round(len(tail) / sr, 3)
            else:
                x = x[:n]; fade = min(len(x), int(0.01 * sr)); x[-fade:] *= np.linspace(1, 0, fade)
        else: x = np.concatenate([x, np.zeros(n - len(x), np.float32)])
        wr(os.path.join(old, i + '.wav'), x, sr)
        mn.update({'duration': mo['duration'], 'durationLockedTo': f"previous take ({mo.get('voice')})", 'durationDelta_s': round(mn['duration'] - mo['duration'], 4), 'overflowIntoPause_s': overflow.get(i, 0)})
        for w in mn.get('words', []): w['t1'] = min(w['t1'], mo['duration'])
        json.dump(mn, open(os.path.join(old, i + '.json'), 'w'), ensure_ascii=False)
        report.append((i, mn['durationDelta_s']))
    for i, d in report: print(f'{i}: {d:+.3f} s')

if __name__ == '__main__': main(sys.argv[1], sys.argv[2])
