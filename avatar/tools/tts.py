"""Local Italian TTS with exact phoneme timing.

Kokoro-82M (Apache-2.0) via kokoro-onnx (MIT). The ONNX graph is patched once to also output the duration
predictor result (/encoder/Clip_output_0), so phoneme start/end times come from the synthesizer itself.
Usage: tools/.venv/bin/python -I tools/tts.py utterances.json out_dir
utterances.json: [{"id": "...", "text": "...", "voice": "im_nicola", "speed": 1.0, "lang": "it"}]
Writes <id>.wav (24 kHz mono, 16-bit) and <id>.json (phonemes, words, durations).
"""
import json, os, sys, wave, re, time
import tempfile
import numpy as np
import espeakng_loader
# espeak-ng cannot open a data path containing spaces (this project lives under "Application Support"):
# expose the bundled data through a space-free symlink in the system temp dir.
_link = os.path.join(tempfile.gettempdir(), 'nc-espeak-ng-data')
_target = espeakng_loader.get_data_path()
# re-point a stale link (e.g. left by a copy of the project in another folder, or a dangling one)
if os.path.islink(_link) and os.readlink(_link) != _target: os.unlink(_link)
if not os.path.lexists(_link): os.symlink(_target, _link)
os.environ['ESPEAK_DATA_PATH'] = _link
import onnx, onnxruntime as ort
from kokoro_onnx.tokenizer import Tokenizer

HERE = os.path.dirname(os.path.abspath(__file__))
MODELS = os.path.join(os.environ.get('GABRIELE_RUNTIME') or os.path.join(HERE, '..'), 'build', 'models')  # D82: plugin runtime folder
SRC = os.path.join(MODELS, 'kokoro-v1.0.onnx')
DUR = os.path.join(MODELS, 'kokoro-v1.0-dur.onnx')
SR = 24000

