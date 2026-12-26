# /brain: the hero IS the next step (cinema [R05, G11] + evidence-based next action [G08, G05]); covers and tutor from /riccardo,
# evidence beside the exercises from /gabriele; cross-domain: a primary flight display keeps the critical item in a fixed place.
TITLE = 'cinema e percorso (variante Brain)'
HEADER = '<header class="bar"><span class="brand"><span class="mark" aria-hidden="true">N</span>NeuroCinema</span><nav class="jump"><a href="#libT">Percorso</a><a href="#exT">Esercizi</a><a href="#srcT">Fonti</a></nav><span id="who"></span><button id="logout" hidden>Esci</button></header>'
def body(B): return f'''
    <section class="hero brainHero" id="hero" aria-labelledby="heroT"><div class="heroArt" id="heroArt"></div><div class="heroTxt"><p class="kicker" id="kick">Il prossimo passo</p>
      <h1 id="heroT">Determinante negativo</h1><p class="sub" id="nextTxt">Guarda il modulo 1, poi verifica con un esercizio: conta solo quello che sai rifare.</p>
      <div class="cta" id="nextBtns"></div></div></section>
    {B['player']}
    <section class="shelf" aria-labelledby="libT"><h2 id="libT">Percorso</h2>{B['library']}</section>
    <section class="duo">
      <div class="panel" aria-labelledby="exT"><h2 id="exT">Mettiti alla prova</h2>{B['exercises']}<details class="ans"><summary>Le tue risposte</summary>{B['answers']}</details></div>
      <div class="panel" aria-labelledby="evT"><h2 id="evT">Cosa sai rifare</h2>{B['state']}<p class="note">Solo gli esercizi contano: guardare non è padronanza. Niente punteggi né serie di giorni.</p></div>
    </section>
    <section class="panel srcp" aria-labelledby="srcT"><h2 id="srcT">Le tue fonti</h2><p class="note">Il tutor cita i tuoi documenti con la pagina.</p>{B['sources']}</section>
    <footer class="foot">{B['password']}</footer>
'''
