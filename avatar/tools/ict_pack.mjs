// Convert ICT-FaceKit (MIT, USC ICT) OBJ data into compact binary buffers for the web runtime.
// Usage: node tools/ict_pack.mjs <ICT-FaceKit/FaceXModel dir> <out dir>
import fs from 'node:fs';
import path from 'node:path';

const [src, out] = process.argv.slice(2);
if (!src || !out) { console.error('usage: ict_pack.mjs <FaceXModel> <out>'); process.exit(1); }
fs.mkdirSync(out, { recursive: true });

function readV(file) {
  const txt = fs.readFileSync(file, 'utf8');
  const v = [];
  for (const line of txt.split('\n')) {
    if (line.startsWith('v ')) { const p = line.split(/\s+/); v.push(+p[1], +p[2], +p[3]); }
  }
  return Float32Array.from(v);
}

// --- neutral mesh with UVs, faces, materials
const txt = fs.readFileSync(path.join(src, 'generic_neutral_mesh.obj'), 'utf8');
const V = [], VT = [], faces = []; let mat = 'none';
for (const line of txt.split('\n')) {
  if (line.startsWith('v ')) { const p = line.split(/\s+/); V.push(+p[1], +p[2], +p[3]); }
  else if (line.startsWith('vt ')) { const p = line.split(/\s+/); VT.push(+p[1], +p[2]); }
  else if (line.startsWith('usemtl ')) mat = line.slice(7).trim();
  else if (line.startsWith('f ')) {
    const c = line.trim().split(/\s+/).slice(1).map(s => s.split('/').map(n => parseInt(n, 10) - 1));
    faces.push({ mat, c });
  }
}
const nOrig = V.length / 3;
// unify (v,vt) pairs
const key = new Map(); const origIndex = []; const uv = [];
const tri = []; const groups = []; let cur = null;
for (const f of faces) {
  const ids = f.c.map(([vi, ti]) => {
    const k = vi * 100000 + (ti ?? 0);
    let id = key.get(k);
    if (id === undefined) { id = origIndex.length; key.set(k, id); origIndex.push(vi); uv.push(VT[2 * ti], VT[2 * ti + 1]); }
    return id;
  });
  if (!cur || cur.mat !== f.mat) { cur = { mat: f.mat, start: tri.length, count: 0 }; groups.push(cur); }
  for (let i = 1; i + 1 < ids.length; i++) { tri.push(ids[0], ids[i], ids[i + 1]); cur.count += 3; }
}
const neutral = Float32Array.from(V);
fs.writeFileSync(path.join(out, 'neutral.f32'), Buffer.from(neutral.buffer));
fs.writeFileSync(path.join(out, 'uv.f32'), Buffer.from(Float32Array.from(uv).buffer));
fs.writeFileSync(path.join(out, 'orig_index.u32'), Buffer.from(Uint32Array.from(origIndex).buffer));
fs.writeFileSync(path.join(out, 'index.u32'), Buffer.from(Uint32Array.from(tri).buffer));

// --- shapes as deltas from neutral (original vertex order)
const meta = JSON.parse(fs.readFileSync(path.join(src, 'vertex_indices.json'), 'utf8'));
const expr = meta.expressions;
function packDeltas(names, file) {
  const buf = new Float32Array(names.length * nOrig * 3);
  names.forEach((n, k) => {
    const s = readV(path.join(src, n + '.obj'));
    if (s.length !== neutral.length) throw new Error('vertex count mismatch ' + n);
    for (let i = 0; i < s.length; i++) buf[k * nOrig * 3 + i] = s[i] - neutral[i];
  });
  fs.writeFileSync(path.join(out, file), Buffer.from(buf.buffer));
}
packDeltas(expr, 'expr.f32');
const ids = Array.from({ length: 100 }, (_, i) => 'identity' + String(i).padStart(3, '0'));
packDeltas(ids, 'identity.f32');

let min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9];
for (let i = 0; i < nOrig; i++) for (let a = 0; a < 3; a++) { min[a] = Math.min(min[a], V[3 * i + a]); max[a] = Math.max(max[a], V[3 * i + a]); }
const manifest = {
  source: 'ICT-FaceKit (https://github.com/ICT-VGL/ICT-FaceKit) commit da5f95a607f5e6b37755b38d3385d7f2853732e5, MIT License, USC ICT',
  units: 'cm (ICT native)', nOrig, nUnified: origIndex.length, nTris: tri.length / 3,
  groups, expressions: expr, identities: ids.length, bbox: { min, max },
  ranges: {
    face: [0, 9408], headNeck: [9409, 11247], mouthSocket: [11248, 13293], eyeSocketL: [13294, 13677], eyeSocketR: [13678, 14061],
    gumsTongue: [14062, 17038], teeth: [17039, 21450], eyeballL: [21451, 23020], eyeballR: [23021, 24590],
    irisL: [22221, 23020], irisR: [23791, 24590], lacrimalL: [24591, 24794], lacrimalR: [24795, 24998],
    eyeBlendL: [24999, 25022], eyeBlendR: [25023, 25046], eyeOcclusionL: [25047, 25198], eyeOcclusionR: [25199, 25350],
    eyelashesL: [25351, 26034], eyelashesR: [26035, 26718]
  }
};
fs.writeFileSync(path.join(out, 'manifest.json'), JSON.stringify(manifest, null, 1));
console.log(JSON.stringify({ nOrig, nUnified: origIndex.length, nTris: tri.length / 3, groups: groups.map(g => g.mat + ':' + g.count / 3), bbox: manifest.bbox }));
