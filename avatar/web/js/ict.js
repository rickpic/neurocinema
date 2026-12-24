// ICT-FaceKit data loader (MIT, USC ICT). Buffers produced by tools/ict_pack.mjs.
import * as THREE from 'three';

async function bin(url, T) { const r = await fetch(url); if (!r.ok) throw new Error(url); return new T(await r.arrayBuffer()); }

export async function loadICT(base = '/build/ict/', { identity = true } = {}) {
  const manifest = await (await fetch(base + 'manifest.json')).json();
  const [neutral, uv, origIndex, index, expr] = await Promise.all([
    bin(base + 'neutral.f32', Float32Array), bin(base + 'uv.f32', Float32Array), bin(base + 'orig_index.u32', Uint32Array),
    bin(base + 'index.u32', Uint32Array), bin(base + 'expr.f32', Float32Array)]);
  const ident = identity ? await bin(base + 'identity.f32', Float32Array) : null;
  const N = manifest.nOrig;
  return {
    manifest, N, neutral, uv, origIndex, index, expr, identity: ident,
    exprIndex: Object.fromEntries(manifest.expressions.map((n, i) => [n, i])),
    group(name) { return manifest.groups.find(g => g.mat === name); },
  };
}

// positions for original vertices: neutral + sum(alpha*identity) + sum(beta*expr)
export function shapePositions(ict, alpha = null, beta = null) {
  const { N } = ict; const out = Float32Array.from(ict.neutral);
  if (alpha) for (let k = 0; k < alpha.length; k++) { const a = alpha[k]; if (!a) continue; const o = k * N * 3; for (let i = 0; i < N * 3; i++) out[i] += a * ict.identity[o + i]; }
  if (beta) for (const [name, b] of Object.entries(beta)) { if (!b) continue; const o = ict.exprIndex[name] * N * 3; for (let i = 0; i < N * 3; i++) out[i] += b * ict.expr[o + i]; }
  return out;
}

// unified (render) geometry from original-vertex positions
export function unifiedGeometry(ict, pos, { groups = null, remapUV = true } = {}) {
  const n = ict.origIndex.length; const P = new Float32Array(n * 3); const UV = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const o = ict.origIndex[i]; P[3 * i] = pos[3 * o]; P[3 * i + 1] = pos[3 * o + 1]; P[3 * i + 2] = pos[3 * o + 2];
    let u = ict.uv[2 * i], v = ict.uv[2 * i + 1];
    if (remapUV) { // tile 0 = face, tile 1 = back head -> single 2:1 skin atlas
      if (u < 1) u = u * 0.5; else if (u < 2) u = 0.5 + (u - 1) * 0.5; else u = u - Math.floor(u);
    }
    UV[2 * i] = u; UV[2 * i + 1] = v;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(UV, 2));
  const sel = groups ? ict.manifest.groups.filter(x => groups.includes(x.mat)) : ict.manifest.groups;
  const idx = []; const gr = [];
  for (const s of sel) { gr.push({ start: idx.length, count: s.count, mat: s.mat }); for (let i = s.start; i < s.start + s.count; i++) idx.push(ict.index[i]); }
  g.setIndex(idx);
  gr.forEach((x, k) => g.addGroup(x.start, x.count, k));
  g.userData.groups = gr.map(x => x.mat);
  g.computeVertexNormals();
  return g;
}
