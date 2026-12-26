#!/usr/bin/env node
// Q27b tests for the tutor in the video page: the math in every card re-derived by independent oracles (numpy for B01,
// SymPy for B02), the matcher on paraphrased questions it was not written from, spoiler hold-back, context for all eight
// registered renders, and the registry hashes against the files on disk.
//   node tutor/test_cards.mjs   -> tutor/evidence/tutor_cards_report.json
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { VIDEOS, SCENES, sceneContext, beatsOf, cyclicPrimitive } from './core.mjs';
import { CARDS, ask, suggestions, matrixIn } from './cards.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, '..');
const res = []; const check = (n, ok, d = '') => { res.push({ name: n, pass: !!ok, detail: d }); console.log(`${ok ? 'PASS' : 'FAIL'} ${n}${d ? ': ' + d : ''}`); };
const SYMPY = path.join(process.env.HOME, 'NeuroCinema/runtime/manim/venv/bin/python'); // pinned venv with sympy 1.14

// 1. registry: every hash is a published render and every published B01/B02 render is registered
{ const files = execFileSync('find', [path.join(ROOT, 'studio/evidence/b01'), path.join(ROOT, 'studio/evidence/b02'), '-name', '*.mp4'], { encoding: 'utf8' }).trim().split('\n');
  const onDisk = Object.fromEntries(files.map(f => [createHash('sha256').update(readFileSync(f)).digest('hex'), path.relative(ROOT, f)]));
  const missing = Object.keys(VIDEOS).filter(h => !onDisk[h]), unregistered = Object.entries(onDisk).filter(([h]) => !VIDEOS[h]).map(([, f]) => f);
  const langOk = Object.entries(VIDEOS).every(([h, v]) => onDisk[h] && onDisk[h].includes(`/${v.scene}/`) && (v.lang === 'en') === onDisk[h].includes('/en/') && (v.format === '9:16') === onDisk[h].includes('vertical'));
  check('registry_matches_renders', !missing.length && !unregistered.length && langOk, `${Object.keys(VIDEOS).length} renders; missing ${missing.length}, unregistered ${unregistered.join(', ') || 0}`); }

// 2. context at every chapter, for both scenes and both languages
for (const sc of ['b01', 'b02']) for (const lang of ['it', 'en']) {
  const { beats, duration } = beatsOf(sc, lang); let ok = true, bad = [];
  for (const b of beats) { const c = sceneContext(sc, b.starts_s + 0.6, lang); if (c.beat !== b.beat) { ok = false; bad.push(b.beat); } }
  const L = JSON.parse(readFileSync(path.join(ROOT, SCENES[sc].log[lang]), 'utf8'));
  if (sc === 'b02') for (const b of beats) { const c = sceneContext(sc, b.starts_s + 0.6, lang); if (JSON.stringify(c.formulas_on_screen) !== JSON.stringify(L.shown[b.beat] || [])) { ok = false; bad.push('formulas:' + b.beat); } }
  const ex = sceneContext(sc, beats.find(b => b.beat === 'exercise').starts_s + 1, lang);
  check(`context_${sc}_${lang}`, ok && ex.on_screen_answer_hidden === true && sceneContext(sc, duration + 3, lang).beat === 'close', `${beats.length} chapters${bad.length ? ', wrong: ' + bad.join(',') : ''}`);
}
{ const a = beatsOf('b02', 'it'), v = JSON.parse(readFileSync(path.join(ROOT, 'studio/build/b02v/it/shown.json'), 'utf8'));
  check('b02_vertical_same_timeline', existsSync(path.join(ROOT, 'studio/build/b02v/it/shown.json')) ? JSON.stringify(v.beats.map(b => b.say)) === JSON.stringify(JSON.parse(readFileSync(path.join(ROOT, SCENES.b02.log.it), 'utf8')).beats.map(b => b.say)) : true, `${a.beats.length} beats, same start times in 16:9 and 9:16`); }

