// /riccardo home: each video gets its own frame as cover, the featured one fills the hero, one click plays it.
const $ = id => document.getElementById(id);
let lib = null, done = 0;
async function decorate() {
  const ul = $('items'); if (!ul.children.length || done === ul.children.length) return; done = ul.children.length;
  lib ||= (await (await fetch('/api/library', { credentials: 'same-origin' })).json()).items || [];
  const byTitle = Object.fromEntries(lib.map(it => [it.title, it]));
  const items = [...ul.children];
  items.sort((a, b) => (/B01\)/.test(b.textContent) && !/EN|v2/.test(b.textContent)) - (/B01\)/.test(a.textContent) && !/EN|v2/.test(a.textContent))).forEach(li => ul.appendChild(li));
  for (const li of ul.children) {
    const btn = li.querySelector('.play'); const it = byTitle[btn?.textContent]; if (!it || li.querySelector('.thumb')) continue;
    const v = document.createElement('video'); v.className = 'thumb'; v.muted = true; v.preload = 'metadata'; v.playsInline = true; v.src = `/media/${it.id}/video.mp4#t=14`;
    v.setAttribute('aria-hidden', 'true'); v.onclick = () => btn.click(); li.prepend(v);
  }
  const first = ul.querySelector('.play'), it = byTitle[first?.textContent];
  if (it && !$('heroArt').firstChild) { const h = document.createElement('video'); h.muted = true; h.preload = 'metadata'; h.playsInline = true; h.src = `/media/${it.id}/video.mp4#t=146`; h.setAttribute('aria-hidden', 'true'); $('heroArt').append(h);
    $('heroSub').textContent = `${first.textContent}: come può un'area essere negativa? Video originale, verificato con un oracolo matematico, con un tutor che sa a che minuto sei.`; }
  $('heroPlay').onclick = () => { first?.click(); $('player').scrollIntoView({ behavior: 'smooth' }); };
}
new MutationObserver(decorate).observe($('items'), { childList: true });
