#!/usr/bin/env node
// Q27 tutor tests over the real MCP stdio protocol. numpy is the independent oracle for simulate_matrix.
//   node tutor/test_tutor.mjs   -> tutor/evidence/tutor_report.json
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { createInterface } from 'node:readline';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, '..');
const res = []; const check = (n, ok, d = '') => { res.push({ name: n, pass: !!ok, detail: d }); console.log(`${ok ? 'PASS' : 'FAIL'} ${n}${d ? ': ' + d : ''}`); };
mkdirSync(path.join(HERE, 'build'), { recursive: true }); const T = mkdtempSync(path.join(HERE, 'build', 't-')); const DATA = path.join(T, 'data');
mkdirSync(path.join(DATA, 'accounts', 'a'.repeat(32)), { recursive: true }); mkdirSync(path.join(DATA, 'accounts', 'b'.repeat(32)), { recursive: true });
writeFileSync(path.join(DATA, 'accounts.json'), JSON.stringify([{ id: 'a'.repeat(32), username: 'test_a' }, { id: 'b'.repeat(32), username: 'test_b' }]));
writeFileSync(path.join(T, 'appunti.tex'), '\\section{Determinante}\nIl determinante misura il fattore di area orientata.\n\nUna riflessione inverte il verso; una rotazione lo conserva.\n');
execFileSync('python3', ['-I', path.join(ROOT, 'ingest', 'ingest.py'), 'add', 'test_a', path.join(T, 'appunti.tex'), '--title', 'Appunti A'], { env: { ...process.env, APP_DATA: DATA } });

function server(account) {
  const p = spawn(process.execPath, [path.join(HERE, 'mcp.mjs')], { env: { ...process.env, APP_DATA: DATA, ...(account ? { TUTOR_ACCOUNT: account } : {}) } });
  const rl = createInterface({ input: p.stdout }); const waiting = new Map(); let id = 0;
  rl.on('line', l => { const m = JSON.parse(l); waiting.get(m.id)?.(m); waiting.delete(m.id); });
  const rpc = (method, params) => new Promise(r => { const i = ++id; waiting.set(i, r); p.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: i, method, params }) + '\n'); });
  const tool = async (name, args) => (await rpc('tools/call', { name, arguments: args })).result;
  return { p, rpc, tool, close: () => p.kill() };
}