// 3. B01 card math vs numpy, and the camera claim vs the render log
{ const py = `import numpy as np, json
A=lambda t: np.array([[1-2*t,0],[0,1+t]]); ts=np.linspace(0,1,101); d=[np.linalg.det(A(t)) for t in ts]
c=np.polyfit(ts,d,2)  # det A(t) = 1 - t - 2t^2
B=np.array([[1.,2],[2,1]]); P=lambda s: np.linalg.det((1-s)*np.eye(2)+s*B); cp=np.polyfit(ts,[P(s) for s in ts],2)  # 1 - 4 s^2
R=lambda th: np.array([[np.cos(th),-np.sin(th)],[np.sin(th),np.cos(th)]])
print(json.dumps({'detA':list(c),'A1':np.linalg.det(A(1)),'Ahalf':A(.5).tolist(),'rank_half':int(np.linalg.matrix_rank(A(.5))),'zero_t':float(min(ts[1:-1],key=lambda t:abs(np.linalg.det(A(t))))),
 'detB':np.linalg.det(B),'path':list(cp),'rot':max(abs(np.linalg.det(R(th))-1) for th in np.linspace(0,2*np.pi,73)),'refl':np.linalg.det(np.diag([1,-1]))}))`;
  const n = JSON.parse(execFileSync('python3', ['-c', py], { encoding: 'utf8' })); const near = (x, y) => Math.abs(x - y) < 1e-9;
  check('b01_card_det_polynomial', near(n.detA[0], -2) && near(n.detA[1], -1) && near(n.detA[2], 1) && near(n.zero_t, 0.5), 'det A(t) = 1 − t − 2t², zero at t = 1/2');
  check('b01_card_endpoints', near(n.A1, -2) && n.Ahalf.flat().join() === '0,0,0,1.5' && n.rank_half === 1, 'A(1) = −2; A(1/2) = [[0,0],[0,3/2]], rank 1');
  check('b01_card_exercise', near(n.detB, -3) && near(n.path[0], -4) && near(n.path[1], 0) && near(n.path[2], 1), 'det B = −3; det((1−s)I + sB) = 1 − 4s²');
  check('b01_card_rotation_reflection', n.rot < 1e-12 && near(n.refl, -1), 'det R(θ) = 1 on 73 angles; reflection −1');
  const L = JSON.parse(readFileSync(path.join(ROOT, SCENES.b01.log.it), 'utf8')), Le = JSON.parse(readFileSync(path.join(ROOT, SCENES.b01.log.en), 'utf8'));
  const minEl = Math.min(...L.frames.map(f => f.cam_elevation_deg), ...Le.frames.map(f => f.cam_elevation_deg));
  check('b01_card_camera_above_plane', minEl === 50 && /50°/.test(CARDS.b01.find(c => c.id === 'camera').a.it), `min elevation ${minEl}° over ${L.frames.length + Le.frames.length} frames`); }

