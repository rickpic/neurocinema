// NeuroCinema studio: minimal local server for render pages (127.0.0.1 only, never exposed).
// GET serves studio/ files and /vendor/three/ (three.js from avatar/node_modules, version locked there).
// POST /save?path=build/...|evidence/... writes the body (same origin only, no traversal).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = path.dirname(fileURLToPath(import.meta.url));
const three = path.resolve(root, '..', 'avatar', 'node_modules', 'three');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json',
  '.png': 'image/png', '.wav': 'audio/wav', '.mp4': 'video/mp4', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const safe = (base, rel) => { const p = path.resolve(base, '.' + path.sep + rel); return p.startsWith(base + path.sep) ? p : null; };

export function startServer({ port = +(process.env.STUDIO_PORT || 8378) } = {}) {
  const self = new Set([`http://127.0.0.1:${port}`, `http://localhost:${port}`]);
  const srv = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost'); const pathname = decodeURIComponent(url.pathname);
    const o = req.headers.origin, sfs = req.headers['sec-fetch-site'];
    if ((o !== undefined && !self.has(o)) || sfs === 'cross-site' || sfs === 'same-site') { res.writeHead(403); return res.end('forbidden'); }
    if (req.method === 'POST' && pathname === '/save') {
      const rel = url.searchParams.get('path') || ''; const p = /^(build|evidence)\//.test(rel) ? safe(root, rel) : null;
      if (!p) { res.writeHead(403); return res.end('forbidden'); }
      const chunks = []; req.on('data', c => chunks.push(c));
      req.on('end', () => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, Buffer.concat(chunks)); res.writeHead(200); res.end('ok'); });
      return;
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
    let p = pathname.startsWith('/vendor/three/') ? safe(three, pathname.slice(14)) : safe(root, pathname);
    if (p && path.basename(p).startsWith('.')) p = null;
    if (!p || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(p).pipe(res);
  });
  return new Promise((resolve, reject) => { srv.once('error', reject); srv.listen(port, '127.0.0.1', () => { console.log('studio http://127.0.0.1:' + port); resolve(srv); }); });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) startServer();