const S = server('test_a');
const init = await S.rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '0' } });
check('initialize', init.result?.serverInfo?.name === 'neurocinema-tutor');
const tl = await S.rpc('tools/list', {}); check('three_tools', tl.result.tools.map(t => t.name).join() === 'scene_context,simulate_matrix,search_sources');
for (const [s, beat, det, extra] of [[60, 'collapse', 0, c => c.rank === 1], [86, 'meaning', -2, c => c.orientation === 'invertita'], [118, 'rotation', 1, c => c.orientation === 'conservata'],
  [131, 'exercise', 1, c => c.on_screen_answer_hidden === true], [158, 'close', -3, c => c.map.startsWith('M(s)')]]) {
  const r = await S.tool('scene_context', { scene: 'b01', time_s: s }); const c = r.structuredContent;
  check(`scene_context_${s}s`, !r.isError && c.beat === beat && Math.abs(c.det - det) < 1e-6 && extra(c), `${c?.chapter}, det ${c?.det}, ${c?.orientation}`);
}
check('scene_context_out_of_range', (await S.tool('scene_context', { scene: 'b01', time_s: 999 })).isError === true);
const b = (await S.tool('simulate_matrix', { matrix: [[1, 2], [2, 1]] })).structuredContent;
check('simulate_B_from_video', b.det === -3 && b.signed_area_shoelace === -3 && b.straight_path_from_identity.singular_at_s.join() === '0.5', JSON.stringify(b.straight_path_from_identity.singular_at_s));
// 300 random matrices vs numpy (independent: numpy det, shoelace, and the path polynomial fitted from numpy dets at s = 0, 1/2, 1)
let seed = 12345; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648) * 6 - 3;
const Ms = Array.from({ length: 300 }, () => [[rnd(), rnd()], [rnd(), rnd()]]); const mine = [];
for (const M of Ms) mine.push((await S.tool('simulate_matrix', { matrix: M })).structuredContent);
const py = `import json,sys,numpy as np
Ms=json.load(sys.stdin); out=[]
for M in Ms:
    M=np.array(M); V=np.array([[0,0],[1,0],[1,1],[0,1]])@M.T; x,y=V[:,0],V[:,1]; sh=0.5*(x@np.roll(y,-1)-np.roll(x,-1)@y)
    P=lambda s: np.linalg.det((1-s)*np.eye(2)+s*M); c=np.polyfit([0,0.5,1],[P(0),P(0.5),P(1)],2); r=np.roots(c) if abs(c[0])>1e-12 else (np.roots(c[1:]) if abs(c[1])>1e-12 else [])
    r=sorted(float(z.real) for z in np.atleast_1d(r) if abs(z.imag)<1e-9 and 1e-12<z.real<1+1e-12)
    out.append([float(np.linalg.det(M)),float(sh),r])
print(json.dumps(out))`;
const ref = JSON.parse(execFileSync('python3', ['-c', py], { input: JSON.stringify(Ms), encoding: 'utf8' }));
let worst = 0, rootBad = 0, negNoRoot = 0;
ref.forEach(([d, sh, r], i) => { worst = Math.max(worst, Math.abs(mine[i].det - d), Math.abs(mine[i].signed_area_shoelace - sh));
  const m = mine[i].straight_path_from_identity.singular_at_s; if (m.length !== r.length || m.some((x, j) => Math.abs(x - r[j]) > 1e-5)) rootBad++; if (d < 0 && m.length === 0) negNoRoot++; });
check('simulate_vs_numpy_300', worst < 2e-6 && rootBad === 0, `max |det/area error| ${worst.toExponential(1)}, root mismatches ${rootBad}`);
check('negative_det_always_crosses_zero', negNoRoot === 0, `${ref.filter(r => r[0] < 0).length} matrices with det < 0, all singular somewhere on (0,1)`);
for (const [n, m] of [['3x3', [[1, 2, 3], [4, 5, 6], [7, 8, 9]]], ['string', [['a', 1], [2, 3]]], ['huge', [[1e9, 0], [0, 1]]]]) check(`simulate_rejects_${n}`, (await S.tool('simulate_matrix', { matrix: m })).isError === true);
const sr = (await S.tool('search_sources', { query: 'riflessione inverte il verso' })).structuredContent;
check('search_own_sources', sr.results[0]?.title === 'Appunti A' && sr.results[0].page === 1, `p.${sr.results[0]?.page} ${sr.results[0]?.chunk.split(':').slice(1).join(':')}`);
{ const r = (await S.tool('search_sources', { query: 'riflessione inverte il verso', account: 'test_b' })).structuredContent;
  check('model_cannot_pick_account', r.results[0]?.title === 'Appunti A', 'an injected account argument is ignored: results still come from the server account (test_a)'); }
check('unknown_method', (await S.rpc('nope', {})).error?.code === -32601);
S.close();
const SB = server('test_b'); await SB.rpc('initialize', {});
check('other_account_sees_nothing', (await SB.tool('search_sources', { query: 'riflessione inverte il verso' })).structuredContent.results.length === 0); SB.close();
const S0 = server(null); await S0.rpc('initialize', {});
check('no_account_no_search', (await S0.tool('search_sources', { query: 'determinante' })).isError === true); S0.close();
rmSync(T, { recursive: true, force: true }); mkdirSync(path.join(HERE, 'evidence'), { recursive: true });
writeFileSync(path.join(HERE, 'evidence', 'tutor_report.json'), JSON.stringify({ suite: 'Q27 tutor tools', pass: res.every(r => r.pass), total: res.length, results: res }, null, 1));
console.log(`\n${res.filter(r => r.pass).length}/${res.length} PASS`); process.exit(res.every(r => r.pass) ? 0 : 1);
