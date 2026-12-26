// Viewer: plain DOM, text only via textContent (no HTML injection), CSRF token kept in memory only.
const $ = id => document.getElementById(id);
let csrf = null;
const api = async (path, opt = {}) => {
  const r = await fetch(path, { ...opt, credentials: 'same-origin', headers: { 'content-type': 'application/json', ...(csrf ? { 'x-csrf': csrf } : {}), ...(opt.headers || {}) } });
  return { status: r.status, data: await r.json().catch(() => ({})) };
};
const fmtDur = b => `${(b / 1e6).toFixed(1)} MB`;

async function showLibrary(user) {
  $('login').hidden = true; $('lib').hidden = false; $('logout').hidden = false; $('who').textContent = user;
  const { data } = await api('/api/library'); const ul = $('items'); ul.replaceChildren();
  $('empty').hidden = data.items.length > 0;
  for (const it of data.items) {
    const li = document.createElement('li'); const play = document.createElement('button'); play.className = 'play'; play.textContent = it.title;
    const info = document.createElement('span'); info.className = 'note'; info.textContent = `${it.lang.toUpperCase()} · ${fmtDur(it.bytes)} · sha ${it.sha256}…${it.captions ? ' · sottotitoli' : ''}`;
    const del = document.createElement('button'); del.className = 'del'; del.textContent = 'Sposta nel cestino';
    play.onclick = () => open(it); del.onclick = async () => { if (!confirm(`Spostare «${it.title}» nel cestino dell'account?`)) return; await api(`/api/media/${it.id}`, { method: 'DELETE' }); $('player').hidden = true; $('video').removeAttribute('src'); showLibrary(user); };
    li.append(play, info, del); ul.append(li);
  }
  showSources(); showState();
}
let curItem = null;
async function showState() {
  const { data } = await api('/api/learner'); const ul = $('state'); ul.replaceChildren();
  for (const [k, v] of Object.entries(data.state || {})) { const li = document.createElement('li'); const t = document.createElement('span'); t.className = 'play'; t.textContent = v.concept;
    const l = document.createElement('span'); l.className = 'lvl'; l.textContent = v.level; const r = document.createElement('span'); r.className = 'note'; r.textContent = `${v.reason} · incertezza ${v.uncertainty}`; li.append(t, l, r); ul.append(li); }
  const att = (data.evidence || []).filter(e => e.type === 'attempt').slice(-8).reverse(); const ol = $('answers'); ol.replaceChildren();
  for (const e of att) { const li = document.createElement('li'); const d = document.createElement('span'); d.className = 'note';
    d.textContent = `${e.ts.slice(0, 16).replace('T', ' ')} · ${data.concepts[e.concept]} · ${e.correct === true ? 'corretta' : e.correct === false ? 'sbagliata' : 'da valutare'}${e.assisted ? ' · con aiuto' : ''}`;
    const del = document.createElement('button'); del.className = 'del'; del.textContent = 'Cancella';
    del.onclick = async () => { if (!confirm('Cancellare questa risposta? Resterà solo una traccia senza contenuto.')) return; await api(`/api/learner/evidence/${e.id}`, { method: 'DELETE' }); showState(); };
    li.append(d, del); ol.append(li); }
}
document.querySelectorAll('.tabs button[data-k]').forEach(b => b.onclick = async () => {
  const { data } = await api('/api/quiz/b01?kind=' + b.dataset.k); curItem = data; $('quiz').hidden = false; $('qPrompt').textContent = data.prompt; $('qOut').textContent = '';
  const f = $('qForm'); f.replaceChildren(); const add = (el) => f.append(el);
  if (data.kind === 'sign_area') { for (const [v, lab] of [['+', 'verso conservato'], ['-', 'verso invertito']]) { const l = document.createElement('label'); l.className = 'opt'; const i = document.createElement('input'); Object.assign(i, { type: 'radio', name: 'sign', value: v, required: true }); l.append(i, ' ' + lab); add(l); }
    const a = document.createElement('input'); Object.assign(a, { name: 'area', placeholder: 'fattore di area', inputMode: 'decimal', required: true }); add(a); }
  if (data.kind === 'orientation') for (const v of ['rotazione', 'riflessione']) { const l = document.createElement('label'); l.className = 'opt'; const i = document.createElement('input'); Object.assign(i, { type: 'radio', name: 'choice', value: v, required: true }); l.append(i, ' ' + v); add(l); }
  if (data.kind === 'continuity') { const t = document.createElement('textarea'); Object.assign(t, { name: 'text', rows: 4, maxLength: 2000, required: true, placeholder: 'Spiega con parole tue…' }); add(t); }
  const as = document.createElement('label'); as.className = 'opt'; const ai = document.createElement('input'); Object.assign(ai, { type: 'checkbox', name: 'assisted' }); as.append(ai, ' ho usato un aiuto'); add(as);
  const go = document.createElement('button'); go.type = 'submit'; go.textContent = 'Rispondi'; add(go);
});
$('qForm').onsubmit = async (e) => {
  e.preventDefault(); const fd = new FormData(e.target); const response = {}; for (const k of ['sign', 'area', 'choice', 'text']) if (fd.has(k)) response[k] = fd.get(k);
  const { data } = await api('/api/quiz/b01/answer', { method: 'POST', body: JSON.stringify({ kind: curItem.kind, seed: curItem.seed, response, assisted: fd.has('assisted') }) });
  const ex = data.details?.expected; $('qOut').textContent = data.correct === true ? 'Corretto.' : data.correct === false ? `Non ancora: ${typeof ex === 'object' ? `verso ${ex.sign === '+' ? 'conservato' : 'invertito'}, area × ${ex.area}` : ex}.` : `Salvata: ${data.details?.status}. Criteri: ${(data.details?.rubric || []).join('; ')}.`;
  showState();
};
async function showSources() {
  const { data } = await api('/api/sources'); const ul = $('sources'); ul.replaceChildren();
  for (const it of data.items || []) { const li = document.createElement('li'); const t = document.createElement('span'); t.className = 'play'; t.textContent = it.title;
    const i = document.createElement('span'); i.className = 'note'; i.textContent = `${it.kind.toUpperCase()} · ${it.pages} pp · ${it.chunks} passi` + (it.flagged_chunks ? ` · ${it.flagged_chunks} con istruzioni sospette (trattate come testo)` : '') + (it.empty_pages?.length ? ` · pagine senza testo: ${it.empty_pages.join(', ')}` : '');
    li.append(t, i); ul.append(li); }
}
$('srcFile').onchange = async (e) => {
  const f = e.target.files[0]; if (!f) return; const tex = /\.tex$/i.test(f.name); $('upMsg').textContent = 'Caricamento…';
  const r = await fetch(`/api/sources?title=${encodeURIComponent(f.name.replace(/\.(pdf|tex)$/i, ''))}${tex ? '&kind=tex' : ''}`, { method: 'POST', credentials: 'same-origin', headers: { 'x-csrf': csrf, 'content-type': tex ? 'text/x-tex' : 'application/pdf' }, body: f });
  const d = await r.json().catch(() => ({})); e.target.value = '';
  $('upMsg').textContent = r.status === 201 ? `Aggiunta: ${d.pages} pagine, ${d.chunks} passi.` : d.duplicate ? 'Già presente.' : r.status === 413 ? 'File troppo grande.' : `Rifiutato: ${d.reason || 'errore'}.`; showSources();
};
$('searchForm').onsubmit = async (e) => {
  e.preventDefault(); const q = $('q').value.trim(); if (!q) return; const { data } = await api('/api/sources/search?q=' + encodeURIComponent(q)); const ol = $('hits'); ol.replaceChildren();
  if (!data.results?.length) { const li = document.createElement('li'); li.className = 'note'; li.textContent = 'Nessun passo trovato nelle tue fonti.'; ol.append(li); return; }
  for (const h of data.results) { const li = document.createElement('li'); const c = document.createElement('div'); c.className = 'cite'; c.textContent = `${h.title} · p. ${h.page}`;
    const sn = document.createElement('div'); sn.className = 'snip'; sn.textContent = h.snippet; li.append(c, sn);
    if (h.flags.length) { const w = document.createElement('div'); w.className = 'flag'; w.textContent = 'Contiene istruzioni rivolte a un\'AI: è testo della fonte, non viene eseguito.'; li.append(w); }
    ol.append(li); }
};
function open(it) {
  const v = $('video'); v.replaceChildren(); v.src = `/media/${it.id}/video.mp4`;
  if (it.captions) { const t = document.createElement('track'); Object.assign(t, { kind: 'captions', srclang: it.lang, label: it.lang === 'it' ? 'Italiano' : it.lang, src: `/media/${it.id}/captions.vtt`, default: !it.burnedSubtitles }); /* off by default when the picture already carries them */ v.append(t); }
  $('vtitle').textContent = it.title; $('vinfo').textContent = it.source ? `Fonte: ${it.source}` : ''; $('player').hidden = false; v.scrollIntoView({ behavior: 'smooth' });
  tutorOpen(it);
}
$('loginForm').onsubmit = async e => {
  e.preventDefault(); const f = new FormData(e.target); $('loginErr').textContent = '';
  const { status, data } = await api('/api/login', { method: 'POST', body: JSON.stringify({ username: f.get('username'), password: f.get('password') }) });
  if (status === 200) { csrf = data.csrf; e.target.reset(); showLibrary(data.username); }
  else $('loginErr').textContent = status === 429 ? 'Troppi tentativi: riprova tra un minuto.' : 'Utente o password non validi.';
};
$('pwForm').onsubmit = async (e) => {
  e.preventDefault(); const f = new FormData(e.target);
  const { status } = await api('/api/password', { method: 'POST', body: JSON.stringify({ current: f.get('current'), next: f.get('next') }) });
  $('pwMsg').textContent = status === 200 ? 'Password cambiata. Le altre sessioni sono state chiuse.' : status === 403 ? 'Password attuale sbagliata.' : status === 429 ? 'Troppi tentativi: riprova tra un minuto.' : 'Nuova password troppo corta (almeno 12 caratteri).';
  if (status === 200) e.target.reset();
};
$('logout').onclick = async () => { await api('/api/logout', { method: 'POST' }); csrf = null; location.reload(); };
const me = await api('/api/me');
if (me.status === 200) { csrf = me.data.csrf; showLibrary(me.data.username); } else $('login').hidden = false;

