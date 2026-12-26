// /brain home: /riccardo's covers and hero, /gabriele's course order, objectives and evidence-based next step, in one place.
const $ = id => document.getElementById(id);
const OBJ = { B01: 'Obiettivo: il segno del determinante dice se il piano si rovescia, |det| di quanto cambia l\'area.', B02: 'Obiettivo: integrare e^{ax}·sin(bx) riconoscendo il ciclo, senza memorizzare la formula.' };
const order = t => (/(B01)/.test(t) ? 0 : /(B02)/.test(t) ? 10 : 50) + (/(EN)/.test(t) ? 1 : 0) + (/v2/.test(t) ? 5 : 0);
let lib = null, done = 0;
async function decorate() {
  const ul = $('items'); if (!ul.children.length || done === ul.children.length) return; done = ul.children.length;
  lib ||= (await (await fetch('/api/library', { credentials: 'same-origin' })).json()).items || [];
  const byTitle = Object.fromEntries(lib.map(it => [it.title, it]));
  [...ul.children].sort((a, b) => order(a.textContent) - order(b.textContent)).forEach(li => ul.appendChild(li));
  for (const li of ul.children) {
    const btn = li.querySelector('.play'); const it = byTitle[btn?.textContent]; if (!it || li.querySelector('.thumb')) continue;
    const v = document.createElement('video'); v.className = 'thumb'; v.muted = true; v.preload = 'metadata'; v.playsInline = true; v.src = `/media/${it.id}/video.mp4#t=14`; v.setAttribute('aria-hidden', 'true'); v.onclick = () => btn.click();
    const k = /B0\d/.exec(btn.textContent)?.[0]; const m = document.createElement('span'); m.className = 'mod'; m.textContent = k === 'B01' ? 'Modulo 1' : k === 'B02' ? 'Modulo 2' : 'Extra';
    const o = document.createElement('span'); o.className = 'obj'; o.textContent = OBJ[k] || ''; li.prepend(v, m); li.append(o);
  }
  const first = ul.querySelector('.play'), it = byTitle[first?.textContent];
  if (it && !$('heroArt').firstChild) { const h = document.createElement('video'); h.muted = true; h.preload = 'metadata'; h.playsInline = true; h.src = `/media/${it.id}/video.mp4#t=146`; h.setAttribute('aria-hidden', 'true'); $('heroArt').append(h); }
  next();
}
function next() {
  const n = $('answers').children.length, btns = $('nextBtns'); btns.replaceChildren(); const first = $('items').querySelector('.play');
  const mk = (label, fn, cls) => { const b = document.createElement('button'); b.textContent = label; b.className = cls; b.onclick = fn; btns.append(b); };
  const watch = () => { first?.click(); $('player').scrollIntoView({ behavior: 'smooth' }); }, ex = i => { const t = document.querySelectorAll('.tabs button')[i]; t?.click(); $('exT').scrollIntoView({ behavior: 'smooth' }); };
  if (!n) { $('nextTxt').textContent = 'Guarda il modulo 1 (3 minuti), poi verifica con «Segno e area»: conta solo quello che sai rifare.'; mk('▶ Guarda il modulo 1', watch, 'primary'); mk('Fai l\'esercizio', () => ex(0), 'second'); }
  else { $('nextTxt').textContent = `Hai ${n} ${n === 1 ? 'risposta registrata' : 'risposte registrate'}. Prossimo: l'esercizio che ti manca, poi il modulo 2.`; mk('Esercizio successivo', () => ex(Math.min(n, 2)), 'primary'); mk('▶ Rivedi il modulo 1', watch, 'second'); }
}
new MutationObserver(decorate).observe($('items'), { childList: true }); new MutationObserver(next).observe($('answers'), { childList: true });
