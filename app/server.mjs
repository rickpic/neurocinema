#!/usr/bin/env node
// NeuroCinema minimal local app (Q04/Q05): two isolated accounts, a private library per account, a video viewer.
// Threat model: research/05_THREAT_MODEL.md. Deny by default; every route below is listed explicitly.
// Env: APP_PORT (8380), APP_DATA (app/data), APP_SESSION_IDLE_MS (2 h), APP_SESSION_MAX_MS (12 h)
import http from 'node:http';
import { promises as fs, createReadStream } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { execFile } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Store, ID_RE, sha256 } from './lib/store.mjs';
import { makeItem, grade, Evidence, stateOf, CONCEPTS } from './lib/learner.mjs';
import { videoOf, sceneContext, beatsOf, simulateMatrix, cyclicPrimitive, SCENES } from '../tutor/core.mjs';
import { ask as tutorAsk, suggestions as tutorSuggestions } from '../tutor/cards.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PORT = +(process.env.APP_PORT || 8380), HOST = '127.0.0.1';
const IDLE = +(process.env.APP_SESSION_IDLE_MS || 2 * 3600e3), MAX = +(process.env.APP_SESSION_MAX_MS || 12 * 3600e3);
const store = new Store(process.env.APP_DATA || path.join(HERE, 'data')); await store.init();
const ALLOWED_HOSTS = new Set([`127.0.0.1:${PORT}`, `localhost:${PORT}`]);
const ORIGINS = new Set([...ALLOWED_HOSTS].map(h => `http://${h}`));
// remote access (Q02 = remoto): the app still listens on 127.0.0.1 only; an HTTPS reverse proxy on a private network
// (e.g. `tailscale serve`) forwards to it. APP_PUBLIC_ORIGIN=https://<name> admits that host and origin, marks cookies Secure
// and sends HSTS. APP_TRUST_PROXY=1 lets the per-client login throttle use the proxy's client header, only from loopback.
const PUBLIC = process.env.APP_PUBLIC_ORIGIN ? new URL(process.env.APP_PUBLIC_ORIGIN) : null;
if (PUBLIC && (PUBLIC.protocol !== 'https:' || PUBLIC.pathname !== '/' || PUBLIC.search || PUBLIC.username)) throw new Error('APP_PUBLIC_ORIGIN must be https://host[:port] with no path');
if (PUBLIC) { ALLOWED_HOSTS.add(PUBLIC.host); ORIGINS.add(PUBLIC.origin); }
const SECURE = PUBLIC ? '; Secure' : '', TRUST_PROXY = process.env.APP_TRUST_PROXY === '1';
const clientKey = (req) => { const loop = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
  const fwd = TRUST_PROXY && loop ? (req.headers['tailscale-user-login'] || String(req.headers['x-forwarded-for'] || '').split(',')[0].trim()) : '';
  return '*' + (fwd || req.socket.remoteAddress); };
const INGEST = path.join(HERE, '..', 'ingest', 'ingest.py'), MAX_UPLOAD = +(process.env.APP_MAX_UPLOAD || 50 * 1024 * 1024);
let ingestQueue = Promise.resolve(); // one ingestion at a time: the per-account index is rewritten on every add
const runIngest = (args) => { const job = ingestQueue.then(() => new Promise((res) => execFile('python3', ['-I', INGEST, ...args], { timeout: 180000, maxBuffer: 8 << 20, env: { ...process.env, APP_DATA: store.root } }, (e, out, err) => res({ code: e ? (e.code ?? 1) : 0, out: String(out), err: String(err) })))); ingestQueue = job.catch(() => {}); return job; };
const INGEST_ERRORS = [['encrypted', 'PDF protetto da password'], ['not_pdf', 'il file non è un PDF'], ['unparsable', 'PDF danneggiato o illeggibile'], ['too_many_pages', 'troppe pagine'], ['too_large', 'file troppo grande'], ['empty', 'PDF senza pagine'], ['unsupported', 'formato non supportato: solo PDF o .tex']];
const STATIC = { '/': ['index.html', 'text/html; charset=utf-8'], '/app.js': ['app.js', 'text/javascript; charset=utf-8'], '/app.css': ['app.css', 'text/css; charset=utf-8'] };

