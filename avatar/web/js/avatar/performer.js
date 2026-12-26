// Behaviour layer: state machine + procedural life (blink, saccades, breathing, micro-motion) + speech (visemes, prosodic beats).
// All channels are summed into the ICT morph influences and the neck/head/eye bones every frame.
import * as THREE from 'three';
import { sampleTrack, CHANNELS } from './visemes.js';

export const STATES = ['idle', 'listening', 'thinking', 'speaking', 'agreement', 'disagreement', 'discovery'];
// facial expression per state (left/right kept independent: asymmetry reads as natural)
const FACE = {
  idle: { mouthSmile_L: 0.16, mouthSmile_R: 0.19, cheekSquint_L: 0.06, cheekSquint_R: 0.07, browOuterUp_L: 0.16, browOuterUp_R: 0.14, browInnerUp_L: 0.02, browInnerUp_R: 0.03 }, // D80: reference look: outer brows lifted, warm smile; inner-up read as worried
  listening: { mouthSmile_L: 0.16, mouthSmile_R: 0.20, browInnerUp_L: 0.16, browInnerUp_R: 0.18, browOuterUp_L: 0.10, eyeWide_L: 0.06, eyeWide_R: 0.06 },
  thinking: { browDown_L: 0.32, browDown_R: 0.10, browInnerUp_R: 0.22, mouthPress_L: 0.22, mouthPress_R: 0.16, mouthLeft: 0.10, eyeSquint_L: 0.20, eyeSquint_R: 0.12, cheekSquint_L: 0.1 },
  speaking: { mouthSmile_L: 0.15, mouthSmile_R: 0.17, cheekSquint_L: 0.04, cheekSquint_R: 0.05, browOuterUp_L: 0.14, browOuterUp_R: 0.12, browInnerUp_L: 0.03, browInnerUp_R: 0.04 }, // D80: friendly, alert (D79 near-zero smile read as blank)
  agreement: { mouthSmile_L: 0.34, mouthSmile_R: 0.38, cheekSquint_L: 0.22, cheekSquint_R: 0.25, eyeSquint_L: 0.16, eyeSquint_R: 0.18, browInnerUp_L: 0.12 },
  disagreement: { browDown_L: 0.42, browDown_R: 0.36, mouthFrown_L: 0.22, mouthFrown_R: 0.18, mouthPress_L: 0.28, mouthPress_R: 0.25, mouthShrugLower: 0.22, noseSneer_L: 0.08 },
  discovery: { browInnerUp_L: 0.60, browInnerUp_R: 0.64, browOuterUp_L: 0.62, browOuterUp_R: 0.55, eyeWide_L: 0.40, eyeWide_R: 0.38, mouthSmile_L: 0.30, mouthSmile_R: 0.34, jawOpen: 0.08 },
};
// head pose bias per state (radians: pitch +down, yaw +left, roll)
const POSE = {
  idle: [0, 0, 0], listening: [0.03, 0.02, 0.05], thinking: [-0.06, -0.10, -0.06], speaking: [0, 0, 0],
  agreement: [0.02, 0, 0.02], disagreement: [0.02, 0, -0.02], discovery: [-0.07, 0.03, 0.03],
};
const GAZE = { idle: [0, 0], listening: [0, 0], thinking: [0.26, 0.30], speaking: [0, 0], agreement: [0, 0], disagreement: [0, -0.05], discovery: [0, 0.04] }; // [yaw, pitch] offsets

const smooth = (cur, tgt, rate, dt) => cur + (tgt - cur) * (1 - Math.exp(-rate * dt));
function noise1(t, seed) { // smooth band-limited noise from incommensurate sines
  return 0.5 * Math.sin(t * 0.73 + seed) + 0.3 * Math.sin(t * 1.37 + seed * 2.1) + 0.2 * Math.sin(t * 2.91 + seed * 3.7);
}

