// Project the approved reference onto the fitted ICT head and bake a skin albedo atlas (face tile | head tile).
// Lighting baked in the reference is partially removed (low-frequency luminance flattening); regions not visible in
// the reference (sides, back, under hair) are filled by pull-push extrapolation blended with the sampled skin tone.
import * as THREE from 'three';
import { loadICT, shapePositions, unifiedGeometry } from './ict.js';
import { scalpWeight } from './hairline.js';

const log = (...a) => { document.getElementById('log').textContent += '\n' + a.join(' '); console.log(...a); };
const save = async (path, blob) => (await fetch('/save?path=' + encodeURIComponent(path), { method: 'POST', body: blob })).text();
const AW = 2048, AH = 1024;

function camMatrix(c) { // ICT cm -> (img_x, -img_y, depth)
  const m = new THREE.Matrix4(); const R = c.R, s = c.s;
  m.set(s * R[0], s * R[1], s * R[2], c.t[0], s * R[3], s * R[4], s * R[5], c.t[1], s * R[6], s * R[7], s * R[8], c.t[2], 0, 0, 0, 1);
  return m;
}

async function main() {
  const ict = await loadICT();
  const fit = await (await fetch('/build/fit/fit.json')).json();
  const [W, H] = fit.imageSize;
  const img = new Image(); img.src = '/assets/gabriele_avatar_reference.png'; await img.decode();
  const posed = shapePositions(ict, fit.alpha, fit.beta);
  const rest = shapePositions(ict, fit.alpha, null);
  const M = camMatrix(fit.camera);

  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H; document.body.appendChild(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, alpha: true });
  renderer.setSize(W, H, false); renderer.setPixelRatio(1);
  const refTex = new THREE.Texture(img); refTex.needsUpdate = true; refTex.colorSpace = THREE.NoColorSpace;

  // ---------- image-space mask of usable skin pixels (excludes hair, shirt, background, gold, diamonds, teeth)
  const mc = document.createElement('canvas'); mc.width = W; mc.height = H; const mx = mc.getContext('2d'); mx.drawImage(img, 0, 0);
  const id = mx.getImageData(0, 0, W, H); const d = id.data;
  // brow zones from ICT 68 landmarks (17..26) projected with the fitted camera
  const ICT68 = [1225,1888,1052,367,1719,1722,2199,1447,966,3661,4390,3927,3924,2608,3272,4088,3443,268,493,1914,2044,1401,3615,4240,4114,2734,2509,978,4527,4942,4857,1140,2075,1147,4269,3360,1507,1542,1537,1528,1518,1511,3742,3751,3756,3721,3725,3732];
  const proj = (vi, P) => { const v = new THREE.Vector3(P[3 * vi], P[3 * vi + 1], P[3 * vi + 2]).applyMatrix4(M); return [v.x, -v.y]; };
  const browPts = [ICT68.slice(17, 22), ICT68.slice(22, 27)].map(l => l.map(v => proj(v, posed)));
  const bz = document.createElement('canvas'); bz.width = W; bz.height = H; const bx = bz.getContext('2d');
  bx.strokeStyle = '#fff'; bx.lineCap = 'round'; bx.lineJoin = 'round'; bx.lineWidth = 46;
  for (const l of browPts) { bx.beginPath(); l.forEach(([x, y], i) => i ? bx.lineTo(x, y - 4) : bx.moveTo(x, y - 4)); bx.stroke(); }
  const bd = bx.getImageData(0, 0, W, H).data;
  for (let i = 0; i < W * H; i++) {
    const r = d[4 * i] / 255, g = d[4 * i + 1] / 255, b = d[4 * i + 2] / 255;
    const L = 0.2126 * r + 0.7152 * g + 0.0722 * b; const mxc = Math.max(r, g, b), mnc = Math.min(r, g, b); const sat = mxc > 0 ? (mxc - mnc) / mxc : 0;
    const skinLike = L > 0.16 && r > b * 1.12 && sat > 0.28 && !(sat > 0.55 && r > 0.55 && g > 0.38 && b < 0.25 && g / r > 0.62);
    const brow = bd[4 * i] > 128 && L < 0.5;
    const v = brow ? 255 : skinLike ? 255 : 0;
    d[4 * i] = d[4 * i + 1] = d[4 * i + 2] = v; d[4 * i + 3] = 255;
  }
  mx.putImageData(id, 0, 0);
  // manual exclusions annotated on the reference (forehead_grid.png): fringe/temple hair, earrings, eye openings
  const HAIRLINE = [[380,560],[405,540],[415,450],[430,390],[445,345],[470,315],[510,300],[560,305],[600,318],[640,320],[670,330],[700,352],[730,345],[760,305],[800,318],[840,338],[865,370],[885,430],[895,500],[905,560]];
  mx.fillStyle = '#000'; mx.beginPath(); mx.moveTo(0, 0); mx.lineTo(0, 600);
  HAIRLINE.forEach(([x, y]) => mx.lineTo(x, y + 6)); mx.lineTo(W, 600); mx.lineTo(W, 0); mx.closePath(); mx.fill();
  mx.fillRect(0, 0, 395, H * 0.62); mx.fillRect(893, 0, W - 893, H * 0.62);
  for (const [cx, cy] of [[393, 640], [882, 672]]) { mx.beginPath(); mx.arc(cx, cy, 44, 0, 7); mx.fill(); }
  mx.fillRect(0, 848, W, H - 848); // collar region: no skin projection below the chin line
  { // v3: the jaw casts a shadow on the neck and the earrings/hair darken the lateral neck: leave those to the fill
    const jaw = ICT68.slice(0, 17).map(v => proj(v, posed));
    mx.strokeStyle = '#000'; mx.lineCap = 'round'; mx.lineJoin = 'round'; mx.lineWidth = 70;
    mx.beginPath(); jaw.forEach(([x, y], i) => i ? mx.lineTo(x, y + 30) : mx.moveTo(x, y + 30)); mx.stroke();
    const [xl, yl] = jaw[4], [xr, yr] = jaw[12];
    mx.fillRect(0, yl - 40, xl + 6, H); mx.fillRect(xr - 6, yr - 40, W - xr + 6, H);
    for (const [cx, cy] of [[393, 640], [882, 672]]) { mx.beginPath(); mx.arc(cx, cy + 10, 64, 0, 7); mx.fill(); }
  }
  mx.lineWidth = 9; mx.strokeStyle = '#000';
  for (const l of [ICT68.slice(36, 42), ICT68.slice(42, 48)]) { mx.beginPath(); l.map(v => proj(v, posed)).forEach(([x, y], i) => i ? mx.lineTo(x, y) : mx.moveTo(x, y)); mx.closePath(); mx.fill(); mx.stroke(); }
  // soften
  const mc2 = document.createElement('canvas'); mc2.width = W; mc2.height = H; const m2 = mc2.getContext('2d');
  m2.filter = 'blur(3px)'; m2.drawImage(mc, 0, 0); m2.filter = 'none';
  await save('evidence/fit/skin_mask_image.png', await new Promise(r => mc2.toBlob(r)));
  const maskTex = new THREE.CanvasTexture(mc2); maskTex.colorSpace = THREE.NoColorSpace;

  // ---------- depth pre-pass from the reference camera
  const camO = new THREE.OrthographicCamera(0, W, 0, -H, -1000, 1000); camO.position.set(0, 0, 0); camO.lookAt(0, 0, -1);
  const gPosed = unifiedGeometry(ict, posed, { groups: ['M_Face', 'M_BackHead', 'M_ScleraLeft', 'M_IrisLeft', 'M_ScleraRight', 'M_IrisRight'] });
  const depthRT = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const depthMat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uM: { value: M } },
    vertexShader: `uniform mat4 uM; varying float vz; void main(){ vec4 p = uM*vec4(position,1.); vz = p.z; gl_Position = projectionMatrix*viewMatrix*vec4(p.xyz,1.); }`,
    fragmentShader: `varying float vz; void main(){ gl_FragColor = vec4(vz,0.,0.,1.); }` });
  const sceneD = new THREE.Scene(); sceneD.add(new THREE.Mesh(gPosed, depthMat));
  renderer.setRenderTarget(depthRT); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(sceneD, camO); renderer.setRenderTarget(null);
  // (depth convention: larger z = closer; we keep the max via depth test on -z: camera looks toward -z, so near = larger z)

  // ---------- overlay evidence: fitted mesh over reference
  {
    const sceneO = new THREE.Scene();
    const ov = new THREE.ShaderMaterial({ transparent: true, side: THREE.FrontSide, uniforms: { uM: { value: M } },
      vertexShader: `uniform mat4 uM; varying vec3 vn; void main(){ vec4 p = uM*vec4(position,1.); vn = normalize(mat3(uM)*normal); gl_Position = projectionMatrix*viewMatrix*vec4(p.xyz,1.); }`,
      fragmentShader: `varying vec3 vn; void main(){ float l = 0.25+0.75*max(dot(normalize(vn), normalize(vec3(0.3,0.4,1.))),0.); gl_FragColor = vec4(vec3(0.55,0.75,1.)*l, 0.55); }` });
    const wire = new THREE.LineSegments(new THREE.WireframeGeometry(unifiedGeometry(ict, posed, { groups: ['M_Face'] })), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.12 }));
    wire.applyMatrix4(M);
    sceneO.add(new THREE.Mesh(gPosed, ov)); sceneO.add(wire);
    const bg = document.createElement('canvas'); bg.width = W; bg.height = H; const bgx = bg.getContext('2d');
    renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(sceneO, camO);
    bgx.drawImage(img, 0, 0); bgx.drawImage(canvas, 0, 0);
    await save('evidence/fit/mesh_overlay.png', await new Promise(r => bg.toBlob(r)));
    // side-by-side split: left half reference, right half shaded fitted mesh
    log('overlay saved');
  }

  // ---------- bake pass in UV space: projected color (rgb) + weight (a); and object-space rest position pass
  const gRest = unifiedGeometry(ict, rest, { groups: ['M_Face', 'M_BackHead'] });
  gRest.setAttribute('posedPos', new THREE.BufferAttribute(unifiedGeometry(ict, posed, { groups: ['M_Face', 'M_BackHead'] }).attributes.position.array, 3));
  const gP2 = unifiedGeometry(ict, posed, { groups: ['M_Face', 'M_BackHead'] });
  gRest.setAttribute('posedNormal', gP2.attributes.normal);
  const bakeRT = new THREE.WebGLRenderTarget(AW, AH, { type: THREE.FloatType, format: THREE.RGBAFormat });
  const posRT = new THREE.WebGLRenderTarget(AW, AH, { type: THREE.FloatType, format: THREE.RGBAFormat });
  const bakeMat = new THREE.ShaderMaterial({ side: THREE.DoubleSide,
    uniforms: { uM: { value: M }, uRef: { value: refTex }, uMask: { value: maskTex }, uDepth: { value: depthRT.texture }, uSize: { value: new THREE.Vector2(W, H) } },
    vertexShader: `uniform mat4 uM; attribute vec3 posedPos; attribute vec3 posedNormal; varying vec3 vp; varying vec3 vn;
      void main(){ vec4 p = uM*vec4(posedPos,1.); vp = p.xyz; vn = normalize(mat3(uM)*posedNormal); gl_Position = vec4(uv*2.-1., 0., 1.); }`,
    fragmentShader: `uniform sampler2D uRef, uMask, uDepth; uniform vec2 uSize; varying vec3 vp; varying vec3 vn;
      void main(){ vec2 st = vec2(vp.x/uSize.x, 1. + vp.y/uSize.y); // vp.y = -img_y
        if (st.x<0.||st.x>1.||st.y<0.||st.y>1.) { gl_FragColor = vec4(0.); return; }
        float dz = texture2D(uDepth, vec2(st.x, st.y)).r; // depth rendered with y up: same orientation as st
        float vis = vp.z >= dz - 0.6 ? 1. : 0.;
        float facing = smoothstep(0.30, 0.62, normalize(vn).z);
        float m = texture2D(uMask, st).r; // canvas texture also flipY = true
        vec3 c = texture2D(uRef, st).rgb;
        gl_FragColor = vec4(c, facing*vis*m); }` });
  // the reference texture uses flipY=true (default) => st=(x, 1 - y_img/H) addresses the image correctly
  const posMat = new THREE.ShaderMaterial({ side: THREE.DoubleSide,
    vertexShader: `varying vec3 vo; void main(){ vo = position; gl_Position = vec4(uv*2.-1., 0., 1.); }`,
    fragmentShader: `varying vec3 vo; void main(){ gl_FragColor = vec4(vo, 1.); }` });
  const nrmMat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uM: { value: M } },
    vertexShader: `uniform mat4 uM; attribute vec3 posedNormal; varying vec3 vn; void main(){ vn = mat3(uM)*posedNormal; gl_Position = vec4(uv*2.-1., 0., 1.); }`,
    fragmentShader: `varying vec3 vn; void main(){ gl_FragColor = vec4(normalize(vn), 1.); }` });
  const nrmRT = new THREE.WebGLRenderTarget(AW, AH, { type: THREE.FloatType, format: THREE.RGBAFormat });
  const sceneB = new THREE.Scene(); const bm = new THREE.Mesh(gRest, bakeMat); sceneB.add(bm);
  renderer.setSize(AW, AH, false);
  renderer.setClearColor(0x000000, 0);
  renderer.setRenderTarget(bakeRT); renderer.clear(); renderer.render(sceneB, new THREE.Camera());
  bm.material = posMat; renderer.setRenderTarget(posRT); renderer.clear(); renderer.render(sceneB, new THREE.Camera());
  bm.material = nrmMat; renderer.setRenderTarget(nrmRT); renderer.clear(); renderer.render(sceneB, new THREE.Camera());
  renderer.setRenderTarget(null);
  const B = new Float32Array(AW * AH * 4), Pp = new Float32Array(AW * AH * 4), Nm = new Float32Array(AW * AH * 4);
  renderer.readRenderTargetPixels(bakeRT, 0, 0, AW, AH, B); renderer.readRenderTargetPixels(posRT, 0, 0, AW, AH, Pp); renderer.readRenderTargetPixels(nrmRT, 0, 0, AW, AH, Nm);
  log('bake read');

  // ---------- composition (CPU). Work in sRGB-encoded values 0..1.
  const n = AW * AH; const covered = new Uint8Array(n); for (let i = 0; i < n; i++) covered[i] = Pp[4 * i + 3] > 0 ? 1 : 0;
  // representative skin tone: weighted mean over well-observed texels (cheeks/forehead), luminance-trimmed
  let acc = [0, 0, 0], wsum = 0;
  for (let i = 0; i < n; i++) { const w = B[4 * i + 3]; if (w < 0.95) continue; const L = 0.3 * B[4 * i] + 0.6 * B[4 * i + 1] + 0.1 * B[4 * i + 2]; if (L < 0.35 || L > 0.75) continue; acc[0] += B[4 * i]; acc[1] += B[4 * i + 1]; acc[2] += B[4 * i + 2]; wsum++; }
  const tone = acc.map(v => v / wsum); log('skin tone sRGB', tone.map(v => (v * 255) | 0).join(','));
  // delighting: divide by heavily blurred luminance of observed data, partial strength
  const lum = new Float32Array(n), lw = new Float32Array(n);
  for (let i = 0; i < n; i++) { const w = B[4 * i + 3]; lum[i] = w * (0.3 * B[4 * i] + 0.6 * B[4 * i + 1] + 0.1 * B[4 * i + 2]); lw[i] = w; }
  const blur = (a, r) => { // separable box blur x3 ~ gaussian
    const t = new Float32Array(n); let src = a, dst = t;
    for (let pass = 0; pass < 3; pass++) {
      for (let y = 0; y < AH; y++) { let s = 0; const o = y * AW; for (let x = -r; x < AW + r; x++) { const xa = x + r, xr = x - r - 1; if (xa < AW && xa >= 0) s += src[o + xa]; if (xr >= 0 && xr < AW) s -= src[o + xr]; if (x >= 0 && x < AW) dst[o + x] = s / (2 * r + 1); } }
      [src, dst] = [dst, src];
      for (let x = 0; x < AW; x++) { let s = 0; for (let y = -r; y < AH + r; y++) { const ya = y + r, yr = y - r - 1; if (ya < AH && ya >= 0) s += src[ya * AW + x]; if (yr >= 0 && yr < AH) s -= src[yr * AW + x]; if (y >= 0 && y < AH) dst[y * AW + x] = s / (2 * r + 1); } }
      [src, dst] = [dst, src];
    }
    return src === a ? Float32Array.from(src) : src;
  };
  // v3 delighting: fit 2nd-order spherical-harmonic irradiance (per channel, linear light) to the observed skin as a
  // function of the fitted normals (albedo assumed locally uniform), then divide it out. This removes the reference's
  // own form shading (nose sides, alar creases, cheek/jaw falloff) so the runtime lights are not applied twice.
  const lin = (v) => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4), srgb = (v) => v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
  const shb = (x, y, z) => [1, x, y, z, x * y, y * z, x * z, x * x - y * y, 3 * z * z - 1];
  const ATA = [0, 1, 2].map(() => Array.from({ length: 9 }, () => new Float64Array(9))), ATb = [0, 1, 2].map(() => new Float64Array(9)); let ns = 0;
  for (let i = 0; i < n; i++) {
    const w = B[4 * i + 3]; if (w < 0.95) continue; const r = B[4 * i], g = B[4 * i + 1], b = B[4 * i + 2]; const L = 0.3 * r + 0.6 * g + 0.1 * b;
    if (L < 0.30 || L > 0.85 || r / Math.max(g, 1e-3) > 1.75) continue; // skip brows/shadows, lips
    const Y = shb(Nm[4 * i], Nm[4 * i + 1], Nm[4 * i + 2]); ns++;
    for (let c = 0; c < 3; c++) { const v = lin(B[4 * i + c]); for (let p = 0; p < 9; p++) { ATb[c][p] += Y[p] * v; for (let q = 0; q < 9; q++) ATA[c][p][q] += Y[p] * Y[q]; } }
  }
  const solve = (A, bb) => { const m = A.map((row, i) => [...row, bb[i]]); const N = 9; for (let i = 0; i < N; i++) m[i][i] += 1e-3 * ns; // ridge
    for (let i = 0; i < N; i++) { let p = i; for (let k = i + 1; k < N; k++) if (Math.abs(m[k][i]) > Math.abs(m[p][i])) p = k; [m[i], m[p]] = [m[p], m[i]];
      for (let k = i + 1; k < N; k++) { const f = m[k][i] / m[i][i]; for (let j = i; j <= N; j++) m[k][j] -= f * m[i][j]; } }
    const x = new Float64Array(N); for (let i = N - 1; i >= 0; i--) { let s2 = m[i][N]; for (let j = i + 1; j < N; j++) s2 -= m[i][j] * x[j]; x[i] = s2 / m[i][i]; } return x; };
  const SH = [0, 1, 2].map(c => solve(ATA[c], ATb[c]));
  const shEval = (c, Y) => { let v = 0; for (let p = 0; p < 9; p++) v += SH[c][p] * Y[p]; return v; };
  const shFront = [0, 1, 2].map(c => shEval(c, shb(0, 0, 1)));
  log('SH delight samples', ns, 'front irradiance', shFront.map(v => v.toFixed(3)).join(','));
  const bl = blur(lum, 28), bw = blur(lw, 28);
  const toneL = 0.3 * tone[0] + 0.6 * tone[1] + 0.1 * tone[2];
  const C = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const w = B[4 * i + 3]; if (w <= 0) continue;
    const Y = shb(Nm[4 * i], Nm[4 * i + 1], Nm[4 * i + 2]);
    const low = bw[i] > 1e-3 ? bl[i] / bw[i] : toneL; const k = Math.pow(toneL / Math.max(low, 0.05), 0.25); // mild residual flattening (cast shadows)
    for (let a = 0; a < 3; a++) { const S = Math.max(shEval(a, Y), 0.35 * shFront[a]); const kk = Math.pow(shFront[a] / S, 0.9);
      C[4 * i + a] = Math.min(1, srgb(Math.min(1, lin(B[4 * i + a]) * kk)) * k) * w; }
    C[4 * i + 3] = w;
  }
  // pull-push fill
  const levels = [{ w: AW, h: AH, d: C }];
  while (levels[levels.length - 1].w > 4) {
    const p = levels[levels.length - 1]; const w = p.w >> 1, h = p.h >> 1; const q = new Float32Array(w * h * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let a = 0; a < 4; a++) {
      let s = 0; for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) s += p.d[((2 * y + dy) * p.w + 2 * x + dx) * 4 + a];
      q[(y * w + x) * 4 + a] = s / 4;
    }
    levels.push({ w, h, d: q });
  }
  { const top = levels[levels.length - 1]; for (let i = 0; i < top.w * top.h; i++) { const w = Math.min(1, top.d[4 * i + 3]);
      for (let a = 0; a < 3; a++) top.d[4 * i + a] = (w > 0 ? top.d[4 * i + a] / top.d[4 * i + 3] : 0) * w + tone[a] * (1 - w); top.d[4 * i + 3] = 1; } }
  for (let l = levels.length - 2; l >= 0; l--) {
    const p = levels[l], q = levels[l + 1];
    const sampleQ = (fx, fy, a) => { // bilinear on normalized coarse colors
      const x0 = Math.max(0, Math.min(q.w - 1, Math.floor(fx))), y0 = Math.max(0, Math.min(q.h - 1, Math.floor(fy)));
      const x1 = Math.min(q.w - 1, x0 + 1), y1 = Math.min(q.h - 1, y0 + 1); const tx = Math.min(1, Math.max(0, fx - x0)), ty = Math.min(1, Math.max(0, fy - y0));
      const c = (x, y) => { const j = (y * q.w + x) * 4; return q.d[j + a] / Math.max(q.d[j + 3], 1e-6); };
      return (c(x0, y0) * (1 - tx) + c(x1, y0) * tx) * (1 - ty) + (c(x0, y1) * (1 - tx) + c(x1, y1) * tx) * ty;
    };
    for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
      const i = (y * p.w + x) * 4; const wv = Math.min(1, p.d[i + 3]);
      if (wv < 1) { const fx = (x + 0.5) / 2 - 0.5, fy = (y + 0.5) / 2 - 0.5; for (let a = 0; a < 3; a++) p.d[i + a] = p.d[i + a] + (1 - wv) * sampleQ(fx, fy, a); }
      else for (let a = 0; a < 3; a++) p.d[i + a] = p.d[i + a] / p.d[i + 3];
      p.d[i + 3] = 1;
    }
  }
  const F = levels[0].d; // premultiplied but weights normalized to ~1
  const out = new Uint8ClampedArray(n * 4);
  const hash = (x, y) => { const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return s - Math.floor(s); };
  const scalpCol = [0.20, 0.12, 0.08];
  for (let y = 0; y < AH; y++) for (let x = 0; x < AW; x++) {
    const i = y * AW + x; const oi = ((AH - 1 - y) * AW + x) * 4; // flip to image row order
    if (!covered[i]) { out[oi] = tone[0] * 255; out[oi + 1] = tone[1] * 255; out[oi + 2] = tone[2] * 255; out[oi + 3] = 255; continue; }
    const w = Math.min(1, C[4 * i + 3]);
    const obs = w > 0 ? [C[4 * i] / C[4 * i + 3], C[4 * i + 1] / C[4 * i + 3], C[4 * i + 2] / C[4 * i + 3]] : [0, 0, 0];
    const fill = [F[4 * i], F[4 * i + 1], F[4 * i + 2]].map((v, a) => 0.55 * v + 0.45 * tone[a]);
    let c = [0, 1, 2].map(a => obs[a] * w + fill[a] * (1 - w));
    // subtle low-frequency variation where unobserved
    const nz = (hash(x >> 3, y >> 3) - 0.5) * 0.025 * (1 - w); c = c.map(v => v * (1 + nz));
    const sw = scalpWeight(Pp[4 * i], Pp[4 * i + 1], Pp[4 * i + 2]) * (1 - w * 0.85);
    c = c.map((v, a) => v * (1 - 0.8 * sw) + scalpCol[a] * 0.8 * sw);
    out[oi] = c[0] * 255; out[oi + 1] = c[1] * 255; out[oi + 2] = c[2] * 255; out[oi + 3] = 255;
  }
  const oc = document.createElement('canvas'); oc.width = AW; oc.height = AH; oc.getContext('2d').putImageData(new ImageData(out, AW, AH), 0, 0);
  log(await save('build/tex/skin_albedo.png', await new Promise(r => oc.toBlob(r, 'image/png'))));
  // weight map for evidence
  const wm = new Uint8ClampedArray(n * 4);
  for (let y = 0; y < AH; y++) for (let x = 0; x < AW; x++) { const i = y * AW + x, oi = ((AH - 1 - y) * AW + x) * 4; const w = Math.min(1, B[4 * i + 3]) * 255; wm[oi] = w; wm[oi + 1] = covered[i] ? 60 : 0; wm[oi + 2] = scalpWeight(Pp[4 * i], Pp[4 * i + 1], Pp[4 * i + 2]) * 255 * covered[i]; wm[oi + 3] = 255; }
  oc.getContext('2d').putImageData(new ImageData(wm, AW, AH), 0, 0);
  log(await save('evidence/fit/bake_weights.png', await new Promise(r => oc.toBlob(r, 'image/png'))));
  window.__done = true;
}
main().catch(e => { log('ERROR', e.stack || e); window.__error = String(e); });
