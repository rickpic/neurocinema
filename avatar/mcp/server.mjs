#!/usr/bin/env node
// Gabriele Companion — MCP server (stdio, newline-delimited JSON-RPC 2.0, no dependencies).
// MCP Apps extension (SEP-1865, spec 2026-01-26): the tool links to a ui:// resource rendered by the host inline.
//
// Tools
//   show_gabriele_contribution  text + provenance (documented / inspired / hypothesis) → inline card with the 3D avatar
//   set_gabriele_companion      turn the companion off/on (local flag file; off = text only, no card, no audio); autoplay opt-in
//   gabriele_perspective        retrieve the documented profile items (G01–G14, P01–P14, method protocol) relevant to a question
// Resource
//   ui://gabriele-companion/card.html   (text/html;profile=mcp-app), assets from the local server on 127.0.0.1 only
//
// Nothing leaves the machine: TTS is local (Kokoro), assets are served by tools/server.mjs on 127.0.0.1 behind a
// per-install token, the reference image is never served cross-origin. No microphone, no chat capture, no telemetry.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { startServer, cardToken, root, runtime } from '../tools/server.mjs';

const PROJECT = path.resolve(root, '..');
const PORT = +(process.env.AVATAR_PORT || 8377);
const DISABLED = path.join(runtime, 'build', 'companion_disabled');
const SETTINGS = path.join(runtime, 'build', 'companion_settings.json'); // { autoplay } — opt-in by Riccardo (D82)
const settings = () => { try { return JSON.parse(fs.readFileSync(SETTINGS, 'utf8')); } catch { return {}; } };
const SPEECH = path.join(runtime, 'build', 'speech', 'mcp');
const PY = path.join(runtime, 'tools', '.venv', 'bin', 'python');
const UI_URI = 'ui://gabriele-companion/card.html';
const ORIGIN = `http://127.0.0.1:${PORT}`;
const VERSION = '1.1.0';
const err = (...a) => process.stderr.write(a.join(' ') + '\n');

let BASE = null;
async function ensureAssets() {
  if (BASE) return BASE;
  try { await startServer({ port: PORT, quiet: true }); err('asset server started on', ORIGIN); }
  catch (e) { if (e.code !== 'EADDRINUSE') throw e; err('asset server already running on', ORIGIN); }
  BASE = `${ORIGIN}/k/${cardToken()}`; return BASE;
}

