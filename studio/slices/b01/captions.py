"""B01 WebVTT captions from the render log and the word timings of each narration line.

One cue per sentence, a long sentence split at the comma/colon nearest its middle (same rule as the burned-in
subtitles in render.html, approximated by character count instead of pixel width). Times come from the word
timeline (Kokoro phonemes mapped onto the OmniVoice audio by DTW), so the caption follows the voice, not the beat.

Usage: python3 -I captions.py <render_log.json> <out.vtt>
"""
import json, os, re, sys

MAXC = 2 * 62  # two lines of about 62 characters

def ts(x):
    h, r = divmod(max(0.0, x), 3600); m, s = divmod(r, 60); return f'{int(h):02d}:{int(m):02d}:{s:06.3f}'

def main(log_path, out_path):
    L = json.load(open(log_path)); lang = L.get('lang', 'it'); studio = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
    text = {n['id']: n['text'] for n in json.load(open(os.path.join(studio, 'slices', 'b01', 'narration_en.json' if lang == 'en' else 'narration.json')))}
    cues = []
    for a in L['audio']:
        meta = json.load(open(os.path.join(studio, a['file'][:-4] + '.json'))); toks = text[a['id']].split(' '); W = meta['words']
        if len(W) != len(toks): raise SystemExit(f"word/token mismatch in {a['id']}")
        sent, s0 = [], 0
        for i, t in enumerate(toks):
            if re.search(r'[.?!]$', t) or i == len(toks) - 1: sent.append((s0, i)); s0 = i + 1
        chunks = []
        for i0, i1 in sent:
            if len(' '.join(toks[i0:i1 + 1])) <= MAXC: chunks.append((i0, i1)); continue
            mid = (i0 + i1) / 2; cut = min((j for j in range(i0 + 2, i1 - 1) if re.search(r'[,:;]$', toks[j])), key=lambda j: abs(j - mid), default=int(mid))
            chunks += [(i0, cut), (cut + 1, i1)]
        for k, (i0, i1) in enumerate(chunks):
            start = a['at'] + W[i0]['t0'] - 0.12
            end = a['at'] + W[chunks[k + 1][0]]['t0'] - 0.12 if k + 1 < len(chunks) else a['at'] + a['dur'] + 0.4
            cues.append((start, end, ' '.join(toks[i0:i1 + 1])))
    with open(out_path, 'w', encoding='utf-8') as f:
        f.write(f'WEBVTT\nKind: captions\nLanguage: {lang}\n\n')
        for n, (a, b, t) in enumerate(cues, 1): f.write(f'{n}\n{ts(a)} --> {ts(b)}\n{t}\n\n')
    ov = [i for i in range(1, len(cues)) if cues[i][0] < cues[i - 1][1] - 1e-6]
    print(f'{out_path}: {len(cues)} cues, overlaps {len(ov)}, last ends {cues[-1][1]:.2f} s')
    return not ov

if __name__ == '__main__': sys.exit(0 if main(sys.argv[1], sys.argv[2]) else 1)
