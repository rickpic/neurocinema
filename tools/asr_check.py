"""Intelligibility oracle: transcribe each WAV with local Whisper (MLX) and compute WER against the script.
usage: asr_check.py SPEC_JSON SPEECH_DIR [--out report.json]"""
import json, os, re, sys, unicodedata, argparse
SNAP = os.path.expanduser('~/NeuroCinema/runtime/omnivoice/hf/hub/models--mlx-community--whisper-large-v3-turbo/snapshots/a4aaeec0636e6fef84abdcbe3544cb2bf7e9f6fb')
LANG = os.environ.get('ASR_LANG', 'it')  # 'en' for the English cuts
NUM_EN = {'0':'zero','1':'one','2':'two','3':'three','4':'four','5':'five','6':'six','7':'seven','8':'eight','9':'nine','10':'ten'}
NUM = {'0':'zero','1':'uno','2':'due','3':'tre','4':'quattro','5':'cinque','6':'sei','7':'sette','8':'otto','9':'nove','10':'dieci'}
def norm(s):
    s = unicodedata.normalize('NFKD', s.lower()); s = ''.join(c for c in s if not unicodedata.combining(c))
    s = re.sub(r"[’'`]", ' ', s); s = re.sub(r'[^a-z0-9 ]+', ' ', s)
    m = NUM_EN if LANG == 'en' else NUM
    return [m.get(w, w) for w in s.split()]
def wer(ref, hyp):
    d = list(range(len(hyp) + 1))
    for i, r in enumerate(ref, 1):
        p, d[0] = d[0], i
        for j, h in enumerate(hyp, 1):
            p, d[j] = d[j], min(d[j] + 1, d[j-1] + 1, p + (r != h))
    return d[-1] / max(1, len(ref))
_model = None
def transcribe(path):
    global _model
    from mlx_audio.stt.utils import load_model
    if _model is None: _model = load_model(SNAP)
    r = _model.generate(path, language=LANG)
    return r.text.strip()
if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('spec'); ap.add_argument('dir'); ap.add_argument('--out'); a = ap.parse_args()
    rows = []
    for u in json.load(open(a.spec, encoding='utf-8')):
        w = os.path.join(a.dir, u['id'] + '.wav')
        if not os.path.exists(w): continue
        hyp = transcribe(w); e = wer(norm(u['text']), norm(hyp)); rows.append({'id': u['id'], 'wer': round(e, 3), 'hyp': hyp})
        print(f"{u['id']:>10}  WER {e:5.1%}  {hyp[:90]}")
    words = sum(len(norm(u['text'])) for u in json.load(open(a.spec, encoding='utf-8')) if any(r['id']==u['id'] for r in rows))
    tot = sum(r['wer'] * len(norm(next(u['text'] for u in json.load(open(a.spec, encoding='utf-8')) if u['id']==r['id']))) for r in rows) / max(1, words)
    print(f'WER totale {tot:.1%}  (frasi {len(rows)}, peggiore {max(r["wer"] for r in rows):.1%})')
    if a.out: json.dump({'wer_total': tot, 'rows': rows}, open(a.out, 'w'), ensure_ascii=False, indent=1)
