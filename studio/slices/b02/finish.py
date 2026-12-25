"""B02 finishing: narration placed at the beats' real start times (scene log), WebVTT captions from the word timings,
EBU R128 loudness, and the master MP4 with a soft subtitle track. No music (dense derivation: voice and formulas first).
  python3 -I finish.py <scene_log.json> <speech_dir> <video_no_audio.mp4> <out_dir>
"""
import json, os, re, subprocess, sys, wave
import numpy as np

SR = 48000
def read(p):
    with wave.open(p) as w: sr = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), '<i2').astype(np.float64) / 32768
    n = int(round(len(x) * SR / sr)); return np.interp(np.arange(n) * sr / SR, np.arange(len(x)), x)
def ts(t): h, r = divmod(max(0, t), 3600); m, s = divmod(r, 60); return f'{int(h):02d}:{int(m):02d}:{s:06.3f}'

def main(log, speech, video, out):
    L = json.load(open(log)); here = os.path.dirname(os.path.abspath(__file__)); lang = L.get('lang', 'it')
    N = {n['id']: n for n in json.load(open(os.path.join(here, 'narration_en.json' if lang == 'en' else 'narration.json')))}
    stem = 'b02_cyclic_integration' if lang == 'en' else 'b02_integrazione_ciclica'
    if L.get('format') == 'vertical': stem += '_9x16'
    n = int((L['duration'] + 1) * SR); voice = np.zeros(n); cues = []
    for b in L['beats']:
        x = read(os.path.join(speech, b['id'] + '.wav')); i = int(round(b['say'] * SR)); voice[i:i + len(x)] += x[:n - i]
        meta = json.load(open(os.path.join(speech, b['id'] + '.json'))); toks = N[b['id']]['text'].split(' '); W = meta['words']
        if len(W) != len(toks): raise SystemExit(f"word/token mismatch {b['id']}")
        s0 = 0; sent = []
        for k, t in enumerate(toks):
            if re.search(r'[.?!]$', t) or k == len(toks) - 1: sent.append((s0, k)); s0 = k + 1
        for j, (a, z) in enumerate(sent):
            st = b['say'] + W[a]['t0'] - 0.12; en = b['say'] + W[sent[j + 1][0]]['t0'] - 0.12 if j + 1 < len(sent) else b['say'] + meta['duration'] + 0.4
            cues.append((st, en, ' '.join(toks[a:z + 1])))
    os.makedirs(out, exist_ok=True); vl, vr = voice.copy(), voice.copy()
    mus = os.path.join(os.path.dirname(log), 'music.wav')
    if os.path.exists(mus):  # optional underscore (music_b02.py), ducked under the voice with a slow release
        with wave.open(mus) as w: mz = np.frombuffer(w.readframes(w.getnframes()), '<i2').astype(np.float64).reshape(-1, 2) / 32768
        mz = mz[:n] if len(mz) >= n else np.pad(mz, ((0, n - len(mz)), (0, 0)))
        win = int(0.12 * SR); rms = np.sqrt(np.convolve(voice ** 2, np.ones(win) / win, mode='same')); sm = int(0.35 * SR)
        duck = np.convolve(np.clip(rms / 0.05, 0, 1), np.ones(sm) / sm, mode='same'); g = 0.5 * (1 - 0.72 * duck)
        vl += mz[:, 0] * g; vr += mz[:, 1] * g
    st = np.stack([vl, vr], 1); st = st / (np.abs(st).max() or 1) * 0.7
    raw = os.path.join(out, 'mix.wav')
    with wave.open(raw, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(st, -1, 1) * 32767).astype('<i2').tobytes())
    vtt = os.path.join(out, f'{stem}.{lang}.vtt')
    with open(vtt, 'w', encoding='utf-8') as f:
        f.write(f'WEBVTT\nKind: captions\nLanguage: {lang}\n\n')
        for k, (a, z, t) in enumerate(cues, 1): f.write(f'{k}\n{ts(a)} --> {ts(z)}\n{t}\n\n')
    norm = os.path.join(out, 'mix_norm.wav'); mp4 = os.path.join(out, f'{stem}.mp4')
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', raw, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '48000', norm], check=True)
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', video, '-i', norm, '-i', vtt, '-map', '0:v', '-map', '1:a', '-map', '2:s', '-c:v', 'libx264', '-preset', 'slow', '-crf', '18',
                    '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '192k', '-c:s', 'mov_text',
                    '-metadata:s:s:0', 'language=' + ('eng' if lang == 'en' else 'ita'), '-shortest', '-movflags', '+faststart', mp4], check=True)
    ov = sum(1 for i in range(1, len(cues)) if cues[i][0] < cues[i - 1][1] - 1e-6)
    print(f'{mp4}: {len(cues)} caption cues (overlaps {ov}), voice cues {len(L["beats"])}')

if __name__ == '__main__': main(*sys.argv[1:5])
