"""Italian speech with OmniVoice (k2-fsa, VoiceStudio's default engine) on Apple MLX, with phoneme timing for lip-sync.

Engine: mlx-audio 0.6.13 (MIT) + mlx-community/OmniVoice-bf16 at revision 8fb0b75 (the revision VoiceStudio reviews).
The weights are NON-COMMERCIAL (CC-BY-NC): fine for Phase 0 research, to be re-examined before any commercial use.
Voice: designed from attributes by default. --ref-audio clones a voice ONLY with the speaker's explicit consent (recorded in the
meta and in DECISIONS.md); the reference stays local and is never sent anywhere.

OmniVoice outputs no timings. They come from the Kokoro rendition of the same text (tools/tts.py, exact phoneme
durations from the model) mapped onto the OmniVoice audio by DTW on MFCC features (CMVN per utterance, 10 ms hop).
The result is checked afterwards against the independent acoustic oracle (tools/av_sync_check.py).

Usage (avatar/):  <omni-venv>/bin/python -I tools/tts_omnivoice.py build/speech/utterances.json build/speech_omni \
                  [--kokoro build/speech] [--instruct "male, young adult, low pitch"] [--seed 7] [--steps 32]
Writes <id>.wav (24 kHz mono, 16-bit) and <id>.json in the same format as tools/tts.py (timeline, words, duration).
"""
import argparse, json, os, sys, time, wave
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'tools'))
from scipy.signal import resample_poly
from scipy.fft import rfft, dct

SNAP = os.environ.get('OMNIVOICE_MLX_MODEL', '')
SR_OUT = 24000

