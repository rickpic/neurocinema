// Fit ICT-FaceKit identity (100 PCA modes) + expression to the approved CGI reference using MediaPipe landmarks.
// Correspondences are established automatically: MediaPipe is run both on the reference and on a render of the
// ICT neutral head; each landmark found on the render is ray-cast onto the mesh (triangle + barycentric).
import * as THREE from 'three';
import { FaceLandmarker, FilesetResolver } from '/node_modules/@mediapipe/tasks-vision/vision_bundle.mjs';
import { loadICT, shapePositions, unifiedGeometry } from './ict.js';
import { solveSPD, umeyama } from './linalg.js';

const log = (...a) => { document.getElementById('log').textContent += '\n' + a.join(' '); console.log(...a); };
const save = async (path, blob) => (await fetch('/save?path=' + encodeURIComponent(path), { method: 'POST', body: blob })).text();
const OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];
const MP_LIPS = new Set([78,95,88,178,87,14,317,402,318,324,308,415,310,311,312,13,82,81,80,191,61,146,91,181,84,17,314,405,321,375,291,409,270,269,267,0,37,39,40,185]);
// Manual annotation of the approved reference (pixel coords, 1293x1216), Multi-PIE 48..67 order starting at the IMAGE-LEFT corner.
// Annotated on a 3x zoomed 10 px grid (evidence/fit/mouth_grid.png); estimated precision +-3 px.
const MANUAL_LIPS = [[550,685],[587,660],[630,644],[650,647],[670,644],[707,660],[732,700],[713,730],[687,760],[650,775],[610,763],[577,727],
  [553,687],[600,678],[650,676],[700,682],[730,699],[700,725],[650,734],[600,720]];
const ICT68 = [1225,1888,1052,367,1719,1722,2199,1447,966,3661,4390,3927,3924,2608,3272,4088,3443,268,493,1914,2044,1401,3615,4240,4114,2734,2509,978,4527,4942,4857,1140,2075,1147,4269,3360,1507,1542,1537,1528,1518,1511,3742,3751,3756,3721,3725,3732,5708,5695,2081,0,4275,6200,6213,6346,6461,5518,5957,5841,5702,5711,5533,6216,6207,6470,5517,5966];
const FOREHEAD = new Set([10, 338, 297, 332, 284, 109, 67, 103, 54, 21, 251, 162, 151, 9, 108, 337, 69, 299, 104, 333]);
export const EXPR_FIT = ['jawOpen', 'mouthLowerDown_L', 'mouthLowerDown_R', 'mouthUpperUp_L', 'mouthUpperUp_R', 'mouthSmile_L', 'mouthSmile_R',
  'mouthStretch_L', 'mouthStretch_R', 'mouthFunnel', 'mouthPucker', 'mouthRollLower', 'mouthRollUpper', 'mouthShrugUpper', 'mouthShrugLower',
  'browInnerUp_L', 'browInnerUp_R', 'browOuterUp_L', 'browOuterUp_R', 'browDown_L', 'browDown_R', 'eyeWide_L', 'eyeWide_R',
  'eyeSquint_L', 'eyeSquint_R', 'eyeBlink_L', 'eyeBlink_R', 'cheekSquint_L', 'cheekSquint_R', 'jawForward', 'mouthDimple_L', 'mouthDimple_R'];

