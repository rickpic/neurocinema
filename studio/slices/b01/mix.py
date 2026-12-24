"""B01 audio: narration stems placed at the beat cues from the render log, plus a quiet data sonification.

Sonification mapping (explicit, documented in the video README): a soft pad (110 Hz + 165 Hz + 220 Hz, slow attack)
whose gain is proportional to the area |det| of the current map (normalised by the largest |det| in the log), so it fades out
exactly at the singular frames (A at t = 0.5, M at s = 0.5) and returns afterwards; its timbre brightens (2nd partial up) while det < 0, i.e. orientation reversed.
A short soft chime marks each singularity. Pad level about -26 dB under the narration peak. Not music.

Usage: python3 -I mix.py <render_log.json> <out.wav> [music.wav]   (48 kHz stereo 24-bit PCM; loudness is set later by ffmpeg loudnorm)
"""
import json, sys, wave
import numpy as np

SR = 48000

def read(path):
    with wave.open(path) as w:
        sr = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), dtype='<i2').astype(np.float64) / 32768
    if sr != SR:  # linear resampling is enough for speech at 24 -> 48 kHz (integer ratio, then a gentle low-pass)
        n = int(round(len(x) * SR / sr)); x = np.interp(np.arange(n) * sr / SR, np.arange(len(x)), x)
        k = np.hanning(9); x = np.convolve(x, k / k.sum(), mode='same')
    return x

def main(log_path, out_path):
    L = json.load(open(log_path)); base = __import__('os').path.abspath(__import__('os').path.join(__import__('os').path.dirname(__file__), '..', '..'))  # studio/
    n = int(L['duration'] * SR) + SR; voice = np.zeros(n)
    for a in L['audio']:
        x = read(f"{base}/{a['file']}"); i = int(round(a['at'] * SR)); voice[i:i + len(x)] += x[:n - i]
    # per-sample |det| and sign from the frame log (piecewise linear between frames)
    F = L['frames']; ts = np.array([f['s'] for f in F]); d = np.array([f['det_label'] for f in F]); fade = np.array([f['fade'] for f in F])
    tt = np.arange(n) / SR; area = np.interp(tt, ts, np.abs(d)); neg = np.interp(tt, ts, (d < 0).astype(float)); fd = np.interp(tt, ts, fade)
    g = np.convolve(area / max(1.0, np.abs(d).max()) * fd, np.ones(int(0.08 * SR)) / int(0.08 * SR), mode='same')  # 80 ms smoothing
    env_in = np.minimum(1, tt / 2.0); env_out = np.clip((L['duration'] + 0.6 - tt) / 1.5, 0, 1)
    ph = 2 * np.pi * tt
    pad = (np.sin(ph * 110) + 0.55 * np.sin(ph * 165 * (1 + 0.004 * np.sin(ph * 0.21))) + 0.35 * (1 - neg) * np.sin(ph * 220) + 0.35 * neg * np.sin(ph * 247.5))
    pad *= 0.05 * g * env_in * env_out
    # chime at the singular frame: two partials, exponential decay
    chime = np.zeros(n)
    for c0 in L.get('singular_s', [L['collapse_s']]):
        k = tt >= c0; tc = tt[k] - c0
        chime[k] += 0.06 * np.exp(-tc / 0.9) * (np.sin(2 * np.pi * 880 * tc) + 0.4 * np.sin(2 * np.pi * 1320 * tc)) * np.minimum(1, tc / 0.004)
    bed = pad + chime
    music = np.zeros(n)
    if len(sys.argv) > 3:  # optional underscore stem (music.py), ducked harder than the bed so speech stays on top
        with wave.open(sys.argv[3]) as w:
            mz = np.frombuffer(w.readframes(w.getnframes()), '<i2').astype(np.float64).reshape(-1, 2) / 32768
        music = mz[:n].mean(1) if len(mz) >= n else np.pad(mz.mean(1), (0, n - len(mz)))
    # light ducking of the bed under the voice (sidechain on a 120 ms RMS envelope)
    win = int(0.12 * SR); rms = np.sqrt(np.convolve(voice ** 2, np.ones(win) / win, mode='same')); bed *= 1 - 0.5 * np.clip(rms / 0.08, 0, 1)
    sm = int(0.35 * SR); duck = np.convolve(np.clip(rms / 0.05, 0, 1), np.ones(sm) / sm, mode='same')  # slower release: no pumping
    music *= 0.50 * (1 - 0.72 * duck); bed += music
    L_ch = voice + bed * 0.9; R_ch = voice + bed * 1.0  # pad very slightly right of centre, voice centred
    st = np.stack([L_ch, R_ch], 1); peak = np.abs(st).max(); st = st / peak * 0.7
    pcm = (np.clip(st, -1, 1) * (2 ** 23 - 1)).astype('<i4')
    b24 = pcm.reshape(-1).view(np.uint8).reshape(-1, 4)[:, :3].tobytes()  # little-endian low 3 bytes = 24-bit PCM
    with wave.open(out_path, 'wb') as w: w.setnchannels(2); w.setsampwidth(3); w.setframerate(SR); w.writeframes(b24)
    print(f'{out_path}: {n / SR:.2f} s, voice cues {len(L["audio"])}, chimes at {L.get("singular_s")}')

if __name__ == '__main__': main(sys.argv[1], sys.argv[2])
