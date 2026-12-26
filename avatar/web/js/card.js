// Inline chat card for a Gabriele-inspired contribution (MCP App view, also usable standalone).
// Data comes from the MCP host (ui/notifications/tool-result → structuredContent) or, standalone, from URL params.
// The 3D character is the same runtime as the viewer (lighter groom); audio plays only after a click.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { loadCharacter } from './avatar/character.js';
import { makeStage } from './avatar/stage.js';
import { lipModel, buildTrack } from './avatar/visemes.js';
import { Performer } from './avatar/performer.js';

const BASE = window.__BASE__ || '';
const $ = id => document.getElementById(id);
const KIND = { documented: 'Dichiarazione documentata', inspired: 'Proposta AI ispirata al metodo di Gabriele', hypothesis: 'Ipotesi AI (inferenza)' };
const STATE_IT = { idle: 'riposo', listening: 'ascolto', thinking: 'riflessione', speaking: 'parla', agreement: 'accordo', disagreement: 'disaccordo', discovery: 'scoperta' };
const inHost = window.parent !== window;
const log = (...a) => { (window.__cardLog ||= []).push(a.join(' ')); };

// ---------------- host bridge (MCP Apps, JSON-RPC over postMessage) ----------------
let rid = 1; const waiting = new Map();
const post = m => window.parent.postMessage({ jsonrpc: '2.0', ...m }, '*');
const rpc = (method, params, ms = 2500) => new Promise((res, rej) => { const id = rid++; waiting.set(id, { res, rej }); post({ id, method, params }); setTimeout(() => { if (waiting.delete(id)) rej(new Error('timeout ' + method)); }, ms); });
const notify = (method, params = {}) => post({ method, params });
let data = null, onData = null;
function applyHost(ctx = {}) { if (ctx.theme) document.documentElement.dataset.theme = ctx.theme; for (const [k, v] of Object.entries(ctx.styles?.variables || {})) document.documentElement.style.setProperty(k, v); }
addEventListener('message', e => {
  if (e.source !== window.parent) return; const m = e.data; if (!m || m.jsonrpc !== '2.0') return;
  if (m.id !== undefined && waiting.has(m.id) && ('result' in m || 'error' in m)) { const w = waiting.get(m.id); waiting.delete(m.id); return m.error ? w.rej(new Error(m.error.message)) : w.res(m.result); }
  switch (m.method) {
    case 'ui/notifications/tool-input': if (!data) show({ text: m.params?.arguments?.text || '', kind: m.params?.arguments?.kind, provisional: true }); break;
    case 'ui/notifications/tool-result': { const r = m.params || {}; const sc = r.structuredContent; if (sc) show(sc); else show({ text: (r.content || []).map(c => c.text || '').join('\n'), kind: 'hypothesis' }); break; }
    case 'ui/notifications/tool-cancelled': $('err').textContent = 'Contributo annullato.'; break;
    case 'ui/notifications/host-context-changed': applyHost(m.params); break;
    case 'ui/resource-teardown': teardown(); if (m.id !== undefined) post({ id: m.id, result: {} }); break;
    // test hooks used only by the local host simulator (a real host never sends these)
    case 'x-neurocinema/state': post({ id: m.id, result: { ready: !!avatar, playing, words: words.length, highlighted: words.findIndex(w => w.el.classList.contains('cur')), state: avatar?.perf.state, kind: data?.kind, stats: avatar?.ch.stats && { buildMs: avatar.ch.stats.buildMs } } }); break;
    case 'x-neurocinema/snapshot': avatar?.st.renderer.render(avatar.st.scene, avatar.st.camera); post({ id: m.id, result: { png: $('c').toDataURL('image/png') } }); break;
  }
});
new ResizeObserver(() => { if (inHost) notify('ui/notifications/size-changed', { width: Math.ceil(document.documentElement.scrollWidth), height: Math.ceil(document.documentElement.scrollHeight) }); }).observe(document.body);

