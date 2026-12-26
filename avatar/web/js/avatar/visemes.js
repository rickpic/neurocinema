// Italian phoneme timeline (from the Kokoro duration predictor) -> viseme segments -> ICT/ARKit mouth channels.
// Coarticulation: dominance blending (Cohen & Massaro 1993) + exact bilabial closure solved on the mesh (linear morphs).

// IPA (espeak-ng Italian, Kokoro vocabulary) -> viseme class
export const PHONEME_CLASS = {
  p: 'PP', b: 'PP', m: 'PP',
  f: 'FF', v: 'FF', 'ɱ': 'FF',
  t: 'DD', d: 'DD', n: 'DD', l: 'DD',
  s: 'SS', z: 'SS', 'ʦ': 'SS', 'ʣ': 'SS',
  'ʃ': 'SH', 'ʒ': 'SH', 'ʧ': 'SH', 'ʤ': 'SH',
  k: 'KK', g: 'KK', 'ɡ': 'KK', 'ŋ': 'KK', x: 'KK',
  'ɲ': 'NY', 'ʎ': 'NY', j: 'NY',
  r: 'RR', 'ɾ': 'RR',
  a: 'aa', 'ɑ': 'aa', 'ə': 'E',
  e: 'E', 'ɛ': 'Eo',
  i: 'I', 'ɪ': 'I',
  o: 'O', 'ɔ': 'Oo',
  u: 'U', 'ʊ': 'U', w: 'U',
};
const VOWELS = new Set(['aa', 'E', 'Eo', 'I', 'O', 'Oo', 'U']);
const PAUSE = new Set([',', '.', ';', ':', '!', '?', '—', '…']);

// v2 (24/12 pm): vowel targets about 25% larger; at the faster speaking rate (Kokoro speed 1.25, about 6 syll/s) coarticulation
// undershoot made /a o i/ read as a half-open slot (rig sheet v1). Jaw and lower lip also follow the audio loudness (buildTrack).
// targets on symmetric channels ("mouthSmile" -> _L/_R); values 0..1
export const VISEMES = {
  sil: {},
  PP: { jawOpen: 0.04, mouthPress: 0.38, mouthRollLower: 0.10, mouthRollUpper: 0.06 },
  FF: { jawOpen: 0.04, mouthRollLower: 0.78, mouthShrugLower: 0.45, mouthUpperUp: 0.38, mouthPress: 0.10, mouthStretch: 0.06 },
  DD: { jawOpen: 0.18, mouthUpperUp: 0.14, mouthLowerDown: 0.18, mouthStretch: 0.10 },
  SS: { jawOpen: 0.06, mouthStretch: 0.26, mouthSmile: 0.12, mouthUpperUp: 0.18, mouthLowerDown: 0.22 },
  SH: { jawOpen: 0.10, mouthFunnel: 0.52, mouthPucker: 0.16, mouthUpperUp: 0.20, mouthLowerDown: 0.20 },
  KK: { jawOpen: 0.24, mouthStretch: 0.12, mouthLowerDown: 0.10 },
  NY: { jawOpen: 0.12, mouthStretch: 0.24, mouthSmile: 0.14, mouthLowerDown: 0.10 },
  RR: { jawOpen: 0.22, mouthLowerDown: 0.12, mouthUpperUp: 0.10 },
  aa: { jawOpen: 0.68, mouthLowerDown: 0.34, mouthUpperUp: 0.16, mouthStretch: 0.06 },
  E: { jawOpen: 0.36, mouthStretch: 0.34, mouthSmile: 0.16, mouthUpperUp: 0.20, mouthLowerDown: 0.26 },
  Eo: { jawOpen: 0.50, mouthStretch: 0.28, mouthSmile: 0.10, mouthUpperUp: 0.20, mouthLowerDown: 0.30 },
  I: { jawOpen: 0.16, mouthStretch: 0.48, mouthSmile: 0.34, mouthUpperUp: 0.16, mouthLowerDown: 0.20 },
  O: { jawOpen: 0.36, mouthFunnel: 0.66, mouthPucker: 0.44 },
  Oo: { jawOpen: 0.54, mouthFunnel: 0.46, mouthPucker: 0.20, mouthLowerDown: 0.14 },
  U: { jawOpen: 0.09, mouthPucker: 1.0, mouthFunnel: 0.50 },
};
// dominance magnitude and temporal spread (1/s): lips must reach PP/FF; lingual consonants borrow lip shape from vowels
// jaw-group dominance (jawOpen, lip raise/lower): in /apa/ the lips close while the jaw stays partly open, so PP/FF hardly pull
// the jaw; v1 used the lip dominance for every channel and short vowels between bilabials ("mamma, papà") barely opened
const JAW_CH = new Set(['jawOpen', 'mouthLowerDown_L', 'mouthLowerDown_R', 'mouthUpperUp_L', 'mouthUpperUp_R']);
const DOM_JAW = { PP: [0.35, 26], FF: [0.6, 24] };
const DOM = {
  sil: [2.5, 14], PP: [2.5, 26], FF: [2.5, 24], SH: [2, 12], DD: [0.6, 24], SS: [1.2, 22], KK: [0.5, 24], NY: [0.8, 22], RR: [0.5, 26],
  aa: [1, 16], E: [1, 16], Eo: [1, 16], I: [1, 16], O: [1.4, 12], Oo: [1.3, 13], U: [1.6, 10],
};
export const CHANNELS = ['jawOpen', 'mouthClose', 'mouthFunnel', 'mouthPucker', 'mouthStretch_L', 'mouthStretch_R', 'mouthSmile_L', 'mouthSmile_R',
  'mouthRollLower', 'mouthRollUpper', 'mouthShrugUpper', 'mouthShrugLower', 'mouthPress_L', 'mouthPress_R',
  'mouthLowerDown_L', 'mouthLowerDown_R', 'mouthUpperUp_L', 'mouthUpperUp_R'];