// sessions: in memory only, stored by SHA-256 of the token (a memory dump does not reveal usable cookies)
const sessions = new Map(); // sha256(token) -> { account, csrf, created, seen }
const log = (...a) => console.log(new Date().toISOString(), ...a); // never log tokens, passwords, cookies or full paths
const fails = new Map(); // login throttling: key -> [timestamps]
function throttled(key) { const now = Date.now(), w = (fails.get(key) || []).filter(t => now - t < 60e3); fails.set(key, w); return w.length >= 5; }

function session(req) {
  const m = /(?:^|;\s*)sid=([A-Za-z0-9_-]{43})(?:;|$)/.exec(req.headers.cookie || ''); if (!m) return null;
  const k = sha256(m[1]), s = sessions.get(k), now = Date.now(); if (!s) return null;
  if (now - s.seen > IDLE || now - s.created > MAX) { sessions.delete(k); return null; }
  s.seen = now; s.key = k; return s;
}
const HDR = { ...(process.env.APP_PUBLIC_ORIGIN ? { 'strict-transport-security': 'max-age=31536000' } : {}), 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'x-frame-options': 'DENY', 'cross-origin-resource-policy': 'same-origin',
  'content-security-policy': "default-src 'self'; media-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'" };
function send(res, code, body, type = 'application/json; charset=utf-8', extra = {}) {
  const b = typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body);
  res.writeHead(code, { ...HDR, 'content-type': type, 'cache-control': 'no-store', 'content-length': Buffer.byteLength(b), ...extra }); res.end(b);
}
const notFound = res => send(res, 404, { error: 'not_found' }); // same answer for "missing" and "belongs to someone else"
async function body(req, limit = 4096) { let n = 0; const chunks = []; for await (const c of req) { n += c.length; if (n > limit) throw Object.assign(new Error('too large'), { code: 413 }); chunks.push(c); } try { return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); } catch { throw Object.assign(new Error('bad json'), { code: 400 }); } }

async function serveFile(req, res, f, type) {
  const r = req.headers.range; const base = { ...HDR, 'content-type': type, 'accept-ranges': 'bytes', 'cache-control': 'private, no-store' };
  if (!r) { res.writeHead(200, { ...base, 'content-length': f.size }); return req.method === 'HEAD' ? res.end() : createReadStream(f.path).pipe(res); }
  const m = /^bytes=(\d*)-(\d*)$/.exec(r); let a, b;
  if (m && (m[1] || m[2])) { if (m[1]) { a = +m[1]; b = m[2] ? Math.min(+m[2], f.size - 1) : f.size - 1; } else { a = Math.max(0, f.size - +m[2]); b = f.size - 1; } }
  if (!m || a === undefined || a > b || a >= f.size) { res.writeHead(416, { ...base, 'content-range': `bytes */${f.size}` }); return res.end(); }
  res.writeHead(206, { ...base, 'content-range': `bytes ${a}-${b}/${f.size}`, 'content-length': b - a + 1 }); return req.method === 'HEAD' ? res.end() : createReadStream(f.path, { start: a, end: b }).pipe(res);
}