def loudness_env(x, sr, hop=0.01, win=0.03):
    """RMS level in dB (100 Hz), for loudness-driven jaw amplitude in web/js/avatar/visemes.js."""
    h, n = int(hop * sr), int(win * sr); xp = np.pad(np.asarray(x, dtype=np.float64), (n // 2, n // 2))
    return [round(float(10 * np.log10(np.mean(xp[s:s + n] ** 2) + 1e-10)), 1) for s in range(0, len(x), h)]

def read_wav(p):
    with wave.open(p, 'rb') as w:
        sr, n, ch = w.getframerate(), w.getnframes(), w.getnchannels(); a = np.frombuffer(w.readframes(n), '<i2').astype(np.float32) / 32768
    return (a.reshape(-1, ch).mean(1) if ch > 1 else a), sr

def write_wav(p, a, sr):
    a = np.clip(a, -1, 1)
    with wave.open(p, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((a * 32767).astype('<i2').tobytes())

def mfcc(a, sr, hop=0.01, win=0.025, n_mels=40, n_mfcc=13, variant='v1'):
    if sr != 16000: a = resample_poly(a, 16000, sr); sr = 16000
    a = np.append(a[0], a[1:] - 0.97 * a[:-1]); H, W = int(hop * sr), int(win * sr); nfft = 512
    n = 1 + max(0, (len(a) - W) // H); fr = np.stack([a[i * H:i * H + W] for i in range(n)]) * np.hamming(W)
    P = np.abs(rfft(fr, nfft)) ** 2
    mel = lambda f: 2595 * np.log10(1 + f / 700); imel = lambda m: 700 * (10 ** (m / 2595) - 1)
    pts = imel(np.linspace(mel(60), mel(7600), n_mels + 2)); bins = np.floor((nfft + 1) * pts / sr).astype(int)
    fb = np.zeros((n_mels, nfft // 2 + 1))
    for k in range(1, n_mels + 1):
        l, c, r = bins[k - 1], bins[k], bins[k + 1]
        fb[k - 1, l:c] = (np.arange(l, c) - l) / max(c - l, 1); fb[k - 1, c:r] = (r - np.arange(c, r)) / max(r - c, 1)
    E = np.log(P @ fb.T + 1e-10); C = dct(E, type=2, axis=1, norm='ortho')[:, 1:n_mfcc]
    d = np.gradient(C, axis=0)
    # v1: MFCC 1-12 + deltas + log energy. v2: MFCC 1-12 + deltas + delta-deltas, no energy (less speaker/loudness bias)
    F = np.hstack([C, d, np.log(P.sum(1, keepdims=True) + 1e-10)]) if variant == 'v1' else np.hstack([C, d, np.gradient(d, axis=0)])
    return (F - F.mean(0)) / (F.std(0) + 1e-6)

def dtw_path(X, Y, band=0.18):
    """Monotonic DTW (steps (1,1),(1,0),(0,1), diagonal favoured) with a Sakoe-Chiba band relative to the length ratio."""
    n, m = len(X), len(Y); r = m / n; w = int(band * max(n, m)) + 5
    D = np.full((n + 1, m + 1), np.inf); D[0, 0] = 0
    for i in range(1, n + 1):
        c = int(round(i * r)); lo, hi = max(1, c - w), min(m, c + w)
        cost = np.linalg.norm(X[i - 1] - Y[lo - 1:hi], axis=1)
        row = D[i]; prev = D[i - 1]
        for j in range(lo, hi + 1):
            cj = cost[j - lo]; row[j] = cj + min(prev[j - 1] - 0.05 * cj, prev[j], row[j - 1])
    i, j, path = n, m, []
    while i > 0 and j > 0:
        path.append((i - 1, j - 1)); k = np.argmin([D[i - 1, j - 1], D[i - 1, j], D[i, j - 1]])
        i, j = (i - 1, j - 1) if k == 0 else (i - 1, j) if k == 1 else (i, j - 1)
    return path[::-1]

def time_map(path, hop=0.01):  # hop must match the features
    """Kokoro time -> OmniVoice time (piecewise linear through the median OmniVoice frame of every Kokoro frame)."""
    by = {}
    for i, j in path: by.setdefault(i, []).append(j)
    ks = np.array(sorted(by)); vs = np.array([np.median(by[k]) for k in ks]); vs = np.maximum.accumulate(vs)
    return lambda t: float(np.interp(t / hop, ks, vs) * hop)

def load_model():
    import mlx.core as mx
    from transformers import AutoTokenizer
    from mlx_audio.codec.models.higgs_audio.higgs_audio import HiggsAudioTokenizer
    from mlx_audio.tts.models.omnivoice.omnivoice import Model, OmniVoiceConfig
    cfg = OmniVoiceConfig.from_dict(json.load(open(os.path.join(SNAP, 'config.json'))))
    model = Model(cfg); w = model.sanitize(dict(mx.load(os.path.join(SNAP, 'model.safetensors')))); model.load_weights(list(w.items())); mx.eval(model.parameters())
    return mx, model, HiggsAudioTokenizer.from_pretrained(SNAP), AutoTokenizer.from_pretrained(SNAP)

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('spec'); ap.add_argument('out'); ap.add_argument('--kokoro', default='build/speech')
    ap.add_argument('--instruct', default='male, young adult, low pitch'); ap.add_argument('--seed', type=int, default=7); ap.add_argument('--steps', type=int, default=32)
    ap.add_argument('--dur-factor', type=float, default=1.0, help='OmniVoice duration = Kokoro duration x this (was 1.05 before 24/12 pm)')
    ap.add_argument('--ref-audio', default=None, help='24 kHz mono WAV of a consenting speaker (<= 10 s)'); ap.add_argument('--consent', default=None, help='who consented and when (required with --ref-audio)')
    ap.add_argument('--ref-text', default=None, help='transcript of --ref-audio; without it the clone copies the hesitations of the reference (B01 WER 51.7%% -> 11.6%%, 25/12)')
    ap.add_argument('--free-duration', action='store_true', help='let the model choose the duration instead of forcing the Kokoro one (forced durations clip words)')
    ap.add_argument('--seeds', default=None, help='comma-separated seeds: synthesize each line once per seed and keep the take with the lowest Whisper WER (tools/asr_check.py)')
    ap.add_argument('--align', default='v2', choices=['v1', 'v2']); ap.add_argument('--align-only', action='store_true', help='re-align existing audio in out/ without synthesis')
    a = ap.parse_args(); os.makedirs(a.out, exist_ok=True)
    if a.ref_audio and not a.consent: raise SystemExit('--ref-audio requires --consent (the speaker must have agreed explicitly)')
    t0 = time.time(); mx, model, tok, ttok = (None,) * 4 if a.align_only else load_model(); load_s = time.time() - t0
    hop = 0.01 if a.align == 'v1' else 0.005
    for u in json.load(open(a.spec, encoding='utf-8')):
        kj = os.path.join(a.kokoro, u['id'] + '.json'); kw = os.path.join(a.kokoro, u['id'] + '.wav')
        if not (os.path.exists(kj) and os.path.exists(kw)): print('skip (no Kokoro timing reference):', u['id']); continue
        K = json.load(open(kj, encoding='utf-8')); ka, ksr = read_wav(kw)
        if a.align_only:
            audio, _ = read_wav(os.path.join(a.out, u['id'] + '.wav')); old = json.load(open(os.path.join(a.out, u['id'] + '.json'), encoding='utf-8')); synth = old.get('synthSeconds', 0)
        else:
            extra = {}
            if a.ref_audio:  # consented clone: the reference is passed as an array, encoded by the MLX audio tokenizer
                ra, rsr = read_wav(a.ref_audio)
                if rsr != SR_OUT: raise SystemExit(f'reference must be {SR_OUT} Hz mono')
                extra = {'ref_audio': mx.array(ra[: 10 * SR_OUT])}
                if a.ref_text: extra['ref_text'] = a.ref_text
            takes = []; t1 = time.time()
            for sd in ([int(x) for x in a.seeds.split(',')] if a.seeds else [a.seed]):
                mx.random.seed(sd)
                r = next(model.generate(text=u['text'], language=u.get('lang', 'it')[:2], instruct=None if a.ref_audio else a.instruct, num_steps=a.steps, duration_s=None if a.free_duration else K['duration'] * a.dur_factor, tokenizer=tok, text_tokenizer=ttok, **extra))
                x = np.array(r.audio, dtype=np.float32).reshape(-1); x = x / (np.abs(x).max() or 1) * 0.89; wer = None
                if a.seeds:
                    import asr_check, tempfile
                    tf = tempfile.NamedTemporaryFile(suffix='.wav', delete=False).name; write_wav(tf, x, SR_OUT)
                    hyp = asr_check.transcribe(tf); os.unlink(tf); wer = asr_check.wer(asr_check.norm(u['text']), asr_check.norm(hyp))
                    print(f"  {u['id']} seed {sd}: WER {wer:.1%}, {len(x) / SR_OUT:.2f} s", flush=True)
                takes.append((wer if wer is not None else 0, sd, x))
            wer_best, a_seed, audio = min(takes, key=lambda t: (t[0], t[1])); synth = time.time() - t1
        dur = len(audio) / SR_OUT
        path = dtw_path(mfcc(ka, ksr, hop=hop, variant=a.align), mfcc(audio, SR_OUT, hop=hop, variant=a.align)); f = time_map(path, hop=hop)
        timeline = [{**p, 't0': round(f(p['t0']), 4), 't1': round(f(p['t1']), 4)} for p in K['timeline']]
        words = [{**w, 't0': round(f(w['t0']), 4), 't1': round(f(w['t1']), 4)} for w in K.get('words', [])]
        if not a.align_only: write_wav(os.path.join(a.out, u['id'] + '.wav'), audio, SR_OUT)
        meta = {**{k: v for k, v in K.items() if k not in ('timeline', 'words', 'duration', 'synthSeconds', 'env', 'envHop')}, 'id': u['id'], 'text': u['text'],
                'engine': 'omnivoice-mlx (mlx-audio 0.6.13, mlx-community/OmniVoice-bf16@8fb0b75, CC-BY-NC weights)', 'voice': (f'cloned from a consenting speaker ({a.consent})' if a.ref_audio else 'designed: ' + a.instruct),
                'seed': (a_seed if not a.align_only else old.get('seed')), 'asrWer': (round(wer_best, 3) if (not a.align_only and a.seeds) else None), 'refText': bool(a.ref_text), 'freeDuration': a.free_duration, 'steps': a.steps, 'durFactor': a.dur_factor, 'sampleRate': SR_OUT, 'duration': round(dur, 3), 'synthSeconds': round(synth, 2), 'rtf': round(synth / dur, 2),
                'timing': f'Kokoro phoneme timeline mapped by DTW ({a.align}: MFCC+CMVN, {int(hop * 1000)} ms) onto this audio', 'kokoroDuration': K['duration'], 'timeline': timeline, 'words': words, 'env': loudness_env(audio, SR_OUT), 'envHop': 0.01}
        json.dump(meta, open(os.path.join(a.out, u['id'] + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        print(f"{u['id']}: {dur:.2f} s audio (Kokoro {K['duration']:.2f}), synth {synth:.1f} s, RTF {synth / dur:.2f}, DTW path {len(path)}", flush=True)
    print(f'model load {load_s:.1f} s')

if __name__ == '__main__':
    main()
