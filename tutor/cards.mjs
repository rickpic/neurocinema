// Q27b tutor answer cards: short explanations written for B01 and B02, each tied to a chapter of the video. Every numeric
// claim in them is re-checked in tutor/test_tutor.mjs (numpy for B01, SymPy for B02). They are AI-written teaching text,
// not quotations from a source. The matcher picks a card by keywords; when nothing matches it says so instead of guessing.
import { beatsOf, simulateMatrix, cyclicPrimitive } from './core.mjs';

// spoils: the card reveals the exercise answer, so it is held back until the video reaches the solution (or on request).
export const CARDS = {
  b01: [
    { id: 'det_meaning', beat: 'model',
      keys: { it: ['cosa misura', 'misura il determinante', 'significa determinante', 'cos e il determinante', 'che cos e', 'determinante', 'definizione', 'a cosa serve'], en: ['what does the determinant measure', 'what is the determinant', 'determinant', 'meaning', 'measure', 'definition'] },
      q: { it: 'Che cosa misura il determinante?', en: 'What does the determinant measure?' },
      a: { it: 'Due cose insieme. Il valore assoluto |det A| è il fattore per cui la matrice moltiplica le aree: il quadrato di lato uno diventa un parallelogramma di area |det A|. Il segno dice se il verso da e₁ a e₂ resta antiorario (det > 0) o diventa orario (det < 0).',
           en: 'Two things at once. The absolute value |det A| is the factor by which the matrix scales areas: the unit square becomes a parallelogram of area |det A|. The sign says whether the turn from e₁ to e₂ stays counterclockwise (det > 0) or becomes clockwise (det < 0).' } },
    { id: 'negative_area', beat: 'meaning',
      keys: { it: ['area negativa', 'negativa', 'meno due', '-2', 'segno meno', 'come puo', 'negativo'], en: ['negative area', 'negative', 'minus two', '-2', 'minus sign', 'how can'] },
      q: { it: 'Come può un’area essere negativa?', en: 'How can an area be negative?' },
      a: { it: 'L’area della figura non è negativa: è 2. Il determinante è un’area con segno: il 2 dice quanto si ingrandisce la figura, il meno dice che il verso si è invertito, da antiorario a orario. Alla fine del video A(1) = [[−1, 0], [0, 2]], quindi det = (−1)·2 − 0·0 = −2.',
           en: 'The area of the shape is not negative: it is 2. The determinant is a signed area: the 2 says how much the shape grows, the minus says the direction has been reversed, from counterclockwise to clockwise. At the end A(1) = [[−1, 0], [0, 2]], so det = (−1)·2 − 0·0 = −2.' } },
    { id: 'why_zero', beat: 'why',
      keys: { it: ['perche zero', 'passare per lo zero', 'perche deve', 'continuita', 'continuo', 'valori intermedi', 'perche si schiaccia'], en: ['why zero', 'pass through zero', 'why must', 'continuity', 'continuous', 'intermediate value', 'why does it flatten'] },
      q: { it: 'Perché il determinante deve passare per lo zero?', en: 'Why must the determinant pass through zero?' },
      a: { it: 'det A(t) = (1 − 2t)(1 + t) = 1 − t − 2t²: è un polinomio in t, quindi continuo. Vale +1 a t = 0 e −2 a t = 1. Per il teorema dei valori intermedi deve annullarsi in mezzo, e infatti si annulla a t = 1/2.',
           en: 'det A(t) = (1 − 2t)(1 + t) = 1 − t − 2t²: a polynomial in t, hence continuous. It is +1 at t = 0 and −2 at t = 1. By the intermediate value theorem it must vanish in between, and it does, at t = 1/2.' } },
    { id: 'avoid', beat: 'why',
      keys: { it: ['evitare', 'altro percorso', 'altro cammino', 'senza passare', 'qualunque percorso', 'si poteva evitare', 'percorso'], en: ['avoid', 'another path', 'other path', 'without passing', 'any path', 'could we avoid', 'path'] },
      q: { it: 'Con un altro percorso si poteva evitare lo schiacciamento?', en: 'Could another path avoid the flattening?' },
      a: { it: 'No, se si parte dall’identità (det +1) e si arriva a una matrice con det < 0. Lungo qualunque cammino continuo di matrici il determinante varia con continuità, quindi deve toccare lo zero. Puoi provarlo qui sotto: per ogni matrice con det < 0 il cammino diritto (1 − s)I + sM diventa singolare per un s tra 0 e 1.',
           en: 'No, if you start at the identity (det +1) and end at a matrix with det < 0. Along any continuous path of matrices the determinant varies continuously, so it must hit zero. Try it below: for every matrix with det < 0 the straight path (1 − s)I + sM becomes singular for some s between 0 and 1.' } },
    { id: 'collapse', beat: 'collapse',
      keys: { it: ['t = 1/2', 't=1/2', 'un mezzo', 'schiaccia', 'segmento', 'collasso', 'area zero', 'cosa succede'], en: ['t = 1/2', 't=1/2', 'one half', 'flatten', 'segment', 'collapse', 'zero area', 'what happens'] },
      q: { it: 'Che cosa succede a t = 1/2?', en: 'What happens at t = 1/2?' },
      a: { it: 'A(1/2) = [[0, 0], [0, 3/2]]: e₁ va nell’origine ed e₂ in (0, 3/2). Il quadrato si schiaccia su un segmento verticale: area zero, determinante zero, rango 1.',
           en: 'A(1/2) = [[0, 0], [0, 3/2]]: e₁ goes to the origin and e₂ to (0, 3/2). The square flattens onto a vertical segment: zero area, zero determinant, rank 1.' } },
    { id: 'rank', beat: 'collapse',
      keys: { it: ['rango', 'rango uno', 'dimensione', 'perde una dimensione'], en: ['rank', 'rank one', 'dimension', 'loses a dimension'] },
      q: { it: 'Che cosa vuol dire rango uno?', en: 'What does rank one mean?' },
      a: { it: 'Il rango è la dimensione dell’immagine. Con rango 2 il piano va nel piano; con rango 1 tutto finisce su una retta, per A(1/2) l’asse verticale. Una matrice 2×2 ha det = 0 esattamente quando il rango è minore di 2.',
           en: 'The rank is the dimension of the image. With rank 2 the plane maps onto the plane; with rank 1 everything lands on a line, for A(1/2) the vertical axis. A 2×2 matrix has det = 0 exactly when its rank is less than 2.' } },
    { id: 'rotation', beat: 'rotation',
      keys: { it: ['rotazione', 'ruotare', '180', 'mezzo giro', 'sottosopra', 'capovolgere'], en: ['rotation', 'rotate', '180', 'half turn', 'upside down', 'flip or rotate'] },
      q: { it: 'Una rotazione di mezzo giro inverte il verso?', en: 'Does a half turn reverse the direction?' },
      a: { it: 'No. R(θ) = [[cos θ, −sin θ], [sin θ, cos θ]] ha det = cos²θ + sin²θ = 1 per ogni θ. A mezzo giro il quadrato sembra sottosopra, ma da e₁ a e₂ si gira ancora in senso antiorario. Una riflessione invece ha det = −1.',
           en: 'No. R(θ) = [[cos θ, −sin θ], [sin θ, cos θ]] has det = cos²θ + sin²θ = 1 for every θ. After a half turn the square looks upside down, but from e₁ to e₂ you still turn counterclockwise. A reflection, instead, has det = −1.' } },
    { id: 'direction', beat: 'setup',
      keys: { it: ['verso', 'antiorario', 'orario', 'orientamento', 'senso'], en: ['direction', 'counterclockwise', 'clockwise', 'orientation'] },
      q: { it: 'Che cosa vuol dire che il verso diventa orario?', en: 'What does it mean that the direction becomes clockwise?' },
      a: { it: 'Guarda come si va dal primo vettore, e₁ in rosso, al secondo, e₂ in blu, lungo l’angolo più breve. All’inizio si gira in senso antiorario. Dopo il ribaltamento si gira in senso orario: è questo che il segno del determinante registra.',
           en: 'Look at how you go from the first vector, e₁ in red, to the second, e₂ in blue, along the shorter angle. At the start you turn counterclockwise. After the flip you turn clockwise: that is what the sign of the determinant records.' } },
    { id: 'camera', beat: 'meaning',
      keys: { it: ['camera', 'telecamera', 'da sotto', 'punto di vista', 'trucco', 'rovescio'], en: ['camera', 'from below', 'point of view', 'trick', 'back side'] },
      q: { it: 'Non è la camera che guarda il quadrato da sotto?', en: 'Isn’t it just the camera looking from below?' },
      a: { it: 'No. La camera resta sopra il piano in ogni fotogramma: l’elevazione minima nel log del render è 50°. Si vede il rovescio del quadrato perché la matrice ha invertito il verso, non perché è cambiato il punto di vista.',
           en: 'No. The camera stays above the plane in every frame: the minimum elevation in the render log is 50°. You see the back of the square because the matrix reversed the direction, not because the viewpoint changed.' } },
    { id: 'formula', beat: 'model',
      keys: { it: ['come si calcola', 'calcolare', 'formula', 'ad bc', '2x2', 'calcolo'], en: ['how to compute', 'compute', 'formula', 'ad bc', '2x2', 'calculate'] },
      q: { it: 'Come si calcola il determinante di una 2×2?', en: 'How do you compute a 2×2 determinant?' },
      a: { it: 'Per [[a, b], [c, d]] il determinante è ad − bc. Scrivi una matrice nella domanda, per esempio [[2, 1], [1, 3]], e il tutor la calcola con area, verso e cammino.',
           en: 'For [[a, b], [c, d]] the determinant is ad − bc. Type a matrix in your question, for example [[2, 1], [1, 3]], and the tutor computes it with area, direction and path.' } },
    { id: 'hint', beat: 'exercise',
      keys: { it: ['suggerimento', 'aiuto', 'esercizio', 'indizio', 'non so'], en: ['hint', 'help', 'exercise', 'clue', 'stuck'] },
      q: { it: 'Un suggerimento per l’esercizio?', en: 'A hint for the exercise?' },
      a: { it: 'Per [[a, b], [c, d]] il determinante è ad − bc. Qui a = 1, b = 2, c = 2, d = 1. Calcola ad e bc separatamente e confrontali: il più grande decide il segno. Il valore assoluto è il fattore di area.',
           en: 'For [[a, b], [c, d]] the determinant is ad − bc. Here a = 1, b = 2, c = 2, d = 1. Compute ad and bc separately and compare them: the larger one decides the sign. The absolute value is the area factor.' } },
    { id: 'solution', beat: 'answer', spoils: true,
      keys: { it: ['soluzione', 'risposta', 'quanto fa', 'quanto viene', 'quanto vale', 'risultato', 'meno tre', '-3'], en: ['solution', 'answer', 'result', 'minus three', '-3', 'what does it come to'] },
      q: { it: 'Qual è la soluzione dell’esercizio?', en: 'What is the solution of the exercise?' },
      a: { it: 'det [[1, 2], [2, 1]] = 1·1 − 2·2 = −3: l’area triplica e il verso si inverte. Lungo il cammino diritto (1 − s)I + sB il determinante vale 1 − 4s², e si annulla a s = 1/2, come si vede nel video.',
           en: 'det [[1, 2], [2, 1]] = 1·1 − 2·2 = −3: the area triples and the direction is reversed. Along the straight path (1 − s)I + sB the determinant is 1 − 4s², which vanishes at s = 1/2, as the video shows.' } },
  ],
  b02: [
    { id: 'by_parts', beat: 'parts1',
      keys: { it: ['per parti', 'integrazione per parti', 'formula', 'u dv', 'come funziona'], en: ['by parts', 'integration by parts', 'formula', 'u dv', 'how does it work'] },
      q: { it: 'Come funziona l’integrazione per parti qui?', en: 'How does integration by parts work here?' },
      a: { it: '∫u dv = uv − ∫v du. Qui u = sin x, quindi du = cos x dx, e dv = eˣ dx, quindi v = eˣ. Risultato: I = eˣ sin x − ∫eˣ cos x dx.',
           en: '∫u dv = uv − ∫v du. Here u = sin x, so du = cos x dx, and dv = eˣ dx, so v = eˣ. Result: I = eˣ sin x − ∫eˣ cos x dx.' } },
    { id: 'not_dead_end', beat: 'cycle',
      keys: { it: ['vicolo cieco', 'ritorna', 'ricompare', 'stesso integrale', 'circolo', 'ciclo', 'perche funziona', 'non e inutile', 'in tondo', 'all infinito', 'non finisce mai'], en: ['dead end', 'comes back', 'reappears', 'same integral', 'circular', 'circles', 'cycle', 'why does it work', 'forever', 'loop'] },
      q: { it: 'Perché ritrovare I non è un vicolo cieco?', en: 'Why is getting I back not a dead end?' },
      a: { it: 'Perché I ricompare con il segno opposto: I = eˣ sin x − eˣ cos x − I. È un’equazione lineare in I, non un’identità come I = I. Portando I a sinistra si ottiene 2I = eˣ(sin x − cos x).',
           en: 'Because I comes back with the opposite sign: I = eˣ sin x − eˣ cos x − I. That is a linear equation in I, not an identity like I = I. Moving I to the left gives 2I = eˣ(sin x − cos x).' } },
    { id: 'sign', beat: 'parts2',
      keys: { it: ['segno', 'piu', 'meno', 'perche il piu', 'cambia due volte'], en: ['sign', 'plus', 'minus', 'why plus', 'flips twice'] },
      q: { it: 'Da dove viene il segno più nell’espressione di J?', en: 'Where does the plus sign in J come from?' },
      a: { it: 'La seconda volta u = cos x, quindi du = −sin x dx, e v = eˣ. J = eˣ cos x − ∫eˣ(−sin x) dx = eˣ cos x + ∫eˣ sin x dx = eˣ cos x + I. Il segno cambia due volte: una per la derivata del coseno, una per il meno della formula.',
           en: 'The second time u = cos x, so du = −sin x dx, and v = eˣ. J = eˣ cos x − ∫eˣ(−sin x) dx = eˣ cos x + ∫eˣ sin x dx = eˣ cos x + I. The sign flips twice: once from the derivative of cosine, once from the minus in the formula.' } },
    { id: 'collect', beat: 'collect',
      keys: { it: ['2i', 'due i', 'portare a sinistra', 'raccogliere', 'sostituire j', 'sinistra'], en: ['2i', 'two i', 'move to the left', 'collect', 'substitute j', 'left side'] },
      q: { it: 'Da dove viene 2I?', en: 'Where does 2I come from?' },
      a: { it: 'Sostituendo J = eˣ cos x + I nella prima uguaglianza: I = eˣ sin x − eˣ cos x − I. Aggiungendo I a entrambi i membri: 2I = eˣ(sin x − cos x).',
           en: 'Substitute J = eˣ cos x + I into the first equation: I = eˣ sin x − eˣ cos x − I. Adding I to both sides: 2I = eˣ(sin x − cos x).' } },
    { id: 'constant', beat: 'solve',
      keys: { it: ['costante', '+ c', 'piu c', 'quando la costante', 'perche alla fine'], en: ['constant', '+ c', 'plus c', 'when the constant', 'why at the end'] },
      q: { it: 'Perché la costante si aggiunge solo alla fine?', en: 'Why is the constant added only at the end?' },
      a: { it: 'Nei passaggi intermedi I indica una primitiva qualsiasi. Le costanti scritte a ogni passo si sommerebbero comunque in una sola. Aggiungerla dopo aver diviso per 2 è il modo pulito: I = eˣ(sin x − cos x)/2 + C.',
           en: 'In the intermediate steps I stands for any one antiderivative. Constants written at every step would merge into a single one anyway. Adding it after dividing by 2 is the clean way: I = eˣ(sin x − cos x)/2 + C.' } },
    { id: 'check', beat: 'solve',
      keys: { it: ['verifica', 'verificare', 'controllo', 'derivata', 'derivando', 'e giusto'], en: ['check', 'verify', 'derivative', 'differentiate', 'is it right'] },
      q: { it: 'Come verifico il risultato?', en: 'How do I check the result?' },
      a: { it: 'Deriva: d/dx [eˣ(sin x − cos x)/2] = [eˣ(sin x − cos x) + eˣ(cos x + sin x)]/2 = eˣ sin x, che è proprio l’integrando. Lo stesso controllo è nell’oracolo SymPy del video.',
           en: 'Differentiate: d/dx [eˣ(sin x − cos x)/2] = [eˣ(sin x − cos x) + eˣ(cos x + sin x)]/2 = eˣ sin x, which is exactly the integrand. The same check is in the video’s SymPy oracle.' } },
    { id: 'trap', beat: 'trap',
      keys: { it: ['trappola', 'derivo l esponenziale', 'scelta diversa', 'i uguale i', 'i = i', 'sbagliare la scelta', 'diversamente', 'cambio scelta', 'secondo passaggio'], en: ['trap', 'differentiate the exponential', 'different choice', 'differently', 'i equals i', 'i = i', 'wrong choice', 'second time'] },
      q: { it: 'Che cosa succede se la seconda volta derivo l’esponenziale?', en: 'What if I differentiate the exponential the second time?' },
      a: { it: 'Con u = eˣ e dv = cos x dx si ottiene J = eˣ sin x − I. Sostituendo: I = eˣ sin x − (eˣ sin x − I) = I. È vero ma inutile, perché il secondo passaggio ha disfatto il primo. La seconda volta va fatta la stessa scelta della prima.',
           en: 'With u = eˣ and dv = cos x dx you get J = eˣ sin x − I. Substituting: I = eˣ sin x − (eˣ sin x − I) = I. True but useless: the second step undid the first. The second time you must make the same choice as the first.' } },
    { id: 'first_choice', beat: 'parts1',
      keys: { it: ['quale derivare', 'quale scegliere', 'scelta di u', 'chi e u', 'conviene'], en: ['which to differentiate', 'which to choose', 'choice of u', 'what is u', 'better'] },
      q: { it: 'Quale fattore conviene derivare la prima volta?', en: 'Which factor should I differentiate first?' },
      a: { it: 'Qui funziona anche il contrario: con u = eˣ e dv = sin x dx il ciclo si chiude lo stesso, purché la seconda volta si derivi di nuovo l’esponenziale. Conta non invertire la scelta tra il primo e il secondo passaggio.',
           en: 'The other way also works here: with u = eˣ and dv = sin x dx the cycle still closes, as long as you differentiate the exponential again the second time. What matters is not to swap the choice between the first and second step.' } },
    { id: 'when', beat: 'when',
      keys: { it: ['quando funziona', 'quando si usa', 'altri casi', 'regola generale', 'formula generale', 'seno e coseno'], en: ['when does it work', 'when to use', 'other cases', 'general rule', 'general formula', 'sine and cosine'] },
      q: { it: 'Quando funziona questo metodo?', en: 'When does this method work?' },
      a: { it: 'Quando dopo due passaggi per parti si ritrova l’integrale di partenza moltiplicato per una costante diversa da 1: tipicamente e^(ax)·sin(bx) ed e^(ax)·cos(bx). In generale ∫e^(ax)cos(bx) dx = e^(ax)(a cos bx + b sin bx)/(a² + b²) + C e ∫e^(ax)sin(bx) dx = e^(ax)(a sin bx − b cos bx)/(a² + b²) + C. Puoi provarlo qui sotto con altri a e b.',
           en: 'When after two passes by parts you get back the original integral times a constant other than 1: typically e^(ax)·sin(bx) and e^(ax)·cos(bx). In general ∫e^(ax)cos(bx) dx = e^(ax)(a cos bx + b sin bx)/(a² + b²) + C and ∫e^(ax)sin(bx) dx = e^(ax)(a sin bx − b cos bx)/(a² + b²) + C. Try other a and b below.' } },
    { id: 'hint', beat: 'exercise',
      keys: { it: ['suggerimento', 'aiuto', 'esercizio', 'indizio', 'non so'], en: ['hint', 'help', 'exercise', 'clue', 'stuck'] },
      q: { it: 'Un suggerimento per l’esercizio?', en: 'A hint for the exercise?' },
      a: { it: 'Stesso schema, con e^(2x) e cos(3x). Integra due volte l’esponenziale e deriva due volte la funzione trigonometrica (oppure il contrario, ma sempre la stessa scelta). Dopo il secondo passaggio ritrovi l’integrale di partenza con coefficiente −9/4: portalo a sinistra e dividi.',
           en: 'Same pattern, with e^(2x) and cos(3x). Integrate the exponential twice and differentiate the trigonometric function twice (or the other way round, but the same choice both times). After the second step you get the original integral back with coefficient −9/4: move it to the left and divide.' } },
    { id: 'solution', beat: 'answer', spoils: true,
      keys: { it: ['soluzione', 'risposta', 'risultato', 'tredici', '13'], en: ['solution', 'answer', 'result', 'thirteen', '13'] },
      q: { it: 'Qual è la soluzione dell’esercizio?', en: 'What is the solution of the exercise?' },
      a: { it: '∫e^(2x)cos(3x) dx = e^(2x)(2 cos 3x + 3 sin 3x)/13 + C, dalla formula generale con a = 2, b = 3, a² + b² = 13. Verifica: la derivata è e^(2x)(4 cos 3x + 6 sin 3x − 6 sin 3x + 9 cos 3x)/13 = e^(2x) cos 3x.',
           en: '∫e^(2x)cos(3x) dx = e^(2x)(2 cos 3x + 3 sin 3x)/13 + C, from the general formula with a = 2, b = 3, a² + b² = 13. Check: the derivative is e^(2x)(4 cos 3x + 6 sin 3x − 6 sin 3x + 9 cos 3x)/13 = e^(2x) cos 3x.' } },
  ],
};