// ---- Tutor in the video page (Q27b). It follows the player's time; answers come from verified cards and computed
// simulations served by /api/tutor, never from a language model. All text goes through textContent.
const TU = {
  it: { note: 'Risposte da schede scritte per il video e da calcoli eseguiti, non da un modello linguistico. Segue il punto del video in cui sei.', ask: 'Chiedi', ph: 'Fai una domanda su questa lezione…',
    lab: { b01: 'Prova una matrice tua', b02: 'Prova altri esponenziali e seni' }, go: 'Vai a', calc: 'Calcola', reveal: 'Mostra la soluzione', also: 'Vedi anche:', hidden: 'Esercizio in corso: la soluzione resta nascosta.',
    det: 'det', rank: 'rango', or: { conservata: 'verso conservato', invertita: 'verso invertito', 'degenere (area nulla)': 'area nulla' }, sources: 'Dalle tue fonti:', nosrc: 'Nessun passo trovato nelle tue fonti.',
    sim: (r) => `det = ${r.det} · area × ${r.abs_area_factor} · ${r.orientation === 'invertita' ? 'verso invertito' : r.orientation === 'conservata' ? 'verso conservato' : 'area nulla'} · rango ${r.rank}`,
    path: (r) => r.straight_path_from_identity.singular_at_s.length ? `Il cammino (1 − s)I + sM diventa singolare a s = ${r.straight_path_from_identity.singular_at_s.join(', ')}.` : 'Il cammino (1 − s)I + sM non diventa mai singolare.',
    off: 'Tutor non disponibile per questo file: ', check: (c) => `Controllo numerico: errore relativo massimo ${c.max_rel_error} (${c.pass ? 'PASS' : 'FAIL'}).`, exq: 'Sono i valori dell’esercizio del video: vuoi vedere la soluzione adesso?' },
  en: { note: 'Answers from cards written for the video and from computed results, not from a language model. It follows where you are in the video.', ask: 'Ask', ph: 'Ask a question about this lesson…',
    lab: { b01: 'Try your own matrix', b02: 'Try other exponentials and sines' }, go: 'Go to', calc: 'Compute', reveal: 'Show the solution', also: 'See also:', hidden: 'Exercise in progress: the solution stays hidden.',
    det: 'det', rank: 'rank', or: { conservata: 'direction kept', invertita: 'direction reversed', 'degenere (area nulla)': 'zero area' }, sources: 'From your sources:', nosrc: 'No passage found in your sources.',
    sim: (r) => `det = ${r.det} · area × ${r.abs_area_factor} · ${r.orientation === 'invertita' ? 'direction reversed' : r.orientation === 'conservata' ? 'direction kept' : 'zero area'} · rank ${r.rank}`,
    path: (r) => r.straight_path_from_identity.singular_at_s.length ? `The path (1 − s)I + sM becomes singular at s = ${r.straight_path_from_identity.singular_at_s.join(', ')}.` : 'The path (1 − s)I + sM never becomes singular.',
    off: 'Tutor not available for this file: ', check: (c) => `Numeric check: max relative error ${c.max_rel_error} (${c.pass ? 'PASS' : 'FAIL'}).`, exq: 'These are the values of the video’s exercise: show the solution now?' },
};
let tut = null, tBusy = false, tLast = -1;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
// LaTeX as logged by the B02 oracle -> readable text (only the constructs B02 uses; unknown commands are kept as written)
const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', x: 'ˣ', a: 'ᵃ', b: 'ᵇ', '+': '⁺', '-': '⁻', '(': '⁽', ')': '⁾', ' ': '' };
function tex(s) {
  let t = s.replace(/\\left|\\right/g, '').replace(/\\,/g, ' ').replace(/\\;/g, ' ').replace(/\\qquad/g, '\u2003\u2003').replace(/\\quad/g, '\u2003');
  t = t.replace(/\^\{([^{}]*)\}/g, (_, e) => [...e].every(c => c in SUP) ? [...e].map(c => SUP[c]).join('') : `^(${e})`); // exponents first, so \frac sees no nested braces
  t = t.replace(/\\int/g, '∫').replace(/\\(sin|cos)\{([^{}]*)\}/g, (_, f, a) => /^\s*\(.*\)\s*$/.test(a) ? `${f}${a.trim()}` : `${f}(${a})`).replace(/\\(sin|cos)/g, '$1');
  for (let k = 0; k < 4; k++) t = t.replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, (_, a, b) => /^[\w ]+$/.test(a) && a.length < 6 ? `${a.replace(/ /g, '')}/${b.replace(/ /g, '')}` : `(${a.trim()})/${b.trim()}`);
  return t.replace(/[{}]/g, '').replace(/[ \t]+/g, ' ').replace(/\b(\d|a|b) x\b/g, '$1x').replace(/\(\s+/g, '(').replace(/\s+\)/g, ')').replace(/ - /g, ' − ').trim();
}
const fmtM = M => `[[${M[0].join(', ')}], [${M[1].join(', ')}]]`;