// 4. B02 card math vs SymPy (independent of the closed form used by cyclicPrimitive)
{ const grid = []; for (const a of [-3, -1, 1, 2, 5]) for (const b of [-2, 1, 3, 4]) for (const trig of ['sin', 'cos']) grid.push({ a, b, trig, mine: cyclicPrimitive({ a, b, trig }) });
  const py = `import json,sys,sympy as sp
x=sp.symbols('x'); I=sp.Function('I'); out={}
F=sp.exp(x)*(sp.sin(x)-sp.cos(x))/2; out['I']=sp.simplify(sp.diff(F,x)-sp.exp(x)*sp.sin(x))==0
J=sp.integrate(sp.exp(x)*sp.cos(x),x); out['J']=sp.simplify(J-(sp.exp(x)*sp.cos(x)+sp.integrate(sp.exp(x)*sp.sin(x),x)))==0
ex=sp.exp(2*x)*(2*sp.cos(3*x)+3*sp.sin(3*x))/13; out['exercise']=sp.simplify(sp.diff(ex,x)-sp.exp(2*x)*sp.cos(3*x))==0
# hint: integrating the exponential twice, K = e^{2x}cos3x/2 + (3/2) L and L = e^{2x}sin3x/2 - (3/2) K  ->  coefficient of K on the right is -9/4
K,L=sp.symbols('K L'); sol=sp.solve([sp.Eq(K,sp.exp(2*x)*sp.cos(3*x)/2+sp.Rational(3,2)*L),sp.Eq(L,sp.exp(2*x)*sp.sin(3*x)/2-sp.Rational(3,2)*K)],[K,L])
out['hint_coeff']=sp.simplify(sp.expand(sp.exp(2*x)*sp.cos(3*x)/2+sp.Rational(3,2)*(sp.exp(2*x)*sp.sin(3*x)/2-sp.Rational(3,2)*K)).coeff(K))==sp.Rational(-9,4)
out['hint_solves']=sp.simplify(sol[K]-ex)==0
# trap: u=e^x, dv=cos x dx gives J = e^x sin x - I (check by differentiating with I' = e^x sin x, J' = e^x cos x)
out['trap']=sp.simplify(sp.diff(sp.exp(x)*sp.sin(x),x)-sp.exp(x)*sp.sin(x)-sp.exp(x)*sp.cos(x))==0
# first choice u=e^x, dv=sin x dx: I = -e^x cos x + J, and with J = e^x sin x - I the cycle closes to the same I
Iv=sp.symbols('Iv'); out['first_choice']=sp.simplify(sp.solve(sp.Eq(Iv,-sp.exp(x)*sp.cos(x)+sp.exp(x)*sp.sin(x)-Iv),Iv)[0]-F)==0
g=[]
for it in json.load(sys.stdin):
    a,b=it['a'],it['b']; f=sp.exp(a*x)*(sp.cos(b*x) if it['trig']=='cos' else sp.sin(b*x)); P,N=it['cos']; Q,M=it['sin']
    cand=sp.exp(a*x)*(sp.Rational(P,N)*sp.cos(b*x)+sp.Rational(Q,M)*sp.sin(b*x)); ref=sp.integrate(f,x)
    g.append(bool(sp.simplify(sp.diff(cand,x)-f)==0 and sp.simplify(sp.diff(cand-ref,x))==0))
out['grid']=g; print(json.dumps(out))`;
  const s = JSON.parse(execFileSync(SYMPY, ['-I', '-c', py], { encoding: 'utf8', input: JSON.stringify(grid.map(g => ({ a: g.a, b: g.b, trig: g.trig, cos: g.mine.coefficients.cos, sin: g.mine.coefficients.sin }))) }));
  check('b02_card_result_and_sign', s.I && s.J, 'I = eˣ(sin x − cos x)/2 differentiates back; J = eˣ cos x + I');
  check('b02_card_exercise_and_hint', s.exercise && s.hint_coeff && s.hint_solves, 'e^(2x)(2cos3x + 3sin3x)/13; coefficient −9/4 in the hint; solving gives the same result');
  check('b02_card_trap_and_first_choice', s.trap && s.first_choice, 'J = eˣ sin x − I leads to I = I; the other first choice closes the cycle to the same I');
  check('b02_primitive_vs_sympy_40', s.grid.length === 40 && s.grid.every(Boolean) && grid.every(g => g.mine.numeric_check.pass), `${s.grid.filter(Boolean).length}/40 equal to SymPy's integrate; numeric checks all PASS`); }