const SYM = new Set(['mouthStretch', 'mouthSmile', 'mouthPress', 'mouthLowerDown', 'mouthUpperUp']);
const ASYM = { _L: 1.0, _R: 0.93 }; // slight natural asymmetry

function expand(v) {
  const o = {}; for (const [k, x] of Object.entries(v)) { if (SYM.has(k)) { o[k + '_L'] = x * ASYM._L; o[k + '_R'] = x * ASYM._R; } else o[k] = x; }
  return o;
}

// timeline [{p,t0,t1}] -> segments [{v, t0, t1, stress, ph}]
export function segments(timeline) {
  const seg = []; let stressNext = false, stressT0 = null;
  for (const e of timeline) {
    const p = e.p;
    // stress marks carry predicted duration: it belongs to the onset of the following (stressed) vowel
    if (p === 'ˈ' || p === 'ˌ') { stressNext = p === 'ˈ'; stressT0 = e.t0; continue; }
    if (p === 'ː') { if (seg.length) seg[seg.length - 1].t1 = e.t1; continue; }
    if (p === ' ') { if (e.t1 - e.t0 > 0.09) seg.push({ v: 'sil', t0: e.t0, t1: e.t1, ph: ' ' }); else if (seg.length) seg[seg.length - 1].t1 = e.t1; continue; }
    if (PAUSE.has(p)) { seg.push({ v: 'sil', t0: e.t0, t1: e.t1, ph: p }); continue; }
    const v = PHONEME_CLASS[p]; if (!v) { if (seg.length) seg[seg.length - 1].t1 = e.t1; continue; }
    const last = seg[seg.length - 1];
    if (last && last.ph === p && !VOWELS.has(v)) { last.t1 = e.t1; last.gem = true; continue; } // geminate: one longer closure
    const isV = VOWELS.has(v);
    // the phone right after a stress mark absorbs the mark's time; the stress flag waits for the next vowel
    seg.push({ v, t0: stressT0 !== null ? stressT0 : e.t0, t1: e.t1, ph: p, stress: isV && stressNext });
    stressT0 = null; if (isV) stressNext = false;
  }
  return seg;
}