// ---------- provenance ----------
const SOURCES = {
  G: { file: 'research/03_GABRIELE_PERSPECTIVE.md', section: '§2 profilo documentato' },
  P: { file: 'docs/01_PRODUCT.md', section: 'requisiti di prodotto' },
  D: { file: 'DECISIONS.md', section: 'decision ledger' },
};
function checkSource(src) {
  const id = String(src?.id || '').trim().toUpperCase();
  const m = /^([GPD])(\d{2})$/.exec(id);
  if (!m) return { ok: false, why: 'Per una dichiarazione documentata serve source.id del dossier: G01–G14, P01–P14 o un D-id confermato dal committente.' };
  const S = SOURCES[m[1]], text = fs.readFileSync(path.join(PROJECT, S.file), 'utf8');
  const re = new RegExp(`(^|[^A-Z0-9])${id}([^0-9]|$)`); const at = text.search(re);
  if (at < 0) return { ok: false, why: `${id} non esiste in ${S.file}.` };
  let excerpt = text.slice(at, at + 400).split('\n')[0].replace(/\s+/g, ' ').trim();
  if (m[1] === 'D') { const nx = /\bD\d{2}\b/g; nx.lastIndex = at + 4; const n = nx.exec(text); const seg = text.slice(at, n ? n.index : at + 600); if (!/committente|Gabriele/i.test(seg)) return { ok: false, why: `${id} non risulta confermato dal committente: usare kind "inspired" o "hypothesis".` }; excerpt = seg.replace(/\s+/g, ' ').trim(); }
  return { ok: true, source: { id, file: S.file, section: S.section, excerpt: excerpt.slice(0, 220) } };
}
// ---------- documented profile retrieval (D82) ----------
// Claude is the neural network; this grounds it on the bases Gabriele gave: the G/P tables and the cross-domain method.
// Lexical BM25 with 6-letter Italian stems (no model download); every hit carries its ID and file for attribution.
function profileItems() {
  const items = [];
  for (const [file, re] of [['research/03_GABRIELE_PERSPECTIVE.md', /^\| (G\d{2}) \| (.+?) \| (.+?) \|\s*$/], ['docs/01_PRODUCT.md', /^\| (P\d{2}) \| (.+?) \| (.+?) \|\s*$/]]) {
    for (const line of fs.readFileSync(path.join(PROJECT, file), 'utf8').split('\n')) { const m = re.exec(line); if (m) items.push({ id: m[1], file, what: m[2].trim(), how: m[3].trim() }); }
  }
  const proto = fs.readFileSync(path.join(PROJECT, 'research/02_CROSS_DOMAIN_REASONING.md'), 'utf8').split('\n').filter(l => /^\d+\. /.test(l)).slice(0, 12);
  proto.forEach((l, i) => items.push({ id: `M${String(i + 1).padStart(2, '0')}`, file: 'research/02_CROSS_DOMAIN_REASONING.md', what: l.replace(/^\d+\. /, '').trim(), how: 'passo del protocollo di ricerca trasversale' }));
  return items;
}
const STOP = new Set('il lo la i gli le un una uno di da in con su per tra fra e o a al allo alla ai agli alle del dello della dei degli delle che chi cui non come cosa quando perche perché piu più anche ma se sono essere ha hanno the and of to is'.split(' '));
const stem = w => w.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '').slice(0, 6);
// a few synonyms bridge everyday wording to the dossier's vocabulary (lexical retrieval has no semantics of its own)
const SYN = { pagame: ['gratui', 'costo', 'licenz'], prezzo: ['costo', 'gratui'], soldi: ['costo'], gratis: ['gratui'], realis: ['qualit', 'cinema'], bello: ['qualit', 'bellis'], estetic: ['qualit', 'design'],
  impara: ['appren'], studia: ['appren'], verifi: ['valida', 'evidenz', 'test'], prova: ['test', 'valida'], veloce: ['ottimi', 'costo'], idea: ['idee', 'latera'], nuovo: ['novita', 'idee'] };
const toks = t => String(t).split(/[^\p{L}\p{N}]+/u).map(stem).filter(w => w.length > 2 && !STOP.has(w)).flatMap(w => [w, ...(SYN[w] || SYN[w.slice(0, 5)] || [])]);
function perspective(question, k = 6) {
  const items = profileItems(), docs = items.map(it => toks(it.what + ' ' + it.how)), N = docs.length, avg = docs.reduce((a, d) => a + d.length, 0) / N;
  const df = new Map(); for (const d of docs) for (const w of new Set(d)) df.set(w, (df.get(w) || 0) + 1);
  const q = toks(question); const scored = items.map((it, i) => { let s = 0; const d = docs[i];
    for (const w of new Set(q)) { const f = d.filter(x => x === w).length; if (!f) continue; const idf = Math.log(1 + (N - df.get(w) + 0.5) / (df.get(w) + 0.5)); s += idf * f * 2.2 / (f + 1.2 * (0.25 + 0.75 * d.length / avg)); }
    return { ...it, score: +s.toFixed(3) }; }).sort((a, b) => b.score - a.score);
  const hits = scored.filter(x => x.score > 0).slice(0, k);
  const always = ['G05', 'G03', 'G14'].map(id => items.find(x => x.id === id)).filter(x => x && !hits.some(h => h.id === x.id)); // evidence-first, lateral search, own ideas
  return { question, hits, method: always, rules: [
    '«Gabriele ha indicato…» solo per ID documentati (G/P) o D-id confermati dal committente; parafrasi, non citazioni.',
    '«Seguendo il metodo di Gabriele, proporrei…» per idee nuove di Claude (kind "inspired").',
    '«Probabilmente Gabriele esplorerebbe… (ipotesi)» per inferenze (kind "hypothesis"). Mai consenso o opinioni inventate.',
    'Separare la valutazione indipendente di Claude e le preferenze di Riccardo.'] };
}
const HEDGE = /\b(probabilmente|forse|ipotesi|potrebbe|potrebbero|plausibil|presumibil|immagino|suppongo)\b/i;