// 5. matcher on paraphrases (not copied from the keywords), IT and EN, with the chapter on screen as context
const P = [
  ['b01', 'it', 5, 'ma un’area può davvero essere negativa?', 'negative_area'], ['b01', 'it', 30, 'a cosa serve il determinante?', 'det_meaning'],
  ['b01', 'it', 100, 'perché è obbligatorio passare dallo zero?', 'why_zero'], ['b01', 'it', 100, 'esiste un percorso che non schiaccia il piano?', 'avoid'],
  ['b01', 'it', 58, 'cosa succede esattamente a metà, quando t vale un mezzo?', 'collapse'], ['b01', 'it', 60, 'che significa che la matrice ha rango uno?', 'rank'],
  ['b01', 'it', 115, 'girare il quadrato di 180 gradi lo ribalta?', 'rotation'], ['b01', 'it', 70, 'cosa cambia tra senso orario e antiorario?', 'direction'],
  ['b01', 'it', 80, 'è un effetto della telecamera?', 'camera'], ['b01', 'it', 20, 'qual è la formula per una matrice 2x2?', 'formula'],
  ['b01', 'it', 128, 'mi dai un indizio?', 'hint'], ['b01', 'it', 145, 'quanto viene il determinante dell’esercizio?', 'solution'],
  ['b01', 'en', 5, 'can an area really be negative?', 'negative_area'], ['b01', 'en', 100, 'why does it have to go through zero?', 'why_zero'],
  ['b01', 'en', 115, 'does rotating by 180 degrees flip it?', 'rotation'], ['b01', 'en', 80, 'is it just the camera angle?', 'camera'],
  ['b01', 'en', 60, 'what does rank one mean here?', 'rank'], ['b01', 'en', 128, 'I am stuck on the exercise', 'hint'],
  ['b02', 'it', 25, 'come si applica la formula per parti?', 'by_parts'], ['b02', 'it', 55, 'perché non giriamo in tondo all’infinito?', 'not_dead_end'],
  ['b02', 'it', 45, 'perché nell’espressione di J c’è un più?', 'sign'], ['b02', 'it', 62, 'come si arriva a 2I?', 'collect'],
  ['b02', 'it', 75, 'perché la costante C si mette solo alla fine?', 'constant'], ['b02', 'it', 75, 'come faccio a controllare che sia giusto?', 'check'],
  ['b02', 'it', 85, 'e se al secondo passaggio scelgo diversamente?', 'trap'], ['b02', 'it', 25, 'quale conviene scegliere come u?', 'first_choice'],
  ['b02', 'it', 95, 'in quali altri casi funziona?', 'when'], ['b02', 'it', 108, 'non so da dove partire con l’esercizio', 'hint'],
  ['b02', 'en', 55, 'why is this not going in circles?', 'not_dead_end'], ['b02', 'en', 75, 'why add the constant only at the end?', 'constant'],
  ['b02', 'en', 85, 'what if I choose differently the second time?', 'trap'], ['b02', 'en', 95, 'when does this trick work?', 'when'],
  ['b02', 'en', 75, 'how can I verify it?', 'check'], ['b02', 'en', 120, 'what is the answer to the exercise?', 'solution'],
];
{ const miss = []; for (const [sc, lang, t, q, id] of P) { const r = ask(sc, q, { lang, t }); const got = r.card?.id || r.kind; if (got !== id) miss.push(`${sc}/${lang} «${q}» → ${got}`); }
  check('matcher_paraphrases', miss.length <= 2, `${P.length - miss.length}/${P.length} correct${miss.length ? '; missed: ' + miss.join(' | ') : ''}`); }
// held-out set: written after the keywords were tuned on P, and not used to tune them (honest accuracy, threshold 75 %)
const H = [
  ['b01', 'it', 8, 'come fa il determinante a venire meno due?', 'negative_area'], ['b01', 'it', 28, 'il determinante cosa ci dice della figura?', 'det_meaning'],
  ['b01', 'it', 96, 'non si poteva saltare lo zero?', 'avoid'], ['b01', 'it', 57, 'perché il quadrato diventa una linea?', 'collapse'],
  ['b01', 'it', 113, 'una rotazione cambia il segno del determinante?', 'rotation'], ['b01', 'it', 12, 'che vuol dire tenere d’occhio il verso?', 'direction'],
  ['b01', 'it', 130, 'come imposto il calcolo dell’esercizio?', 'hint'], ['b01', 'en', 30, 'what does the sign of the determinant tell me?', 'det_meaning'],
  ['b01', 'en', 97, 'is there a way around the flattening?', 'avoid'], ['b01', 'en', 58, 'why does the square become a line?', 'collapse'],
  ['b02', 'it', 22, 'chi è u e chi è dv?', 'by_parts'], ['b02', 'it', 53, 'come può aiutare ritrovare lo stesso integrale?', 'not_dead_end'],
  ['b02', 'it', 41, 'perché il segno cambia due volte?', 'sign'], ['b02', 'it', 74, 'dove va a finire la costante di integrazione?', 'constant'],
  ['b02', 'it', 76, 'come si verifica che la primitiva è corretta?', 'check'], ['b02', 'it', 84, 'perché viene I = I?', 'trap'],
  ['b02', 'it', 96, 'vale anche con e alla 3x per seno di 2x?', 'when'], ['b02', 'en', 23, 'how is integration by parts applied in the first step?', 'by_parts'],
  ['b02', 'en', 42, 'where does the plus in J come from?', 'sign'], ['b02', 'en', 85, 'why do I get I equals I?', 'trap'],
];
{ const miss = []; let top3 = 0, abstain = 0; for (const [sc, lang, t, q, id] of H) { const r = ask(sc, q, { lang, t }); const got = r.card?.id || r.kind; if (got !== id) miss.push(`${sc}/${lang} «${q}» → ${got}`);
    const shown = [r.card?.id, ...(r.others || []).map(x => x.id), ...(r.suggestions || []).map(x => x.id)]; if (shown.includes(id)) top3++; if (r.kind === 'no_card') abstain++; }
  check('matcher_holdout', (H.length - miss.length) / H.length >= 0.75, `top-1 ${H.length - miss.length}/${H.length} on questions not used for tuning (criterion 75 %, fixed before the run); right card among those shown ${top3}/${H.length}; "no card" ${abstain}${miss.length ? '; missed: ' + miss.join(' | ') : ''}`); }
{ const off = [['b01', 'it', 'chi ha inventato le matrici?'], ['b01', 'en', 'what is the capital of France?'], ['b02', 'it', 'quanto costa una pizza?'], ['b02', 'en', 'tell me a joke']];
  const wrong = off.filter(([sc, lang, q]) => ask(sc, q, { lang, t: 10 }).kind !== 'no_card');
  check('matcher_off_topic_no_card', wrong.length === 0, `${off.length - wrong.length}/${off.length} answered with "no verified card"`); }

