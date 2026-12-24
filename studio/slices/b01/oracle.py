"""B01 oracle: negative determinant along A(t) = diag(1-2t, 1+t), t in [0, 1], the 180-degree rotation contrast,
and the transfer exercise M(s) = (1-s) I + s B with B = [[1, 2], [2, 1]] (det M(s) = 1 - 4 s^2, det B = -3).

Independent of the renderer: recomputes every quantity with numpy from the specification
(benchmarks/ACCEPTANCE.md B01) and checks the per-frame log written by render.html.

Usage:
  python3 -I oracle.py expected                       -> prints the reference table at t = 0, .25, .5, .75, 1
  python3 -I oracle.py verify <render_log.json> <out> -> writes the verification report, exit code 1 on any failure
"""
import json, math, sys
import numpy as np

SQUARE = np.array([[0, 0], [1, 0], [1, 1], [0, 1]], dtype=float)  # counter-clockwise
TOL = 1e-6

def A(t): return np.array([[1 - 2 * t, 0], [0, 1 + t]], dtype=float)
def R(th): c, s = math.cos(th), math.sin(th); return np.array([[c, -s], [s, c]])
def Q(s): return (1 - s) * np.eye(2) + s * np.array([[1.0, 2.0], [2.0, 1.0]])
def Mof(f): return A(f['t']) if f['map'] == 'A' else R(f['theta']) if f['map'] == 'R' else Q(f['t'])
def shoelace(P):  # signed area, positive for counter-clockwise
    x, y = P[:, 0], P[:, 1]; return 0.5 * float(np.dot(x, np.roll(y, -1)) - np.dot(np.roll(x, -1), y))
def det_formula(t): return 1 - t - 2 * t * t  # (1-2t)(1+t)

def expected_row(t):
    M = A(t); P = SQUARE @ M.T
    return {'t': t, 'A': M.tolist(), 'vertices': P.tolist(), 'det': float(np.linalg.det(M)), 'det_formula': det_formula(t),
            'signed_area': shoelace(P), 'abs_area': abs(shoelace(P)), 'rank': int(np.linalg.matrix_rank(M, tol=1e-9)),
            'orientation': int(np.sign(round(det_formula(t), 12)))}