export class Performer {
  constructor(ch, { camera, reducedMotion = false, rand = Math.random } = {}) {
    this.rand = rand; this.ch = ch; this.H = ch.head; this.camera = camera; this.reducedMotion = reducedMotion;
    this.state = 'idle'; this.stateT = 0; this.face = {}; this.pose = [0, 0, 0];
    this.mi = this.H.mesh.morphTargetInfluences; this.idx = this.H.morphIndex; this.names = Object.keys(this.idx);
    this.blink = { next: 1.5, t: -1, dbl: false };
    this.sacc = { next: 0.8, y: 0, p: 0 }; this.eye = { y: 0, p: 0 };
    this.beats = []; this.speech = null; this.vis = {};
    this.restQ = { neck: this.H.bones.neck.quaternion.clone(), head: this.H.bones.head.quaternion.clone(), eyeL: this.H.bones.eyeL.quaternion.clone(), eyeR: this.H.bones.eyeR.quaternion.clone() };
    this.rootY = this.H.bones.root.position.y; this.time = 0;
    this.hairU = (ch.hair?.userData?.materials || []).map(m => m.userData.hair).filter(Boolean); this.prevPose = [0, 0, 0]; this.swayS = new THREE.Vector3();
    this.listeners = [];
  }
  on(fn) { this.listeners.push(fn); }
  setState(s) { if (!STATES.includes(s) || s === this.state) return; this.state = s; this.stateT = 0; for (const f of this.listeners) f(s); }
  // speech: meta from tts.json, track from buildTrack, clock() returns playback time (s) or null
  speak(meta, track, clock) {
    this.speech = { meta, track, clock }; this.setState('speaking');
    // prosodic beats on stressed vowels (head nod impulse + occasional brow raise), deterministic per utterance
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    this.beats = track.segs.filter(s => s.stress).map(s => ({ t: s.t0, amp: 0.6 + 0.4 * rnd(), brow: rnd() < 0.35 }));
  }
  stopSpeaking() { this.speech = null; this.beats = []; for (const c of CHANNELS) this.vis[c] = 0; if (this.state === 'speaking') this.setState('idle'); }