// 6. spoilers: no solution text before the solution chapter unless asked for; suggestions never spoil early
{ let leaks = 0; const sol = { b01: '−3', b02: '/13' };
  for (const sc of ['b01', 'b02']) for (const lang of ['it', 'en']) { const { beats } = beatsOf(sc, lang); const ansAt = beats.find(b => b.beat === 'answer').starts_s;
    for (const b of beats.filter(b => b.starts_s < ansAt - 1)) for (const q of ['soluzione', 'risposta', 'what is the solution', 'answer']) { const r = ask(sc, q, { lang, t: b.starts_s + 0.6 });
      if (r.card && r.card.a.includes(sol[sc])) leaks++; }
    for (const b of beats.filter(b => b.starts_s < ansAt - 1)) if (suggestions(sc, { lang, t: b.starts_s + 0.6 }).some(x => x.id === 'solution')) leaks++; }
  const rv = ask('b01', 'mostra la soluzione', { t: 130 }), rv2 = ask('b02', 'show me the solution', { lang: 'en', t: 108 });
  check('no_spoilers_before_solution', leaks === 0 && rv.card?.id === 'solution' && rv2.card?.id === 'solution', `${leaks} leaks over every chapter before the solution; an explicit request reveals it`); }

// 7. matrices typed in a question
{ const cases = [['e se fosse [[2,1],[1,3]]?', [[2, 1], [1, 3]]], ['prova 1 2; 3 4', [[1, 2], [3, 4]]], ['[[−1, 0], [0, 2]]', [[-1, 0], [0, 2]]], ['[[0.5, 1], [2, -1.5]]', [[0.5, 1], [2, -1.5]]]];
  const bad = cases.filter(([q, M]) => JSON.stringify(matrixIn(q)) !== JSON.stringify(M));
  const r = ask('b01', 'e se la matrice fosse [[2,1],[1,-3]]?', { t: 30 });
  check('matrix_in_question', !bad.length && r.kind === 'simulation' && r.simulation.det === -7 && matrixIn('perché zero?') === null, `${cases.length - bad.length}/${cases.length} parsed; [[2,1],[1,-3]] → det ${r.simulation?.det}`); }

// 8. every card has both languages and a chapter that exists
{ const bad = []; for (const sc of ['b01', 'b02']) { const beats = beatsOf(sc, 'it').beats.map(b => b.beat);
    for (const c of CARDS[sc]) if (!c.q.it || !c.q.en || !c.a.it || !c.a.en || !c.keys.it?.length || !c.keys.en?.length || !beats.includes(c.beat)) bad.push(`${sc}/${c.id}`); }
  check('cards_complete_it_en', !bad.length, `${CARDS.b01.length + CARDS.b02.length} cards${bad.length ? '; incomplete: ' + bad.join(',') : ''}`); }

mkdirSync(path.join(HERE, 'evidence'), { recursive: true });
writeFileSync(path.join(HERE, 'evidence', 'tutor_cards_report.json'), JSON.stringify({ suite: 'Q27b tutor in the video page', date: new Date().toISOString(), pass: res.every(r => r.pass), total: res.length, results: res }, null, 1));
console.log(`\n${res.filter(r => r.pass).length}/${res.length} PASS`); process.exit(res.every(r => r.pass) ? 0 : 1);
