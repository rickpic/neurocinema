# /gabriele: learning path first [G08], evidence-based state beside it [G05, G07], voluntary curiosity, no compulsive patterns [G12, P13],
# contextual tutor kept with the video [P07]. Cross-domain: the "due today" queue of spaced-repetition apps.
TITLE = 'percorso (variante Gabriele)'
def body(B): return f'''
    <section class="next" aria-labelledby="nextT"><p class="eyebrow">Il prossimo passo</p><h1 id="nextT">Capire, poi esercitarsi</h1>
      <p id="nextTxt" class="lead">Guarda un video, poi verifica con un esercizio: conta solo quello che sai rifare.</p><div id="nextBtns" class="nextbtns"></div></section>
    {B['player']}
    <div class="grid">
      <section class="path" aria-labelledby="pathT"><h2 id="pathT">Percorso</h2><p class="note">In ordine: ogni modulo prepara il successivo.</p>
        {B['library']}</section>
      <aside class="evidence" aria-labelledby="evT"><h2 id="evT">Cosa sai rifare</h2>
        {B['state']}
        <h3>Esercizi su B01</h3>
        {B['exercises']}
        <details class="ans"><summary>Le tue risposte</summary>{B['answers']}</details>
        <p class="note">Solo gli esercizi contano: guardare un video non è padronanza. Niente punteggi o serie di giorni.</p></aside>
    </div>
    <section class="src" aria-labelledby="srcT"><h2 id="srcT">Le tue fonti</h2><p class="note">Il tutor cita i tuoi documenti con la pagina.</p>
      {B['sources']}</section>
    <footer class="foot">{B['password']}</footer>
'''
