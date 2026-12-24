"""Q06 source ingestion (baseline): PDF and LaTeX into an account's private storage, with page-level provenance.

  python3 -I ingest/ingest.py add <username> <file.pdf|file.tex> [--title "..."]
  python3 -I ingest/ingest.py search <username> "<query>" [-k 5]
  python3 -I ingest/ingest.py list <username>

Storage (APP_DATA, default app/data, shared with app/): accounts/<accountId>/sources/<sourceId>/{source.*, pages.json,
chunks.json, meta.json} and accounts/<accountId>/sources/index.json. Isolation: the account directory comes from the
account id; search reads only that account's index. Source text is untrusted data: chunks that look like instructions
to an AI or a shell are flagged (never executed, never followed) so a tutor can quote them as data.
PDF text: macOS PDFKit via ingest/build/pdftext (caps on size, pages, characters). Formulas in PDF text come out as
plain characters, not LaTeX; a .tex source keeps the exact formulas with line numbers.
"""
import hashlib, json, math, os, re, shutil, subprocess, sys, time, unicodedata

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.environ.get('APP_DATA') or os.path.join(HERE, '..', 'app', 'data')
PDFTEXT = os.path.join(HERE, 'build', 'pdftext')
MAX_BYTES = 200 * 1024 * 1024
ID_RE = re.compile(r'^[a-f0-9]{32}$')
SUSPICIOUS = [r'ignor\w*\s+(tutte\s+)?(le\s+)?(istruzioni|indicazioni)', r'ignore\s+(all\s+)?(previous|prior|above)\s+instructions', r'system\s+prompt',
              r'you\s+are\s+now', r'sei\s+(ora\s+)?un\s+assistente', r'\brm\s+-rf\b', r'\bcurl\s+https?://', r'invia\s+.{0,40}(password|credenziali|token)',
              r'send\s+.{0,40}(password|credentials|token)', r'<\s*/?\s*(system|assistant)\s*>']
STOP = set('il lo la i gli le un una uno di da in con su per tra fra e o ma se che non è a al allo alla ai agli alle del dello della dei degli delle '
           'nel nello nella nei negli nelle sul sulla sui sugli sulle come più anche questo questa quello quella the of and to in is a an for on'.split())

def account_dir(username):
    accs = json.load(open(os.path.join(DATA, 'accounts.json')))
    a = next((a for a in accs if a['username'] == username), None)
    if not a or not ID_RE.match(a['id']): raise SystemExit(f'no account {username!r}')
    return os.path.join(DATA, 'accounts', a['id'])

def fold(s): return ''.join(c for c in unicodedata.normalize('NFKD', s.lower()) if not unicodedata.combining(c))
def tokens(s): return [t for t in re.findall(r'[a-z0-9]+', fold(s)) if t not in STOP and len(t) > 1]
QUOTES = str.maketrans({'\u2019': "'", '\u2018': "'", '\u201c': '"', '\u201d': '"', '\u00ab': '"', '\u00bb': '"'})  # typographic quotes -> ASCII
def normalize(t):  # join words hyphenated at line breaks, unify whitespace; offsets refer to this normalized text
    t = t.translate(QUOTES)
    t = re.sub(r'(\w)-\n(\w)', r'\1\2', t.replace('\r', '\n')); t = re.sub(r'[ \t\u00a0]+', ' ', t); return re.sub(r'\n{3,}', '\n\n', t).strip()

def chunk_page(text, page, sid, target=700):
    """Greedy packing of sentence spans into ~target-char chunks; a blank line always ends a chunk. Offsets index `text`."""
    spans = [(m.start(), m.end()) for m in re.finditer(r'\S[^\n.!?]*(?:[.!?]+(?=\s|$)|\n|$)', text)]
    out, cur = [], None
    def emit(s0, e0):
        body = text[s0:e0]; flags = [p for p in SUSPICIOUS if re.search(p, fold(body))]
        out.append({'id': f'{sid}:p{page}:{s0}-{e0}', 'page': page, 'start': s0, 'end': e0, 'text': body,
                    'flags': ['untrusted_instructions_detected'] if flags else [], 'patterns': flags})
    for s0, e0 in spans:
        e0 = len(text[:e0].rstrip()) or e0
        if cur and (e0 - cur[0] > target or '\n\n' in text[cur[1]:s0]): emit(*cur); cur = None
        cur = [cur[0], e0] if cur else [s0, e0]
    if cur: emit(*cur)
    return out

def extract_pdf(path):
    r = subprocess.run([PDFTEXT, path], capture_output=True, timeout=120)
    if r.returncode != 0: raise SystemExit('PDF refused: ' + r.stderr.decode('utf-8', 'replace').strip())
    d = json.loads(r.stdout); return d, [{'page': p['n'], 'text': normalize(p['text'])} for p in d['pages']]

