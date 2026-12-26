// Curly groom v3. Each ringlet = a thin dark core tube (body, occlusion) + a bundle of fine strands drawn as GL lines
// (the visible hair texture) + occasional flyaways. v2 used one solid 6-8 mm tube per lock, which read as pasta.
// Shape: every lock is shrunk toward its root until (a) its frontal projection through the fit camera stays inside the
// reference hair outline (build/fit/hair_silhouette.json), (b) it respects an inferred side/back envelope (short nape,
// no mullet: the reference shows only the front) and (c) it stays above a minimum height by azimuth.
import * as THREE from 'three';
import { scalpWeight, azimuth, hairlineY } from '../hairline.js';

const C = new THREE.Vector3(0, 4.0, -0.5); // radial centre for collision / volume
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerpT = (tab, x) => { if (x <= tab[0][0]) return tab[0][1]; for (let i = 1; i < tab.length; i++) if (x <= tab[i][0]) { const [x0, y0] = tab[i - 1], [x1, y1] = tab[i]; return y0 + (y1 - y0) * (x - x0) / (x1 - x0); } return tab[tab.length - 1][1]; };
// lowest point a lock may reach, by |azimuth| (front from the reference fringe; sides/back inferred: hair ends above
// the ears' lower half and at a short nape)
const YMIN = [[0, 6.6], [0.5, 6.0], [0.9, 3.0], [1.25, 2.2], [1.55, 1.6], [1.85, -1.0], [2.3, -2.8], [3.1416, -3.4]];
// maximum hair height above the scalp (cm) per sector. The frontal outline constrains width only, so depth needs its
// own envelope: forehead 2.3 cm (no visor), sides 1.9 cm at the ears rising to 4.2 cm on top (no helmet brim), back
// 3.7 cm tapering to 1.1 cm at the nape
function hMax(a, y) {
  const front = 1 - sm(0.7, 1.15, a), back = sm(1.8, 2.6, a), side = (1 - front) * (1 - back);
  const hF = 2.3 + 1.6 * sm(8.5, 12.5, y), hS = 1.9 + 2.3 * sm(3.5, 10.5, y), hB = y > 6 ? 3.7 : 3.7 + (1.1 - 3.7) * sm(6, -3.5, y);
  return front * hF + side * hS + back * hB;
}

function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

function radiusMap(rest, upto) {
  const NA = 96, NE = 48, R = new Float32Array(NA * NE);
  for (let i = 0; i <= upto; i++) {
    if (rest[3 * i + 1] < -6.5) continue; // cranium + upper neck only (shoulders would inflate the map)
    const x = rest[3 * i] - C.x, y = rest[3 * i + 1] - C.y, z = rest[3 * i + 2] - C.z; const r = Math.hypot(x, y, z);
    const a = Math.atan2(x, z), e = Math.asin(y / r);
    const ai = Math.floor((a + Math.PI) / (2 * Math.PI) * NA) % NA, ei = Math.min(NE - 1, Math.max(0, Math.floor((e + Math.PI / 2) / Math.PI * NE)));
    R[ei * NA + ai] = Math.max(R[ei * NA + ai], r);
  }
  for (let pass = 0; pass < 6; pass++) for (let e = 0; e < NE; e++) for (let a = 0; a < NA; a++) {
    const q = e * NA + a; if (R[q] > 0) continue; let s = 0, n = 0;
    for (const [de, da] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ee = e + de; if (ee < 0 || ee >= NE) continue; const v = R[ee * NA + (a + da + NA) % NA]; if (v > 0) { s += v; n++; } }
    if (n) R[q] = s / n;
  }
  const D = Float32Array.from(R);
  for (let e = 0; e < NE; e++) for (let a = 0; a < NA; a++) { let m = R[e * NA + a]; for (const [de, da] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ee = e + de; if (ee < 0 || ee >= NE) continue; m = Math.max(m, R[ee * NA + (a + da + NA) % NA]); } D[e * NA + a] = m; }
  return (p) => {
    if (p.y < -6.0) return 0;
    const x = p.x - C.x, y = p.y - C.y, z = p.z - C.z; const r = Math.hypot(x, y, z) || 1e-6;
    const fa = (Math.atan2(x, z) + Math.PI) / (2 * Math.PI) * NA - 0.5, fe = (Math.asin(Math.max(-1, Math.min(1, y / r))) + Math.PI / 2) / Math.PI * NE - 0.5;
    const a0 = Math.floor(fa), e0 = Math.max(0, Math.min(NE - 2, Math.floor(fe))); const ta = fa - a0, te = Math.max(0, Math.min(1, fe - e0));
    const g = (e, a) => D[e * NA + ((a % NA) + NA) % NA];
    return (g(e0, a0) * (1 - ta) + g(e0, a0 + 1) * ta) * (1 - te) + (g(e0 + 1, a0) * (1 - ta) + g(e0 + 1, a0 + 1) * ta) * te;
  };
}

