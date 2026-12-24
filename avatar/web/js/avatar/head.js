// Rigged head: ICT-FaceKit topology with fitted identity, 53 ARKit-style morph targets (+ morph normals),
// skeleton root > neck > head > eyeL/eyeR, per-region materials.
import * as THREE from 'three';
import { hairlineY, azimuth } from '../hairline.js';
import { shapePositions } from '../ict.js';
import { skinMaterial, skinDetailNormal, eyeMaterial, corneaMaterial, mouthMaterials, lashMaterial, eyeOverlayMaterials } from './materials.js';

function origNormals(ict, pos, weld) {
  const N = ict.N, n = new Float32Array(N * 3), idx = ict.index, oi = ict.origIndex;
  for (let t = 0; t < idx.length; t += 3) {
    const a = oi[idx[t]], b = oi[idx[t + 1]], c = oi[idx[t + 2]];
    const ax = pos[3 * a], ay = pos[3 * a + 1], az = pos[3 * a + 2];
    const e1 = [pos[3 * b] - ax, pos[3 * b + 1] - ay, pos[3 * b + 2] - az], e2 = [pos[3 * c] - ax, pos[3 * c + 1] - ay, pos[3 * c + 2] - az];
    const fx = e1[1] * e2[2] - e1[2] * e2[1], fy = e1[2] * e2[0] - e1[0] * e2[2], fz = e1[0] * e2[1] - e1[1] * e2[0];
    for (const v of [a, b, c]) { n[3 * v] += fx; n[3 * v + 1] += fy; n[3 * v + 2] += fz; }
  }
  for (const grp of weld) { let x = 0, y = 0, z = 0; for (const v of grp) { x += n[3 * v]; y += n[3 * v + 1]; z += n[3 * v + 2]; } for (const v of grp) { n[3 * v] = x; n[3 * v + 1] = y; n[3 * v + 2] = z; } }
  for (let i = 0; i < N; i++) { const l = Math.hypot(n[3 * i], n[3 * i + 1], n[3 * i + 2]) || 1; n[3 * i] /= l; n[3 * i + 1] /= l; n[3 * i + 2] /= l; }
  return n;
}

function weldGroups(ict, pos, upto) { // coincident vertices on the face / head-neck seam
  const map = new Map();
  for (let i = 0; i <= upto; i++) { const k = `${Math.round(pos[3 * i] * 2000)},${Math.round(pos[3 * i + 1] * 2000)},${Math.round(pos[3 * i + 2] * 2000)}`; let g = map.get(k); if (!g) map.set(k, g = []); g.push(i); }
  return [...map.values()].filter(g => g.length > 1);
}

export const REGION = (ict) => {
  const r = ict.manifest.ranges;
  return (v) => {
    if (v <= r.headNeck[1]) return 'skin';
    if (v <= r.mouthSocket[1]) return 'socket';
    if (v <= r.eyeSocketR[1]) return 'eyesocket';
    if (v <= r.gumsTongue[1]) return 'gums';
    if (v <= r.teeth[1]) return 'teeth';
    if (v <= r.eyeballL[1]) return v >= r.irisL[0] ? 'irisL' : 'scleraL';
    if (v <= r.eyeballR[1]) return v >= r.irisR[0] ? 'irisR' : 'scleraR';
    if (v <= r.lacrimalR[1]) return 'wet';
    if (v <= r.eyeBlendR[1]) return 'blend';
    if (v <= r.eyeOcclusionR[1]) return 'occl';
    return 'lash';
  };
};

