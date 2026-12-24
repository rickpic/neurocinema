"""B02 underscore: same procedural engine as B01 (studio/slices/b01/music.py), sparser cue sheet in D minor.
Dense derivation beats stay near silent (docs/03: no music competing with dense explanations); music carries the hook,
the return of I (the turn), the trap, the thinking pause of the exercise and the close.
  python3 -I music_b02.py <scene_log.json> <out.wav>
"""
import json, os, sys, wave
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'b01'))
import music as M

M.CUES = {
    'hook':     ([(0, [50, 57, 64, 65])], 0.50, 1700),        # Dm(add9): "sembra un vicolo cieco"
    'setup':    ([(0, [50, 57, 62])], 0.10, 900),
    'parts1':   ([(0, [46, 53, 62])], 0.08, 900),             # near silent under the derivation
    'nameJ':    ([(0, [46, 53, 62])], 0.08, 900),
    'parts2':   ([(0, [45, 52, 61])], 0.10, 900),
    'cycle':    ([(0, [41, 48, 57, 60, 64])], 0.48, 2300),    # Fmaj7: I comes back, the turn
    'collect':  ([(0, [43, 50, 58, 62])], 0.14, 1000),
    'solve':    ([(0, [46, 50, 57, 62]), (0.5, [45, 52, 57, 61])], 0.30, 1600),  # Bb -> A: resolution prepared
    'trap':     ([(0, [44, 51, 59, 62])], 0.26, 1300),        # a slightly sour colour for the wrong choice
    'when':     ([(0, [50, 57, 62, 65])], 0.22, 1200),
    'exercise': ([(0, [46, 53, 60, 65])], 0.36, 1400),        # thinking time
    'answer':   ([(0, [45, 52, 57, 61]), (0.5, [50, 57, 62, 65])], 0.34, 1500),  # A -> Dm
    'close':    ([(0, [46, 53, 62, 65]), (0.5, [50, 57, 62, 65, 69])], 0.42, 1700),
}

def main(log, out):
    L = json.load(open(log)); beats = [{'beat': b['beat'], 't0': b['t0'], 't1': b['t0'] + b['dur']} for b in L['beats']]
    st = M.render(beats, L['duration']); pcm = (np.clip(st, -1, 1) * 32767).astype('<i2')
    with wave.open(out, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(M.SR); w.writeframes(pcm.tobytes())
    print(f'{out}: {len(st) / M.SR:.1f} s')

if __name__ == '__main__': main(sys.argv[1], sys.argv[2])
