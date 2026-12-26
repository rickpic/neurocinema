# Q27 — tutor: strumenti (baseline, 24/12/2026)

Il tutor è Claude stesso, che usa tre strumenti MCP locali (`tutor/mcp.mjs`, stdio, nessuna dipendenza). Le risposte si basano sullo stato reale della scena e sulle fonti, non su ciò che il modello immagina.

| Strumento | Cosa restituisce |
|---|---|
| `scene_context(scene, time_s)` | Capitolo, battuta, matrice, det, rango, orientamento, frase della narrazione e claim verificati della scena all'istante dato. Con `on_screen_answer_hidden`, durante l'esercizio, il tutor non rivela la soluzione. |
| `simulate_matrix(matrix)` | Per una matrice 2×2 proposta dall'utente: det, area orientata (shoelace), rango, orientamento, immagine del quadrato e punti singolari del cammino (1−s)I + sM. Se det < 0 spiega perché lo zero è obbligatorio. |
| `search_sources(query, k)` | Pagina e passo nelle fonti dell'account (indice Q06). Il testo è un dato da citare; i frammenti segnalati come istruzioni non si seguono. |

L'account per le fonti lo fissa chi avvia il server (`TUTOR_ACCOUNT`), non il modello: un argomento `account` iniettato viene ignorato (testato).

## Test (`node tutor/test_tutor.mjs`, 19/19 PASS)
- **Protocollo MCP reale:** initialize, tools/list, tools/call, metodo sconosciuto.
- **Contesto scena** in cinque istanti di B01: 60 s (collasso, rango 1), 86 s (−2, invertito), 118 s (rotazione, +1), 131 s (esercizio, risposta nascosta), 158 s (−3).
- **Simulazione contro numpy** su 300 matrici casuali:
  - det e area: errore massimo 5e−7, dovuto all'arrotondamento a 6 decimali;
  - punti singolari: tutti uguali; numpy li ricava da un fit indipendente;
  - tutte le 153 matrici con det < 0 diventano singolari in (0,1).
- **Input non validi rifiutati:** 3×3, testo, valori enormi.
- **Isolamento delle fonti:** l'account B non vede le fonti di A; senza account la ricerca è disattivata.

## Usarlo da Claude Code (scope di progetto, non globale)
Non l'ho registrato. Per provarlo serve una voce in `.mcp.json` nella cartella del progetto; Claude Code chiede conferma al primo avvio.
```json
{ "mcpServers": { "neurocinema-tutor": { "command": "node", "args": ["tutor/mcp.mjs"], "env": { "TUTOR_ACCOUNT": "demo_a" } } } }
```

## Limiti
- **Scene:** B01 e B02, IT ed EN. La simulazione copre solo matrici 2×2 e il cammino rettilineo.
- **Video:** collegato all'app dal 26/12 (Q27b, sotto).
- **Valutazione:** non c'è ancora un test con domande reali di studenti, né una rubrica di qualità delle spiegazioni.
- **Memoria:** non aggiorna la memoria di apprendimento (Q22–Q26).

## Q27b — tutor nella pagina dei video (26/12/2026, D75)
Pannello sotto il player dell'app (`app/public/app.js`, rotte `/api/tutor/…` in `app/server.mjs`):
- **Ora nel video:** segue il timecode (2 volte al secondo e a ogni salto). Mostra capitolo, matrice e det (B01) o le formule esatte sullo schermo (B02), e la frase della narrazione.
- **Domande:** suggerite per il capitolo oppure libere; chiedere mette in pausa il video. Le risposte vengono dalle schede di `cards.mjs` (23, IT/EN), da un calcolo se nella domanda c'è una matrice, o dalle fonti dell'account se nessuna scheda corrisponde. Ogni risposta dice da dove viene e porta al capitolo del video.
- **Laboratorio:** una matrice propria (B01: det, area, verso, cammino, disegno), oppure ∫e^(ax)·sin/cos(bx) (B02: primitiva e controllo numerico).
- **Regole:**
  - il tutor si aggancia solo agli 8 render registrati per SHA-256 in `core.mjs`;
  - la soluzione dell'esercizio non compare prima del capitolo «Soluzione», salvo richiesta;
  - il media si cerca solo nell'account della sessione (404 come per gli altri).

Test: `node tutor/test_cards.mjs` (20/21) e i controlli `tutor_*` in `app/test/b05.mjs`.
- **Matematica:** schede ricontrollate con numpy e con SymPy (venv di manim); primitive confrontate con `sympy.integrate` su 40 casi.
- **Riconoscimento delle domande:** 34/34 sulle domande usate per tararlo, 13/20 su domande nuove (FAIL rispetto al 75 %); 18/20 se si conta la scheda giusta fra quelle mostrate.
- **Spoiler:** nessuna fuga in tutti i capitoli che precedono la soluzione.

Limiti: nessun modello linguistico, quindi le domande fuori dalle schede ricevono «non ho una risposta verificata». Le domande non vengono salvate e non aggiornano la memoria di apprendimento.