// ---------- local speech (background) ----------
// Engine: OmniVoice (VoiceStudio's default engine, via mlx-audio; designed synthetic voice, no cloning) when configured,
// otherwise Kokoro. OmniVoice needs a Kokoro rendition of the same text anyway: its phoneme timeline is the timing
// reference mapped by DTW (tools/tts_omnivoice.py). If OmniVoice fails, the Kokoro rendition is used.
//   GABRIELE_TTS=omnivoice|kokoro   GABRIELE_OMNI_PY=<python of the mlx-audio venv>   OMNIVOICE_MLX_MODEL=<snapshot dir>
const OMNI_PY = process.env.GABRIELE_OMNI_PY || '', OMNI_MODEL = process.env.OMNIVOICE_MLX_MODEL || '';
const OMNI_OK = !!(OMNI_PY && OMNI_MODEL && fs.existsSync(OMNI_PY) && fs.existsSync(path.join(OMNI_MODEL, 'model.safetensors')));
const ENGINE = (process.env.GABRIELE_TTS || (OMNI_OK ? 'omnivoice' : 'kokoro')) === 'omnivoice' && OMNI_OK ? 'omnivoice' : 'kokoro';
// Kokoro speed 1.25 = about 6 syllables/s with sentence pauses, a normal Italian speaking rate (1.0 measured 4.96 syll/s, D51)
const SPEECH_RATE = 1.25;
let queue = Promise.resolve();
const run = (cmd, args, env) => new Promise(res => { const p = spawn(cmd, args, { cwd: runtime, stdio: ['ignore', 'ignore', 'pipe'], env: { ...process.env, GABRIELE_RUNTIME: runtime, ...env } }); let e = ''; p.stderr.on('data', d => { e += d; }); p.on('exit', code => res({ code, e })); });
function speechFor(text) {
  const voice = ENGINE === 'omnivoice' ? 'omnivoice|male, young adult, low pitch|7' : 'kokoro|im_nicola|1.0';
  const id = 'c_' + crypto.createHash('sha256').update(voice + '|' + SPEECH_RATE + '|' + text).digest('hex').slice(0, 16);
  const rel = `build/speech/mcp/${id}`, wav = path.join(SPEECH, id + '.wav'), json = path.join(SPEECH, id + '.json');
  if (fs.existsSync(wav) && fs.existsSync(json)) return { status: 'ready', path: rel, id, engine: JSON.parse(fs.readFileSync(json, 'utf8')).engine || 'kokoro' };
  if (!fs.existsSync(PY) || !fs.existsSync(path.join(runtime, 'build', 'models', 'kokoro-v1.0-dur.onnx'))) return { status: 'none', reason: 'TTS locale non installata', id };
  const tmp = path.join(SPEECH, 'tmp_' + id);
  if (!fs.existsSync(tmp)) {
    fs.mkdirSync(tmp, { recursive: true });
    const spec = path.join(tmp, 'spec.json');
    fs.writeFileSync(spec, JSON.stringify([{ id, text, voice: 'im_nicola', speed: SPEECH_RATE, lang: 'it' }]));
    // one synthesis at a time: on an 8 GB M1 parallel OmniVoice runs push memory and slow each other (RTF 1.6 alone, 4–8 with three)
    queue = queue.then(async () => {
      try {
        const k = await run(PY, ['-I', path.join(root, 'tools', 'tts.py'), spec, tmp]);
        if (k.code !== 0) { err('kokoro failed', k.code, k.e.slice(-400)); return; }
        let src = tmp;
        if (ENGINE === 'omnivoice') {
          const o = await run(OMNI_PY, ['-I', path.join(root, 'tools', 'tts_omnivoice.py'), spec, path.join(tmp, 'omni'), '--kokoro', tmp],
            { OMNIVOICE_MLX_MODEL: OMNI_MODEL, HF_HUB_OFFLINE: '1', HF_HUB_DISABLE_TELEMETRY: '1' });
          if (o.code === 0 && fs.existsSync(path.join(tmp, 'omni', id + '.json'))) src = path.join(tmp, 'omni'); else err('omnivoice failed, using Kokoro', o.code, o.e.slice(-400));
        }
        fs.renameSync(path.join(src, id + '.wav'), wav); fs.renameSync(path.join(src, id + '.json'), json);
      } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
    }).catch(e => err('speech job', e.message));
  }
  return { status: 'pending', path: rel, id, engine: ENGINE };
}

