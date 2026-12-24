"""B02 — cyclic integration by parts, single source of truth for what is shown and what is checked.

Each step is an equation lhs = rhs built from SymPy objects. The video's LaTeX is printed from these same objects
(steps_tex()), and oracle.py checks every one of them, so a formula on screen cannot differ from the verified one.
Symbols I and J stand for the integrals on screen; the oracle substitutes the real integrals before checking.
"""
import sympy as sp

x, C = sp.symbols('x C')
I, J = sp.symbols('I J')
f_sin, f_cos = sp.exp(x) * sp.sin(x), sp.exp(x) * sp.cos(x)
INT = {I: sp.Integral(f_sin, x), J: sp.Integral(f_cos, x)}

def eq(lhs, rhs, note): return {'lhs': lhs, 'rhs': rhs, 'note': note}

A_ = lambda *t: sp.Add(*t, evaluate=False)
M_ = lambda *t: sp.Mul(*t, evaluate=False)
ex, sn, cs = sp.exp(x), sp.sin(x), sp.cos(x)
STEPS = [
    ('def_I', eq(I, sp.Integral(M_(ex, sn), x), 'definizione')),
    ('parts_1', eq(I, A_(M_(ex, sn), -sp.Integral(M_(ex, cs), x)), 'per parti: u = sin x, dv = e^x dx')),
    ('name_J', eq(I, A_(M_(ex, sn), -J), 'chiamiamo J il nuovo integrale')),
    ('parts_2', eq(J, A_(M_(ex, cs), sp.Integral(M_(ex, sn), x)), 'per parti di nuovo: u = cos x, dv = e^x dx')),
    ('cycle', eq(J, A_(M_(ex, cs), I), "ricompare l'integrale di partenza")),
    ('substitute', eq(I, A_(M_(ex, sn), M_(-1, A_(M_(ex, cs), I))), 'sostituiamo J')),
    ('collect', eq(M_(2, I), M_(ex, A_(sn, -cs)), 'portiamo I a sinistra')),
    ('solve', eq(I, A_(M_(sp.Rational(1, 2), ex, A_(sn, -cs)), C), 'dividiamo per 2; la costante si aggiunge alla fine')),
]
# parts choices shown on screen (u, dv) -> (du, v)
CHOICES = [('parts_1', sp.sin(x), sp.exp(x)), ('parts_2', sp.cos(x), sp.exp(x))]
# the trap: switching the choice the second time (u = e^x) gives back an identity, I = I
TRAP = eq(J, A_(M_(ex, sn), -I), "scelta sbagliata la seconda volta: u = e^x, dv = cos x dx")
TRANSFER = {'integrand': sp.Mul(sp.exp(2 * x), sp.cos(3 * x), evaluate=False),  # shown in the order the voice reads it
            'answer': sp.Add(sp.Mul(sp.Rational(1, 13), sp.exp(2 * x), sp.Add(2 * sp.cos(3 * x), 3 * sp.sin(3 * x), evaluate=False), evaluate=False), C, evaluate=False)}

def tex(e):
    return sp.latex(e, ln_notation=True, order='none').replace(r'\left(x \right)', '(x)').replace(r'{(x)}', '(x)').replace(r'\, dx', r'\,dx')
def steps_tex():
    return [(k, tex(s['lhs']), tex(s['rhs']), s['note']) for k, s in STEPS]

# every other formula on screen, also printed from SymPy (scene.py may only show strings from display())
a, b = sp.symbols('a b')
def display():
    D = {k: f'{l} = {r}' for k, l, r, _ in steps_tex()}
    for k, u, dv in CHOICES:
        D[k + '_choice'] = rf'u = {tex(u)} \quad dv = {tex(dv)}\,dx'; D[k + '_dv'] = rf'du = {tex(sp.diff(u, x))}\,dx \quad v = {tex(sp.integrate(dv, x))}'
    D['J_def'] = f'{tex(J)} = {tex(sp.Integral(M_(ex, cs), x))}'
    D['trap_choice'] = rf'u = {tex(ex)} \quad dv = {tex(cs)}\,dx'
    D['trap'] = f"{tex(TRAP['lhs'])} = {tex(TRAP['rhs'])}"
    D['trap_back'] = f"{tex(I)} = {tex(A_(M_(ex, sn), M_(-1, TRAP['rhs'])))} = {tex(I)}"
    final = STEPS[-1][1]['rhs']; D['verify'] = f"{tex(sp.Derivative(A_(*[t for t in final.args if t != C]), x))} = {tex(M_(ex, sn))}"
    D['when'] = rf"{tex(M_(sp.exp(a * x), sp.sin(b * x)))} \qquad {tex(M_(sp.exp(a * x), sp.cos(b * x)))}"
    D['transfer_q'] = rf"{tex(sp.Integral(TRANSFER['integrand'], x))} = \;?"
    D['transfer_a'] = f"{tex(sp.Integral(TRANSFER['integrand'], x))} = {tex(TRANSFER['answer'])}"
    return D