// frontal outline test through the fit camera: returns how far (px) a point lies outside the reference hair outline
function silhouetteTest(fit, sil, rest, upto) {
  if (!fit || !sil) return () => 0;
  const { s, R, t } = fit.camera;
  const proj = (x, y, z) => [s * (R[0] * x + R[1] * y + R[2] * z) + t[0], -(s * (R[3] * x + R[4] * y + R[5] * z) + t[1])];
  const NR = 1300, HL = new Float32Array(NR).fill(1e9), HR = new Float32Array(NR).fill(-1e9);
  for (let i = 0; i <= upto; i++) { const [ix, iy] = proj(rest[3 * i], rest[3 * i + 1], rest[3 * i + 2]); const r = Math.round(iy); if (r >= 0 && r < NR) { HL[r] = Math.min(HL[r], ix); HR[r] = Math.max(HR[r], ix); } }
  const L0 = sil.left[0], R0 = sil.right[0], c0 = (L0 + R0) / 2, hw0 = (R0 - L0) / 2;
  return (p) => {
    const [ix, iy] = proj(p.x, p.y, p.z); const r = Math.round(iy); let L, Rr;
    if (r < 0) { const f = Math.max(0, 1 - (-r) / 40); L = c0 - hw0 * f; Rr = c0 + hw0 * f; }
    else if (r < 600 && sil.left[r] != null) { L = sil.left[r]; Rr = sil.right[r]; }
    else if (r < NR && HL[r] < 1e8) { L = HL[r]; Rr = HR[r]; } // below the reference hair: stay within the head's own outline
    else return 0;
    return Math.max(0, L - 2 - ix, ix - (Rr + 2));
  };
}

