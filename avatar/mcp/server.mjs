#!/usr/bin/env node
// Gabriele Companion — MCP server (stdio, newline-delimited JSON-RPC 2.0, no dependencies).
// MCP Apps extension (SEP-1865, spec 2026-01-26): the tool links to a ui:// resource rendered by the host inline.
//
// Tools
//   show_gabriele_contribution  text + provenance (documented / inspired / hypothesis) → inline card with the 3D avatar
//   set_gabriele_companion      turn the companion off/on (local flag file; off = text only, no card, no audio)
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
import { startServer, cardToken, root } from '../tools/server.mjs';

const PROJECT = path.resolve(root, '..');
const PORT = +(process.env.AVATAR_PORT || 8377);
const DISABLED = path.join(root, 'build', 'companion_disabled');
const SPEECH = path.join(root, 'build', 'speech', 'mcp');
const PY = path.join(root, 'tools', '.venv', 'bin', 'python');
const UI_URI = 'ui://gabriele-companion/card.html';
const ORIGIN = `http://127.0.0.1:${PORT}`;
const VERSION = '1.0.0';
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
const run = (cmd, args, env) => new Promise(res => { const p = spawn(cmd, args, { cwd: root, stdio: ['ignore', 'ignore', 'pipe'], env: { ...process.env, ...env } }); let e = ''; p.stderr.on('data', d => { e += d; }); p.on('exit', code => res({ code, e })); });
function speechFor(text) {
  const voice = ENGINE === 'omnivoice' ? 'omnivoice|male, young adult, low pitch|7' : 'kokoro|im_nicola|1.0';
  const id = 'c_' + crypto.createHash('sha256').update(voice + '|' + SPEECH_RATE + '|' + text).digest('hex').slice(0, 16);
  const rel = `build/speech/mcp/${id}`, wav = path.join(SPEECH, id + '.wav'), json = path.join(SPEECH, id + '.json');
  if (fs.existsSync(wav) && fs.existsSync(json)) return { status: 'ready', path: rel, id, engine: JSON.parse(fs.readFileSync(json, 'utf8')).engine || 'kokoro' };
  if (!fs.existsSync(PY)) return { status: 'none', reason: 'TTS locale non installata', id };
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
      'L\'audio parte solo dopo un clic dell\'utente.',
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
    name: 'set_gabriele_companion',
    title: 'Attiva o disattiva Gabriele · avatar AI',
    description: 'Disattiva (enabled=false) o riattiva il companion su richiesta di Riccardo. Da disattivato, show_gabriele_contribution restituisce solo testo.',
    inputSchema: { type: 'object', additionalProperties: false, required: ['enabled'], properties: { enabled: { type: 'boolean' } } },
    annotations: { readOnlyHint: false, idempotentHint: true, openWorldHint: false },
    _meta: { ui: { visibility: ['model'] } },
  },
];

async function callTool(name, args = {}) {
  if (name === 'set_gabriele_companion') {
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
    structuredContent: { label: 'Gabriele · avatar AI', kind, kindLabel: KIND_LABEL[kind], text, source, audio, warnings, version: VERSION,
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
