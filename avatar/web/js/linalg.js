// Small dense linear algebra helpers (no dependencies).
export function solveSPD(A, b, n) { // A: Float64Array n*n (row-major), Cholesky, returns x
  const L = new Float64Array(n * n);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let s = A[i * n + j];
      for (let k = 0; k < j; k++) s -= L[i * n + k] * L[j * n + k];
      if (i === j) L[i * n + i] = Math.sqrt(Math.max(s, 1e-12)); else L[i * n + j] = s / L[j * n + j];
    }
  }
  const y = new Float64Array(n);
  for (let i = 0; i < n; i++) { let s = b[i]; for (let k = 0; k < i; k++) s -= L[i * n + k] * y[k]; y[i] = s / L[i * n + i]; }
  const x = new Float64Array(n);
  for (let i = n - 1; i >= 0; i--) { let s = y[i]; for (let k = i + 1; k < n; k++) s -= L[k * n + i] * x[k]; x[i] = s / L[i * n + i]; }
  return x;
}

// 3x3 SVD via Jacobi on A^T A (sufficient for Procrustes)
export function svd3(M) { // M: array[9] row-major -> {U,S,V}
  const AtA = new Float64Array(9);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { let s = 0; for (let k = 0; k < 3; k++) s += M[k * 3 + i] * M[k * 3 + j]; AtA[i * 3 + j] = s; }
  const V = [1, 0, 0, 0, 1, 0, 0, 0, 1]; const a = Array.from(AtA);
  for (let sweep = 0; sweep < 50; sweep++) {
    for (const [p, q] of [[0, 1], [0, 2], [1, 2]]) {
      const apq = a[p * 3 + q]; if (Math.abs(apq) < 1e-15) continue;
      const th = 0.5 * Math.atan2(2 * apq, a[q * 3 + q] - a[p * 3 + p]); const c = Math.cos(th), s = Math.sin(th);
      for (let k = 0; k < 3; k++) { const akp = a[k * 3 + p], akq = a[k * 3 + q]; a[k * 3 + p] = c * akp - s * akq; a[k * 3 + q] = s * akp + c * akq; }
      for (let k = 0; k < 3; k++) { const apk = a[p * 3 + k], aqk = a[q * 3 + k]; a[p * 3 + k] = c * apk - s * aqk; a[q * 3 + k] = s * apk + c * aqk; }
      for (let k = 0; k < 3; k++) { const vkp = V[k * 3 + p], vkq = V[k * 3 + q]; V[k * 3 + p] = c * vkp - s * vkq; V[k * 3 + q] = s * vkp + c * vkq; }
    }
  }
  const S = [Math.sqrt(Math.max(a[0], 0)), Math.sqrt(Math.max(a[4], 0)), Math.sqrt(Math.max(a[8], 0))];
  const U = new Array(9).fill(0);
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { let s = 0; for (let k = 0; k < 3; k++) s += M[i * 3 + k] * V[k * 3 + j]; U[i * 3 + j] = S[j] > 1e-12 ? s / S[j] : 0; }
  return { U, S, V };
}

const det3 = m => m[0] * (m[4] * m[8] - m[5] * m[7]) - m[1] * (m[3] * m[8] - m[5] * m[6]) + m[2] * (m[3] * m[7] - m[4] * m[6]);

// weighted Umeyama similarity: dst ~ s R src + t
export function umeyama(src, dst, w) {
  const n = w.length; let W = 0; const ms = [0, 0, 0], md = [0, 0, 0];
  for (let i = 0; i < n; i++) { W += w[i]; for (let a = 0; a < 3; a++) { ms[a] += w[i] * src[3 * i + a]; md[a] += w[i] * dst[3 * i + a]; } }
  for (let a = 0; a < 3; a++) { ms[a] /= W; md[a] /= W; }
  const C = new Array(9).fill(0); let vs = 0;
  for (let i = 0; i < n; i++) {
    const s = [0, 1, 2].map(a => src[3 * i + a] - ms[a]); const d = [0, 1, 2].map(a => dst[3 * i + a] - md[a]);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) C[r * 3 + c] += w[i] * d[r] * s[c];
    vs += w[i] * (s[0] ** 2 + s[1] ** 2 + s[2] ** 2);
  }
  for (let k = 0; k < 9; k++) C[k] /= W; vs /= W;
  // C = U S V^T ; R = U D V^T
  const { U, S, V } = svd3(C);
  const UVt = new Array(9).fill(0);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { let s = 0; for (let k = 0; k < 3; k++) s += U[i * 3 + k] * V[j * 3 + k]; UVt[i * 3 + j] = s; }
  const D = [1, 1, det3(UVt) < 0 ? -1 : 1];
  const R = new Array(9).fill(0);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { let s = 0; for (let k = 0; k < 3; k++) s += U[i * 3 + k] * D[k] * V[j * 3 + k]; R[i * 3 + j] = s; }
  const scale = (S[0] * D[0] + S[1] * D[1] + S[2] * D[2]) / vs;
  const t = [0, 1, 2].map(i => md[i] - scale * (R[i * 3] * ms[0] + R[i * 3 + 1] * ms[1] + R[i * 3 + 2] * ms[2]));
  return { s: scale, R, t };
}