export function buildHair(ict, rest, { density = 1.0, seed = 7, strands = 18, perTurn = 16, fit = null, silhouette = null, coreScale = 1 } = {}) { // coreScale > 1 only for the portable GLB, where fine strands become 1-px lines
  const Rg = ict.manifest.ranges, oi = ict.origIndex, idx = ict.index;
  const rHead = radiusMap(rest, Rg.headNeck[1]);
  const outside = silhouetteTest(fit, silhouette, rest, Rg.headNeck[1]);
  const rand = rng(seed);
  // --- scalp triangles (area weighted)
  const tris = []; let total = 0;
  const v3 = (i) => new THREE.Vector3(rest[3 * i], rest[3 * i + 1], rest[3 * i + 2]);
  for (let t = 0; t < idx.length; t += 3) {
    const a = oi[idx[t]], b = oi[idx[t + 1]], c = oi[idx[t + 2]]; if (a > Rg.headNeck[1]) continue;
    const A = v3(a), B = v3(b), Cc = v3(c); const cen = A.clone().add(B).add(Cc).multiplyScalar(1 / 3);
    const w = scalpWeight(cen.x, cen.y, cen.z); if (w < 0.25) continue;
    const area = B.clone().sub(A).cross(Cc.clone().sub(A)).length() / 2; if (area <= 0) continue;
    total += area * w; tris.push({ A, B, C: Cc, acc: total });
  }
  // --- Poisson-ish root sampling (finer at the hairline, temples and nape)
  const roots = []; const cell = 0.5; const grid = new Map();
  const key = (p) => `${Math.floor(p.x / cell)},${Math.floor(p.y / cell)},${Math.floor(p.z / cell)}`;
  const target = Math.round(2100 * density); // v4: fewer, larger ringlets (v3: 2600 read as steel wool)
  for (let tries = 0; tries < target * 30 && roots.length < target; tries++) {
    const r = rand() * total; let lo = 0, hi = tris.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (tris[m].acc < r) lo = m + 1; else hi = m; }
    const T = tris[lo]; let u = rand(), v = rand(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
    const p = T.A.clone().multiplyScalar(1 - u - v).add(T.B.clone().multiplyScalar(u)).add(T.C.clone().multiplyScalar(v));
    const n = T.B.clone().sub(T.A).cross(T.C.clone().sub(T.A)).normalize();
    const a = azimuth(p.x, p.z), edge = p.y - hairlineY(a);
    const back0 = Math.abs(a) > 2.0 && p.y < 2, temple = Math.abs(a) > 0.65 && Math.abs(a) < 1.4 && edge < 2.5;
    const minD = (edge < 1.8 || back0 || temple ? 0.44 : 0.64) / Math.sqrt(density);
    let ok = true; const [gx, gy, gz] = key(p).split(',').map(Number);
    for (let dx = -2; dx <= 2 && ok; dx++) for (let dy = -2; dy <= 2 && ok; dy++) for (let dz = -2; dz <= 2 && ok; dz++) {
      const L = grid.get(`${gx + dx},${gy + dy},${gz + dz}`); if (L) for (const q of L) if (q.distanceTo(p) < minD) { ok = false; break; } }
    if (!ok) continue;
    const k = key(p); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(p);
    roots.push({ p, n, a, edge });
  }

  const up = new THREE.Vector3(0, 1, 0);
  const pushOut = (p, margin) => { const d = p.clone().sub(C); const r = d.length(); const rh = rHead(p) + margin; if (r < rh) p.copy(C).add(d.multiplyScalar(rh / r)); };
  const height = (p) => p.clone().sub(C).length() - rHead(p);

  // core tubes
  const pos = [], nor = [], tan = [], uvs = [], hs = [], ao = [], lid = [], index = [];
  // strands (line segments)
  const fpos = [], fnor = [], ftan = [], fuv = [], fhs = [], fao = [], flid = [], findex = [];
  const RADIAL = 5; let lockCount = 0, clamped = 0;
  for (const root of roots) {
    const { p: p0, n, a, edge } = root; const side = Math.sign(p0.x) || 1; const absA = Math.abs(a);
    const front = Math.max(0, 1 - absA / 0.95), back = Math.max(0, (absA - 1.9) / 1.2);
    const crown = Math.max(0, Math.min(1, (p0.y - 11) / 2.5));
    const fringe = front > 0.40 && edge < 3.4 && p0.y > 5; const drape = fringe && edge > 1.2; // front-top locks fall forward over the hairline (reference fringe)
    const templ = absA > 0.65 && absA < 1.4 && p0.y < 6.5;
    const flow = new THREE.Vector3(side * 0.25 * (1 - front), -1, 0)
      .add(new THREE.Vector3(0, -0.35, 0.75).multiplyScalar(front * (p0.y > 9 ? 1 : 0.4)))
      .add(new THREE.Vector3(0, 0.35, -0.9).multiplyScalar(back * (p0.y < 0 ? 1 : 0.4))).normalize();
    const fringeFlow = new THREE.Vector3(side * 0.18, drape ? -0.7 : -0.9, drape ? 0.72 : 0.45).normalize();
    const radialOut0 = p0.clone().sub(C).normalize();
    const dir0 = fringe ? n.clone().multiplyScalar(0.55).add(radialOut0.clone().multiplyScalar(0.35)).add(fringeFlow.clone().multiplyScalar(0.75)).normalize()
      : n.clone().add(radialOut0.clone().multiplyScalar(0.3)).add(flow.clone().multiplyScalar(0.4 + 0.3 * (1 - crown) + (templ ? 0.4 : 0))).normalize();
    const thick = (p0.y > 7 ? 2.5 : p0.y > 3 ? 2.1 : p0.y > 0 ? 1.8 : 1.3) * (0.75 + 0.5 * rand()) * (edge < 1.2 && !fringe && !templ ? 0.8 : 1);
    const L1 = thick * (1.3 + 0.4 * rand()) * (drape ? 1.25 + 0.4 * rand() : fringe ? 0.8 + 0.4 * rand() : 1);
    const helixR1 = (0.85 + 0.65 * rand()) * (p0.y < 2 ? 0.72 : 1); const pitch1 = 2.1 + 1.5 * rand(); // open ringlets ~1.6-2.4 cm wide, as in the reference
    const ph0 = rand() * Math.PI * 2; const hand = rand() < 0.5 ? 1 : -1; const lockId = rand();
    const yMin = lerpT(YMIN, absA) + (rand() - 0.5) * (absA < 1.1 ? 1.3 : 0.8); // ragged edge, not a bowl cut
    const lowest = p0.y < yMin ? p0.y - 0.9 : yMin;
    const hm = hMax(absA, p0.y);
    const grow = (k) => { // centreline and helix for a lock shrunk by k (length k, curl radius sqrt(k))
      const L = L1 * k, helixR = helixR1 * Math.sqrt(k), turns = L / (pitch1 * Math.sqrt(k)); const nPts = Math.max(20, Math.round(turns * perTurn) + 6);
      const cl = []; let p = p0.clone(); const ds = L / (nPts - 1); const dir = dir0.clone();
      for (let i = 0; i < nPts; i++) { cl.push(p.clone()); const s = i / (nPts - 1);
        dir.add((fringe ? fringeFlow : flow).clone().multiplyScalar(0.03 + 0.05 * s)).add(new THREE.Vector3(0, -0.02 * s, 0)).normalize();
        p = p.clone().add(dir.clone().multiplyScalar(ds)); pushOut(p, 0.3 + helixR * Math.min(1, s * 4)); }
      let T0 = cl[1].clone().sub(cl[0]).normalize(); const N0 = new THREE.Vector3().crossVectors(T0, Math.abs(T0.dot(up)) > 0.9 ? new THREE.Vector3(1, 0, 0) : up).normalize();
      const path = [];
      for (let i = 0; i < nPts; i++) { const Ti = (i < nPts - 1 ? cl[i + 1].clone().sub(cl[i]) : cl[i].clone().sub(cl[i - 1])).normalize(); const ax = new THREE.Vector3().crossVectors(T0, Ti); const sn = ax.length(); if (sn > 1e-6) N0.applyAxisAngle(ax.normalize(), Math.asin(Math.min(1, sn))); T0 = Ti;
        const B0 = new THREE.Vector3().crossVectors(Ti, N0); const s = i / (nPts - 1); const ramp = Math.min(1, s * L / 0.9); const ph = ph0 + hand * 2 * Math.PI * s * turns;
        const q = cl[i].clone().add(N0.clone().multiplyScalar(Math.cos(ph) * helixR * ramp)).add(B0.multiplyScalar(Math.sin(ph) * helixR * ramp)); pushOut(q, 0.16); path.push(q); }
      return { path, cl, L, nPts };
    };
    const violation = (path) => { let v = 0; for (const q of path) { v = Math.max(v, outside(q) / 38.7, lowest - q.y, height(q) - hm); } return v; };
    let lock = grow(1);
    if (violation(lock.path) > 0.02) { // largest k that fits (bisection); very short locks are dropped
      let lo = 0.2, hi = 1; for (let it = 0; it < 7; it++) { const m = (lo + hi) / 2; if (violation(grow(m).path) > 0.02) hi = m; else lo = m; }
      lock = grow(lo); clamped++; if (lo <= 0.21 && violation(lock.path) > 0.3) continue;
    }
    const { path, cl, L, nPts } = lock;
    // ringlet shading: the side of each loop facing the scalp is darker than its outer arc (as in the reference)
    const loop = path.map((q, i) => { const d = q.clone().sub(cl[i]); const l = d.length(); return l < 1e-4 ? 0.8 : 0.5 + 0.5 * (0.5 + 0.5 * d.dot(radialOut0) / l); });
    // parallel-transport frame along the curl
    const Fr = []; { let Tp = path[1].clone().sub(path[0]).normalize(); let Np = new THREE.Vector3().crossVectors(Tp, radialOut0).normalize(); if (Np.lengthSq() < 0.5) Np = new THREE.Vector3().crossVectors(Tp, up).normalize();
      for (let i = 0; i < nPts; i++) { const Ti = (i < nPts - 1 ? path[i + 1].clone().sub(path[i]) : path[i].clone().sub(path[i - 1])).normalize(); const ax = new THREE.Vector3().crossVectors(Tp, Ti); const sn = ax.length(); if (sn > 1e-6) Np.applyAxisAngle(ax.normalize(), Math.asin(Math.min(1, sn))); Tp = Ti; Fr.push({ T: Ti.clone(), N: Np.clone(), B: new THREE.Vector3().crossVectors(Ti, Np) }); } }
    const occAt = (q) => Math.min(1, 0.22 + 0.78 * Math.min(1, Math.max(0, height(q) / 3.4)));
    // core tube (dark body, thin)
    const base = pos.length / 3;
    for (let i = 0; i < nPts; i++) { const s = i / (nPts - 1); const { T, N, B } = Fr[i]; const rad = 0.11 * coreScale * (1 - 0.5 * s) * (s < 0.04 ? 0.6 + s * 10 : 1); const occ = occAt(path[i]);
      for (let k = 0; k < RADIAL; k++) { const th = k / RADIAL * Math.PI * 2; const nn = N.clone().multiplyScalar(Math.cos(th)).add(B.clone().multiplyScalar(Math.sin(th))); const q = path[i].clone().add(nn.clone().multiplyScalar(rad));
        pos.push(q.x, q.y, q.z); nor.push(nn.x, nn.y, nn.z); tan.push(T.x, T.y, T.z); uvs.push(s * L * 2, k / RADIAL); hs.push(s); ao.push(occ * 0.75 * loop[i]); lid.push(lockId); } }
    for (let i = 0; i < nPts - 1; i++) for (let k = 0; k < RADIAL; k++) { const a0 = base + i * RADIAL + k, a1 = base + i * RADIAL + (k + 1) % RADIAL; index.push(a0, a0 + RADIAL, a1, a1, a0 + RADIAL, a1 + RADIAL); }
    // fine strands clumped around the curl path; a few flyaways near the outer surface
    const rc0 = 0.20 + 0.10 * rand(); /* tight clump: each ringlet reads as one lock, not a tangle */ const nS = Math.max(9, Math.round(strands * Math.sqrt(L / L1 + 0.15)));
    for (let j = 0; j < nS + 1; j++) {
      const fly = j === nS; if (fly && rand() > 0.45) continue;
      const rr = Math.sqrt(rand()), phj = rand() * Math.PI * 2, tw = (rand() - 0.5) * 2.4, wob = 0.6 + rand() * 0.8, ph2 = rand() * 6.28; const sb = fpos.length / 3;
      for (let i = 0; i < nPts; i++) { const s = i / (nPts - 1); const { T, N, B } = Fr[i];
        const rc = rc0 * (1 - 0.5 * s) * (s < 0.05 ? 0.5 + 10 * s : 1); const ang = phj + tw * s; const off = rr * rc * (fly ? 1 + 5 * s * s : 1);
        const frz = (0.02 + 0.05 * s) * (fly ? 3 : 1);
        const q = path[i].clone().add(N.clone().multiplyScalar(Math.cos(ang) * off + Math.sin(s * 23 * wob + ph2) * frz)).add(B.clone().multiplyScalar(Math.sin(ang) * off + Math.cos(s * 19 * wob + ph2) * frz));
        if (fly) pushOut(q, 0.12);
        if (outside(q) > 0) q.lerp(path[i], 0.85); // strands obey the reference outline too, not only the lock core
        const nn = N.clone().multiplyScalar(Math.cos(ang)).add(B.clone().multiplyScalar(Math.sin(ang))).multiplyScalar(0.6).add(q.clone().sub(C).normalize().multiplyScalar(0.4)).normalize();
        fpos.push(q.x, q.y, q.z); fnor.push(nn.x, nn.y, nn.z); ftan.push(T.x, T.y, T.z); fuv.push(s * L * 2, j / (nS + 1)); fhs.push(s); fao.push(occAt(q) * (0.62 + 0.38 * rr) * loop[i]); flid.push(lockId); }
      for (let i = 0; i < nPts - 1; i++) findex.push(sb + i, sb + i + 1);
    }
    lockCount++;
  }
  const mkGeo = (P, Nn, Tt, U, S, A, I, ix) => { const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3));
    g.setAttribute('hairT', new THREE.Float32BufferAttribute(Tt, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.setAttribute('hairS', new THREE.Float32BufferAttribute(S, 1)); g.setAttribute('hairAO', new THREE.Float32BufferAttribute(A, 1)); g.setAttribute('lockId', new THREE.Float32BufferAttribute(I, 1));
    g.setIndex(P.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(ix, 1) : new THREE.Uint16BufferAttribute(ix, 1)); g.computeBoundingSphere(); return g; };
  const mat = hairMaterial({ core: true }); const matF = hairMaterial({ fibre: true });
  const locks = new THREE.Mesh(mkGeo(pos, nor, tan, uvs, hs, ao, lid, index), mat); locks.name = 'HairCores'; locks.castShadow = false; locks.receiveShadow = true; // hair shadows on the face read as dirt with a single key
  const fib = new THREE.LineSegments(mkGeo(fpos, fnor, ftan, fuv, fhs, fao, flid, findex), matF); fib.name = 'HairStrands'; fib.castShadow = false; fib.receiveShadow = true;
  const group = new THREE.Group(); group.name = 'Hair'; group.add(locks, fib);
  group.userData = { locks: lockCount, roots: roots.length, clamped, strandVertices: fpos.length / 3, strandSegments: findex.length / 2, coreTriangles: index.length / 3, materials: [mat, matF] };
  return group;
}