// Youthening: Taubin smoothing of the fitted skin away from eyes/lips/nose/ears (removes the adult folds of the ICT
// basis: nasolabial creases, eye bags, cheek hollows) + a soft fill of the lower cheeks. Keeps landmark-fitted shape.
const ICT68 = [1225, 1888, 1052, 367, 1719, 1722, 2199, 1447, 966, 3661, 4390, 3927, 3924, 2608, 3272, 4088, 3443, 268, 493, 1914, 2044, 1401, 3615, 4240, 4114, 2734, 2509, 978, 4527, 4942, 4857, 1140, 2075, 1147, 4269, 3360, 1507, 1542, 1537, 1528, 1518, 1511, 3742, 3751, 3756, 3721, 3725, 3732, 5708, 5695, 2081, 0, 4275, 6200, 6213, 6346, 6461, 5518, 5957, 5841, 5702, 5711, 5533, 6216, 6207, 6470, 5517, 5966];
export { ICT68 };
function youthen(ict, rest, weld, { iters = 14, lam = 0.55, mu = -0.58, cheek = 0.26 } = {}) {
  const R = ict.manifest.ranges, up = R.headNeck[1], oi = ict.origIndex, idx = ict.index;
  const nb = Array.from({ length: up + 1 }, () => new Set());
  for (let t = 0; t < idx.length; t += 3) { const a = oi[idx[t]], b = oi[idx[t + 1]], c = oi[idx[t + 2]]; if (a > up || b > up || c > up) continue; nb[a].add(b).add(c); nb[b].add(a).add(c); nb[c].add(a).add(b); }
  const V = (i) => [rest[3 * i], rest[3 * i + 1], rest[3 * i + 2]]; const L = (k) => V(ICT68[k]);
  const centre = (a, b) => { const c = [0, 0, 0]; for (let i = a; i <= b; i++) for (let k = 0; k < 3; k++) c[k] += rest[3 * i + k]; return c.map(v => v / (b - a + 1)); };
  const eL = centre(R.eyeballL[0], R.irisL[0] - 1), eR = centre(R.eyeballR[0], R.irisR[0] - 1);
  const mc = [0, 0, 0]; for (const k of [48, 54, 51, 57]) { const q = L(k); for (let j = 0; j < 3; j++) mc[j] += q[j] / 4; }
  const mrx = Math.abs(L(48)[0] - L(54)[0]) / 2 + 0.75, mry = Math.abs(L(51)[1] - L(57)[1]) / 2 + 0.75;
  const ny = (L(27)[1] + L(33)[1]) / 2, nhy = Math.abs(L(27)[1] - L(33)[1]) / 2 + 0.5;
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const w = new Float32Array(up + 1);
  for (let i = 0; i <= up; i++) { const [x, y, z] = V(i); if (z < -1.5 || y < -12 || y > 8.8) continue;
    let ww = sm(-1.5, 0.5, z) * (1 - sm(7.5, 8.8, y));
    const de = Math.min(Math.hypot(x - eL[0], y - eL[1], z - eL[2]), Math.hypot(x - eR[0], y - eR[1], z - eR[2])); ww *= sm(2.05, 2.9, de);
    const qm = Math.hypot((x - mc[0]) / mrx, (y - mc[1]) / mry); ww *= sm(1.0, 1.45, qm);
    const qn = Math.hypot(x / 1.75, (y - ny) / nhy); ww *= sm(1.0, 1.35, qn);
    ww *= 1 - sm(5.5, 6.3, Math.abs(x)); w[i] = ww; }
  const P = Float32Array.from(rest.subarray(0, 3 * (up + 1))); const tmp = new Float32Array(P.length);
  const step = (f) => { for (let i = 0; i <= up; i++) { if (!w[i] || !nb[i].size) { tmp[3 * i] = P[3 * i]; tmp[3 * i + 1] = P[3 * i + 1]; tmp[3 * i + 2] = P[3 * i + 2]; continue; }
      let ax = 0, ay = 0, az = 0; for (const j of nb[i]) { ax += P[3 * j]; ay += P[3 * j + 1]; az += P[3 * j + 2]; } const n = nb[i].size, k = f * w[i];
      tmp[3 * i] = P[3 * i] + k * (ax / n - P[3 * i]); tmp[3 * i + 1] = P[3 * i + 1] + k * (ay / n - P[3 * i + 1]); tmp[3 * i + 2] = P[3 * i + 2] + k * (az / n - P[3 * i + 2]); }
    P.set(tmp); for (const g of weld) { let x = 0, y = 0, z = 0; for (const v of g) { x += P[3 * v]; y += P[3 * v + 1]; z += P[3 * v + 2]; } for (const v of g) { P[3 * v] = x / g.length; P[3 * v + 1] = y / g.length; P[3 * v + 2] = z / g.length; } } };
  for (let it = 0; it < iters; it++) { step(lam); step(mu); }
  let moved = 0; for (let i = 0; i <= up; i++) moved = Math.max(moved, Math.hypot(P[3 * i] - rest[3 * i], P[3 * i + 1] - rest[3 * i + 1], P[3 * i + 2] - rest[3 * i + 2]));
  rest.set(P, 0);
  // lower-cheek fill along the normal (gaussian, masked like the smoothing)
  const n0 = origNormals(ict, rest, weld); const cs = [];
  for (const [jaw, side] of [[4, 1], [12, -1]]) { const a = L(30), b = L(jaw); cs.push([a[0] * 0.45 + b[0] * 0.55, a[1] * 0.45 + b[1] * 0.55 + 0.6, a[2] * 0.45 + b[2] * 0.55]); }
  for (let i = 0; i <= up; i++) { if (!w[i]) continue; const [x, y, z] = V(i); let g = 0; for (const c of cs) g += Math.exp(-((x - c[0]) ** 2 + (y - c[1]) ** 2 + (z - c[2]) ** 2) / (2 * 1.7 * 1.7));
    const d = cheek * g * w[i]; rest[3 * i] += n0[3 * i] * d; rest[3 * i + 1] += n0[3 * i + 1] * d; rest[3 * i + 2] += n0[3 * i + 2] * d; }
  return { maxMoveCm: +moved.toFixed(3), cheekCentres: cs };
}