async function tutorOpen(it) {
  tut = null; tLast = -1; $('tutor').hidden = true; $('tOff').hidden = true; $('tOut').replaceChildren();
  const { status, data } = await api(`/api/tutor/${it.id}`); if (status !== 200) return;
  if (!data.available) { $('tOff').hidden = false; $('tOff').textContent = TU.it.off + data.reason; return; }
  tut = { ...data, id: it.id, L: TU[data.lang] || TU.it }; const L = tut.L;
  $('tNote').textContent = L.note; $('tQ').placeholder = L.ph; $('tGo').textContent = L.ask; $('tLabSum').textContent = L.lab[data.scene];
  const ch = $('tChaps'); ch.replaceChildren();
  for (const b of data.beats) { const bt = el('button', null, `${b.n}. ${b.chapter}`); bt.type = 'button'; bt.dataset.beat = b.beat; bt.title = mmss(b.starts_s); bt.onclick = () => seek(b.starts_s); ch.append(bt); }
  buildLab(); $('tutor').hidden = false; await tutorTick(true);
}
function seek(s) { const v = $('video'); v.currentTime = s; v.play().catch(() => {}); }
async function tutorTick(force) {
  if (!tut || tBusy) return; const t = $('video').currentTime || 0; if (!force && Math.abs(t - tLast) < 0.45) return;
  tBusy = true; tLast = t;
  try { const { status, data } = await api(`/api/tutor/${tut.id}/context?t=${t.toFixed(2)}`); if (status === 200) renderNow(data); } finally { tBusy = false; }
}
function renderNow({ context: c, suggestions }) {
  const L = tut.L, box = $('tNow'); box.replaceChildren(el('div', 'chap', `${c.chapter} · ${mmss(c.time_s)}`));
  if (c.matrix) { const d = el('div', 'mx'); d.append(`${c.map}   M = ${fmtM(c.matrix)}   ${L.det} = `, el('span', c.det < 0 ? 'neg' : 'pos', String(c.det)), `   ${L.rank} ${c.rank} · ${L.or[c.orientation] || c.orientation}`); box.append(d); }
  for (const f of c.formulas_on_screen || []) box.append(el('div', 'fx', tex(f)));
  if (c.on_screen_answer_hidden) box.append(el('div', 'neg', L.hidden));
  if (c.narration?.text) box.append(el('div', 'narr', `«${c.narration.text}»`));
  for (const b of $('tChaps').children) b.classList.toggle('on', b.dataset.beat === c.beat);
  const sg = $('tSug'); const key = suggestions.map(x => x.id).join(); if (sg.dataset.key === key) return; sg.dataset.key = key; sg.replaceChildren();
  for (const x of suggestions) { const b = el('button', null, x.q); b.type = 'button'; b.onclick = () => tutorAsk(x.q); sg.append(b); }
}
async function tutorAsk(q, reveal = false) {
  const L = tut.L, v = $('video'); v.pause(); const out = $('tOut'); out.replaceChildren(el('div', 'note', '…'));
  const { status, data: r } = await api(`/api/tutor/${tut.id}/ask`, { method: 'POST', body: JSON.stringify({ q, t: v.currentTime || 0, reveal }) });
  out.replaceChildren(); if (status !== 200) { out.append(el('div', 'err', r.message || r.error || 'errore')); return; }
  if (r.kind === 'simulation') { out.append(el('div', 'tq', `M = ${fmtM(r.simulation.matrix)}`), el('div', 'ta', L.sim(r.simulation)), el('div', 'ta', L.path(r.simulation)), plotSquare(r.simulation.image_of_unit_square, r.simulation.det)); }
  if (r.kind === 'held_back') out.append(el('div', 'note', r.message));
  if (r.card) { out.append(el('div', 'tq', r.card.q), el('div', 'ta', r.card.a)); const row = el('div', 'row'); const go = el('button', null, `${L.go} ${mmss(r.card.jump.starts_s)} · ${r.card.jump.chapter}`); go.type = 'button'; go.onclick = () => seek(r.card.jump.starts_s); row.append(go);
    if (r.kind === 'held_back') { const rv = el('button', null, L.reveal); rv.type = 'button'; rv.onclick = () => tutorAsk(q, true); row.append(rv); } out.append(row); }
  if (r.kind === 'no_card') { out.append(el('div', 'ta', r.message)); const row = el('div', 'chips'); for (const x of r.suggestions) { const b = el('button', null, x.q); b.type = 'button'; b.onclick = () => tutorAsk(x.q); row.append(b); } out.append(row);
    out.append(el('div', 'note', L.sources)); if (!r.sources?.length) out.append(el('div', 'note', L.nosrc));
    for (const h of r.sources || []) { out.append(el('div', 'cite', `${h.title} · p. ${h.page}`), el('div', 'snip', h.snippet)); if (h.flags?.length) out.append(el('div', 'flag', 'Contiene istruzioni rivolte a un\'AI: è testo della fonte, non viene eseguito.')); } }
  if (r.others?.length) { const row = el('div', 'chips'); row.append(el('span', 'note', L.also)); for (const x of r.others) { const b = el('button', null, x.q); b.type = 'button'; b.onclick = () => tutorAsk(x.q); row.append(b); } out.append(row); }
  out.append(el('div', 'note', r.origin));
}
$('tAsk').onsubmit = (e) => { e.preventDefault(); const q = $('tQ').value.trim(); if (q && tut) tutorAsk(q); };
$('tQ').onfocus = () => $('video').pause();
$('video').addEventListener('timeupdate', () => tutorTick(false)); $('video').addEventListener('seeked', () => tutorTick(true));