// ---------------- text, provenance, highlight ----------------
let words = [], wordEls = [];
function show(d) {
  if (!d.provisional) data = d;
  const kind = KIND[d.kind] ? d.kind : 'hypothesis';
  $('kind').className = 'kind ' + kind; $('kind').textContent = d.kindLabel || KIND[kind];
  const txt = $('txt'); txt.textContent = '';
  wordEls = (d.text || '').split(/(\s+)/).map(tok => { if (/^\s+$/.test(tok) || !tok) { txt.append(tok); return null; } const s = document.createElement('span'); s.className = 'w'; s.textContent = tok; txt.append(s); return s; }).filter(Boolean);
  const s = d.source; $('src').textContent = kind === 'documented' && s ? `Fonte: ${s.file}${s.section ? ' · ' + s.section : ''}${s.id ? ' · ' + s.id : ''}` : kind === 'documented' ? 'Fonte mancante' : 'Non è una dichiarazione di Gabriele.';
  if (!d.provisional) { prepareAudio(d.audio).then(() => { if (d.autoplay) autoplay(); }).catch(err => { $('err').textContent = 'Audio non disponibile: solo testo.'; log('audio', err.message); }); onData?.(d); }
}
const norm = w => w.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9']/g, '');
function mapWords(meta) { // align TTS words (no punctuation) to the displayed tokens, in order
  words = []; let j = 0; const ws = meta?.words || [];
  for (const w of ws) { const n = norm(w.w || ''); let k = j; while (k < wordEls.length && norm(wordEls[k].textContent) !== n && k < j + 3) k++; if (k < wordEls.length && norm(wordEls[k].textContent) === n) { words.push({ el: wordEls[k], t0: w.t0, t1: w.t1 }); j = k + 1; } }
}

// ---------------- audio (opt-in by click) ----------------
let meta = null, actx = null, gain = null, buf = null, src = null, t0 = 0, muted = false, playing = false, wavUrl = null;
async function prepareAudio(a) {
  if (!a || a.status === 'none') { $('play').disabled = true; label('Solo testo'); return; }
  const jsonUrl = `${BASE}/${a.path}.json`; wavUrl = `${BASE}/${a.path}.wav`;
  $('play').disabled = true; label(a.status === 'pending' ? 'Sintesi vocale…' : 'Ascolta');
  for (let i = 0; i < (a.status === 'ready' ? 2 : 240); i++) { const r = await fetch(jsonUrl, { cache: 'no-store' }).catch(() => null); if (r?.ok) { meta = await r.json(); break; } await new Promise(r => setTimeout(r, 1000)); } // D81: a 'ready' file that 404s is missing, not pending
  if (!meta) { label('Solo testo'); throw new Error('no speech meta'); }
  mapWords(meta); $('play').disabled = false; label('Ascolta'); onMeta?.(meta);
}
let onMeta = null;
// autoplay (D82, Riccardo's opt-in via set_gabriele_companion): try to start on arrival; a host or browser that blocks audio
// without a gesture keeps the context suspended, then the first tap anywhere on the card starts the voice.
async function autoplay() {
  if (playing || !meta) return;
  await Promise.race([avatarReady, new Promise(r => setTimeout(r, 8000))]); // lips must move with the voice
  try { actx ||= new AudioContext(); const ok = await Promise.race([actx.resume().then(() => actx.state === 'running'), new Promise(r => setTimeout(() => r(false), 700))]);
    if (ok) return void play();
  } catch {}
  label('Tocca per ascoltare'); const go = e => { if (e.target.closest('button')) return; $('card').removeEventListener('pointerdown', go); if (!playing) play().catch(() => {}); }; $('card').addEventListener('pointerdown', go);
}
const label = t => { $('playLbl').textContent = t; };
// thin progress line under the text while speaking (D81)
const progress = t => { const on = t !== null && t !== undefined && meta?.duration; $('prog').classList.toggle('on', !!on); $('progBar').style.width = on ? Math.min(100, 100 * t / meta.duration).toFixed(2) + '%' : '0%'; };
async function play() {
  if (!meta) return; stop();
  actx ||= new AudioContext(); if (actx.state === 'suspended') await actx.resume();
  if (!gain) { gain = actx.createGain(); gain.connect(actx.destination); } gain.gain.value = muted ? 0 : 1;
  buf ||= await actx.decodeAudioData(await (await fetch(wavUrl)).arrayBuffer());
  src = actx.createBufferSource(); src.buffer = buf; src.connect(gain); t0 = actx.currentTime + 0.05; src.start(t0); playing = true;
  src.onended = () => { playing = false; };
  avatar?.speak(); label('Riascolta');
}
function stop() { if (src) { try { src.stop(); } catch {} src = null; } playing = false; avatar?.stopSpeak(); for (const w of words) w.el.classList.remove('cur'); progress(null); }
const clock = () => (playing && actx ? actx.currentTime - t0 : null);
let cc = true;
function highlight(t) { progress(t); if (!cc) return; for (const w of words) w.el.classList.toggle('cur', t !== null && t >= w.t0 - 0.04 && t < w.t1 + 0.02); }

