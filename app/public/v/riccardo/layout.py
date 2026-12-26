# /riccardo: Apple-premium, full width, cinematic [R05]; the videos are the face (taste skill: "the course's lessons with their own art");
# one-click main action, everything on one screen where possible [R02, R03]; utilities quiet. Same blocks and app.js as the original.
TITLE = 'cinema (variante Riccardo)'
HEADER = '<header class="bar"><span class="brand"><span class="mark" aria-hidden="true">N</span>NeuroCinema</span><nav class="jump"><a href="#libT">Video</a><a href="#exT">Esercizi</a><a href="#srcT">Fonti</a></nav><span id="who"></span><button id="logout" hidden>Esci</button></header>'
def body(B): return f'''
    <section class="hero" id="hero" aria-labelledby="heroT"><div class="heroArt" id="heroArt"></div><div class="heroTxt"><p class="kicker">In evidenza</p>
      <h1 id="heroT">Matematica, al cinema.</h1><p class="sub" id="heroSub">Video originali, verificati con un oracolo matematico, con un tutor che sa a che minuto sei.</p>
      <div class="cta"><button class="pill" id="heroPlay">▶ Guarda</button><a class="ghost" href="#exT">Mettiti alla prova</a></div></div></section>
    {B['player']}
    <section class="shelf" aria-labelledby="libT"><h2 id="libT">I tuoi video</h2>{B['library']}</section>
    <section class="duo">
      <div class="panel" aria-labelledby="exT"><h2 id="exT">Esercizi su B01</h2>{B['exercises']}<h3>Cosa risulta finora</h3>{B['state']}<details class="ans"><summary>Le tue risposte</summary>{B['answers']}</details></div>
      <div class="panel" aria-labelledby="srcT"><h2 id="srcT">Le tue fonti</h2>{B['sources']}</div>
    </section>
    <footer class="foot">{B['password']}</footer>
'''
