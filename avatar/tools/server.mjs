// Minimal local asset server (127.0.0.1 only). Serves the avatar folder and the project assets to same-origin pages.
// POST /save?path=build/...|evidence/... writes the request body (only inside build/ or evidence/, same origin only).
//
// Cross-origin access (the inline chat card runs in the host's sandboxed iframe, origin "null" or a host sandbox domain)
// is allowed only under /k/<token>/..., where <token> is a random per-install secret written to build/.card_token
// (mode 600) and handed to the card by the MCP server. Even with the token, only the runtime folders are served
// (web/, node_modules/three/, build/ict|fit|tex|models|speech) — never /assets/ (the reference image) or anything else.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// D82: an installed plugin lives in a cache folder without the heavy, git-excluded parts. build/ and node_modules/ then come
// from a stable runtime folder (GABRIELE_RUNTIME, default ~/.neurocinema/companion when it exists), filled by tools/companion_setup.sh.
const RT_DEFAULT = path.join(process.env.HOME || '', '.neurocinema', 'companion');
export const runtime = process.env.GABRIELE_RUNTIME ? path.resolve(process.env.GABRIELE_RUNTIME) : (!fs.existsSync(path.join(root, 'build', 'ict')) && fs.existsSync(path.join(RT_DEFAULT, 'build')) ? RT_DEFAULT : root);
const assets = path.resolve(root, '..', 'assets');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary', '.wav': 'audio/wav',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.css': 'text/css', '.task': 'application/octet-stream', '.f32': 'application/octet-stream',
  '.u32': 'application/octet-stream', '.bin': 'application/octet-stream', '.ktx2': 'image/ktx2' };
const CROSS_OK = /^\/(web\/|node_modules\/three\/|build\/(ict|fit|tex|models|speech)\/)/;
const CROSS_DENY = /\.(onnx|bin|task)$|^\/build\/models\/(kokoro|voices|face_landmarker)/; // TTS / detector weights are not card assets

export function cardToken() {
  const f = path.join(runtime, 'build', '.card_token');
  if (process.env.AVATAR_TOKEN) return process.env.AVATAR_TOKEN;
  try { const t = fs.readFileSync(f, 'utf8').trim(); if (/^[0-9a-f]{32}$/.test(t)) return t; } catch {}
  const t = crypto.randomBytes(16).toString('hex');
  fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, t, { mode: 0o600 }); return t;
}

function safe(base, rel) {
  const p = path.resolve(base, '.' + path.sep + rel);
  return p.startsWith(base + path.sep) || p === base ? p : null;
}

export function startServer({ port = +(process.env.PORT || 8377), quiet = false } = {}) {
  const token = cardToken(), self = new Set([`http://127.0.0.1:${port}`, `http://localhost:${port}`]);
  const srv = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    // cross-origin: a foreign Origin header, or a browser fetch metadata saying the request comes from another site
    // (no-cors <img>/<script> requests carry no Origin but do carry Sec-Fetch-Site)
    const origin = req.headers.origin, sfs = req.headers['sec-fetch-site'];
    const cross = (origin !== undefined && !self.has(origin)) || sfs === 'cross-site' || sfs === 'same-site';
    let pathname = decodeURIComponent(url.pathname);
    const pre = `/k/${token}/`, viaToken = pathname.startsWith(pre);
    if (viaToken) pathname = '/' + pathname.slice(pre.length);
    const corsOk = viaToken && CROSS_OK.test(pathname) && !CROSS_DENY.test(pathname);
    const cors = corsOk ? { 'access-control-allow-origin': origin || '*', 'cross-origin-resource-policy': 'cross-origin', vary: 'origin' } : {};
    if (req.method === 'OPTIONS') { // CORS / private-network preflight
      if (!corsOk) { res.writeHead(403); return res.end(); }
      res.writeHead(204, { ...cors, 'access-control-allow-methods': 'GET', 'access-control-allow-headers': '*', 'access-control-allow-private-network': 'true', 'access-control-max-age': '600' });
      return res.end();
    }
    if (cross && !corsOk) { res.writeHead(403, { 'content-type': 'text/plain' }); return res.end('forbidden'); }
    if (req.method === 'POST' && url.pathname === '/save') {
      if (cross || viaToken) { res.writeHead(403); return res.end('forbidden'); }
      const rel = url.searchParams.get('path') || '';
      if (!/^(build|evidence)\//.test(rel)) { res.writeHead(403); return res.end('forbidden'); }
      const p = safe(root, rel);
      if (!p) { res.writeHead(403); return res.end('forbidden'); }
      const chunks = [];
      req.on('data', c => chunks.push(c));
      req.on('end', () => {
        fs.mkdirSync(path.dirname(p), { recursive: true });
        fs.writeFileSync(p, Buffer.concat(chunks));
        res.writeHead(200, { 'content-type': 'text/plain' }); res.end('ok ' + rel);
      });
      return;
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
    let p;
    if (pathname.startsWith('/assets/')) p = viaToken ? null : safe(assets, pathname.slice(8));
    else p = safe(/^\/(build|node_modules)\//.test(pathname) ? runtime : root, pathname === '/' ? '/web/index.html' : pathname);
    if (p && path.basename(p).startsWith('.')) p = null; // never serve dotfiles (the token itself, venvs)
    if (!p || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404, cors); return res.end('not found'); }
    const head = { 'content-type': types[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store', ...cors };
    if (!viaToken) Object.assign(head, { 'cross-origin-opener-policy': 'same-origin', 'cross-origin-embedder-policy': 'require-corp' });
    res.writeHead(200, head);
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(p).pipe(res);
  });
  return new Promise((resolve, reject) => {
    srv.once('error', reject);
    srv.listen(port, '127.0.0.1', () => { if (!quiet) console.log('avatar server http://127.0.0.1:' + port); resolve({ srv, port, token, base: `http://127.0.0.1:${port}/k/${token}` }); });
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) startServer();