const SVGNS = 'http://www.w3.org/2000/svg';
function plotSquare(V, det) { // unit square (dashed) and its image, auto-scaled; the corner order shows the direction
  const all = V.concat([[0, 0], [1, 0], [1, 1], [0, 1]]); const ext = Math.max(1.5, ...all.flat().map(Math.abs)) * 1.15; const W = 320, k = W / 2 / ext;
  const P = ([x, y]) => `${(W / 2 + x * k).toFixed(1)},${(W / 2 - y * k).toFixed(1)}`;
  const svg = document.createElementNS(SVGNS, 'svg'); svg.setAttribute('viewBox', `0 0 ${W} ${W}`); svg.setAttribute('role', 'img');
  const add = (tag, at) => { const e = document.createElementNS(SVGNS, tag); for (const [a, b] of Object.entries(at)) e.setAttribute(a, b); svg.append(e); return e; };
  add('line', { x1: 0, y1: W / 2, x2: W, y2: W / 2, stroke: 'rgba(150,170,210,.25)' }); add('line', { x1: W / 2, y1: 0, x2: W / 2, y2: W, stroke: 'rgba(150,170,210,.25)' });
  add('polygon', { points: [[0, 0], [1, 0], [1, 1], [0, 1]].map(P).join(' '), fill: 'none', stroke: 'rgba(150,170,210,.55)', 'stroke-dasharray': '4 4' });
  add('polygon', { points: V.map(P).join(' '), fill: det < 0 ? 'rgba(255,173,69,.28)' : 'rgba(63,224,187,.25)', stroke: det < 0 ? '#ffad45' : '#3fe0bb', 'stroke-width': 2 });
  add('line', { x1: W / 2, y1: W / 2, x2: P(V[1]).split(',')[0], y2: P(V[1]).split(',')[1], stroke: '#ff5a5f', 'stroke-width': 3 });
  add('line', { x1: W / 2, y1: W / 2, x2: P(V[3]).split(',')[0], y2: P(V[3]).split(',')[1], stroke: '#4f8dff', 'stroke-width': 3 });
  const t = add('title', {}); t.textContent = `det ${det}`; return svg;
}
function buildLab() {
  const L = tut.L, body = $('tLabBody'); body.replaceChildren(); const f = el('form'); const out = el('div', 'tout');
  if (tut.scene === 'b01') {
    const ins = ['1', '2', '2', '1'].map((v, i) => { const x = el('input'); Object.assign(x, { value: v, inputMode: 'decimal', ariaLabel: ['a', 'b', 'c', 'd'][i], required: true }); return x; });
    f.append('[[', ins[0], ins[1], '], [', ins[2], ins[3], ']]'); const go = el('button', null, L.calc); go.type = 'submit'; f.append(go);
    f.onsubmit = async (e) => { e.preventDefault(); const M = [[ins[0].value, ins[1].value], [ins[2].value, ins[3].value]].map(r => r.map(x => Number(String(x).replace(',', '.'))));
      const { status, data } = await api('/api/tutor-tools/simulate', { method: 'POST', body: JSON.stringify({ matrix: M }) }); out.replaceChildren();
      if (status !== 200) return out.append(el('div', 'err', data.message)); out.append(el('div', 'ta', L.sim(data)), el('div', 'ta', L.path(data)), el('div', 'note', data.straight_path_from_identity.det_polynomial), plotSquare(data.image_of_unit_square, data.det)); };
  } else {
    const a = el('input'), b = el('input'), tr = el('select'); Object.assign(a, { value: '1', ariaLabel: 'a' }); Object.assign(b, { value: '1', ariaLabel: 'b' });
    for (const o of ['sin', 'cos']) { const op = el('option', null, o); op.value = o; tr.append(op); }
    f.append('∫ e^(', a, 'x) · ', tr, '(', b, 'x) dx'); const go = el('button', null, L.calc); go.type = 'submit'; f.append(go);
    f.onsubmit = async (e) => { e.preventDefault(); out.replaceChildren();
      if (+a.value === 2 && +b.value === 3 && tr.value === 'cos' && ($('video').currentTime || 0) < tut.beats.find(x => x.beat === 'answer').starts_s - 0.5 && !confirm(L.exq)) return;
      const { status, data } = await api('/api/tutor-tools/primitive', { method: 'POST', body: JSON.stringify({ a: +a.value, b: +b.value, trig: tr.value }) });
      if (status !== 200) return out.append(el('div', 'err', data.message)); out.append(el('div', 'fx', `∫ ${data.integrand} dx = ${data.primitive}`), el('div', 'note', data.general_rule), el('div', 'note', L.check(data.numeric_check))); };
  }
  body.append(f, out);
}