  update(dt) {
    dt = Math.min(dt, 0.1); this.time += dt; this.stateT += dt; const t = this.time; const rm = this.reducedMotion ? 0.25 : 1;
    const st = this.state;
    // timed gestures return to idle/speaking
    if ((st === 'agreement' || st === 'disagreement') && this.stateT > 1.8) this.setState(this.speech ? 'speaking' : 'idle');
    if (st === 'discovery' && this.stateT > 2.6) this.setState(this.speech ? 'speaking' : 'idle');

    // facial expression blend
    const tgt = FACE[this.state] || {};
    for (const n of new Set([...Object.keys(this.face), ...Object.keys(tgt)])) this.face[n] = smooth(this.face[n] || 0, tgt[n] || 0, 6, dt);

    // speech channels
    let speechT = null;
    if (this.speech) {
      speechT = this.speech.clock();
      if (speechT === null || speechT > this.speech.meta.duration + 0.3) this.stopSpeaking();
      else sampleTrack(this.speech.track, speechT, this.vis);
    } else for (const c of CHANNELS) this.vis[c] = smooth(this.vis[c] || 0, 0, 14, dt);

    // blink: 2.5-5.5 s, more frequent while speaking, occasional double blink
    const B = this.blink; B.next -= dt;
    if (B.next <= 0 && B.t < 0) { B.t = 0; B.dbl = this.rand() < 0.15; B.next = (this.speech ? 3.0 : 3.2) + this.rand() * 2.8; /* D79: about 15 blinks/min while speaking, as measured */ }
    let blink = 0;
    if (B.t >= 0) { B.t += dt; const x = B.t; blink = x < 0.07 ? x / 0.07 : x < 0.2 ? 1 - (x - 0.07) / 0.13 : 0; blink = Math.max(0, Math.min(1, blink)); if (x > 0.2) { if (B.dbl) { B.dbl = false; B.t = 0.0; } else B.t = -1; } }

    // gaze: look at camera + saccades + state offsets; eyes lead, head follows partially
    const S = this.sacc; S.next -= dt;
    if (S.next <= 0) { const a = this.state === 'thinking' ? 0.10 : 0.045; S.y = (this.rand() - 0.5) * 2 * a; S.p = (this.rand() - 0.5) * a; S.next = 0.5 + this.rand() * (this.state === 'listening' ? 2.5 : 1.6); }
    const head = this.H.bones.head; head.updateWorldMatrix(true, false);
    const camL = head.worldToLocal(this.camera.position.clone()).sub(new THREE.Vector3(...this.H.joints.eyeL).sub(new THREE.Vector3(...this.H.joints.head)));
    let gy = Math.atan2(camL.x, camL.z), gp = -Math.atan2(camL.y, Math.hypot(camL.x, camL.z));
    const lim = 0.42; const behind = Math.abs(gy) > 1.1; if (behind) { gy = 0; gp = 0; } // viewer behind: rest gaze
    gy = Math.max(-lim, Math.min(lim, gy)); gp = Math.max(-0.3, Math.min(0.3, gp));
    // total eye rotation limited to ±0.34 rad yaw / ±0.30 pitch: beyond that the eyeball corners press through the lid
    // corners (rig test A12); the head turns toward the viewer instead
    const go = GAZE[this.state] || [0, 0]; const ty = Math.max(-0.34, Math.min(0.34, gy + go[0] + S.y)), tp = Math.max(-0.3, Math.min(0.3, gp - go[1] + S.p));
    this.eye.y = smooth(this.eye.y, ty, 28, dt); this.eye.p = smooth(this.eye.p, tp, 28, dt);
    const eq = new THREE.Quaternion().setFromEuler(new THREE.Euler(this.eye.p, this.eye.y, 0, 'YXZ'));
    this.H.bones.eyeL.quaternion.copy(this.restQ.eyeL).multiply(eq); this.H.bones.eyeR.quaternion.copy(this.restQ.eyeR).multiply(eq);

    // head: state pose + micro motion + speech beats + gestures
    const P = POSE[this.state] || [0, 0, 0];
    let pitch = P[0] + rm * 0.012 * noise1(t, 1.3), yaw = P[1] + rm * 0.016 * noise1(t, 4.1) + 0.12 * (behind ? 0 : gy) * rm, roll = P[2] + rm * 0.01 * noise1(t, 7.7);
    let browBeat = 0, loud = 0;
    if (speechT !== null && this.speech) { // v3: loudness drives small head and brow motion (prosody), not only the stressed-vowel beats
      const m = this.speech.meta, env = m.env, eh = m.envHop || 0.01;
      if (env) { if (this.speech.med === undefined) { const sv = env.filter(x => x > -60).sort((a, b) => a - b); this.speech.med = sv.length ? sv[sv.length >> 1] : -20; }
        let a = 0, k2 = 0; for (let i = Math.max(0, Math.floor((speechT - 0.12) / eh)); i <= Math.min(env.length - 1, Math.floor((speechT + 0.02) / eh)); i++) { a += env[i]; k2++; }
        loud = k2 ? Math.max(-1, Math.min(1, (a / k2 - this.speech.med) / 9)) : 0; }
      this.loudS = smooth(this.loudS || 0, loud, 6, dt);
      pitch -= rm * 0.018 * this.loudS; yaw += rm * 0.012 * noise1(t * 1.7, 2.9) * Math.abs(this.loudS);
      // D79: a real speaker's head keeps moving while talking (capture: pitch and roll SD about 2 and 1.6 deg); v3 stayed under 1 deg
      const sp = this.speechAmt = smooth(this.speechAmt || 0, 1, 3, dt);
      pitch += rm * sp * 0.07 * noise1(t * 1.6, 5.3); yaw += rm * sp * 0.09 * noise1(t * 1.3, 8.1); roll += rm * sp * 0.06 * noise1(t * 1.5, 3.3); }
    else this.speechAmt = smooth(this.speechAmt || 0, 0, 2, dt);
    if (speechT !== null) for (const b of this.beats) { const x = speechT - b.t + 0.05; if (x > 0 && x < 0.6) { const e = Math.sin(Math.PI * x / 0.6) * b.amp; pitch += rm * 0.028 * e; if (b.brow) browBeat = Math.max(browBeat, e); } }
    if (this.state === 'agreement') { const x = this.stateT; pitch += 0.11 * Math.sin(2 * Math.PI * 2.0 * x) * Math.exp(-1.4 * x) * Math.min(1, x * 6) * Math.max(rm, 0.5); }
    if (this.state === 'disagreement') { const x = this.stateT; yaw += 0.14 * Math.sin(2 * Math.PI * 2.4 * x) * Math.exp(-1.2 * x) * Math.min(1, x * 6) * Math.max(rm, 0.5); }
    if (this.state === 'listening') pitch += rm * 0.02 * Math.max(0, Math.sin(t * 0.9)) ** 8; // occasional backchannel nod
    this.pose[0] = smooth(this.pose[0], pitch, 9, dt); this.pose[1] = smooth(this.pose[1], yaw, 9, dt); this.pose[2] = smooth(this.pose[2], roll, 9, dt);
    const hq = new THREE.Quaternion().setFromEuler(new THREE.Euler(this.pose[0] * 0.65, this.pose[1] * 0.6, this.pose[2] * 0.6, 'YXZ'));
    const nq = new THREE.Quaternion().setFromEuler(new THREE.Euler(this.pose[0] * 0.35, this.pose[1] * 0.4, this.pose[2] * 0.4, 'YXZ'));
    head.quaternion.copy(this.restQ.head).multiply(hq); this.H.bones.neck.quaternion.copy(this.restQ.neck).multiply(nq);
    // breathing: 0.23 Hz, chest/neck rise
    const br = Math.sin(2 * Math.PI * 0.23 * t); this.H.bones.root.position.y = this.rootY + rm * 0.06 * br;
    // hair inertia: curls lag the head's angular velocity (head-local displacement, cm)
    const vp = (this.pose[0] - this.prevPose[0]) / dt, vy = (this.pose[1] - this.prevPose[1]) / dt; this.prevPose = this.pose.slice();
    this.swayS.x = smooth(this.swayS.x, -vy * 0.9, 5, dt); this.swayS.y = smooth(this.swayS.y, vp * 0.5, 5, dt); this.swayS.z = smooth(this.swayS.z, -Math.abs(vy) * 0.2, 5, dt);
    for (const u of this.hairU) { u.uSway.value.copy(this.swayS).multiplyScalar(rm); u.uTime.value = t * (this.reducedMotion ? 0.2 : 1); }

    // compose morphs
    const w = {};
    for (const [n, v] of Object.entries(this.face)) w[n] = (w[n] || 0) + v;
    for (const c of CHANNELS) w[c] = (w[c] || 0) + (this.vis[c] || 0);
    if (this.speech) { w.mouthSmile_L = (w.mouthSmile_L || 0) * 0.6; w.mouthSmile_R = (w.mouthSmile_R || 0) * 0.6; }
    if (this.speech) { const L = Math.max(0, this.loudS || 0); browBeat = Math.max(browBeat, 0.15 * L); browBeat *= 0.6; // D79: a real speaker's brows move less (capture SD 0.013)
      // lower lip and chin: the mentalis lifts the chin slightly on closures; the cheeks follow the jaw a little
      const jo = this.vis.jawOpen || 0; w.mouthShrugLower = (w.mouthShrugLower || 0) + 0.12 * (this.vis.mouthClose || 0); w.cheekSquint_L = (w.cheekSquint_L || 0) + 0.06 * jo + 0.05 * L; w.cheekSquint_R = (w.cheekSquint_R || 0) + 0.05 * jo + 0.05 * L;
      w.noseSneer_L = (w.noseSneer_L || 0) + 0.04 * L; w.noseSneer_R = (w.noseSneer_R || 0) + 0.035 * L; }
    w.browInnerUp_L = (w.browInnerUp_L || 0) + 0.12 * browBeat; w.browInnerUp_R = (w.browInnerUp_R || 0) + 0.13 * browBeat; w.browOuterUp_L = (w.browOuterUp_L || 0) + 0.10 * browBeat; // D79: halved
    // relaxed lids at rest (the fitted ICT neutral reads as wide-eyed against the reference); blinks still close fully
    const lid = (this.speech ? 0.05 : 0.07) + 0.12 * Math.max(0, this.eye.p) * 4 - 0.6 * ((w.eyeWide_L || 0) + (w.eyeWide_R || 0)) / 2;
    const lidL = Math.max(0, lid - 0.04); /* D80: the left lid sat more closed (MediaPipe 0.19 vs 0.07) */ w.eyeBlink_L = lidL + (1 - lidL) * blink; w.eyeBlink_R = Math.max(0, lid) + (1 - Math.max(0, lid)) * blink * 0.97;
    w.eyeSquint_L = (w.eyeSquint_L || 0) + 0.05; w.eyeSquint_R = (w.eyeSquint_R || 0) + 0.06; // D80: heavy lids read as sleepy
    // lids follow gaze (ICT eyeLook shapes deform lids only; eyeballs are driven by bones)
    const ly = this.eye.y / 0.42, lp = this.eye.p / 0.3;
    w.eyeLookUp_L = w.eyeLookUp_R = Math.max(0, -lp) * 0.35; w.eyeLookDown_L = w.eyeLookDown_R = Math.max(0, lp) * 0.35;
    w.eyeLookOut_L = Math.max(0, ly) * 0.25; w.eyeLookIn_R = Math.max(0, ly) * 0.25; w.eyeLookIn_L = Math.max(0, -ly) * 0.25; w.eyeLookOut_R = Math.max(0, -ly) * 0.25;
    for (const n of this.names) this.mi[this.idx[n]] = Math.max(0, Math.min(1, w[n] || 0));
  }
}
