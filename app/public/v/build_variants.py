"""D87: build the three home variants from the original blocks of app/public/index.html (same IDs, same app.js).
Each variant only changes order, wrapping structure, copy around the blocks, its own app.css and an optional home.js."""
import re, os
H = os.path.dirname(os.path.abspath(__file__)); base = open(os.path.join(H, '..', 'index.html')).read()
def cut(a, b): i = base.index(a); j = base.index(b, i) + len(b); return base[i:j]
B = {
  'login': cut('<section id="login"', '</section>'),
  'player': cut('<div id="player"', '<p id="tOff" class="note" hidden></p>\n    </div>'),
  'library': '<ul id="items"></ul>\n    <p id="empty" class="note" hidden>Nessun video in questo account.</p>',
  'password': cut('<details class="pw">', '</details>'),
  'exercises': cut('<div class="tabs">', '</div>') + '\n    ' + cut('<div id="quiz"', '</div>'),
  'state': '<ul id="state"></ul>', 'answers': '<ul id="answers"></ul>',
  'sources': cut('<div class="up">', '</div>') + '\n    <ul id="sources"></ul>\n    ' + cut('<form id="searchForm"', '</form>') + '\n    <ol id="hits"></ol>',
}
def page(name, title, body, header=None, script=True):
    head = header or '<header><span class="brand">NEUROCINEMA</span><span id="who"></span><button id="logout" hidden>Esci</button></header>'
    s = f'''<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>NeuroCinema — {title}</title>
<link rel="stylesheet" href="/v/{name}/app.css">
<script type="module" src="/app.js"></script>
{'<script type="module" src="/v/' + name + '/home.js"></script>' if script else ''}
</head>
<body class="v-{name}">
{head}
<main>
  {B['login']}
  <section id="lib" hidden>
{body}
  </section>
</main>
</body>
</html>
'''
    ids = re.findall(r'id="([^"]+)"', s); orig = set(re.findall(r'id="([^"]+)"', base))
    assert orig <= set(ids), f'{name}: missing ids {orig - set(ids)}'
    assert len(ids) == len(set(ids)), f'{name}: duplicate ids'
    open(os.path.join(H, name, 'index.html'), 'w').write(s)
import importlib.util, sys
for n in ('gabriele', 'riccardo', 'brain'):
    f = os.path.join(H, n, 'layout.py')
    if os.path.exists(f):
        spec = importlib.util.spec_from_file_location(n, f); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
        page(n, m.TITLE, m.body(B), getattr(m, 'HEADER', None)); print('built', n)
