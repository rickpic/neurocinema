// Eyebrow hairs as real geometry (D80). The painted brow read as "drawn on": no parallax, no sheen, no shadow.
// Roots are planted where the projected reference brow is dark (same rule as the painted layer), around the ICT68 brow
// landmarks, in the head's UV atlas. Each hair is a thin ribbon lying just off the skin; it is skinned to the head bones and
// carries the head's 53 expression morphs, interpolated from the triangles under its root and tip, so it follows
// browInnerUp / browDown etc. exactly. The ribbon mesh shares the head's morphTargetInfluences array.
import * as THREE from 'three';
import { ICT68 } from './head.js';

export function buildBrows(H, albedo, { perBrow = 720, seed = 23 } = {}) {
  const mesh = H.mesh, g = mesh.geometry, P = g.attributes.position.array, UVa = g.attributes.uv.array, NRM = g.attributes.normal.array;
  const SI = g.attributes.skinIndex.array, SW = g.attributes.skinWeight.array, MP = g.morphAttributes.position, MN = MP.length;
  const idx = g.index.array, grp = g.groups[0]; // group 0 = skin
  const AW = albedo.image.width, AH = albedo.image.height;
  const cv = document.createElement('canvas'); cv.width = AW; cv.height = AH; const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(albedo.image, 0, 0);
  const AD = cx.getImageData(0, 0, AW, AH).data;
  const lum = (u, v) => { const x = Math.min(AW - 1, Math.max(0, Math.round(u * AW))), y = Math.min(AH - 1, Math.max(0, Math.round((1 - v) * AH))); const i = (y * AW + x) * 4; return (0.2126 * AD[i] + 0.7152 * AD[i + 1] + 0.0722 * AD[i + 2]) / 255; };
  // UV grid of skin triangles for point location
  const G = 256, cells = new Map();
  for (let t = grp.start; t < grp.start + grp.count; t += 3) {
    const a = idx[t], b = idx[t + 1], c = idx[t + 2];
    const us = [UVa[2 * a], UVa[2 * b], UVa[2 * c]], vs = [UVa[2 * a + 1], UVa[2 * b + 1], UVa[2 * c + 1]];
    const x0 = Math.floor(Math.min(...us) * G), x1 = Math.floor(Math.max(...us) * G), y0 = Math.floor(Math.min(...vs) * G), y1 = Math.floor(Math.max(...vs) * G);
    if (x1 - x0 > 8 || y1 - y0 > 8) continue;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const k = y * G + x; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(t); }
  }
  const locate = (u, v) => { // -> {a,b,c,w:[wa,wb,wc]} or null
    const list = cells.get(Math.floor(v * G) * G + Math.floor(u * G)); if (!list) return null;
    for (const t of list) { const a = idx[t], b = idx[t + 1], c = idx[t + 2];
      const x1 = UVa[2 * a], y1 = UVa[2 * a + 1], x2 = UVa[2 * b], y2 = UVa[2 * b + 1], x3 = UVa[2 * c], y3 = UVa[2 * c + 1];
      const d = (y2 - y3) * (x1 - x3) + (x3 - x2) * (y1 - y3); if (Math.abs(d) < 1e-12) continue;
      const wa = ((y2 - y3) * (u - x3) + (x3 - x2) * (v - y3)) / d, wb = ((y3 - y1) * (u - x3) + (x1 - x3) * (v - y3)) / d, wc = 1 - wa - wb;
      if (wa >= -1e-4 && wb >= -1e-4 && wc >= -1e-4) return { a, b, c, w: [wa, wb, wc] }; }
    return null;
  };
  const interp = (L, arr, n) => { const o = new Array(n).fill(0); for (let j = 0; j < 3; j++) { const vi = [L.a, L.b, L.c][j]; for (let k = 0; k < n; k++) o[k] += L.w[j] * arr[vi * n + k]; } return o; };
  // the vertex of an ICT68 landmark -> its first unified vertex (UV of that vertex)
  const uvOfLandmark = (k) => { const target = ICT68[k]; const rest = H.rest; let best = -1, bd = 1e9;
    for (let i = 0; i < P.length / 3; i++) { const d = (P[3 * i] - rest[3 * target]) ** 2 + (P[3 * i + 1] - rest[3 * target + 1]) ** 2 + (P[3 * i + 2] - rest[3 * target + 2]) ** 2; if (d < bd) { bd = d; best = i; } }
    return [UVa[2 * best], UVa[2 * best + 1]]; };
  let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const col = [], pos = [], nor = [], si = [], sw = [], uvs = [], ix = [], morph = Array.from({ length: MN }, () => []);
  const eyeUV = uvOfLandmark(37); let planted = 0;
  const SEG = 5;
  for (const ids of [[21, 20, 19, 18, 17], [22, 23, 24, 25, 26]]) {
    const Puv = ids.map(uvOfLandmark); const Q = ids.map(k => [H.rest[3 * ICT68[k]], H.rest[3 * ICT68[k] + 1], H.rest[3 * ICT68[k] + 2]]);
    const cmPerUV = Math.hypot(Q[0][0] - Q[4][0], Q[0][1] - Q[4][1], Q[0][2] - Q[4][2]) / Math.hypot(Puv[0][0] - Puv[4][0], Puv[0][1] - Puv[4][1]);
    const seg = []; let tot = 0; for (let k = 0; k < 4; k++) { const l = Math.hypot(Puv[k + 1][0] - Puv[k][0], Puv[k + 1][1] - Puv[k][1]); seg.push(l); tot += l; }
    const at = (t) => { let d = t * tot; for (let k = 0; k < 4; k++) { if (d <= seg[k] || k === 3) { const f = Math.min(1, d / seg[k]); const tg = [(Puv[k + 1][0] - Puv[k][0]) / seg[k], (Puv[k + 1][1] - Puv[k][1]) / seg[k]]; return { p: [Puv[k][0] + (Puv[k + 1][0] - Puv[k][0]) * f, Puv[k][1] + (Puv[k + 1][1] - Puv[k][1]) * f], tg }; } d -= seg[k]; } };
    const upOf = (p, tg) => { let up = [-tg[1], tg[0]]; if ((eyeUV[1] - p[1]) * up[1] + (eyeUV[0] - p[0]) * up[0] > 0) up = [-up[0], -up[1]]; return up; };
    const refL = []; for (let k = 0; k < 24; k++) { const { p, tg } = at(k / 23); const up = upOf(p, tg); refL.push(lum(p[0] + up[0] * 1.3 / cmPerUV, p[1] + up[1] * 1.3 / cmPerUV)); }
    refL.sort((a, b) => a - b); const skinL = refL[12];
    for (let n = 0, tries = 0; n < perBrow && tries < 20000; tries++) {
      const t = Math.pow(rnd(), 0.85); const { p, tg } = at(t); const up = upOf(p, tg);
      const r1 = rnd(), r2 = rnd(); const off = (-0.35 + 0.42 * (r1 + r2 - 1) * 1.7) / cmPerUV; /* denser in the middle, sparse at the edges */ const base = [p[0] + up[0] * off, p[1] + up[1] * off];
      if (lum(base[0], base[1]) > 0.74 * skinL) continue;
      const ang = (1 - Math.min(1, t * 2.4)) * 0.95 + 0.22 + (rnd() - 0.5) * 0.35; // from the brow tangent toward 'up': upright at the head, lying flat at the tail
      const dir = [tg[0] * Math.cos(ang) + up[0] * Math.sin(ang), tg[1] * Math.cos(ang) + up[1] * Math.sin(ang)];
      const lenCm = (0.42 + 0.30 * rnd()) * (1 - 0.3 * t);
      const pts = []; let ok = true;
      for (let k = 0; k <= SEG; k++) { const f = k / SEG; const bend = 0.10 * f * f; // tips curve slightly toward the tail
        const u = base[0] + (dir[0] * f + tg[0] * bend) * lenCm / cmPerUV, v = base[1] + (dir[1] * f + tg[1] * bend) * lenCm / cmPerUV;
        const L = locate(u, v); if (!L) { ok = false; break; } pts.push(L); }
      if (!ok) continue; n++; planted++;
      const shade = 0.44 + 0.56 * rnd(); /* glTF COLOR_0 must stay in 0..1 */ const L0 = pts[0], sk = interp(L0, SI, 4), wk = interp(L0, SW, 4); // skin weights of the root (all brow verts share the head bone anyway)
      const p3 = pts.map(L => interp(L, P, 3)), n3 = pts.map(L => { const v = interp(L, NRM, 3); const l = Math.hypot(...v) || 1; return v.map(x => x / l); });
      const base0 = pos.length / 3;
      for (let k = 0; k <= SEG; k++) {
        const f = k / SEG, q = p3[k], nn = n3[k];
        const T = k < SEG ? p3[k + 1].map((x, a) => x - q[a]) : q.map((x, a) => x - p3[k - 1][a]);
        let Wv = [T[1] * nn[2] - T[2] * nn[1], T[2] * nn[0] - T[0] * nn[2], T[0] * nn[1] - T[1] * nn[0]]; const wl = Math.hypot(...Wv) || 1; Wv = Wv.map(x => x / wl);
        const half = 0.0072 * (1 - 0.8 * f), lift = 0.006 + 0.022 * Math.sin(Math.PI * Math.min(1, f * 1.15)) * (0.6 + 0.4 * rnd()); /* hairs lie on the skin: higher lifts stood out as a visor in profile */
        for (const sg of [-1, 1]) {
          pos.push(q[0] + nn[0] * lift + Wv[0] * half * sg, q[1] + nn[1] * lift + Wv[1] * half * sg, q[2] + nn[2] * lift + Wv[2] * half * sg);
          col.push(shade, shade * 0.97, shade * 0.95); nor.push(...nn); si.push(...sk.map(Math.round)); sw.push(...wk); uvs.push(f, sg < 0 ? 0 : 1);
          for (let m = 0; m < MN; m++) { const d = interp(pts[k], MP[m].array, 3); morph[m].push(d[0], d[1], d[2]); }
        }
        if (k < SEG) { const a = base0 + 2 * k; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      }
    }
  }
  const bg = new THREE.BufferGeometry();
  bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  bg.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); bg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  bg.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); bg.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  bg.morphAttributes.position = morph.map((a, m) => { const at = new THREE.Float32BufferAttribute(a, 3); at.name = MP[m].name; return at; });
  bg.morphTargetsRelative = true; bg.setIndex(ix); bg.computeBoundingSphere();
  const mat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(0.0160, 0.0099, 0.0067), roughness: 0.42, specularIntensity: 0.6, vertexColors: true, sheen: 0.3, sheenColor: new THREE.Color(0.25, 0.16, 0.1), side: THREE.DoubleSide });
  const brows = new THREE.SkinnedMesh(bg, mat); brows.name = 'Eyebrows'; brows.castShadow = false; brows.receiveShadow = true;
  brows.bind(mesh.skeleton, mesh.bindMatrix);
  brows.morphTargetDictionary = mesh.morphTargetDictionary; brows.morphTargetInfluences = mesh.morphTargetInfluences; // shared array
  brows.userData = { hairs: planted, vertices: pos.length / 3 };
  return brows;
}
