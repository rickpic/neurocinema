"""Score B01 learning-test results (D86). usage: python3 -I score.py [results_dir] (default ../../build/learning_test/b01)
Item score 0/1: choice correct; numeric items need det (±0.01), factor (±0.01) and orientation all right (partial credit reported apart).
Primary outcome: delayed score (form C) by arm; also immediate (B), gain over pre-test (A), transfer item, confidence calibration.
With n <= 12 this is a pilot: report means, Hedges g with a bootstrap 95% CI, no p-values as evidence."""
import json, sys, glob, os, random, statistics as st
here = os.path.dirname(os.path.abspath(__file__)); quiz = json.load(open(os.path.join(here, 'quiz.json')))
d = sys.argv[1] if len(sys.argv) > 1 else os.path.join(here, '..', '..', 'build', 'learning_test', 'b01')
num = lambda s: float(str(s).replace(',', '.').replace('−', '-')) if str(s).strip() not in ('', None) else None
def item_score(it, a):
    if not a: return 0, 0
    if it['type'] == 'choice': return int(a.get('choice') != '' and int(a['choice']) == it['key']), None
    k = it['key']; okd = num(a.get('det')) is not None and abs(num(a['det']) - k['det']) <= 0.01
    fk = k.get('area_factor', k.get('volume_factor')); okf = num(a.get('f')) is not None and abs(num(a['f']) - fk) <= 0.01
    okv = a.get('v') == (k.get('verso') or k.get('mano'))
    return int(okd and okf and okv), (okd + okf + okv) / 3
P = {}
for f in glob.glob(os.path.join(d, 'P*_*.json')):
    r = json.load(open(f)); p = P.setdefault(r['code'], {'arm': r.get('arm')})
    for F, ans in r.get('answers', {}).items():
        sc = [item_score(it, ans.get(it['id'])) for it in quiz[F]]
        p[F] = sum(s for s, _ in sc); p[F + '_transfer'] = sc[-1][0]
    if r.get('ratings'): p['ratings'] = r['ratings']
    if r.get('material'): p['material'] = r['material']
def hedges(a, b):
    if len(a) < 2 or len(b) < 2: return None
    sp = (((len(a) - 1) * st.variance(a) + (len(b) - 1) * st.variance(b)) / (len(a) + len(b) - 2)) ** 0.5
    if sp == 0: return None
    return (st.mean(a) - st.mean(b)) / sp * (1 - 3 / (4 * (len(a) + len(b)) - 9))
def boot(a, b, n=4000):
    rr = random.Random(1); gs = sorted(g for g in (hedges([rr.choice(a) for _ in a], [rr.choice(b) for _ in b]) for _ in range(n)) if g is not None)
    return (round(gs[int(.025 * len(gs))], 2), round(gs[int(.975 * len(gs)) - 1], 2)) if gs else None
out = {'n': len(P), 'by_arm': {}}
for arm in ('video', 'text'):
    ps = [p for p in P.values() if p['arm'] == arm]
    out['by_arm'][arm] = {k: (round(st.mean([p[k] for p in ps if k in p]), 2) if any(k in p for p in ps) else None) for k in ('A', 'B', 'C', 'C_transfer')} | {'n': len(ps)}
v = [p['C'] for p in P.values() if p['arm'] == 'video' and 'C' in p]; t = [p['C'] for p in P.values() if p['arm'] == 'text' and 'C' in p]
g = hedges(v, t); out['primary_delayed_hedges_g'] = None if g is None else round(g, 2); out['primary_ci95_bootstrap'] = boot(v, t) if g is not None else None
print(json.dumps(out, indent=1, ensure_ascii=False))