// Likeness corrections measured by running the same landmark detector on the reference and on the fitted render
// (web/likeness.html -> evidence/compare/likeness_landmarks.json, ratios to the inter-ocular distance): nose alae
// +4-5 % wide, face +5.7 % wide at the cheekbones, brows 5-7 % too close to the eyes. Expression-dependent measures
// (chin, lips) are not corrected here. Small, smooth, local deformations of the rest shape (cm).
function likeness(ict, rest, { nose = 0.045, cheeks = 0.06, brow = 0.24 } = {}) { // cheeks 0.025 -> 0.06: re-measured 24/12 18:28, face still +5.8 % wide at the cheekbones
  const R = ict.manifest.ranges, up = R.headNeck[1];
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const V = (i) => [rest[3 * i], rest[3 * i + 1], rest[3 * i + 2]]; const L = (k) => V(ICT68[k]);
  const centre = (a, b) => { const c = [0, 0, 0]; for (let i = a; i <= b; i++) for (let k = 0; k < 3; k++) c[k] += rest[3 * i + k]; return c.map(v => v / (b - a + 1)); };
  const eL = centre(R.eyeballL[0], R.irisL[0] - 1), eR = centre(R.eyeballR[0], R.irisR[0] - 1);
  const tip = L(30), sub = L(33), bridge = L(27), ala = (L(31)[2] + L(35)[2]) / 2; const xc = tip[0];
  let maxMove = 0;
  for (let i = 0; i <= up; i++) {
    const [x, y, z] = V(i); let dx = 0, dy = 0;
    // nose: narrow the alae toward the nose axis, strongest at alar level, fading up the bridge and into the lip
    if (z > ala - 1.8) { const ax = Math.abs(x - xc);
      const wy = sm(sub[1] - 1.0, sub[1] - 0.3, y) * (1 - sm(tip[1] + 0.8, bridge[1], y));
      const wn = (1 - sm(1.9, 2.9, ax)) * wy; dx -= nose * wn * (x - xc); }
    // cheekbones / lateral face: narrow toward the midline, not at the ears
    if (z > -1.0) { const ax = Math.abs(x); const wx = sm(4.4, 6.0, ax) * (1 - sm(6.6, 7.4, ax)); const wy = sm(-6.5, -2.5, y) * (1 - sm(3.5, 5.5, y)) * (0.6 + 0.4 * sm(-3, 0, y));
      dx -= cheeks * wx * wy * x; }
    // brows: lift the brow ridge (more lid space, as in the reference)
    for (const e of [eL, eR]) { if (z < e[2] - 2.2) continue; const wb = sm(e[1] + 1.0, e[1] + 1.7, y) * (1 - sm(e[1] + 3.8, e[1] + 5.5, y)) * (1 - sm(2.6, 3.6, Math.abs(x - e[0])));
      dy = Math.max(dy, brow * wb); }
    rest[3 * i] += dx; rest[3 * i + 1] += dy; maxMove = Math.max(maxMove, Math.hypot(dx, dy));
  }
  return { maxMoveCm: +maxMove.toFixed(3), nose, cheeks, brow };
}

