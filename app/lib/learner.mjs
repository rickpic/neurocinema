// Learner model baseline (Q22-Q26) for B01. Rules, not statistics: there is no data yet to calibrate BKT/FSRS.
// - Items are generated from a seed, answers graded exactly by the same mathematics as the video (det, sign, orientation).
// - Evidence is per account, append-only JSONL; a correction is a new record pointing to the old one; the user may delete
//   a record (removed from the file, only a content-free tombstone remains).
// - State per concept is a label with its reason and uncertainty, never a percentage. Watching a video is not evidence.
import { promises as fs } from 'node:fs';
import { randomBytes } from 'node:crypto';
import path from 'node:path';

export const CONCEPTS = {
  'det.sign_area': 'Leggere segno e fattore di area dal determinante di una matrice 2×2',
  'det.orientation': 'Distinguere riflessione (verso invertito) e rotazione (verso conservato)',
  'det.continuity': 'Spiegare perché un cammino continuo verso det < 0 attraversa una matrice singolare',
};
const det = M => M[0][0] * M[1][1] - M[0][1] * M[1][0];
function rng(seed) { let s = (seed >>> 0) || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) ^ Math.imul(s ^ (s >>> 13), 3266489917), (s >>> 0) / 4294967296)); }

// item kinds: sign_area (non-diagonal integer matrix), orientation (rotation or reflection), continuity (free explanation)
export function makeItem(kind, seed = randomBytes(4).readUInt32LE()) {
  const r = rng(seed), int = (a, b) => a + Math.floor(r() * (b - a + 1));
  if (kind === 'sign_area') {
    let M; do { M = [[int(-3, 3), int(-3, 3)], [int(-3, 3), int(-3, 3)]]; } while (M[0][1] === 0 && M[1][0] === 0 || det(M) === 0);
    return { kind, seed, concept: 'det.sign_area', prompt: `Per M = [[${M[0]}], [${M[1]}]]: il verso è conservato o invertito, e di quanto si moltiplica l'area?`, matrix: M, answer_format: { sign: ['+', '-'], area: 'numero ≥ 0' } };
  }
  if (kind === 'orientation') {
    const deg = [30, 45, 60, 90, 120, 135, 150, 180][int(0, 7)], th = deg * Math.PI / 180, refl = r() < 0.5, c = +Math.cos(th).toFixed(4), s = +Math.sin(th).toFixed(4);
    const M = refl ? [[c, s], [s, -c]] : [[c, -s], [s, c]];
    return { kind, seed, concept: 'det.orientation', prompt: `M = [[${M[0]}], [${M[1]}]] è una rotazione o una riflessione?`, matrix: M, answer_format: { choice: ['rotazione', 'riflessione'] } };
  }
  if (kind === 'continuity') return { kind, seed, concept: 'det.continuity', prompt: 'Perché un cammino continuo di matrici dalla identità a una matrice con determinante negativo deve passare per una matrice singolare?',
    answer_format: { text: 'spiegazione libera' }, rubric: ['il determinante dipende con continuità dalla matrice', 'parte da det I = 1 > 0 e arriva a un valore < 0', 'teorema dei valori intermedi: deve valere 0 in qualche punto', 'det = 0 vuol dire matrice singolare (area nulla, rango < 2)'] };
  throw new Error('unknown item kind');
}

// exact grading; free explanations are not auto-graded (stored for review by the learner, the tutor or a person)
export function grade(item, response) {
  if (item.kind === 'sign_area') {
    const d = det(item.matrix), area = Number(String(response.area ?? '').replace(',', '.'));
    const signOk = response.sign === (d > 0 ? '+' : '-'), areaOk = Number.isFinite(area) && Math.abs(area - Math.abs(d)) < 1e-6;
    return { correct: signOk && areaOk, details: { expected: { sign: d > 0 ? '+' : '-', area: Math.abs(d) }, signOk, areaOk } };
  }
  if (item.kind === 'orientation') { const want = det(item.matrix) > 0 ? 'rotazione' : 'riflessione'; return { correct: response.choice === want, details: { expected: want, det: +det(item.matrix).toFixed(4) } }; }
  if (item.kind === 'continuity') { const t = String(response.text ?? '').trim(); return { correct: null, details: { status: t.length >= 20 ? 'da rivedere con la rubrica' : 'risposta troppo breve', rubric: item.rubric } }; }
  throw new Error('unknown item kind');
}

