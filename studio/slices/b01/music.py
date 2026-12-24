"""B01 original underscore, synthesized procedurally (numpy only, no samples, no models, no third-party material).

Cue sheet (docs/03 "music direction": hook, development, tension, reveal, close), key of A minor so it sits with the
data sonification (A2/E3/A3). Each beat of the film has a chord, a level and a brightness; beats cross-fade over ~2 s.
Dense explanations stay low; the prediction pause and the exercise pause carry the tension; the collapse is almost
silent (the singularity chime speaks); the flip opens up (reveal); the close resolves and fades.

  python3 -I music.py <render_log.json> <out.wav>   -> 48 kHz stereo float stem, peak-normalised to -6 dBFS
"""
import json, sys, wave
import numpy as np

SR = 48000
midi = lambda m: 440.0 * 2 ** ((m - 69) / 12)
# beat -> list of (fraction of the beat where the chord starts, notes), level 0..1, brightness (cutoff Hz)
CUES = {
    'hook':     ([(0, [45, 52, 59, 60, 64])], 0.55, 1800),   # Am(add9): the question
    'setup':    ([(0, [45, 52, 57, 60])], 0.26, 1100),        # Am
    'model':    ([(0, [41, 48, 57, 60])], 0.26, 1100),        # F
    'squash':   ([(0, [50, 53, 57, 60])], 0.30, 1200),        # Dm7: things start to move
    'question': ([(0, [40, 47, 52, 57, 59])], 0.42, 1500),    # Esus4: tension, held through the silence
    'collapse': ([(0, [28, 40])], 0.07, 500),                 # almost nothing: the singular frame
    'flip':     ([(0, [41, 48, 57, 60, 67]), (0.5, [48, 52, 55, 60, 64])], 0.50, 2600),  # F(add9) -> C: reveal
    'meaning':  ([(0, [40, 48, 55, 64])], 0.27, 1200),        # C/E
    'why':      ([(0, [45, 52, 57, 60]), (0.5, [47, 50, 55, 62])], 0.29, 1200),   # Am -> G/B
    'rotation': ([(0, [43, 50, 59, 62])], 0.29, 1300),        # G: a different colour for the contrast
    'exercise': ([(0, [50, 57, 64, 65])], 0.36, 1400),        # Dm(add9): thinking time
    'answer':   ([(0, [50, 53, 57, 62]), (0.33, [40, 47, 52, 56]), (0.66, [45, 52, 57, 60])], 0.36, 1500),  # Dm -> E -> Am
    'close':    ([(0, [41, 48, 57, 60]), (0.4, [48, 52, 55, 60]), (0.75, [45, 52, 57, 60, 64])], 0.44, 1700),  # F -> C -> Am
}

def segments(beats):
    out = []
    for b in beats:
        chords, lvl, cut = CUES[b['beat']]; d = b['t1'] - b['t0']
        for i, (f, notes) in enumerate(chords):
            a = b['t0'] + f * d; z = b['t0'] + (chords[i + 1][0] if i + 1 < len(chords) else 1) * d
            out.append((a, z, notes, lvl, cut))
    return out

def render(beats, dur, xf=1.9, seed=3):
    n = int((dur + 4) * SR); L = np.zeros(n); R = np.zeros(n); rng = np.random.default_rng(seed)
    for a, z, notes, lvl, cut in segments(beats):
        s0, s1 = max(0, int((a - xf) * SR)), min(n, int((z + xf) * SR)); t = np.arange(s0, s1) / SR
        w = np.clip((t - (a - xf / 2)) / xf, 0, 1) * np.clip(((z + xf / 2) - t) / xf, 0, 1); w = 0.5 - 0.5 * np.cos(np.pi * w)  # raised-cosine cross-fade
        sl, sr = np.zeros(len(t)), np.zeros(len(t))
        for j, m in enumerate(notes):
            f0 = midi(m); pan = 0.5 + 0.35 * np.sin(1.7 * j + m)  # spread the voicing across the stereo field
            vib = 1 + 0.0016 * np.sin(2 * np.pi * (4.3 + 0.3 * j) * t + j)
            amp_note = 1.0 / (1 + 0.15 * j) * (0.75 if m < 45 else 1.0)
            for k in range(1, 7):
                fk = f0 * k
                if fk > 9000: break
                ak = amp_note * k ** -1.6 * np.exp(-fk / cut)
                for det in (-0.0018, 0.0018):  # two slightly detuned voices (chorus)
                    ph = rng.uniform(0, 2 * np.pi); v = ak * np.sin(2 * np.pi * fk * (1 + det) * t * vib + ph)
                    sl += v * (1 - pan) * (1.1 if det < 0 else 0.9); sr += v * pan * (0.9 if det < 0 else 1.1)
        L[s0:s1] += lvl * w * sl; R[s0:s1] += lvl * w * sr
    # slow breathing on the whole bed (no rhythm, so it never competes with speech rhythm)
    tt = np.arange(n) / SR; breath = 1 + 0.08 * np.sin(2 * np.pi * tt / 7.3); L *= breath; R *= breath
    # reverb: FFT convolution with two decorrelated exponentially decaying noise tails (2.8 s), 35 % wet
    m = int(2.8 * SR); tail = np.exp(-np.arange(m) / (0.75 * SR))
    for ch, sd in ((L, 11), (R, 12)):
        ir = np.random.default_rng(sd).standard_normal(m) * tail; ir /= np.sqrt(np.sum(ir ** 2))
        N = 1 << int(np.ceil(np.log2(n + m))); wet = np.fft.irfft(np.fft.rfft(ch, N) * np.fft.rfft(ir, N), N)[:n]
        ch *= 0.65; ch += 0.35 * wet
    fade = np.clip((dur + 1.5 - tt) / 3.0, 0, 1) * np.clip(tt / 1.5, 0, 1); L *= fade; R *= fade
    st = np.stack([L, R], 1); st /= (np.abs(st).max() or 1); return st * 10 ** (-6 / 20)

def main(log, out):
    Lg = json.load(open(log)); st = render(Lg['beats'], Lg['duration'])
    pcm = (np.clip(st, -1, 1) * 32767).astype('<i2')
    with wave.open(out, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
    print(f'{out}: {len(st) / SR:.1f} s, {len(segments(Lg["beats"]))} chord segments')

if __name__ == '__main__': main(sys.argv[1], sys.argv[2])