const STOP = new Set('il lo la i gli le un una uno di da del della dei che e a in per con su non mi ti si ci come cosa perche quando qui ma o se the a an of to is it in on and or what why how does do this that be i you'.split(' '));
export const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’'`]/g, ' ').replace(/[^a-z0-9/=+\-.\s]/g, ' ').replace(/\s+/g, ' ').trim();
const toks = s => norm(s).split(' ').filter(w => w && !STOP.has(w));
const stem = w => w.length > 6 ? w.slice(0, 6) : w; // 6 letters: «costa» must not match «costante»

// A 2x2 matrix written in a question: [[a,b],[c,d]] or "a b; c d" (numbers only).
const NUM = '[-+−]?\\d+(?:[.,]\\d+)?';
export function matrixIn(q) {
  const s = String(q).replace(/−/g, '-');
  const m = new RegExp(`\\[\\s*\\[\\s*(${NUM})\\s*,\\s*(${NUM})\\s*\\]\\s*,\\s*\\[\\s*(${NUM})\\s*,\\s*(${NUM})\\s*\\]\\s*\\]`).exec(s)
    || new RegExp(`(${NUM})[\\s,]+(${NUM})\\s*;\\s*(${NUM})[\\s,]+(${NUM})`).exec(s);
  if (!m) return null; const v = m.slice(1, 5).map(x => Number(x.replace(',', '.'))); return [[v[0], v[1]], [v[2], v[3]]];
}

