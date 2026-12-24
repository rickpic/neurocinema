"""B02 oracle (SymPy): every displayed equation, the integration-by-parts choices, the trap and the transfer exercise.

Method: replace I and J by the real integrals, evaluate them (antiderivatives), and require d/dx(lhs - rhs) == 0, i.e.
both sides are antiderivatives of the same function (they may differ by a constant, as indefinite integrals do).
For the final answer also require d/dx(answer) == integrand exactly.
  python3 -I oracle.py <out.json> [scene_log.json]   (run with the Manim environment's python, which has sympy pinned)
"""
import json, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sympy as sp
from steps import STEPS, CHOICES, TRAP, TRANSFER, INT, I, J, x, C, f_sin, f_cos, steps_tex, display

def same_up_to_constant(lhs, rhs):
    d = sp.diff((lhs - rhs).subs(INT).doit(), x)
    return sp.simplify(d) == 0

def main(out):
    res = []
    def check(name, ok, detail=''): res.append({'name': name, 'pass': bool(ok), 'detail': detail}); print(('PASS ' if ok else 'FAIL ') + name + (': ' + detail if detail else ''))
    for k, s in STEPS: check(f'step_{k}', same_up_to_constant(s['lhs'], s['rhs']), s['note'])
    for k, u, dv in CHOICES:
        du, v = sp.diff(u, x), sp.integrate(dv, x)
        integrand = u * dv; rhs = u * v - sp.Integral(v * du, x)  # ∫u dv = uv − ∫v du
        check(f'parts_formula_{k}', sp.simplify(sp.diff(rhs.doit(), x) - integrand) == 0, f'u = {u}, dv = {dv} dx, du = {du} dx, v = {v}')
    check('trap_is_identity', same_up_to_constant(TRAP['lhs'], TRAP['rhs']) and sp.simplify((I - (sp.exp(x) * sp.sin(x) - (sp.exp(x) * sp.sin(x) - I)))) == 0,
          'con u = e^x la seconda volta si ottiene I = I: nessuna informazione')
    final = STEPS[-1][1]['rhs']
    check('final_derivative_exact', sp.simplify(sp.diff(final, x) - f_sin) == 0, f"d/dx[{final}] = e^x sin x")
    check('final_matches_sympy_integrate', sp.simplify(sp.diff(final - sp.integrate(f_sin, x), x)) == 0)
    check('constant_only_at_the_end', all(C not in s['rhs'].free_symbols for k, s in STEPS[:-1]) and C in final.free_symbols)
    check('transfer_answer', sp.simplify(sp.diff(TRANSFER['answer'], x) - TRANSFER['integrand']) == 0, f"∫ {TRANSFER['integrand']} dx = {TRANSFER['answer']}")
    # numeric spot check of the final formula on several x (independent of symbolic simplification)
    F = sp.lambdify(x, final.subs(C, 0)); g = sp.lambdify(x, f_sin); h = 1e-6
    errs = [abs((F(t + h) - F(t - h)) / (2 * h) - g(t)) for t in (-2.0, -0.7, 0.0, 0.9, 2.5)]
    check('final_numeric_derivative', max(errs) < 1e-6, f'max error {max(errs):.1e} at 5 points (central difference)')
    D = display()
    check('J_definition', INT[J].function == f_cos, D['J_def'])
    if len(sys.argv) > 2:  # scene log: every string the scene put on screen must be one of the verified display strings
        shown = [t for v in json.load(open(sys.argv[2]))['shown'].values() for t in v]; allowed = set(D.values())
        extra = sorted(set(t for t in shown if t not in allowed))
        check('screen_shows_only_verified_formulas', not extra and len(shown) > 0, f'{len(shown)} formulas shown, {len(extra)} not from display(): {extra[:3]}')
    rep = {'scene': 'b02-cyclic-integration-by-parts', 'pass': all(r['pass'] for r in res), 'total': len(res), 'results': res, 'tex': steps_tex()}
    json.dump(rep, open(out, 'w'), ensure_ascii=False, indent=1); return rep['pass']

if __name__ == '__main__': sys.exit(0 if main(sys.argv[1]) else 1)
