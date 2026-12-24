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