export function hairMaterial({ fibre = false, core = false } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: core ? new THREE.Color(0.014, 0.007, 0.004) : new THREE.Color(0.0090, 0.0036, 0.0020), roughness: 0.6, metalness: 0, envMapIntensity: 0.2 });
  m.userData.hair = { uSway: { value: new THREE.Vector3() }, uTime: { value: 0 }, uSpec1: { value: new THREE.Color(1.0, 0.78, 0.60).multiplyScalar(fibre ? 0.095 : 0.04) }, uSpec2: { value: new THREE.Color(0.62, 0.32, 0.18).multiplyScalar(fibre ? 0.10 : 0.04) } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, m.userData.hair);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
      attribute vec3 hairT; attribute float hairS; attribute float hairAO; attribute float lockId;
      uniform vec3 uSway; uniform float uTime; varying vec3 vHairT; varying float vHairS; varying float vHairAO; varying float vLock; varying vec2 vHUv;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float flex = pow( hairS, 1.6 );
        transformed += uSway * flex + vec3( sin( uTime * 1.3 + lockId * 40.0 ), sin( uTime * 1.7 + lockId * 23.0 ) * 0.5, cos( uTime * 1.1 + lockId * 31.0 ) ) * 0.03 * flex;
        vHairT = normalize( mat3( modelViewMatrix ) * hairT ); vHairS = hairS; vHairAO = hairAO; vLock = lockId; vHUv = uv;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vHairT; varying float vHairS; varying float vHairAO; varying float vLock; varying vec2 vHUv; uniform vec3 uSpec1, uSpec2;
      float hh(float x){ return fract( sin( x * 127.1 ) * 43758.5453 ); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { float v = hh( vLock * 91.0 ); float sv = hh( floor( vHUv.y * 40.0 ) + vLock * 17.0 );
          vec3 tint = mix( vec3( 0.90, 0.76, 0.70 ), vec3( 1.12, 0.90, 0.78 ), v ) * mix( 0.75, 1.25, sv ); // per lock and per strand
          diffuseColor.rgb *= tint * mix( 0.6, 1.0, smoothstep( 0.0, 0.25, vHairS ) ); }`)
      .replace('#include <lights_physical_pars_fragment>', THREE.ShaderChunk.lights_physical_pars_fragment.replace(
        'reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;',
        `{ // Kajiya-Kay dual lobe (primary white, secondary tinted)
           vec3 Tn = normalize( vHairT ); vec3 Hh = normalize( directLight.direction + geometryViewDir );
           float shiftN = ( hh( vLock * 13.0 ) - 0.5 ) * 0.25;
           vec3 T1 = normalize( Tn + geometryNormal * ( -0.10 + shiftN ) ); vec3 T2 = normalize( Tn + geometryNormal * ( 0.18 + shiftN ) );
           float th1 = dot( T1, Hh ), th2 = dot( T2, Hh );
           float s1 = pow( sqrt( max( 0.0, 1.0 - th1 * th1 ) ), 140.0 );
           float s2 = pow( sqrt( max( 0.0, 1.0 - th2 * th2 ) ), 30.0 );
           float sparkle = 0.8 + 0.4 * hh( floor( vHUv.y * 40.0 ) * 3.0 + floor( vHUv.x * 3.0 ) + vLock * 100.0 );
           float tl = dot( Tn, directLight.direction ); float kkDiff = sqrt( max( 0.0, 1.0 - tl * tl ) );
           float nlw = saturate( dot( geometryNormal, directLight.direction ) * 0.5 + 0.5 );
           reflectedLight.directSpecular += directLight.color * nlw * ( uSpec1 * s1 * sparkle + uSpec2 * s2 * ( 0.7 + 0.3 * sparkle ) ) * vHairAO;
           irradiance = directLight.color * mix( saturate( dot( geometryNormal, directLight.direction ) ), kkDiff * nlw, ${fibre ? '0.45' : '0.5'} );
         }`))
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
        reflectedLight.indirectDiffuse *= vHairAO; reflectedLight.indirectSpecular *= vHairAO * 0.5; reflectedLight.directDiffuse *= mix( 0.35, 1.0, vHairAO );`);
  };
  m.customProgramCacheKey = () => 'hair-v4-' + fibre + core;
  return m;
}