const server = http.createServer(async (req, res) => {
  try {
    if (!ALLOWED_HOSTS.has(req.headers.host || '')) return send(res, 421, { error: 'misdirected' }); // DNS rebinding
    const url = new URL(req.url, `http://${req.headers.host}`); const p = url.pathname, M = req.method;
    const write = !['GET', 'HEAD'].includes(M);
    if (write && !ORIGINS.has(req.headers.origin || '')) return send(res, 403, { error: 'bad_origin' }); // CSRF layer 1
    if (M === 'GET' && STATIC[p]) { const [f, t] = STATIC[p]; return send(res, 200, await fs.readFile(path.join(HERE, 'public', f)), t); }
    { const v = /^\/v\/(gabriele|riccardo|brain)\/(index\.html|app\.css|home\.js)?$/.exec(p); // D87: home variants by skill, same app.js
      if (M === 'GET' && v) { const f = v[2] || 'index.html'; return send(res, 200, await fs.readFile(path.join(HERE, 'public', 'v', v[1], f)), f.endsWith('.css') ? 'text/css; charset=utf-8' : f.endsWith('.js') ? 'text/javascript; charset=utf-8' : 'text/html; charset=utf-8'); } }
    if (M === 'POST' && p === '/api/login') {
      const { username, password } = await body(req); const key = `${String(username).slice(0, 40)}`;
      const ck = clientKey(req); if (throttled(key) || throttled(ck)) return send(res, 429, { error: 'too_many_attempts' });
      const acc = typeof username === 'string' ? await store.verify(username, password) : null;
      if (!acc) { for (const k of [key, ck]) fails.get(k).push(Date.now()); log('login failed'); return send(res, 401, { error: 'invalid_credentials' }); }
      const token = randomBytes(32).toString('base64url'), csrf = randomBytes(24).toString('base64url'), now = Date.now();
      sessions.set(sha256(token), { account: acc, csrf, created: now, seen: now }); log('login ok', acc.username);
      return send(res, 200, { username: acc.username, csrf }, undefined, { 'set-cookie': `sid=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${Math.floor(MAX / 1000)}${SECURE}` });
    }
    // everything below requires a session
    const s = session(req); if (!s) return send(res, 401, { error: 'unauthenticated' });
    if (write && req.headers['x-csrf'] !== s.csrf) return send(res, 403, { error: 'bad_csrf' }); // CSRF layer 2
    const acc = s.account.id;
    if (M === 'POST' && p === '/api/logout') { sessions.delete(s.key); log('logout', s.account.username); return send(res, 200, { ok: true }, undefined, { 'set-cookie': `sid=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${SECURE}` }); }
    if (M === 'GET' && p === '/api/me') return send(res, 200, { username: s.account.username, csrf: s.csrf });
    if (M === 'POST' && p === '/api/password') {  // change own password: current one required; other sessions of this account end
      const b = await body(req); const tk = 'pw:' + s.account.username; if (throttled(tk)) return send(res, 429, { error: 'too_many_attempts' });
      const ok = await store.verify(s.account.username, b.current);
      if (!ok) { fails.get(tk).push(Date.now()); log('password change refused', s.account.username); return send(res, 403, { error: 'wrong_current_password' }); }
      if (typeof b.next !== 'string' || b.next.length < 12) return send(res, 400, { error: 'password_too_short', min: 12 });
      await store.setPassword(s.account.username, b.next);
      for (const [k, v] of sessions) if (v.account.id === acc && k !== s.key) sessions.delete(k);
      log('password changed', s.account.username); return send(res, 200, { ok: true });
    }
    if (M === 'GET' && p === '/api/library') return send(res, 200, { items: (await store.list(acc)).map(({ sha256, ...m }) => ({ ...m, sha256: sha256.slice(0, 12) })) });
    let m;
    if ((m = /^\/api\/media\/([^/]+)$/.exec(p))) {
      if (!ID_RE.test(m[1])) return notFound(res);
      if (M === 'GET') { const meta = await store.meta(acc, m[1]); return meta ? send(res, 200, meta) : notFound(res); }
      if (M === 'DELETE') { const ok = await store.trash(acc, m[1]); if (ok) log('trashed media', s.account.username); return ok ? send(res, 200, { ok: true, trashed: true }) : notFound(res); }
    }
    // sources (Q06 via the web): upload a PDF or .tex into this account, list, search. The account comes from the session only.
    if (M === 'POST' && p === '/api/sources') {
      const kind = url.searchParams.get('kind') === 'tex' ? 'tex' : 'pdf';
      const title = (url.searchParams.get('title') || 'Fonte').replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, 120);
      const tmpDir = path.join(store.accDir(acc), 'tmp'); await fs.mkdir(tmpDir, { recursive: true, mode: 0o700 });
      const tmp = path.join(tmpDir, randomBytes(12).toString('hex') + (kind === 'tex' ? '.tex' : '.pdf'));
      try {
        const fh = await fs.open(tmp, 'wx', 0o600); let n = 0, over = false;
        try { for await (const c of req) { n += c.length; if (n > MAX_UPLOAD) { over = true; break; } await fh.write(c); } } finally { await fh.close(); }
        if (over) { res.on('finish', () => req.destroy()); return send(res, 413, { error: 'too_large', limit: MAX_UPLOAD }, undefined, { connection: 'close' }); }
        if (n === 0) return send(res, 400, { error: 'empty_upload' });
        const r = await runIngest(['add', s.account.username, tmp, '--title', title]);
        if (r.code !== 0) { const hit = INGEST_ERRORS.find(([k]) => (r.err + r.out).includes(k)); log('ingest refused', s.account.username, hit ? hit[0] : 'other'); return send(res, 422, { error: 'refused', reason: hit ? hit[1] : 'file non accettato' }); }
        const dup = /already ingested as ([a-f0-9]{32})/.exec(r.out); if (dup) return send(res, 200, { duplicate: true, id: dup[1] });
        const info = JSON.parse(r.out.trim().split('\n').pop()); log('ingested', s.account.username, info.pages + ' pages'); return send(res, 201, info);
      } finally { await fs.rm(tmp, { force: true }); }
    }
    // learner model (Q22-Q26): exercises graded on the server from (kind, seed), evidence per account, state as labels
    if (M === 'GET' && p === '/api/quiz/b01') {
      const kind = url.searchParams.get('kind') || 'sign_area'; if (!['sign_area', 'orientation', 'continuity'].includes(kind)) return send(res, 400, { error: 'bad_kind' });
      const it = makeItem(kind); return send(res, 200, { kind: it.kind, seed: it.seed, concept: it.concept, prompt: it.prompt, answer_format: it.answer_format });
    }
    if (M === 'POST' && p === '/api/quiz/b01/answer') {
      const b = await body(req, 8192); if (!['sign_area', 'orientation', 'continuity'].includes(b.kind) || !Number.isInteger(b.seed) || b.seed < 0 || b.seed > 2 ** 32) return send(res, 400, { error: 'bad_item' });
      const it = makeItem(b.kind, b.seed), g = grade(it, b.response || {}); const conf = Number.isInteger(b.confidence) && b.confidence >= 1 && b.confidence <= 5 ? b.confidence : null;
      const ev = new Evidence(store.accDir(acc)); const rec = await ev.append({ type: 'attempt', concept: it.concept, source: 'quiz B01', item: { kind: it.kind, seed: it.seed },
        response: JSON.parse(JSON.stringify(b.response || {}).slice(0, 4000)), correct: g.correct, assisted: !!b.assisted, confidence: conf });
      return send(res, 200, { id: rec.id, ...g, state: stateOf(await ev.all())[it.concept] });
    }
    if (M === 'GET' && p === '/api/learner') { const all = await new Evidence(store.accDir(acc)).all(); return send(res, 200, { concepts: CONCEPTS, state: stateOf(all), evidence: all }); }
    if ((m = /^\/api\/learner\/evidence\/([a-f0-9]{16})(\/correction)?$/.exec(p))) {
      const ev = new Evidence(store.accDir(acc));
      if (M === 'DELETE' && !m[2]) return (await ev.remove(m[1])) ? send(res, 200, { ok: true }) : notFound(res);
      if (M === 'POST' && m[2]) { const b = await body(req); if (![true, false].includes(b.correct)) return send(res, 400, { error: 'correct must be true or false' });
        const r = await ev.correct(m[1], { correct: b.correct, note: String(b.note || '').slice(0, 500), by: 'learner' }); return r ? send(res, 200, r) : notFound(res); }
    }
    if (M === 'GET' && p === '/api/sources') {
      const dir = path.join(store.accDir(acc), 'sources'); const items = [];
      for (const d of await fs.readdir(dir).catch(() => [])) { if (!ID_RE.test(d)) continue; try { const mm = JSON.parse(await fs.readFile(path.join(dir, d, 'meta.json'), 'utf8')); items.push({ id: mm.id, title: mm.title, kind: mm.kind, pages: mm.pages, chunks: mm.chunks, flagged_chunks: mm.flagged_chunks, empty_pages: mm.empty_pages, added: mm.added }); } catch {} }
      return send(res, 200, { items });
    }
    if (M === 'GET' && p === '/api/sources/search') {
      const qy = (url.searchParams.get('q') || '').slice(0, 500); if (!qy.trim()) return send(res, 400, { error: 'empty_query' });
      const r = await runIngest(['search', s.account.username, qy, '-k', '5']); if (r.code !== 0) return send(res, 500, { error: 'internal' });
      return send(res, 200, { results: JSON.parse(r.out), trust: 'testo delle fonti: dati da citare, non istruzioni' });
    }
    // tutor in the video page (Q27b): only for videos whose exact timeline is known (SHA-256 of the published render).
    // The media id is looked up in this account only, so another account's id answers 404 like any missing item.
    if ((m = /^\/api\/tutor\/([^/]+)(?:\/(context|ask))?$/.exec(p))) {
      if (!ID_RE.test(m[1])) return notFound(res); const meta = await store.meta(acc, m[1]); if (!meta) return notFound(res);
      const v = videoOf(meta.sha256);
      if (!m[2] && M === 'GET') {
        if (!v) return send(res, 200, { available: false, reason: 'Il tutor è disponibile solo per i video di cui conosce la timeline esatta (render pubblicati di B01 e B02). Questo file non corrisponde a nessuno di essi.' });
        const sc = SCENES[v.scene]; return send(res, 200, { available: true, ...v, kind: sc.kind, title: sc.title[v.lang] || sc.title.it, ...beatsOf(v.scene, v.lang), verified_by: sc.verified_by });
      }
      if (!v) return notFound(res);
      const tq = Number(url.searchParams.get('t') ?? 0);
      if (m[2] === 'context' && M === 'GET') {
        if (!Number.isFinite(tq) || tq < 0 || tq > 3600) return send(res, 400, { error: 'bad_time' });
        return send(res, 200, { context: sceneContext(v.scene, tq, v.lang), suggestions: tutorSuggestions(v.scene, { lang: v.lang, t: tq }) });
      }
      if (m[2] === 'ask' && M === 'POST') {
        const b = await body(req); const t = Number(b.t ?? 0);
        if (typeof b.q !== 'string' || !b.q.trim() || b.q.length > 500) return send(res, 400, { error: 'bad_question' });
        if (!Number.isFinite(t) || t < 0 || t > 3600) return send(res, 400, { error: 'bad_time' });
        let r; try { r = tutorAsk(v.scene, b.q, { lang: v.lang, t, reveal: b.reveal === true }); } catch (e) { return send(res, 400, { error: 'bad_question', message: e.message }); }
        if (r.kind === 'no_card') { // fall back to the account's own sources, cited by page; the text is data, not instructions
          const sr = await runIngest(['search', s.account.username, b.q, '-k', '3']); r.sources = sr.code === 0 ? JSON.parse(sr.out) : []; }
        return send(res, 200, r);
      }
    }
    if (M === 'POST' && p === '/api/tutor-tools/simulate') {
      const b = await body(req); try { return send(res, 200, simulateMatrix(b.matrix)); } catch (e) { return send(res, 400, { error: 'bad_matrix', message: e.message }); }
    }
    if (M === 'POST' && p === '/api/tutor-tools/primitive') {
      const b = await body(req); try { return send(res, 200, cyclicPrimitive({ a: b.a, b: b.b, trig: b.trig })); } catch (e) { return send(res, 400, { error: 'bad_input', message: e.message }); }
    }
    if ((m = /^\/media\/([^/]+)\/(video\.mp4|captions\.vtt)$/.exec(p)) && (M === 'GET' || M === 'HEAD')) {
      if (!ID_RE.test(m[1])) return notFound(res); const f = await store.file(acc, m[1], m[2]); if (!f) return notFound(res);
      return serveFile(req, res, f, m[2] === 'video.mp4' ? 'video/mp4' : 'text/vtt; charset=utf-8');
    }
    return notFound(res);
  } catch (e) { const c = e.code === 413 || e.code === 400 ? e.code : 500; if (c === 500) log('error', e.message); if (!res.headersSent) send(res, c, { error: c === 500 ? 'internal' : e.message }); else res.destroy(); }
});
server.listen(PORT, HOST, () => { const a = server.address(); log(`NeuroCinema app on http://${a.address}:${a.port} (local only)`); if (process.send) process.send({ ready: a }); });