// ---------- tools ----------
const KIND_LABEL = { documented: 'Dichiarazione documentata', inspired: 'Proposta AI ispirata al metodo di Gabriele', hypothesis: 'Ipotesi AI (inferenza)' };
const TOOLS = [
  {
    name: 'show_gabriele_contribution',
    title: 'Contributo di Gabriele · avatar AI',
    description: 'Mostra inline, nel messaggio, una scheda con l\'avatar 3D "Gabriele · avatar AI" che pronuncia un breve contributo (max ~600 caratteri) ' +
      'derivato dal profilo documentato di Gabriele. Usare solo quando il contributo deriva materialmente dal suo profilo, non per risposte di routine. ' +
      'kind: "documented" solo per preferenze/decisioni documentate (source.id obbligatorio: G01–G14, P01–P14 o D-id confermato); ' +
      '"inspired" per una proposta di Claude ispirata al suo metodo ("Seguendo il metodo di Gabriele, proporrei…"); ' +
      '"hypothesis" per un\'inferenza ("Probabilmente Gabriele esplorerebbe… (ipotesi)"). Non inventare citazioni né consenso; l\'avatar non è Gabriele. ' +
      'L\'audio parte dopo un clic, oppure da solo se Riccardo ha attivato l\'autoplay (set_gabriele_companion). Prima di comporre il testo consultare gabriele_perspective.',
    inputSchema: {
      type: 'object', additionalProperties: false, required: ['text', 'kind'],
      properties: {
        text: { type: 'string', minLength: 1, maxLength: 700, description: 'Il breve contributo da pronunciare, in italiano.' },
        kind: { type: 'string', enum: ['documented', 'inspired', 'hypothesis'] },
        source: { type: 'object', additionalProperties: false, properties: { id: { type: 'string', description: 'Es. G11, P03, D28' } } },
      },
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
    _meta: { ui: { resourceUri: UI_URI, visibility: ['model', 'app'] }, 'ui/resourceUri': UI_URI },
  },
  {
    name: 'gabriele_perspective',
    title: 'Profilo documentato di Gabriele (consultazione)',
    description: 'Restituisce le voci del profilo documentato di Gabriele (G01–G14), dei requisiti (P01–P14) e del protocollo di ricerca trasversale (M01–M12) pertinenti a una domanda, con ID e file per l\'attribuzione. ' +
      'Usarlo prima di formulare un contributo «Gabriele · avatar AI» o quando Riccardo richiama Gabriele (anche con /gabriele): la risposta deve poggiare su queste voci, non su opinioni inventate.',
    inputSchema: { type: 'object', additionalProperties: false, required: ['question'], properties: { question: { type: 'string', minLength: 2, maxLength: 2000 }, k: { type: 'integer', minimum: 1, maximum: 14 } } },
    annotations: { readOnlyHint: true, openWorldHint: false },
    _meta: { ui: { visibility: ['model'] } },
  },
  {
    name: 'set_gabriele_companion',
    title: 'Attiva o disattiva Gabriele · avatar AI',
    description: 'Disattiva (enabled=false) o riattiva il companion su richiesta di Riccardo; autoplay=true/false attiva o toglie l\'avvio automatico della voce. Da disattivato, show_gabriele_contribution restituisce solo testo.',
    inputSchema: { type: 'object', additionalProperties: false, properties: { enabled: { type: 'boolean' }, autoplay: { type: 'boolean', description: 'true: la voce parte da sola quando la scheda appare (opt-in di Riccardo; se l\'host blocca l\'autoplay serve un tocco).' } } },
    annotations: { readOnlyHint: false, idempotentHint: true, openWorldHint: false },
    _meta: { ui: { visibility: ['model'] } },
  },
];

async function callTool(name, args = {}) {
  if (name === 'gabriele_perspective') {
    const q = String(args.question || '').trim(); if (q.length < 2) return { isError: true, content: [{ type: 'text', text: 'question mancante.' }] };
    const r = perspective(q, args.k || 6); const fmt = x => `${x.id} (${x.file}): ${x.what} → ${x.how}`;
    return { content: [{ type: 'text', text: ['Voci pertinenti del profilo documentato:', ...r.hits.map(fmt), 'Metodo sempre valido:', ...r.method.map(fmt), 'Regole:', ...r.rules].join('\n') }], structuredContent: r };
  }
  if (name === 'set_gabriele_companion') {
    if ('autoplay' in args) fs.writeFileSync(SETTINGS, JSON.stringify({ ...settings(), autoplay: !!args.autoplay, at: new Date().toISOString() }) + '\n');
    if (!('enabled' in args) && 'autoplay' in args) return { content: [{ type: 'text', text: args.autoplay ? 'Autoplay attivo: Gabriele · avatar AI parla appena la scheda appare (se l\'host lo consente).' : 'Autoplay disattivato: la voce parte con un clic.' }], structuredContent: { autoplay: !!args.autoplay } };
    if (args.enabled === false) fs.writeFileSync(DISABLED, new Date().toISOString() + '\n'); else fs.rmSync(DISABLED, { force: true });
    return { content: [{ type: 'text', text: args.enabled === false ? 'Gabriele · avatar AI disattivato: i contributi restano solo testo.' : 'Gabriele · avatar AI riattivato.' }], structuredContent: { enabled: args.enabled !== false } };
  }
  if (name !== 'show_gabriele_contribution') return { isError: true, content: [{ type: 'text', text: `Tool sconosciuto: ${name}` }] };
  const text = String(args.text || '').trim(), kind = args.kind;
  if (!text || text.length > 700) return { isError: true, content: [{ type: 'text', text: 'text deve avere 1–700 caratteri.' }] };
  if (!KIND_LABEL[kind]) return { isError: true, content: [{ type: 'text', text: 'kind deve essere documented, inspired o hypothesis.' }] };
  let source = null; const warnings = [];
  if (kind === 'documented') { const c = checkSource(args.source); if (!c.ok) return { isError: true, content: [{ type: 'text', text: c.why }] }; source = c.source; }
  else if (args.source?.id) { const c = checkSource(args.source); if (c.ok) source = { ...c.source, relation: 'ispirato a' }; }
  if (kind === 'hypothesis' && !HEDGE.test(text)) warnings.push('Un\'ipotesi dovrebbe essere formulata in modo probabilistico (es. «probabilmente», «ipotesi»).');
  if (kind === 'inspired' && !/metodo di Gabriele|ispirat/i.test(text)) warnings.push('Una proposta ispirata dovrebbe dirlo (es. «Seguendo il metodo di Gabriele, proporrei…»).');
  const disabled = fs.existsSync(DISABLED);
  const head = `Gabriele · avatar AI — ${KIND_LABEL[kind]}${source && kind === 'documented' ? ` [${source.id}, ${source.file}]` : ''}`;
  const fallback = `${head}\n${text}${kind !== 'documented' ? '\n(Non è una dichiarazione di Gabriele.)' : ''}`;
  if (disabled) return { content: [{ type: 'text', text: fallback + '\n(Companion disattivato: solo testo.)' }], structuredContent: { disabled: true, label: 'Gabriele · avatar AI', kind, kindLabel: KIND_LABEL[kind], text, source } };
  await ensureAssets();
  const audio = speechFor(text);
  return {
    content: [{ type: 'text', text: fallback }],
    structuredContent: { label: 'Gabriele · avatar AI', kind, kindLabel: KIND_LABEL[kind], text, source, audio, warnings, version: VERSION, autoplay: settings().autoplay === true,
      asset: { glb: 'build/models/gabriele_companion.glb', runtime: 'three.js 0.188 + ICT-FaceKit rig' } },
  };
}

// ---------- resource ----------
async function readCard() {
  const base = await ensureAssets();
  const html = fs.readFileSync(path.join(root, 'web', 'card.html'), 'utf8').replace('"__BASE__"', JSON.stringify(base));
  return { uri: UI_URI, mimeType: 'text/html;profile=mcp-app', text: html,
    _meta: { ui: { csp: { connectDomains: [ORIGIN], resourceDomains: [ORIGIN] }, prefersBorder: false } } };
}

// ---------- JSON-RPC over stdio ----------
const PROTOCOLS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
async function handle(msg) {
  const { id, method, params = {} } = msg;
  switch (method) {
    case 'initialize': return { protocolVersion: PROTOCOLS.includes(params.protocolVersion) ? params.protocolVersion : PROTOCOLS[1],
      capabilities: { tools: { listChanged: false }, resources: { listChanged: false } },
      serverInfo: { name: 'gabriele-companion', title: 'Gabriele · avatar AI', version: VERSION },
      instructions: 'Companion visivo "Gabriele · avatar AI". Usalo solo per contributi materialmente derivati dal profilo di Gabriele; distingui documented/inspired/hypothesis; niente citazioni o consenso inventati; non per risposte di routine.' };
    case 'ping': return {};
    case 'tools/list': return { tools: TOOLS };
    case 'tools/call': return await callTool(params.name, params.arguments);
    case 'resources/list': return { resources: [{ uri: UI_URI, name: 'gabriele-card', title: 'Scheda inline Gabriele · avatar AI', mimeType: 'text/html;profile=mcp-app' }] };
    case 'resources/templates/list': return { resourceTemplates: [] };
    case 'resources/read': if (params.uri !== UI_URI) throw Object.assign(new Error('Resource not found'), { code: -32002 }); return { contents: [await readCard()] };
    case 'prompts/list': return { prompts: [] };
    default: if (id === undefined) return undefined; throw Object.assign(new Error('Method not found: ' + method), { code: -32601 });
  }
}
let buf = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', chunk => {
  buf += chunk; let nl;
  while ((nl = buf.indexOf('\n')) >= 0) {
    const line = buf.slice(0, nl).trim(); buf = buf.slice(nl + 1); if (!line) continue;
    let msg; try { msg = JSON.parse(line); } catch { process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }) + '\n'); continue; }
    if (msg.id === undefined) { handle(msg).catch(e => err('notification error', e.message)); continue; }
    handle(msg).then(result => process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: msg.id, result }) + '\n'))
      .catch(e => process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: msg.id, error: { code: e.code || -32603, message: e.message } }) + '\n'));
  }
});
process.stdin.on('end', () => process.exit(0));
err('gabriele-companion MCP server ready (stdio)', fileURLToPath(import.meta.url), 'tts:', ENGINE);
