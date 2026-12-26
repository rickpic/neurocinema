"""B01 learning test (D86): three parallel quiz forms (pre / post / delayed), answer keys computed and checked by numpy.
Each form: 8 items mapped to the 5 objectives of B01 (O1 area factor, O2 sign = orientation, O3 continuity forces det = 0,
O4 rotation is not a flip, O5 compute and interpret) plus 1 transfer item (T, 3x3 volume and orientation, not shown in B01).
Usage: python3 -I make_quiz.py  -> quiz.json + oracle_report.json
"""
import json, itertools, numpy as np

def area_of_image(M):  # shoelace area (signed) of the image of the unit square, independent of det()
    P = np.array([[0, 0], [1, 0], [1, 1], [0, 1]], float) @ np.array(M, float).T
    x, y = P[:, 0], P[:, 1]; return 0.5 * float(np.sum(x * np.roll(y, -1) - np.roll(x, -1) * y))

def det_item(iid, M, obj='O5'):
    d = round(float(np.linalg.det(M)), 9) + 0.0; a = area_of_image(M)  # round: a singular matrix gives 1e-16, not 0
    assert abs(d - a) < 1e-9, (iid, d, a)
    sign = 'positivo' if d > 0 else 'negativo' if d < 0 else 'zero'
    verso = 'conservato' if d > 0 else 'invertito' if d < 0 else 'nessuno: il quadrato si schiaccia'
    return {'id': iid, 'obj': obj, 'type': 'numeric+choice',
            'q': f'La matrice ha prima riga [{M[0][0]}, {M[0][1]}] e seconda riga [{M[1][0]}, {M[1][1]}]. Quanto vale il determinante? Di quanto cambia l\'area del quadrato unitario, e il verso (antiorario da e1 a e2) resta lo stesso?',
            'key': {'det': round(d, 6), 'area_factor': round(abs(d), 6), 'verso': verso},
            'choices_verso': ['conservato', 'invertito', 'nessuno: il quadrato si schiaccia'], 'oracle': {'det_numpy': d, 'shoelace': a}}

FORMS = {
  'A': {'mats': [[[2, 1], [1, 1]], [[1, 3], [2, 1]], [[2, 4], [1, 2]]], 'rot': 90, 'path': (3, -1)},
  'B': {'mats': [[[3, 1], [1, 1]], [[1, 2], [3, 1]], [[3, 6], [1, 2]]], 'rot': 180, 'path': (2, -3)},
  'C': {'mats': [[[1, 1], [1, 3]], [[2, 3], [3, 1]], [[1, 3], [2, 6]]], 'rot': 270, 'path': (4, -2)},
}
def form(name, f):
    items = [det_item(f'{name}1', f['mats'][0], 'O1'), det_item(f'{name}2', f['mats'][1], 'O2'), det_item(f'{name}3', f['mats'][2], 'O5')]
    th = np.radians(f['rot']); R = [[round(np.cos(th), 12), round(-np.sin(th), 12)], [round(np.sin(th), 12), round(np.cos(th), 12)]]; dR = float(np.linalg.det(R))
    items.append({'id': f'{name}4', 'obj': 'O4', 'type': 'choice', 'q': f'Una rotazione di {f["rot"]}° fa sembrare il quadrato «girato». Il verso da e1 a e2 resta antiorario?',
                  'choices': ['Sì, il verso resta antiorario', 'No, diventa orario', 'Dipende dall\'angolo'], 'key': 0, 'oracle': {'det_rotation': dR}})
    assert abs(dR - 1) < 1e-9
    d0, d1 = f['path']
    # continuity: det(t) along any continuous path is continuous; with d0 > 0 > d1 it must vanish (intermediate value theorem)
    ts = np.linspace(0, 1, 10001); A0 = np.diag([d0, 1.0]); A1 = np.diag([d1, 1.0]); dets = [np.linalg.det((1 - t) * A0 + t * A1) for t in ts]
    crosses = any(a == 0 or (a > 0) != (b > 0) for a, b in zip(dets, dets[1:]))
    items.append({'id': f'{name}5', 'obj': 'O3', 'type': 'choice', 'q': f'Una animazione trasforma con continuità una matrice con determinante {d0} in una con determinante {d1}. Esiste un percorso continuo che non schiacci mai il piano?',
                  'choices': ['Sì, scegliendo bene il percorso', 'No: il determinante varia con continuità e deve passare per zero', 'Sì, se la camera ruota'], 'key': 1, 'oracle': {'example_path_crosses_zero': bool(crosses)}})
    assert crosses
    k6 = {'A': 2, 'B': 3, 'C': 4}[name]; w6 = {2: 'raddoppia', 3: 'triplica', 4: 'quadruplica'}[k6]
    items.append({'id': f'{name}6', 'obj': 'O1', 'type': 'choice', 'q': f'Un determinante uguale a −{k6} significa che…',
                  'choices': ['l\'area è diventata negativa, cioè «meno di niente»', f'l\'area {w6} e il verso si inverte', f'l\'area si riduce a 1/{k6}'], 'key': 1})
    items.append({'id': f'{name}7', 'obj': 'O3', 'type': 'choice', 'q': 'Quando il determinante vale zero, che cosa succede al quadrato unitario?',
                  'choices': ['Diventa un segmento o un punto: la matrice ha perso almeno una dimensione', 'Ruota di 180°', 'Resta un quadrato più piccolo'], 'key': 0})
    M3 = {'A': [[1, 0, 0], [0, 2, 0], [0, 0, -1]], 'B': [[2, 0, 0], [0, -1, 0], [0, 0, 3]], 'C': [[-1, 0, 0], [0, 3, 0], [0, 0, 1]]}[name]; d3 = round(float(np.linalg.det(M3)), 9) + 0.0
    items.append({'id': f'{name}8', 'obj': 'T', 'type': 'numeric+choice', 'q': f'(Trasferimento, nello spazio) La matrice 3×3 ha diagonale {[M3[i][i] for i in range(3)]} e zeri altrove. Di quanto cambia il volume del cubo unitario? La «mano» della terna (destra/sinistra) si conserva?',
                  'key': {'det': round(d3, 6), 'volume_factor': abs(d3), 'mano': 'conservata' if d3 > 0 else 'invertita'}, 'oracle': {'det_numpy': d3}})
    return items

quiz = {f: form(f, v) for f, v in FORMS.items()}
# parallel forms: same objectives in the same order, comparable numbers (|det| and sign pattern per position)
pattern = {f: [(it['obj'], (np.sign(it['key']['det']) if isinstance(it.get('key'), dict) and 'det' in it['key'] else None)) for it in quiz[f]] for f in quiz}
assert pattern['A'] == pattern['B'] == pattern['C'], pattern
json.dump(quiz, open('quiz.json', 'w'), indent=1, ensure_ascii=False)
rep = {'forms': list(quiz), 'items_per_form': len(quiz['A']), 'checks': {'det_equals_shoelace': True, 'rotations_det_plus_one': True, 'continuity_crossing': True, 'parallel_pattern': True},
       'keys': {f: [it['key'] for it in quiz[f]] for f in quiz}}
json.dump(rep, open('oracle_report.json', 'w'), indent=1, ensure_ascii=False)
print(json.dumps(rep['keys'], ensure_ascii=False)[:600])
