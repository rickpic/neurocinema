// Protocol test for the Gabriele Companion MCP server: spawns it over stdio like a host would, checks the MCP Apps
// wiring (tool → ui:// resource, mime type, CSP), provenance rules, disable/enable, errors, and the three A06 messages.
// Writes evidence/mcp/protocol_test.json, the resource and the tool results (replayed by web/host_sim.html).
// Usage: node mcp/test_client.mjs   (from avatar/)
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '..'), OUT = path.join(root, 'evidence', 'mcp');
fs.mkdirSync(OUT, { recursive: true });
const srv = spawn(process.execPath, [path.join(here, 'server.mjs')], { cwd: root, stdio: ['pipe', 'pipe', 'pipe'] });
let stderr = ''; srv.stderr.on('data', d => { stderr += d; });
let buf = '', id = 0; const wait = new Map();
srv.stdout.on('data', c => { buf += c; let nl; while ((nl = buf.indexOf('\n')) >= 0) { const m = JSON.parse(buf.slice(0, nl)); buf = buf.slice(nl + 1); wait.get(m.id)?.(m); wait.delete(m.id); } });
const call = (method, params) => new Promise(res => { const i = ++id; wait.set(i, res); srv.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: i, method, params }) + '\n'); });
const note = (method, params) => srv.stdin.write(JSON.stringify({ jsonrpc: '2.0', method, params }) + '\n');
const checks = []; const ok = (name, cond, info) => { checks.push({ name, pass: !!cond, info }); console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${info ? '  — ' + (typeof info === 'string' ? info : JSON.stringify(info)) : ''}`); };
const tool = async (args) => (await call('tools/call', { name: 'show_gabriele_contribution', arguments: args })).result;

const init = await call('initialize', { protocolVersion: '2025-06-18', capabilities: { extensions: { 'io.modelcontextprotocol/ui': { mimeTypes: ['text/html;profile=mcp-app'] } } }, clientInfo: { name: 'neurocinema-test-client', version: '1' } });
ok('initialize', init.result?.serverInfo?.name === 'gabriele-companion', init.result?.protocolVersion);
note('notifications/initialized', {});
const tl = (await call('tools/list', {})).result.tools; const t = tl.find(x => x.name === 'show_gabriele_contribution');
ok('tool listed with _meta.ui.resourceUri', t?._meta?.ui?.resourceUri === 'ui://gabriele-companion/card.html', t?._meta);
ok('legacy _meta["ui/resourceUri"] also set', t?._meta?.['ui/resourceUri'] === t?._meta?.ui?.resourceUri);
ok('kind enum in input schema', JSON.stringify(t?.inputSchema?.properties?.kind?.enum) === '["documented","inspired","hypothesis"]');
const rl = (await call('resources/list', {})).result.resources;
ok('resource listed', rl.some(r => r.uri === t._meta.ui.resourceUri && r.mimeType === 'text/html;profile=mcp-app'));
const rr = (await call('resources/read', { uri: t._meta.ui.resourceUri })).result.contents[0];
ok('resource mimeType text/html;profile=mcp-app', rr.mimeType === 'text/html;profile=mcp-app');
ok('CSP declares only the local asset origin', JSON.stringify(rr._meta?.ui?.csp) === JSON.stringify({ connectDomains: ['http://127.0.0.1:8377'], resourceDomains: ['http://127.0.0.1:8377'] }), rr._meta?.ui?.csp);
ok('resource HTML has the token base and no placeholder', /http:\/\/127\.0\.0\.1:8377\/k\/[0-9a-f]{32}/.test(rr.text) && !rr.text.includes('"__BASE__"'));
ok('resource HTML does not reference the reference image', !/gabriele_avatar_reference/.test(rr.text));
fs.writeFileSync(path.join(OUT, 'card_resource.json'), JSON.stringify(rr, null, 1));
const bad = (await call('resources/read', { uri: 'ui://other' })); ok('unknown resource → error', bad.error?.code === -32002);
const unk = await call('nope/method', {}); ok('unknown method → -32601', unk.error?.code === -32601);

// provenance rules
let r = await tool({ text: 'Gabriele ha indicato che il companion deve essere viola.', kind: 'documented' });
ok('documented without source → rejected', r.isError === true, r.content[0].text);
r = await tool({ text: 'Gabriele ha indicato qualcosa.', kind: 'documented', source: { id: 'G99' } });
ok('documented with non-existent G99 → rejected', r.isError === true, r.content[0].text);
r = await tool({ text: 'Gabriele ha confermato nessun limite alla documentazione.', kind: 'documented', source: { id: 'D27' } });
ok('documented with D27 (not confirmed by the commissioner) → rejected', r.isError === true, r.content[0].text);
r = await tool({ text: 'Gabriele ha chiesto di trasferire le sue preferenze nel pacchetto.', kind: 'documented', source: { id: 'D28' } });
ok('documented with D28 (confermato dal committente) → accepted', !r.isError && r.structuredContent.source.id === 'D28', r.structuredContent?.source?.excerpt?.slice(0, 90));
r = await tool({ text: 'Gabriele esplorerebbe la robotica.', kind: 'hypothesis' });
ok('hypothesis without hedging → warning', r.structuredContent.warnings.length === 1, r.structuredContent.warnings[0]);
ok('non-documented text fallback says it is not Gabriele', /Non è una dichiarazione di Gabriele/.test(r.content[0].text));

// A06: three messages on different topics, one per provenance kind
const A06 = [
  { topic: 'qualità dei video', args: { kind: 'documented', source: { id: 'G11' }, text: 'Riccardo, Gabriele ha indicato che i video di NeuroCinema devono essere originali, molto curati e coinvolgenti, e allo stesso tempo matematicamente e scientificamente accurati.' } },
  { topic: 'audio e sincronizzazione', args: { kind: 'inspired', source: { id: 'G03' }, text: 'Seguendo il metodo di Gabriele, proporrei di prendere dal broadcast l\'allineamento forzato e la misura della loudness, e di confrontarli con una baseline semplice prima di adottarli.' } },
  { topic: 'efficacia dell\'apprendimento', args: { kind: 'hypothesis', text: 'Probabilmente Gabriele esplorerebbe anche il richiamo dopo qualche giorno, oltre al tempo di visione. È un\'ipotesi: andrebbe verificata con un test controllato.' } },
];
const results = [];
for (const m of A06) { const res = await tool(m.args); results.push({ ...m, result: res });
  ok(`A06 ${m.args.kind} (${m.topic})`, !res.isError && res.structuredContent.kind === m.args.kind && res.structuredContent.label === 'Gabriele · avatar AI', { kindLabel: res.structuredContent.kindLabel, source: res.structuredContent.source?.id || null, audio: res.structuredContent.audio.status, warnings: res.structuredContent.warnings }); }
// disable / enable
let d = (await call('tools/call', { name: 'set_gabriele_companion', arguments: { enabled: false } })).result;
r = await tool(A06[2].args); ok('disabled → text only, no audio', r.structuredContent.disabled === true && !r.structuredContent.audio && /disattivato/.test(r.content[0].text));
d = (await call('tools/call', { name: 'set_gabriele_companion', arguments: { enabled: true } })).result;
r = await tool(A06[2].args); ok('re-enabled → card data again', !r.structuredContent.disabled && !!r.structuredContent.audio);
// D82: grounded perspective retrieval and autoplay opt-in
{ const pr = (await call('tools/call', { name: 'gabriele_perspective', arguments: { question: 'Come verificare se un video insegna davvero, senza ottimizzare il tempo di visione?' } })).result;
  const ids = (pr.structuredContent?.hits || []).map(h => h.id); ok('gabriele_perspective returns documented IDs', ids.length >= 3 && ids.every(i => /^[GPM]\d{2}$/.test(i)), ids.join(','));
  ok('gabriele_perspective always adds the evidence-first method', (pr.structuredContent?.method || []).concat(pr.structuredContent?.hits || []).some(h => h.id === 'G05'));
  const prev = (() => { try { return JSON.parse(fs.readFileSync(path.join(root, 'build', 'companion_settings.json'), 'utf8')).autoplay === true; } catch { return false; } })();
  await call('tools/call', { name: 'set_gabriele_companion', arguments: { autoplay: true } }); const a1 = (await tool(A06[2].args)).structuredContent.autoplay;
  await call('tools/call', { name: 'set_gabriele_companion', arguments: { autoplay: false } }); const a0 = (await tool(A06[2].args)).structuredContent.autoplay;
  await call('tools/call', { name: 'set_gabriele_companion', arguments: { autoplay: prev } });
  ok('autoplay opt-in reaches the card data', a1 === true && a0 === false); }
// wait for the local speech of the three messages
const t0 = Date.now();
for (const m of results) { const p = path.join(root, m.result.structuredContent.audio.path + '.json'); while (!fs.existsSync(p) && Date.now() - t0 < 420000) await new Promise(s => setTimeout(s, 1000)); m.speech = fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')).duration : null; }
ok('local speech synthesized for the three messages', results.every(m => m.speech > 0), { seconds: results.map(m => m.speech), wallclock_s: Math.round((Date.now() - t0) / 1000) });
for (const m of results) m.result.structuredContent.audio.status = 'ready';
fs.writeFileSync(path.join(OUT, 'a06_tool_results.json'), JSON.stringify(results, null, 1));
fs.writeFileSync(path.join(OUT, 'protocol_test.json'), JSON.stringify({ date: new Date().toISOString(), server: init.result, checks, passed: checks.filter(c => c.pass).length, total: checks.length }, null, 1));
console.log(`\n${checks.filter(c => c.pass).length}/${checks.length} checks passed`);
srv.stdin.end(); setTimeout(() => process.exit(checks.every(c => c.pass) ? 0 : 1), 300);