async function main() {
  const ict = await loadICT();
  const fileset = await FilesetResolver.forVisionTasks('/node_modules/@mediapipe/tasks-vision/wasm');
  const fl = await FaceLandmarker.createFromOptions(fileset, {
    baseOptions: { modelAssetPath: '/build/models/face_landmarker.task', delegate: 'CPU' },
    runningMode: 'IMAGE', numFaces: 1, outputFaceBlendshapes: true, outputFacialTransformationMatrixes: true });

  // 1) reference landmarks
  const img = new Image(); img.src = '/assets/gabriele_avatar_reference.png'; await img.decode();
  const W = img.width, H = img.height;
  const rc = document.getElementById('ref'); rc.width = W; rc.height = H; const rctx = rc.getContext('2d'); rctx.drawImage(img, 0, 0);
  const rres = fl.detect(rc);
  if (!rres.faceLandmarks.length) throw new Error('no face in reference');
  const refLM = rres.faceLandmarks[0];
  const refBS = Object.fromEntries(rres.faceBlendshapes[0].categories.map(c => [c.categoryName, +c.score.toFixed(3)]));
  log('reference landmarks', refLM.length, 'jawOpen(MP)', refBS.jawOpen);

  // 2) render ICT neutral, detect, ray-cast
  const S = 1024; const ic = document.getElementById('ict'); ic.width = S; ic.height = S;
  const renderer = new THREE.WebGLRenderer({ canvas: ic, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(S, S, false);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x202028);
  const cam = new THREE.OrthographicCamera(-12, 12, 11, -13, 0.1, 200); cam.position.set(0, 0, 100); cam.lookAt(0, 0, 0);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x444444, 1.2)); const dl = new THREE.DirectionalLight(0xffffff, 2.2); dl.position.set(0.3, 0.5, 1); scene.add(dl);
  const pos0 = shapePositions(ict);
  const g = unifiedGeometry(ict, pos0, { groups: ['M_Face', 'M_BackHead', 'M_ScleraLeft', 'M_IrisLeft', 'M_ScleraRight', 'M_IrisRight', 'M_EyeLashes'] });
  const col = { M_Face: 0xc89070, M_BackHead: 0xc89070, M_ScleraLeft: 0xf0ece6, M_ScleraRight: 0xf0ece6, M_IrisLeft: 0x2a1408, M_IrisRight: 0x2a1408, M_EyeLashes: 0x050302 };
  const mats = g.userData.groups.map(n => new THREE.MeshStandardMaterial({ color: col[n], roughness: 0.6, side: THREE.DoubleSide }));
  const mesh = new THREE.Mesh(g, mats); scene.add(mesh);
  renderer.render(scene, cam);
  const ires = fl.detect(ic);
  if (!ires.faceLandmarks.length) throw new Error('no face in ICT render');
  const ictLM = ires.faceLandmarks[0];
  log('ICT render landmarks', ictLM.length);
  const faceOnly = unifiedGeometry(ict, pos0, { groups: ['M_Face'] });
  const rayMesh = new THREE.Mesh(faceOnly, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  rayMesh.updateMatrixWorld();
  const ray = new THREE.Raycaster(); const corr = []; let miss = 0;
  const tri = new THREE.Triangle(); const bc = new THREE.Vector3();
  const P = faceOnly.attributes.position;
  for (let m = 0; m < 468; m++) {
    const p = ictLM[m]; ray.setFromCamera(new THREE.Vector2(p.x * 2 - 1, 1 - p.y * 2), cam);
    const hit = ray.intersectObject(rayMesh, false)[0];
    if (!hit) { miss++; continue; }
    const f = hit.face; const va = new THREE.Vector3().fromBufferAttribute(P, f.a), vb = new THREE.Vector3().fromBufferAttribute(P, f.b), vc = new THREE.Vector3().fromBufferAttribute(P, f.c);
    tri.set(va, vb, vc); tri.getBarycoord(hit.point, bc);
    corr.push({ m, v: [ict.origIndex[f.a], ict.origIndex[f.b], ict.origIndex[f.c]], w: [bc.x, bc.y, bc.z] });
  }
  log('correspondences', corr.length, 'missed', miss);
  // manual lip constraints: decide side convention by projecting ICT corners (x>0 in ICT = subject left = image right?)
  const lipIdx = ICT68.slice(48, 68);
  const flip = ict.neutral[3 * lipIdx[0]] > ict.neutral[3 * lipIdx[6]]; // landmark 48 should be image-left (smaller x)
  log('ICT 48 x', ict.neutral[3 * lipIdx[0]].toFixed(2), '54 x', ict.neutral[3 * lipIdx[6]].toFixed(2), 'flip', flip);
  const mirror = [6,5,4,3,2,1,0,11,10,9,8,7,16,15,14,13,12,19,18,17];
  lipIdx.forEach((vid, j) => { const tgt = MANUAL_LIPS[flip ? mirror[j] : j]; corr.push({ m: -1, manual: tgt, v: [vid, vid, vid], w: [1, 0, 0] }); });

  // 3) fit
  const N = ict.N, K = 100, E = EXPR_FIT.length, U = K + E, M = corr.length;
  const T = new Float64Array(M * 3), wpt = new Float64Array(M);
  const ovalSet = new Set(OVAL);
  const wzp = new Float64Array(M);
  corr.forEach((c, i) => {
    if (c.manual) { T[3 * i] = c.manual[0]; T[3 * i + 1] = -c.manual[1]; T[3 * i + 2] = 0; wpt[i] = 8; wzp[i] = 0; return; }
    const p = refLM[c.m]; T[3 * i] = p.x * W; T[3 * i + 1] = -p.y * H; T[3 * i + 2] = -p.z * W; wzp[i] = 1;
    wpt[i] = MP_LIPS.has(c.m) ? 0 : FOREHEAD.has(c.m) ? 0.1 : ovalSet.has(c.m) ? 0.35 : 1; });
  const L0 = new Float64Array(M * 3), D = new Float64Array(M * 3 * U);
  corr.forEach((c, i) => {
    for (let a = 0; a < 3; a++) {
      let s = 0; for (let q = 0; q < 3; q++) s += c.w[q] * ict.neutral[3 * c.v[q] + a]; L0[3 * i + a] = s;
      for (let k = 0; k < K; k++) { let d = 0; for (let q = 0; q < 3; q++) d += c.w[q] * ict.identity[k * N * 3 + 3 * c.v[q] + a]; D[(3 * i + a) * U + k] = d; }
      for (let e = 0; e < E; e++) { const ei = ict.exprIndex[EXPR_FIT[e]]; let d = 0; for (let q = 0; q < 3; q++) d += c.w[q] * ict.expr[ei * N * 3 + 3 * c.v[q] + a]; D[(3 * i + a) * U + K + e] = d; }
    }
  });
  const x = new Float64Array(U); const lamId = 60, lamEx = 120, wz = 0.25, muSym = 400;
  const cur = () => { const L = Float64Array.from(L0); for (let r = 0; r < M * 3; r++) { let s = 0; for (let j = 0; j < U; j++) s += D[r * U + j] * x[j]; L[r] += s; } return L; };
  const resid = (L, c) => { let e = 0, n = 0; for (let i = 0; i < M; i++) { if (wpt[i] < 1) continue; for (let a = 0; a < 2; a++) { let p = c.t[a]; for (let b = 0; b < 3; b++) p += c.s * c.R[a * 3 + b] * L[3 * i + b]; e += (p - T[3 * i + a]) ** 2; } n++; } return Math.sqrt(e / n); };
  const wcam = Float64Array.from(wpt, (w, i) => wzp[i] ? w : 0);
  let camP = umeyama(L0, T, wcam);
  log('initial rms px (inner landmarks)', resid(L0, camP).toFixed(2), 'scale px/cm', camP.s.toFixed(2));
  let fixed = new Map();
  for (let it = 0; it < 25; it++) {
    const L = cur(); camP = umeyama(L, T, wcam);
    const A = new Float64Array(U * U), b = new Float64Array(U); const row = new Float64Array(U);
    for (let i = 0; i < M; i++) for (let a = 0; a < 3; a++) {
      const wr = wpt[i] * (a === 2 ? wz * wzp[i] : 1);
      let rhs = T[3 * i + a] - camP.t[a]; for (let q = 0; q < 3; q++) rhs -= camP.s * camP.R[a * 3 + q] * L0[3 * i + q];
      for (let j = 0; j < U; j++) { let s = 0; for (let q = 0; q < 3; q++) s += camP.R[a * 3 + q] * D[(3 * i + q) * U + j]; row[j] = camP.s * s; }
      for (let j = 0; j < U; j++) { if (!row[j]) continue; b[j] += wr * row[j] * rhs; for (let k = 0; k <= j; k++) A[j * U + k] += wr * row[j] * row[k]; }
    }
    for (let j = 0; j < U; j++) for (let k = 0; k < j; k++) A[k * U + j] = A[j * U + k];
    for (let j = 0; j < K; j++) A[j * U + j] += lamId;
    // symmetry prior between _L/_R expression pairs (reference expression is near-symmetric)
    EXPR_FIT.forEach((n, e) => { if (!n.endsWith('_L')) return; const r = EXPR_FIT.indexOf(n.slice(0, -2) + '_R'); if (r < 0) return;
      const i1 = K + e, i2 = K + r; A[i1 * U + i1] += muSym; A[i2 * U + i2] += muSym; A[i1 * U + i2] -= muSym; A[i2 * U + i1] -= muSym; });
    for (let e = 0; e < E; e++) { const j = K + e; A[j * U + j] += lamEx; if (fixed.has(j)) { A[j * U + j] += 1e7; b[j] += 1e7 * fixed.get(j); } }
    const sol = solveSPD(A, b, U);
    fixed = new Map();
    for (let j = 0; j < U; j++) { x[j] = sol[j]; if (j >= K) { if (x[j] < 0) { x[j] = 0; fixed.set(j, 0); } else if (x[j] > 1) { x[j] = 1; fixed.set(j, 1); } } }
    if (it % 5 === 4) log('iter', it + 1, 'rms px', resid(cur(), camP).toFixed(2));
  }
  const Lf = cur(); camP = umeyama(Lf, T, wcam);
  const rmsF = resid(Lf, camP);
  let le = 0, ln = 0; corr.forEach((c, i) => { if (!c.manual) return; let u = camP.t[0], v = camP.t[1]; for (let b = 0; b < 3; b++) { u += camP.s * camP.R[b] * Lf[3 * i + b]; v += camP.s * camP.R[3 + b] * Lf[3 * i + b]; } le += (u - T[3 * i]) ** 2 + (v - T[3 * i + 1]) ** 2; ln++; });
  const rmsLips = Math.sqrt(le / ln); log('manual lip rms px', rmsLips.toFixed(2));
  const alpha = Array.from(x.slice(0, K)).map(v => +v.toFixed(4));
  const beta = Object.fromEntries(EXPR_FIT.map((n, e) => [n, +x[K + e].toFixed(4)]).filter(([, v]) => v > 0.005));
  log('final rms px', rmsF.toFixed(2), '| |alpha| max', Math.max(...alpha.map(Math.abs)).toFixed(2));
  log('beta', JSON.stringify(beta));

  // overlay: MediaPipe (green) vs fitted model projection (red)
  rctx.lineWidth = 2;
  corr.forEach((c, i) => {
    const p = c.manual ? { x: c.manual[0] / W, y: c.manual[1] / H } : refLM[c.m]; rctx.fillStyle = c.manual ? '#0ff' : '#2f2'; rctx.fillRect(p.x * W - 2, p.y * H - 2, 4, 4);
    let u = camP.t[0], v = camP.t[1]; for (let b = 0; b < 3; b++) { u += camP.s * camP.R[b] * Lf[3 * i + b]; v += camP.s * camP.R[3 + b] * Lf[3 * i + b]; }
    rctx.fillStyle = '#f33'; rctx.fillRect(u - 1.5, -v - 1.5, 3, 3);
  });
  const blob = await new Promise(r => rc.toBlob(r, 'image/png'));
  log(await save('evidence/fit/landmark_overlay.png', blob));
  const fit = { date: new Date().toISOString(), reference: 'assets/gabriele_avatar_reference.png', imageSize: [W, H], method: 'MediaPipe FaceLandmarker 478 (Apache-2.0) landmarks; ICT-FaceKit 100 identity PCA + ' + E + ' expressions; weighted Umeyama + ridge LS, 25 alternations',
    lambda: { identity: lamId, expression: lamEx, zWeight: wz }, correspondences: M, rmsPxInner: +rmsF.toFixed(3), rmsPxManualLips: +rmsLips.toFixed(3), manualLips: MANUAL_LIPS, mediapipeBlendshapes: refBS,
    camera: { s: camP.s, R: camP.R, t: camP.t, convention: 'img_x = s*(R p)_x + t_x ; img_y = -(s*(R p)_y + t_y); p in ICT cm' }, alpha, beta };
  log(await save('build/fit/fit.json', new Blob([JSON.stringify(fit, null, 1)])));
  window.__fit = fit; window.__done = true;
}
main().catch(e => { log('ERROR', e.stack || e); window.__error = String(e); });
