// /gabriele home: course order, one objective per module, and a single "next step" based on evidence, not on watching.
const $ = id => document.getElementById(id);
const OBJ = { B01: 'Obiettivo: il segno del determinante dice se il piano si rovescia, |det| di quanto cambia l\'area.', B02: 'Obiettivo: integrare e^{ax}·sin(bx) riconoscendo il ciclo, senza memorizzare la formula.' };
const order = t => (/(B01)/.test(t) ? 0 : /(B02)/.test(t) ? 10 : 50) + (/(EN)/.test(t) ? 1 : 0) + (/v2/.test(t) ? 5 : 0);
function arrange() {
  const ul = $('items'); const lis = [...ul.children]; if (!lis.length || ul.dataset.done === String(lis.length)) return;
  lis.sort((a, b) => order(a.textContent) - order(b.textContent)).forEach(li => ul.appendChild(li));
  for (const li of lis) { if (li.querySelector('.obj')) continue; const k = /B0\d/.exec(li.textContent)?.[0]; if (!k) continue;
    const m = document.createElement('span'); m.className = 'mod'; m.textContent = k === 'B01' ? 'MODULO 1' : 'MODULO 2'; li.prepend(m);
    const o = document.createElement('span'); o.className = 'obj'; o.textContent = OBJ[k]; li.append(o); }
  ul.dataset.done = String(lis.length); next();
}
function next() {
  const done = $('answers').children.length, btns = $('nextBtns'); btns.replaceChildren();
  const first = [...$('items').querySelectorAll('.play')].find(b => /B01\)/.test(b.textContent) && !/EN|v2/.test(b.textContent)) || $('items').querySelector('.play');
  const mk = (label, fn, primary) => { const b = document.createElement('button'); b.textContent = label; if (primary) b.className = 'primary'; b.onclick = fn; btns.append(b); };
  if (!done) { $('nextTxt').textContent = 'Parti dal modulo 1: guarda il video sul determinante, poi prova «Segno e area». Ci vogliono circa 5 minuti.';
    if (first) mk('▶ Guarda il modulo 1', () => first.click(), true); mk('Prova l\'esercizio', () => document.querySelector('.tabs button')?.click()); }
  else { $('nextTxt').textContent = `Hai ${done} ${done === 1 ? 'risposta registrata' : 'risposte registrate'}. Ripassa ciò che è ancora incerto in «Cosa sai rifare», poi passa al modulo 2.`;
    mk('Esercizio successivo', () => document.querySelectorAll('.tabs button')[Math.min(done, 2)]?.click(), true); }
}
new MutationObserver(arrange).observe($('items'), { childList: true }); new MutationObserver(next).observe($('answers'), { childList: true });