function score(card, q, lang, beat) {
  const nq = ' ' + norm(q) + ' ', qt = new Set(toks(q).map(stem)); let sc = 0;
  for (const k of card.keys[lang] || card.keys.it) {
    const nk = norm(k); if (!nk) continue;
    if (nq.includes(' ' + nk + ' ') || (nk.length > 4 && nq.includes(nk))) sc += 1 + nk.split(' ').length; // phrase hit
    else { const kt = toks(k).map(stem); if (kt.length && kt.every(t => qt.has(t))) sc += kt.length; }
  }
  for (const t of toks(card.q[lang] || card.q.it).map(stem)) if (qt.has(t)) sc += 0.5; // overlap with the card's own question
  if (sc > 0 && card.beat === beat) sc += 0.75; // context: what is on screen now breaks ties
  return sc;
}

// Answer a question for a scene at video time t. Returns a verified card, a computed simulation, or an honest "no card".
export function ask(scene, q, { lang = 'it', t = 0, reveal = false } = {}) {
  if (!CARDS[scene]) throw new Error(`unknown scene ${scene}`);
  if (typeof q !== 'string' || !q.trim() || q.length > 500) throw new Error('question: 1-500 characters');
  const { beats } = beatsOf(scene, lang); const at = b => beats.find(x => x.beat === b);
  const answerStart = at('answer').starts_s, beat = [...beats].reverse().find(b => t >= b.starts_s - 0.5)?.beat || beats[0].beat;
  const jump = c => ({ beat: c.beat, chapter: at(c.beat)?.chapter, starts_s: at(c.beat)?.starts_s });
  const out = { scene, lang, time_s: t, origin: lang === 'en' ? 'card written for the video (AI explanation, numbers checked in the tests), not a source' : 'scheda scritta per il video (spiegazione AI, numeri verificati nei test), non una fonte' };
  if (scene === 'b01') { const M = matrixIn(q); if (M) return { ...out, kind: 'simulation', simulation: simulateMatrix(M), origin: lang === 'en' ? 'computed result, checked against numpy in the tests' : 'calcolo eseguito, verificato contro numpy nei test' }; }
  if (/\b(mostra|dimmi|dammi) (la |subito la )?soluzione\b|\bshow( me)? the (solution|answer)\b/.test(norm(q))) reveal = true; // an explicit request is consent to the spoiler
  const ranked = CARDS[scene].map(c => ({ c, s: score(c, q, lang, beat) })).filter(x => x.s >= 1.5).sort((a, b) => b.s - a.s);
  const near = CARDS[scene].filter(c => c.beat === beat && !c.spoils).concat(CARDS[scene].filter(c => c.beat !== beat && !c.spoils)).slice(0, 3);
  const suggest = list => list.map(c => ({ id: c.id, q: c.q[lang] || c.q.it }));
  if (!ranked.length) return { ...out, kind: 'no_card', message: lang === 'en' ? 'I have no verified answer for this question. Try one of these, or search your sources.' : 'Non ho una risposta verificata per questa domanda. Prova una di queste, oppure cerca nelle tue fonti.', suggestions: suggest(near) };
  const best = ranked[0].c, others = suggest(ranked.slice(1, 3).map(x => x.c));
  if (best.spoils && t < answerStart - 0.5 && !reveal) {
    const hint = CARDS[scene].find(c => c.id === 'hint');
    return { ...out, kind: 'held_back', message: lang === 'en' ? 'The solution comes later in the video. Here is a hint; press "Show the solution" or ask "show the solution" if you want it now.' : 'La soluzione arriva più avanti nel video. Ecco un suggerimento; se la vuoi subito, premi «Mostra la soluzione» o chiedi «mostra la soluzione».',
      card: { id: hint.id, q: hint.q[lang] || hint.q.it, a: hint.a[lang] || hint.a.it, jump: jump(hint) }, reveal_id: best.id, others };
  }
  return { ...out, kind: 'card', card: { id: best.id, q: best.q[lang] || best.q.it, a: best.a[lang] || best.a.it, jump: jump(best) }, others };
}
// Questions to suggest for the chapter on screen (no spoilers before the solution).
export function suggestions(scene, { lang = 'it', t = 0 } = {}) {
  const { beats } = beatsOf(scene, lang); const beat = [...beats].reverse().find(b => t >= b.starts_s - 0.5)?.beat || beats[0].beat;
  const after = t >= beats.find(b => b.beat === 'answer').starts_s - 0.5;
  const ok = c => after || !c.spoils;
  return CARDS[scene].filter(c => c.beat === beat && ok(c)).concat(CARDS[scene].filter(c => c.beat !== beat && ok(c))).slice(0, 4).map(c => ({ id: c.id, q: c.q[lang] || c.q.it }));
}
export function cardById(scene, id, { lang = 'it' } = {}) {
  const c = (CARDS[scene] || []).find(x => x.id === id); if (!c) return null; const { beats } = beatsOf(scene, lang); const b = beats.find(x => x.beat === c.beat);
  return { id: c.id, q: c.q[lang] || c.q.it, a: c.a[lang] || c.a.it, jump: { beat: c.beat, chapter: b?.chapter, starts_s: b?.starts_s }, spoils: !!c.spoils };
}
export { cyclicPrimitive };