// Eyebrow hair painted in the skin atlas: ~420 tapered strokes per brow following the ICT68 brow landmarks, growing
// upward at the head of the brow and progressively along it toward the tail (as in natural brows).
function browTexture(ict, rest, UV, oi, albedo, { W = 2048, H = 1024, seed = 11 } = {}) {
  const firstU = new Map(); for (let i = 0; i < oi.length; i++) if (!firstU.has(oi[i])) firstU.set(oi[i], i);
  const uvOf = (v) => { const i = firstU.get(v); return [UV[2 * i] * W, (1 - UV[2 * i + 1]) * H]; };
  const p3 = (v) => [rest[3 * v], rest[3 * v + 1], rest[3 * v + 2]];
  let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.lineCap = 'round';
  const eyeUV = uvOf(ICT68[37]);
  // the baked albedo carries the reference brow: hairs are planted only where it is dark (follows the real brow shape)
  const ac = document.createElement('canvas'); ac.width = W; ac.height = H; const ag = ac.getContext('2d', { willReadFrequently: true }); ag.drawImage(albedo.image, 0, 0, W, H);
  const AD = ag.getImageData(0, 0, W, H).data; const lum = (x, y) => { const i = (Math.min(H - 1, Math.max(0, Math.round(y))) * W + Math.min(W - 1, Math.max(0, Math.round(x)))) * 4; return 0.2126 * AD[i] + 0.7152 * AD[i + 1] + 0.0722 * AD[i + 2]; };
  for (const ids of [[21, 20, 19, 18, 17], [22, 23, 24, 25, 26]].map(a => a.map(k => ICT68[k]))) {
    const P = ids.map(uvOf), Q = ids.map(p3);
    const cmPerPx = Math.hypot(Q[0][0] - Q[4][0], Q[0][1] - Q[4][1], Q[0][2] - Q[4][2]) / Math.hypot(P[0][0] - P[4][0], P[0][1] - P[4][1]);
    const seg = []; let tot = 0; for (let k = 0; k < 4; k++) { const l = Math.hypot(P[k + 1][0] - P[k][0], P[k + 1][1] - P[k][1]); seg.push(l); tot += l; }
    const at = (t) => { let d = t * tot; for (let k = 0; k < 4; k++) { if (d <= seg[k] || k === 3) { const f = Math.min(1, d / seg[k]); return { p: [P[k][0] + (P[k + 1][0] - P[k][0]) * f, P[k][1] + (P[k + 1][1] - P[k][1]) * f], tg: [(P[k + 1][0] - P[k][0]) / seg[k], (P[k + 1][1] - P[k][1]) / seg[k]] }; } d -= seg[k]; } };
    const upOf = (p, tg) => { let up = [-tg[1], tg[0]]; if ((eyeUV[1] - p[1]) * up[1] + (eyeUV[0] - p[0]) * up[0] > 0) up = [-up[0], -up[1]]; return up; };
    const refL = []; for (let k = 0; k < 24; k++) { const { p, tg } = at(k / 23); const up = upOf(p, tg); refL.push(lum(p[0] + up[0] * 1.3 / cmPerPx, p[1] + up[1] * 1.3 / cmPerPx)); }
    refL.sort((a, b) => a - b); const skinL = refL[12];
    for (let n = 0, tries = 0; n < 460 && tries < 9000; tries++) {
      const t = Math.pow(rnd(), 0.85); const { p, tg } = at(t); const up = upOf(p, tg);
      const off = (-1.05 + 1.4 * rnd()) / cmPerPx; const base = [p[0] + up[0] * off, p[1] + up[1] * off];
      if (lum(base[0], base[1]) > 0.74 * skinL) continue; n++;
      const ang = (1 - Math.min(1, t * 2.4)) * 0.95 + 0.22 + (rnd() - 0.5) * 0.3; // radians from the brow tangent toward 'up'
      const dir = [tg[0] * Math.cos(ang) + up[0] * Math.sin(ang), tg[1] * Math.cos(ang) + up[1] * Math.sin(ang)];
      const len = (0.26 + 0.22 * rnd()) * (1 - 0.3 * t) / cmPerPx;
      g.strokeStyle = `rgba(255,255,255,${(0.45 + 0.45 * rnd()) * (1 - 0.35 * Math.max(0, t - 0.75) / 0.25)})`; g.lineWidth = 1.1 + 0.6 * rnd();
      g.beginPath(); g.moveTo(base[0], base[1]); g.quadraticCurveTo(base[0] + dir[0] * len * 0.5 + up[0] * len * 0.08, base[1] + dir[1] * len * 0.5 + up[1] * len * 0.08, base[0] + dir[0] * len, base[1] + dir[1] * len); g.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = 8; return tex;
}

export function buildHead(ict, fit, albedo, { youth = true } = {}) {
  const N = ict.N, NU = ict.origIndex.length, oi = ict.origIndex, R = ict.manifest.ranges;
  const rest = shapePositions(ict, fit.alpha, null);
  const weld = weldGroups(ict, rest, R.headNeck[1]);
  const youthInfo = youth ? youthen(ict, rest, weld) : null;
  const likenessInfo = likeness(ict, rest);
  const n0 = origNormals(ict, rest, weld);

  // eye centres (bind pose) from sclera vertices
  const centre = (a, b) => { const c = [0, 0, 0]; for (let i = a; i <= b; i++) for (let k = 0; k < 3; k++) c[k] += rest[3 * i + k]; return c.map(v => v / (b - a + 1)); };
  const eyeC = { L: centre(R.eyeballL[0], R.irisL[0] - 1), R: centre(R.eyeballR[0], R.irisR[0] - 1) };
  const eyeRad = (c, a, b) => { let s = 0; for (let i = a; i <= b; i++) s += Math.hypot(rest[3 * i] - c[0], rest[3 * i + 1] - c[1], rest[3 * i + 2] - c[2]); return s / (b - a + 1); };
  const eyeR = { L: eyeRad(eyeC.L, R.eyeballL[0], R.irisL[0] - 1), R: eyeRad(eyeC.R, R.eyeballR[0], R.irisR[0] - 1) };
  let maxZ = { L: -1e9, R: -1e9 };
  for (const s of ['L', 'R']) { const r = s === 'L' ? R.eyeballL : R.eyeballR; for (let i = r[0]; i <= r[1]; i++) maxZ[s] = Math.max(maxZ[s], rest[3 * i + 2]); }

  const lipZ = rest[2]; // ICT vertex 0 = upper lip centre (Multi-PIE 51)
  const P = new Float32Array(NU * 3), Nn = new Float32Array(NU * 3), UV = new Float32Array(NU * 2), MD = new Float32Array(NU), LIFT = new Float32Array(NU), BROW = new Float32Array(NU), SCALP = new Float32Array(NU);
  // eyebrow density field from the ICT68 brow landmarks (inner -> outer), thicker at the head of the brow
  const LV = (k) => [rest[3 * ICT68[k]], rest[3 * ICT68[k] + 1] - 0.12, rest[3 * ICT68[k] + 2]];
  const brows = [[21, 20, 19, 18, 17].map(LV), [22, 23, 24, 25, 26].map(LV)];
  const browAt = (x, y, z) => { let best = 0;
    for (const pl of brows) { let tot = 0; const segL = []; for (let k = 0; k < pl.length - 1; k++) { const l = Math.hypot(pl[k + 1][0] - pl[k][0], pl[k + 1][1] - pl[k][1], pl[k + 1][2] - pl[k][2]); segL.push(l); tot += l; }
      let acc = 0; for (let k = 0; k < pl.length - 1; k++) { const A = pl[k], B = pl[k + 1], ab = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], ap = [x - A[0], y - A[1], z - A[2]];
        const t = Math.max(0, Math.min(1, (ab[0] * ap[0] + ab[1] * ap[1] + ab[2] * ap[2]) / (segL[k] * segL[k]))); const d = Math.hypot(ap[0] - ab[0] * t, ap[1] - ab[1] * t, ap[2] - ab[2] * t);
        const sp = (acc + t * segL[k]) / tot; const h = 0.46 - 0.26 * sp; const v = (1 - sm(h * 0.5, h, d)) * (1 - sm(0.82, 1.0, sp) * 0.7) * sm(-0.05, 0.08, sp); best = Math.max(best, v); acc += segL[k]; } }
    return best; };
  const SI = new Uint16Array(NU * 4), SW = new Float32Array(NU * 4);
  const region = REGION(ict);
  // bones (bind positions, cm)
  const J = { root: [0, -16, -2.5], neck: [0, -11.5, -3.2], head: [0, -2.2, -1.6], eyeL: eyeC.L, eyeR: eyeC.R };
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let i = 0; i < NU; i++) {
    const o = oi[i];
    for (let k = 0; k < 3; k++) { P[3 * i + k] = rest[3 * o + k]; Nn[3 * i + k] = n0[3 * o + k]; }
    let u = ict.uv[2 * i], v = ict.uv[2 * i + 1];
    if (u < 1) u *= 0.5; else if (u < 2) u = 0.5 + (u - 1) * 0.5; else u -= Math.floor(u);
    UV[2 * i] = u; UV[2 * i + 1] = v;
    const reg = region(o);
    if (reg === 'skin') BROW[i] = browAt(rest[3 * o], rest[3 * o + 1], rest[3 * o + 2]);
    if (reg === 'skin') { const px = rest[3 * o], py = rest[3 * o + 1], pz = rest[3 * o + 2]; SCALP[i] = sm(0.2, 1.4, py - hairlineY(azimuth(px, pz))); } // scalp under the curls reads as hair, not skin, through the gaps
    if (reg === 'skin') { const px = rest[3 * o], py = rest[3 * o + 1], pz = rest[3 * o + 2]; const d = Math.min(Math.hypot(px - eyeC.L[0], py - eyeC.L[1], pz - eyeC.L[2]), Math.hypot(px - eyeC.R[0], py - eyeC.R[1], pz - eyeC.R[2])); const below = py < Math.min(eyeC.L[1], eyeC.R[1]) - 0.3; LIFT[i] = below ? (1 - sm(1.6, 3.3, d)) * 2.2 : 1 - sm(1.7, 3.0, d); }
    MD[i] = (reg === 'socket' || reg === 'gums') ? sm(0.3, 3.2, lipZ - rest[3 * o + 2]) : reg === 'teeth' ? sm(0.4, 2.0, lipZ - rest[3 * o + 2]) : 0;
    // skin weights: 0 root, 1 neck, 2 head, 3 eyeL, 4 eyeR
    if (reg === 'scleraL' || reg === 'irisL') { SI.set([3, 0, 0, 0], 4 * i); SW.set([1, 0, 0, 0], 4 * i); continue; }
    if (reg === 'scleraR' || reg === 'irisR') { SI.set([4, 0, 0, 0], 4 * i); SW.set([1, 0, 0, 0], 4 * i); continue; }
    const y = rest[3 * o + 1], z = rest[3 * o + 2];
    const hY = y + 0.45 * (z - 1.0); // under-chin and throat go with the head earlier than the nape
    let wh = sm(-11.0, -5.0, hY);
    let wr = 1 - sm(-17.5, -12.5, y);
    let wn = Math.max(0, 1 - wh - wr);
    const s = wh + wn + wr; SI.set([2, 1, 0, 0], 4 * i); SW.set([wh / s, wn / s, wr / s, 0], 4 * i);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(Nn, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(UV, 2));
  g.setAttribute('mouthDepth', new THREE.BufferAttribute(MD, 1));
  g.setAttribute('skinLift', new THREE.BufferAttribute(LIFT, 1));
  g.setAttribute('browW', new THREE.BufferAttribute(BROW, 1));
  g.setAttribute('scalp', new THREE.BufferAttribute(SCALP, 1));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(SI, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(SW, 4));

  // morph targets (relative) with normals
  const morphP = [], morphN = [];
  const tmp = new Float32Array(N * 3);
  ict.manifest.expressions.forEach((name, k) => {
    const off = k * N * 3; for (let i = 0; i < N * 3; i++) tmp[i] = rest[i] + ict.expr[off + i];
    const nk = origNormals(ict, tmp, weld);
    const dp = new Float32Array(NU * 3), dn = new Float32Array(NU * 3);
    for (let i = 0; i < NU; i++) { const o = oi[i]; for (let a = 0; a < 3; a++) { dp[3 * i + a] = ict.expr[off + 3 * o + a]; dn[3 * i + a] = nk[3 * o + a] - n0[3 * o + a]; } }
    const ap = new THREE.BufferAttribute(dp, 3); ap.name = name; morphP.push(ap);
    const an = new THREE.BufferAttribute(dn, 3); an.name = name; morphN.push(an);
  });
  g.morphAttributes.position = morphP; g.morphAttributes.normal = morphN; g.morphTargetsRelative = true;

  // index grouped by material (opaque first, overlays last)
  const order = ['skin', 'socket', 'eyesocket', 'gums', 'teeth', 'scleraL', 'irisL', 'scleraR', 'irisR', 'lash', 'wet', 'blend', 'occl'];
  const buckets = Object.fromEntries(order.map(k => [k, []]));
  for (let t = 0; t < ict.index.length; t += 3) { const reg = region(oi[ict.index[t]]); buckets[reg].push(ict.index[t], ict.index[t + 1], ict.index[t + 2]); }
  const all = []; order.forEach((k, mi) => { g.addGroup(all.length, buckets[k].length, mi); for (const v of buckets[k]) all.push(v); });
  g.setIndex(all);
  g.computeBoundingSphere();

  const detail = skinDetailNormal(512);
  const browTex = browTexture(ict, rest, UV, oi, albedo);
  const skin = skinMaterial(albedo, detail, browTex);
  const mouth = mouthMaterials();
  const eyeMats = { scleraL: eyeMaterial('sclera'), irisL: eyeMaterial('iris'), scleraR: eyeMaterial('sclera'), irisR: eyeMaterial('iris') };
  for (const s of ['L', 'R']) for (const k of ['sclera' + s, 'iris' + s]) { eyeMats[k].userData.eye.eyeCenter.value.fromArray(eyeC[s]); eyeMats[k].userData.eye.eyeRadius.value = eyeR[s]; }
  const ov = eyeOverlayMaterials();
  const mats = { skin, socket: mouth.socket, eyesocket: new THREE.MeshBasicMaterial({ color: 0x050202 }), gums: mouth.gums, teeth: mouth.teeth,
    ...eyeMats, lash: lashMaterial(), wet: ov.wet, blend: ov.blend, occl: ov.occl };
  const mesh = new THREE.SkinnedMesh(g, order.map(k => mats[k]));
  mesh.name = 'GabrieleHead';
  mesh.castShadow = true; mesh.receiveShadow = true;

  // skeleton
  const mk = (name, p, parentP) => { const b = new THREE.Bone(); b.name = name; b.position.set(p[0] - (parentP ? parentP[0] : 0), p[1] - (parentP ? parentP[1] : 0), p[2] - (parentP ? parentP[2] : 0)); return b; };
  const root = mk('root', J.root), neck = mk('neck', J.neck, J.root), head = mk('head', J.head, J.neck), eyeLb = mk('eyeL', J.eyeL, J.head), eyeRb = mk('eyeR', J.eyeR, J.head);
  root.add(neck); neck.add(head); head.add(eyeLb); head.add(eyeRb);
  const skeleton = new THREE.Skeleton([root, neck, head, eyeLb, eyeRb]);
  mesh.add(root); mesh.bind(skeleton);
  // seat the eyeballs 1 mm deeper than the fitted ICT position (after binding, so the skinned eyes move): at the relaxed
  // lid pose the upper lid otherwise sinks ~1.1 mm into the cornea bulge (rig test A12), and the reference has deeper-set eyes
  const EYE_BACK = 0.10; eyeLb.position.z -= EYE_BACK; eyeRb.position.z -= EYE_BACK;

  // corneas: glossy caps in front of the iris (children of the eye bones)
  for (const [s, b] of [['L', eyeLb], ['R', eyeRb]]) {
    const r = eyeR[s];
    const cap = new THREE.Mesh(new THREE.SphereGeometry(r * 0.62, 48, 16, 0, Math.PI * 2, 0, 0.95), corneaMaterial());
    cap.rotation.x = Math.PI / 2; // sphere cap opens along +z
    cap.position.set(0, 0, maxZ[s] - eyeC[s][2] - r * 0.62 + 0.06);
    cap.name = 'cornea' + s; cap.renderOrder = 5; b.add(cap);
  }
  const morphIndex = Object.fromEntries(ict.manifest.expressions.map((n, i) => [n, i]));
  mesh.morphTargetDictionary = morphIndex; mesh.morphTargetInfluences = new Array(ict.manifest.expressions.length).fill(0);
  return { mesh, bones: { root, neck, head, eyeL: eyeLb, eyeR: eyeRb }, morphIndex, rest, eyeC, eyeR, eyeBack: EYE_BACK, joints: J, materials: mats, youthInfo, likenessInfo };
}