// mesh-based lip gap (cm) for inner-lip vertex pairs, exact for linear morph targets.
// pairs: ICT68 inner lips 61/67, 62/66, 63/65 -> ICT vertex ids
export const LIP_PAIRS = [[5711, 5966], [5533, 5517], [6216, 6470]];
export const LIP_CORNERS = [5708, 6213];
export function lipModel(ict, rest) {
  const N = ict.N, names = ict.manifest.expressions, idx = Object.fromEntries(names.map((n, i) => [n, i]));
  const dy = (k, v) => ict.expr[k * N * 3 + 3 * v + 1];
  const pairs = LIP_PAIRS.map(([u, l]) => ({ g0: rest[3 * u + 1] - rest[3 * l + 1], d: Object.fromEntries(CHANNELS.map(c => [c, dy(idx[c], u) - dy(idx[c], l)])) }));
  const cx = (k, v) => ict.expr[k * N * 3 + 3 * v];
  const [cl, cr] = LIP_CORNERS; const sgn = Math.sign(rest[3 * cl] - rest[3 * cr]); const w0 = sgn * (rest[3 * cl] - rest[3 * cr]);
  const wd = Object.fromEntries(CHANNELS.map(c => [c, sgn * (cx(idx[c], cl) - cx(idx[c], cr))]));
  return {
    gaps(w) { return pairs.map(p => { let g = p.g0; for (const c of CHANNELS) g += (w[c] || 0) * p.d[c]; return g; }); },
    width(w) { let x = w0; for (const c of CHANNELS) x += (w[c] || 0) * wd[c]; return x; },
    // mouthClose needed so that every pair has gap <= target (vertical distance upper - lower inner lip)
    closeFor(w, target) { let need = 0; for (const p of pairs) { let g = p.g0; for (const c of CHANNELS) if (c !== 'mouthClose') g += (w[c] || 0) * p.d[c]; const dc = p.d.mouthClose; if (dc < 0 && g > target) need = Math.max(need, (g - target) / -dc); } return need; },
    // largest mouthClose that keeps every pair gap >= floor
    closeLimit(w, floor) { let lim = Infinity; for (const p of pairs) { let g = p.g0; for (const c of CHANNELS) if (c !== 'mouthClose') g += (w[c] || 0) * p.d[c]; const dc = p.d.mouthClose; if (dc < 0) lim = Math.min(lim, Math.max(0, (g - floor) / -dc)); } return lim; },
    neutralGap: pairs.map(p => p.g0), neutralWidth: w0,
  };
}