export class Evidence {
  constructor(accountDir) { this.file = path.join(accountDir, 'learner', 'evidence.jsonl'); }
  async all() { const t = await fs.readFile(this.file, 'utf8').catch(() => ''); return t.split('\n').filter(Boolean).map(l => JSON.parse(l)); }
  async append(rec) { await fs.mkdir(path.dirname(this.file), { recursive: true, mode: 0o700 }); const r = { id: randomBytes(8).toString('hex'), ts: new Date().toISOString(), ...rec }; await fs.appendFile(this.file, JSON.stringify(r) + '\n', { mode: 0o600 }); return r; }
  async correct(id, patch) { const old = (await this.all()).find(r => r.id === id && r.type !== 'tombstone'); if (!old) return null; return this.append({ type: 'correction', corrects: id, concept: old.concept, ...patch }); }
  async remove(id) { // user's right to delete: the record leaves the file; a tombstone without content keeps the history consistent
    const all = await this.all(); if (!all.some(r => r.id === id && r.type !== 'tombstone')) return false;
    const keep = all.filter(r => r.id !== id && r.corrects !== id); keep.push({ id: randomBytes(8).toString('hex'), ts: new Date().toISOString(), type: 'tombstone', deleted: id });
    const tmp = this.file + '.tmp'; await fs.writeFile(tmp, keep.map(r => JSON.stringify(r)).join('\n') + '\n', { mode: 0o600 }); await fs.rename(tmp, this.file); return true;
  }
}

// state per concept from the effective records (latest correction wins), with reason and uncertainty; no percentages
export function stateOf(records, now = Date.now()) {
  const eff = new Map(); for (const r of records) { if (r.type === 'attempt') eff.set(r.id, { ...r }); else if (r.type === 'correction' && eff.has(r.corrects)) Object.assign(eff.get(r.corrects), { correct: r.correct ?? eff.get(r.corrects).correct, corrected: true }); }
  const out = {};
  for (const [c, label] of Object.entries(CONCEPTS)) {
    const ev = [...eff.values()].filter(r => r.concept === c).sort((a, b) => a.ts < b.ts ? -1 : 1), un = ev.filter(r => !r.assisted && r.correct !== null);
    const ok = un.filter(r => r.correct), last = ev[ev.length - 1], days = new Set(ok.map(r => r.ts.slice(0, 10))).size;
    let level, reason;
    if (!ev.length) { level = 'nessuna evidenza'; reason = 'nessun esercizio svolto (guardare il video non conta come evidenza)'; }
    else if (ev.every(r => r.correct === null)) { level = 'da valutare'; reason = 'solo spiegazioni libere, non ancora riviste con la rubrica'; }
    else if (!ok.length) { level = 'in apprendimento'; reason = 'nessuna risposta corretta senza aiuto'; }
    else if (un[un.length - 1] && !un[un.length - 1].correct) { level = 'in apprendimento'; reason = 'l\'ultima risposta senza aiuto è sbagliata'; }
    else if (ok.length >= 2 && days >= 2) { level = 'consolidato (provvisorio)'; reason = `${ok.length} risposte corrette senza aiuto in ${days} giorni diversi`; }
    else { level = 'mostrato'; reason = `${ok.length} risposta/e corretta/e senza aiuto, in un solo giorno`; }
    const lastDays = last ? Math.floor((now - Date.parse(last.ts)) / 864e5) : null;
    out[c] = { concept: label, level, reason, evidence: ev.length, unassisted_correct: ok.length, last_practice_days_ago: lastDays,
      uncertainty: ev.length < 3 ? 'alta: meno di 3 evidenze' : days < 2 ? 'media: evidenze di un solo giorno' : 'moderata', suggest_review: lastDays !== null && lastDays >= 7 };
  }
  return out;
}