def verify(log_path, out_path):
    L = json.load(open(log_path)); fails = []; checks = {}
    def check(name, ok, detail=''):
        checks[name] = {'pass': bool(ok), 'detail': detail}
        if not ok: fails.append(name)
    # 1) the five reference samples, evaluated by the page at exact t
    sv = []
    for s in L['samples']:
        e = expected_row(s['t']); P = np.array(s['vertices'])
        sv.append({'t': s['t'], 'vertex_err': float(np.abs(P - np.array(e['vertices'])).max()), 'det_page': s['det'], 'det_oracle': e['det'],
                   'signed_area_oracle': e['signed_area'], 'rank_oracle': e['rank'], 'rank_page': s.get('rank')})
    check('samples_t', sorted(round(s['t'], 6) for s in L['samples']) == [0, 0.25, 0.5, 0.75, 1], 'page sampled t = 0, .25, .5, .75, 1')
    check('sample_vertices', max(v['vertex_err'] for v in sv) < TOL, f"max vertex error {max(v['vertex_err'] for v in sv):.2e}")
    check('sample_det', max(abs(v['det_page'] - v['det_oracle']) for v in sv) < TOL, 'page det vs numpy det')
    check('signed_area_equals_det', max(abs(v['signed_area_oracle'] - v['det_oracle']) for v in sv) < TOL, 'shoelace(A·square) = det A')
    check('rank_at_half_is_one', [v for v in sv if abs(v['t'] - 0.5) < 1e-9][0]['rank_oracle'] == 1 and
          [v for v in sv if abs(v['t'] - 0.5) < 1e-9][0]['rank_page'] == 1, 'rank A(0.5) = 1 (oracle and page)')
    check('det_endpoints', abs(expected_row(0)['det'] - 1) < TOL and abs(expected_row(1)['det'] + 2) < TOL, 'det A(0) = 1, det A(1) = -2')
    # 2) every rendered frame
    F = L['frames']; worst_v = worst_lbl = 0.0; bad_wind = []; bad_rot = []; prev = None; max_jump = 0.0; fps = L['fps']
    for f in F:
        M = Mof(f)
        P = SQUARE @ M.T; worst_v = max(worst_v, float(np.abs(np.array(f['vertices']) - P).max()))
        for k, key in ((0, 'e1'), (1, 'e2')): worst_v = max(worst_v, float(np.abs(np.array(f[key]) - M[:, k]).max()))
        d = float(np.linalg.det(M)); worst_lbl = max(worst_lbl, abs(f['det_label'] - round(d, 2)))
        if abs(d) > 1e-3 and int(np.sign(d)) != f['screen_winding']: bad_wind.append(f['i'])
        if f['map'] == 'R' and (abs(d - 1) > TOL or f['screen_winding'] != 1): bad_rot.append(f['i'])
        if prev is not None and prev['map'] == f['map'] and not f.get('cut'): max_jump = max(max_jump, abs(d - prev['d']))
        if f['cam_elevation_deg'] <= 0: bad_wind.append(f['i'])
        f['d'] = d; prev = f
    check('frames_vertices_equal_A_v', worst_v < TOL, f'max |vertex - A·v| over {len(F)} frames = {worst_v:.2e} (square, e1, e2)')
    check('det_label_matches', worst_lbl < 0.0051, f'label shows det rounded to 2 decimals; max error {worst_lbl:.4f}')
    check('orientation_shown_equals_sign_det', not bad_wind, f'front face (CCW on screen) iff det > 0; camera above the plane; bad frames {bad_wind[:10]}')
    check('rotation_preserves_orientation', not bad_rot, f'rotation frames with det != 1 or flipped face: {bad_rot[:10]}')
    check('continuous_path', max_jump < 0.06, f'max det change between consecutive frames {max_jump:.4f} (no jumps inside a map)')
    zero = [f for f in F if f['map'] == 'A' and abs(f['t'] - 0.5) < 1e-9]
    check('pause_at_singularity', len(zero) / fps >= 2.0, f'{len(zero) / fps:.2f} s held exactly at t = 0.5 (protected interval)')
    cross = [i for i in range(1, len(F)) if F[i]['map'] == F[i - 1]['map'] and F[i]['map'] in ('A', 'Q') and not F[i].get('cut') and F[i - 1]['d'] > 0 and F[i]['d'] < 0]
    check('no_skip_over_zero', not cross, 'det never jumps from > 0 to < 0 without a frame at 0')
    qz = [f for f in F if f['map'] == 'Q' and abs(f['t'] - 0.5) < 1e-9]; qend = [f for f in F if f['map'] == 'Q' and abs(f['t'] - 1) < 1e-9]
    check('transfer_exercise', abs(np.linalg.det(Q(1)) + 3) < TOL and len(qz) / fps >= 0.5 and bool(qend) and abs(qend[0]['det_label'] + 3) < 1e-9 and qend[0]['screen_winding'] == -1,
          f'det B = -3 shown with reversed face; path (1-s)I + sB held {len(qz) / fps:.2f} s at its singular point s = 1/2 (det 1 - 4s^2 = 0)')
    cuts = [f['i'] for f in F if f.get('cut')]; bad_cut = [i for i in cuts if min(F[i]['fade'], F[i - 1]['fade']) > 0.05]
    check('cuts_on_black', not bad_cut, f'{len(cuts)} cuts between segments, each on a black frame (fade <= 0.05); bad {bad_cut}')
    au = {a['beat']: a for a in L.get('audio', [])}; bt = {b['beat']: b for b in L.get('beats', [])}
    gaps = {k: bt[k]['t1'] - (au[k]['at'] + au[k]['dur']) for k in ('question', 'exercise') if k in au and k in bt}
    check('prediction_pauses', len(gaps) == 2 and gaps['question'] >= 2.0 and gaps['exercise'] >= 3.5, f'silence after the questions, before the answer: ' + ', '.join(f'{k} {v:.2f} s' for k, v in gaps.items()))
    check('origin_preserved', all(np.abs(np.array(f['vertices'][0])).max() < TOL for f in F), 'A·0 = 0 in every frame')
    rep = {'scene': L.get('scene'), 'frames': len(F), 'fps': fps, 'duration_s': len(F) / fps, 'samples': sv, 'checks': checks,
           'pass': not fails, 'failed': fails, 'reference': [expected_row(t) for t in (0, 0.25, 0.5, 0.75, 1)]}
    json.dump(rep, open(out_path, 'w'), indent=1)
    for k, v in checks.items(): print(('PASS ' if v['pass'] else 'FAIL ') + k + ': ' + v['detail'])
    return not fails

if __name__ == '__main__':
    if sys.argv[1] == 'expected':
        for t in (0, 0.25, 0.5, 0.75, 1): r = expected_row(t); print(t, 'det', round(r['det'], 6), 'shoelace', round(r['signed_area'], 6), 'rank', r['rank'], 'verts', np.round(r['vertices'], 4).tolist())
    else: sys.exit(0 if verify(sys.argv[2], sys.argv[3]) else 1)