// ---------------- 3D avatar ----------------
let avatar = null, avatarReadyResolve; const avatarReady = new Promise(r => { avatarReadyResolve = r; });
async function initAvatar() {
  const cv = $('c');
  const ch = await loadCharacter({ base: BASE, hairDensity: 1.0, strands: 8 });
  const st = makeStage(cv, { pixelRatio: Math.min(1.5, devicePixelRatio) }); st.scene.add(ch.root);
  const headC = new THREE.Vector3(0, 2.0, 1.0), ctl = new OrbitControls(st.camera, cv);
  ctl.enableZoom = false; ctl.enablePan = false; ctl.enableDamping = true; ctl.rotateSpeed = 0.6;
  const front = () => { st.camera.position.set(headC.x, headC.y - 0.8, headC.z + 86); ctl.target.set(headC.x, headC.y - 3.6, headC.z); ctl.update(); }; // D81: the whole crown of curls in frame
  front(); st.resize(); new ResizeObserver(() => st.resize()).observe(cv);
  const perf = new Performer(ch, { camera: st.camera });
  const rmq = matchMedia('(prefers-reduced-motion: reduce)'); perf.reducedMotion = rmq.matches; $('rm').setAttribute('aria-pressed', perf.reducedMotion);
  perf.on(s => { $('st').textContent = STATE_IT[s] || s; $('st').dataset.s = s; }); $('st').textContent = STATE_IT.idle; $('st').dataset.s = 'idle';
  const lips = lipModel(ch.ict, ch.head.rest); let track = null;
  onMeta = m => { track = buildTrack(m, lips); }; if (meta) onMeta(meta);
  avatar = {
    speak: () => { if (track) perf.speak(meta, track, clock); },
    stopSpeak: () => { perf.stopSpeaking(); },
    setRM: v => { perf.reducedMotion = v; }, front, perf, st, ch,
  };
  $('note').textContent = '';
  // render only while the card is on screen; ~30 fps cap when idle
  let visible = true, last = performance.now(), acc = 0;
  new IntersectionObserver(es => { visible = es.some(e => e.isIntersecting); }).observe(cv);
  st.renderer.setAnimationLoop(() => {
    const now = performance.now(), dt = (now - last) / 1000; last = now; if (!visible) return;
    acc += dt; const fast = playing; if (!fast && acc < 1 / 30) return; const step = acc; acc = 0;
    ctl.update(); perf.update(step); highlight(clock()); st.renderer.render(st.scene, st.camera);
  });
  window.__card = { ...avatar, ready: true, stats: ch.stats }; avatarReadyResolve();
  if (inHost) notify('notifications/message', { level: 'info', logger: 'gabriele-card', data: `avatar ready in ${ch.stats.buildMs} ms` });
}
function teardown() { stop(); avatar?.st.renderer.setAnimationLoop(null); actx?.close(); }

// ---------------- controls ----------------
$('play').onclick = () => play().catch(e => { $('err').textContent = 'Audio non riproducibile.'; log(e.message); });
$('stop').onclick = stop;
$('mute').onclick = () => { muted = !muted; $('mute').setAttribute('aria-pressed', muted); if (gain) gain.gain.value = muted ? 0 : 1; };
$('cc').onclick = () => { cc = !cc; $('cc').setAttribute('aria-pressed', cc); if (!cc) for (const w of words) w.el.classList.remove('cur'); };
$('rm').onclick = () => { const v = $('rm').getAttribute('aria-pressed') !== 'true'; $('rm').setAttribute('aria-pressed', v); avatar?.setRM(v); };
$('big').onclick = () => { const v = !$('card').classList.contains('big'); $('card').classList.toggle('big', v); $('big').setAttribute('aria-pressed', v); $('big').setAttribute('aria-label', v ? 'Riduci' : 'Ingrandisci'); $('big').title = v ? 'Riduci' : 'Ingrandisci'; };
$('front').onclick = () => avatar?.front();
addEventListener('keydown', e => { if (e.code === 'Escape') stop(); });

// ---------------- boot ----------------
(async () => {
  if (inHost) {
    try { const r = await rpc('ui/initialize', { protocolVersion: '2026-01-26', clientInfo: { name: 'gabriele-companion-card', version: '1.0.0' }, appInfo: { name: 'gabriele-companion-card', version: '1.0.0' }, appCapabilities: { availableDisplayModes: ['inline'] } });
      applyHost(r?.hostContext); notify('ui/notifications/initialized', {}); log('host', r?.hostInfo?.name || '?'); }
    catch (e) { log('no host handshake', e.message); }
  }
  if (!data && !inHost) { const q = new URLSearchParams(location.search); const u = q.get('u') || 'intro';
    const m = await (await fetch(`${BASE}/build/speech/${u}.json`)).json().catch(() => ({ text: '' }));
    show({ text: q.get('text') || m.text, kind: q.get('kind') || 'hypothesis', source: q.get('src') ? { file: q.get('src') } : null, audio: { status: 'ready', path: `build/speech/${u}` } }); }
  try { await initAvatar(); }
  catch (e) { // explicit fallback: text + audio, no 3D
    $('note').textContent = 'Avatar 3D non disponibile: testo e audio'; $('err').textContent = 'Fallback senza 3D (' + e.message + ').'; log('avatar', e.message); window.__card = { ready: false, error: e.message };
  }
})();