def loudness_env(x, sr, hop=0.01, win=0.03):
    """RMS level in dB (100 Hz), for loudness-driven jaw amplitude in web/js/avatar/visemes.js."""
    h, n = int(hop * sr), int(win * sr); xp = np.pad(np.asarray(x, dtype=np.float64), (n // 2, n // 2))
    return [round(float(10 * np.log10(np.mean(xp[s:s + n] ** 2) + 1e-10)), 1) for s in range(0, len(x), h)]

def patched_model():
    if not os.path.exists(DUR):
        m = onnx.load(SRC)
        vi = onnx.helper.make_tensor_value_info('/encoder/Clip_output_0', onnx.TensorProto.FLOAT, None)
        m.graph.output.append(vi)
        onnx.save(m, DUR)
    return DUR

def write_wav(path, audio):
    a = np.clip(audio, -1, 1)
    with wave.open(path, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((a * 32767).astype('<i2').tobytes())

def align_words(ph_words, src):
    """Monotonic alignment of phonemised words to the written words when espeak splits or merges them
    (e.g. "NeuroCinema" -> two phoneme words, "l'altro" -> one). Moves: 1:1, 2:1 (two phoneme words form one written
    word), 1:2 (one phoneme word covers two written words). Cost: mismatch of phoneme vs letter length."""
    n, m = len(ph_words), len(src)
    if n == m:
        for w, s in zip(ph_words, src): w['w'] = s
        return ph_words
    L = lambda k: len(re.sub(r"[ˈˌː]", '', ph_words[k]['ph']))
    INF = 1e9; D = [[INF] * (m + 1) for _ in range(n + 1)]; B = [[None] * (m + 1) for _ in range(n + 1)]; D[0][0] = 0
    for i in range(n + 1):
        for j in range(m + 1):
            if D[i][j] >= INF: continue
            for di, dj in ((1, 1), (2, 1), (1, 2)):
                a, b = i + di, j + dj
                if a > n or b > m: continue
                lp = sum(L(k) for k in range(i, a)); ls = sum(len(src[k]) for k in range(j, b))
                c = D[i][j] + abs(lp - ls) / max(ls, 1) + (0.0 if (di, dj) == (1, 1) else 0.6)
                if c < D[a][b]: D[a][b] = c; B[a][b] = (i, j)
    if D[n][m] >= INF: return ph_words  # leave unlabelled: the player then shows plain subtitles
    out, i, j = [], n, m
    while (i, j) != (0, 0):
        pi, pj = B[i][j]; grp = ph_words[pi:i]
        if j - pj == 1: out.append({'ph': ' '.join(g['ph'] for g in grp), 't0': grp[0]['t0'], 't1': grp[-1]['t1'], 'w': src[pj]})
        else:  # one phoneme word over two written words: split its time by letter count
            g = grp[0]; a, b = src[pj], src[pj + 1]; tm = g['t0'] + (g['t1'] - g['t0']) * len(a) / (len(a) + len(b))
            out.append({'ph': g['ph'], 't0': tm, 't1': g['t1'], 'w': b}); out.append({'ph': g['ph'], 't0': g['t0'], 't1': tm, 'w': a})
        i, j = pi, pj
    return out[::-1]

def main(spec_path, out_dir):
    os.makedirs(out_dir, exist_ok=True)
    sess = ort.InferenceSession(patched_model(), providers=['CPUExecutionProvider'])
    voices = np.load(os.path.join(MODELS, 'voices-v1.0.bin'))
    tok = Tokenizer()
    vocab = tok.vocab  # phoneme char -> id
    inv = {v: k for k, v in vocab.items()}
    for u in json.load(open(spec_path, encoding='utf-8')):
        t0 = time.time()
        text = u['text']; voice = voices[u.get('voice', 'im_nicola')]; speed = float(u.get('speed', 1.0))
        phon = tok.phonemize(text, u.get('lang', 'it'))
        # split long inputs at punctuation (<= 500 tokens per batch)
        parts = [p.strip() for p in re.split(r'(?<=[.!?;:])\s+', phon) if p.strip()]
        audio_all, phonemes, t_off = [], [], 0.0
        for part in parts:
            ids = tok.tokenize(part)[:500]
            style = voice[len(ids)]
            out = sess.run(None, {'tokens': np.array([[0, *ids, 0]], dtype=np.int64), 'style': style.astype(np.float32), 'speed': np.ones(1, dtype=np.float32) * speed})
            audio, dur = out[0].astype(np.float32), out[1].reshape(-1).astype(np.float64)
            spu = len(audio) / dur.sum()  # samples per duration unit (expected ~600)
            t = 0.0
            for k, d in enumerate(dur):
                ch = '' if k == 0 or k == len(dur) - 1 else inv.get(ids[k - 1], '?')
                st, en = t_off + t * spu / SR, t_off + (t + d) * spu / SR
                if ch: phonemes.append({'p': ch, 't0': round(st, 4), 't1': round(en, 4)})
                t += d
            audio_all.append(audio); t_off += len(audio) / SR
            # short pause between sentences
            gap = np.zeros(int(0.12 * SR), dtype=np.float32); audio_all.append(gap); t_off += len(gap) / SR
        audio = np.concatenate(audio_all)
        # words: group phoneme chars separated by spaces / punctuation
        words, cur = [], None
        for p in phonemes:
            if p['p'] in ' .,!?;:—…"«»()':
                if cur: words.append(cur); cur = None
                continue
            if not cur: cur = {'ph': '', 't0': p['t0'], 't1': p['t1']}
            cur['ph'] += p['p']; cur['t1'] = p['t1']
        if cur: words.append(cur)
        src_words = re.findall(r"[\wàèéìòóùÀÈÉÌÒÙ']+", text)
        words = align_words(words, src_words)
        peak = float(np.abs(audio).max()) or 1.0
        audio = audio / peak * 0.89
        write_wav(os.path.join(out_dir, u['id'] + '.wav'), audio)
        meta = {'id': u['id'], 'text': text, 'kind': u.get('kind', 'ai_inference'), 'lang': u.get('lang', 'it'), 'phonemes_ipa': phon, 'voice': u.get('voice', 'im_nicola'), 'speed': speed, 'sampleRate': SR,
                'duration': round(len(audio) / SR, 3), 'samplesPerDurationUnit': round(spu, 2), 'timeline': phonemes, 'words': words,
                'engine': 'Kokoro-82M v1.0 ONNX (Apache-2.0) via kokoro-onnx 0.4.7 (MIT); espeak-ng phonemizer (GPL-3, separate library)',
                'synthSeconds': round(time.time() - t0, 3), 'env': loudness_env(audio, SR), 'envHop': 0.01}
        json.dump(meta, open(os.path.join(out_dir, u['id'] + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        print(u['id'], meta['duration'], 's audio,', meta['synthSeconds'], 's synth, spu', meta['samplesPerDurationUnit'], 'words', len(words), '/', len(src_words))

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