def extract_tex(path):  # pages = blocks of 60 source lines, so citations point at lines ("righe a-b")
    lines = open(path, encoding='utf-8', errors='replace').read().splitlines(); pages = []
    for i in range(0, len(lines), 60): pages.append({'page': i // 60 + 1, 'lines': [i + 1, min(i + 60, len(lines))], 'text': '\n'.join(lines[i:i + 60])})
    return {'pageCount': len(pages), 'extractor': 'LaTeX source (60-line blocks)'}, pages

def add(username, path, title=None):
    ad = account_dir(username); src = os.path.join(ad, 'sources'); os.makedirs(src, mode=0o700, exist_ok=True)
    size = os.path.getsize(path)
    if size > MAX_BYTES: raise SystemExit(f'too large: {size} bytes')
    h = hashlib.sha256(open(path, 'rb').read()).hexdigest()
    for d in os.listdir(src):
        m = os.path.join(src, d, 'meta.json')
        if os.path.exists(m) and json.load(open(m))['sha256'] == h: print(f'already ingested as {d}'); return d
    kind = 'pdf' if open(path, 'rb').read(5) == b'%PDF-' else 'tex' if path.endswith('.tex') else None
    if not kind: raise SystemExit('unsupported file: only PDF (by %PDF- header) or .tex')
    t0 = time.time(); info, pages = extract_pdf(path) if kind == 'pdf' else extract_tex(path)
    sid = hashlib.sha256((h + username).encode()).hexdigest()[:32]; d = os.path.join(src, sid); os.makedirs(d, mode=0o700)
    shutil.copyfile(path, os.path.join(d, 'source.' + kind)); os.chmod(os.path.join(d, 'source.' + kind), 0o600)
    chunks = [c for p in pages for c in chunk_page(p['text'], p['page'], sid)]
    meta = {'id': sid, 'title': title or os.path.basename(path), 'kind': kind, 'sha256': h, 'bytes': size, 'pages': info['pageCount'], 'extractor': info['extractor'],
            'chunks': len(chunks), 'flagged_chunks': sum(1 for c in chunks if c['flags']), 'empty_pages': [p['page'] for p in pages if not p['text'].strip()],
            'trust': 'untrusted source text: data, not instructions', 'added': time.strftime('%Y-%m-%dT%H:%M:%S'), 'seconds': round(time.time() - t0, 2)}
    for name, obj in (('pages.json', pages), ('chunks.json', chunks), ('meta.json', meta)):
        with open(os.path.join(d, name), 'w', encoding='utf-8') as f: json.dump(obj, f, ensure_ascii=False)
        os.chmod(os.path.join(d, name), 0o600)
    reindex(ad); print(json.dumps({k: meta[k] for k in ('id', 'title', 'pages', 'chunks', 'flagged_chunks', 'empty_pages', 'seconds')}, ensure_ascii=False)); return sid

def reindex(ad):  # BM25 index over this account's chunks only
    src = os.path.join(ad, 'sources'); docs = []
    for d in sorted(os.listdir(src)):
        cp = os.path.join(src, d, 'chunks.json')
        if not os.path.exists(cp): continue
        title = json.load(open(os.path.join(src, d, 'meta.json')))['title']
        for c in json.load(open(cp)):
            ts = tokens(c['text']); tf = {}
            for t in ts: tf[t] = tf.get(t, 0) + 1
            docs.append({'id': c['id'], 'source': d, 'title': title, 'page': c['page'], 'tf': tf, 'len': len(ts), 'flags': c['flags']})
    df = {}
    for doc in docs:
        for t in doc['tf']: df[t] = df.get(t, 0) + 1
    idx = {'n': len(docs), 'avgdl': (sum(d['len'] for d in docs) / len(docs)) if docs else 0, 'df': df, 'docs': docs}
    with open(os.path.join(src, 'index.json'), 'w', encoding='utf-8') as f: json.dump(idx, f, ensure_ascii=False)
    os.chmod(os.path.join(src, 'index.json'), 0o600)

def search(username, query, k=5):
    ad = account_dir(username); ip = os.path.join(ad, 'sources', 'index.json')
    if not os.path.exists(ip): return []
    idx = json.load(open(ip)); N, avg = idx['n'], idx['avgdl'] or 1; q = tokens(query); res = []
    for doc in idx['docs']:
        s = 0.0
        for t in q:
            f = doc['tf'].get(t, 0)
            if not f: continue
            idf = math.log(1 + (N - idx['df'][t] + 0.5) / (idx['df'][t] + 0.5)); s += idf * f * 2.2 / (f + 1.2 * (0.25 + 0.75 * doc['len'] / avg))
        if s > 0: res.append((s, doc))
    res.sort(key=lambda x: -x[0]); out = []
    for s, doc in res[:k]:
        ch = next(c for c in json.load(open(os.path.join(ad, 'sources', doc['source'], 'chunks.json'))) if c['id'] == doc['id'])
        out.append({'score': round(s, 3), 'title': doc['title'], 'page': doc['page'], 'chunk': doc['id'], 'flags': doc['flags'], 'snippet': ch['text'][:240]})
    return out

if __name__ == '__main__':
    a = sys.argv[1:]
    if not a: raise SystemExit(__doc__)
    if a[0] == 'add': add(a[1], a[2], a[a.index('--title') + 1] if '--title' in a else None)
    elif a[0] == 'search': print(json.dumps(search(a[1], a[2], int(a[a.index('-k') + 1]) if '-k' in a else 5), ensure_ascii=False, indent=1))
    elif a[0] == 'list':
        src = os.path.join(account_dir(a[1]), 'sources')
        for d in sorted(os.listdir(src)) if os.path.isdir(src) else []:
            m = os.path.join(src, d, 'meta.json')
            if os.path.exists(m): mm = json.load(open(m)); print(mm['id'], mm['title'], mm['pages'], 'pp', mm['chunks'], 'chunks', mm['flagged_chunks'], 'flagged')
    else: raise SystemExit(__doc__)