// Build a sampled track: {fps, n, ch: {name: Float32Array}, segs}
export function buildTrack(meta, lips, { fps = 60, lead = 0.04, gain = 1.0, stressGain = 1.15, loudGain = 0.04, closeTarget = 0.0, overlapMax = 0.09, jawGain = 0.6, raiseGain = 0.45, puckerGain = 3.0, funnelGain = 0.25, jawGamma = 2.2, jawRef = 0.35 } = {}) {
  // v4 (D79): calibrated with MediaPipe on Riccardo's face capture (same measure on both): inner-lip gap / eye distance
  // p10/50/90 human 0.011/0.037/0.121, companion v3 0.021/0.119/0.174, v4 0.010/0.041/0.123; more lip rounding, less funnel.
  // v3 (26/12): jawGain/raiseGain. At v2 levels the inner lips stayed 1.3 cm apart on median during speech (p90 2.0, max 3.1 cm) and
  // the upper teeth showed on most vowels: a puppet mouth. v3 median 0.8 cm, max about 1.7 cm; bilabial closures unchanged.
  // closeTarget: inner-lip gap at /p b m/ (cm). 0 = contact at the centre pair. It was -0.03 (light compression), but the fitted
  // neutral is slightly asymmetric (one corner pair already touches at rest), so compression pushed that corner 1.45 mm past
  // the other lip (rig test A12); contact keeps the worst corner overlap at about 1.1 mm.
  const segs = segments(meta.timeline); const T = meta.duration + 0.4; const n = Math.ceil(T * fps);
  const ch = Object.fromEntries(CHANNELS.map(c => [c, new Float32Array(n)]));
  // loudness: louder vowels open wider (jaw opening and intensity covary in speech); +-6 dB around the utterance median -> about +-24%
  const env = meta.env, eh = meta.envHop || 0.01;
  const level = s => { if (!env) return null; const a = Math.max(0, Math.floor(s.t0 / eh)), b = Math.min(env.length, Math.ceil(s.t1 / eh)); if (b <= a) return null; let m = -1e9; for (let i = a; i < b; i++) m = Math.max(m, env[i]); return m; };
  const vl = segs.filter(s => VOWELS.has(s.v)).map(level).filter(x => x !== null).sort((x, y) => x - y); const med = vl.length ? vl[vl.length >> 1] : null;
  const tgt = segs.map(s => {
    const e = expand(VISEMES[s.v]); let g = s.stress ? stressGain : 1;
    if (med !== null && VOWELS.has(s.v)) { const L = level(s); if (L !== null) g *= Math.min(1.25, Math.max(0.75, 1 + loudGain * (L - med))); }
    for (const k of Object.keys(e)) { if (k === 'jawOpen' || k.startsWith('mouthLowerDown')) e[k] *= g * jawGain; if (k.startsWith('mouthUpperUp')) e[k] *= raiseGain; if (k === 'mouthPucker') e[k] = Math.min(1, e[k] * puckerGain); if (k === 'mouthFunnel') e[k] *= funnelGain; } return e; });
  for (let f = 0; f < n; f++) {
    const t = f / fps + lead; let den = 1e-3, denJ = 1e-3; const acc = {}; // tiny rest prior keeps silence neutral
    for (let k = 0; k < segs.length; k++) {
      const s = segs[k], c = 0.5 * (s.t0 + s.t1), half = 0.5 * (s.t1 - s.t0); const [a, th] = DOM[s.v]; const [aj, thj] = DOM_JAW[s.v] || DOM[s.v];
      const dist = Math.max(0, Math.abs(t - c) - half * 0.6); if (dist > 0.6) continue;
      const D = a * Math.exp(-th * dist), DJ = aj * Math.exp(-thj * dist); den += D; denJ += DJ;
      for (const [kk, x] of Object.entries(tgt[k])) acc[kk] = (acc[kk] || 0) + (JAW_CH.has(kk) ? DJ : D) * x;
    }
    for (const c of CHANNELS) ch[c][f] = Math.min(1, gain * (acc[c] || 0) / (JAW_CH.has(c) ? denJ : den));
    // contrast (D79): a real mouth is nearly shut on most consonants and opens fully only on strong vowels; dominance blending
    // alone leaves it half open. x -> ref * (x / ref)^gamma keeps openings at ref and pulls the small ones down.
    if (jawGamma !== 1) for (const c of JAW_CH) { const x = ch[c][f]; ch[c][f] = jawRef * Math.pow(Math.max(0, x) / jawRef, jawGamma); }
  }
  // labiodental /f v/: keep the jaw nearly closed so the lower lip can meet the upper incisors
  for (const s of segs) {
    if (s.v !== 'FF') continue; const fc0 = Math.round((s.t0 - lead) * fps), fc1 = Math.round((s.t1 - lead) * fps);
    for (let f = Math.max(0, fc0 - 3); f <= Math.min(n - 1, fc1 + 3); f++) {
      const inside = f >= fc0 && f <= fc1; const ramp = inside ? 1 : 1 - Math.min(Math.abs(f - fc0), Math.abs(f - fc1)) / 4;
      ch.jawOpen[f] = ch.jawOpen[f] * (1 - ramp) + Math.min(ch.jawOpen[f], 0.07) * ramp;
      ch.mouthRollLower[f] = Math.max(ch.mouthRollLower[f], 0.7 * ramp); ch.mouthShrugLower[f] = Math.max(ch.mouthShrugLower[f], 0.4 * ramp);
      for (const c of ['mouthUpperUp_L', 'mouthUpperUp_R']) ch[c][f] = Math.max(ch[c][f], 0.3 * ramp);
      for (const c of ['mouthLowerDown_L', 'mouthLowerDown_R', 'mouthFunnel', 'mouthPucker']) ch[c][f] *= 1 - 0.85 * ramp;
    }
  }
  // bilabial closure: inside each PP segment (middle 70%, at least 2 frames) cap the jaw and solve mouthClose on the mesh
  const checks = [];
  for (const s of segs) {
    if (s.v !== 'PP') continue;
    const m = 0.15 * (s.t1 - s.t0); let f0 = Math.round((s.t0 + m - lead) * fps), f1 = Math.round((s.t1 - m - lead) * fps);
    if (f1 - f0 < 1) { const fc = Math.round((0.5 * (s.t0 + s.t1) - lead) * fps); f0 = fc - 1; f1 = fc + 1; }
    for (let f = Math.max(0, f0 - 2); f <= Math.min(n - 1, f1 + 2); f++) {
      const inside = f >= f0 && f <= f1; const ramp = inside ? 1 : 1 - Math.min(Math.abs(f - f0), Math.abs(f - f1)) / 3;
      ch.jawOpen[f] = ch.jawOpen[f] * (1 - ramp) + Math.min(ch.jawOpen[f], 0.22) * ramp; // v1 capped at 0.12, flattening neighbouring vowels
      for (const c of ['mouthFunnel', 'mouthLowerDown_L', 'mouthLowerDown_R', 'mouthUpperUp_L', 'mouthUpperUp_R']) ch[c][f] *= 1 - 0.8 * ramp;
      ch.mouthPucker[f] *= 1 - 0.5 * ramp; // v2: /m/ between rounded vowels ("un modello") overlapped the inner lips 1.3 mm when the closure was solved
      let w = Object.fromEntries(CHANNELS.map(c => [c, ch[c][f]])); let need = lips.closeFor(w, closeTarget);
      for (let it = 0; need > 1 && it < 8; it++) { ch.jawOpen[f] *= 0.85; w.jawOpen = ch.jawOpen[f]; need = lips.closeFor(w, closeTarget); } // mouthClose in its sculpted range
      // no inner-lip pair may pass more than overlapMax through the other lip: the fitted neutral is asymmetric, so closing the
      // widest pair over-closes the others; then the widest pair stays a fraction of a millimetre short of contact instead
      ch.mouthClose[f] = Math.min(Math.max(ch.mouthClose[f], need * ramp), lips.closeLimit(w, -overlapMax));
    }
    const fc = Math.round((0.5 * (s.t0 + s.t1) - lead) * fps); const w = Object.fromEntries(CHANNELS.map(c => [c, ch[c][Math.min(n - 1, Math.max(0, fc))]]));
    checks.push({ ph: s.ph, t: +(0.5 * (s.t0 + s.t1)).toFixed(3), frames: f1 - f0 + 1, maxGap: +Math.max(...lips.gaps(w)).toFixed(3) });
  }
  return { fps, n, lead, ch, segs, checks };
}

export function sampleTrack(track, t, out = {}) {
  const x = t * track.fps, f = Math.floor(x), a = x - f;
  for (const c of CHANNELS) { const A = track.ch[c]; const i0 = Math.min(track.n - 1, Math.max(0, f)), i1 = Math.min(track.n - 1, i0 + 1); out[c] = A[i0] * (1 - a) + A[i1] * a; }
  return out;
}
