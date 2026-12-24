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
- **Scene:** solo B01. La simulazione copre solo matrici 2×2 e il cammino rettilineo.
- **Video:** il tutor non mette in pausa il video e non legge il timecode del player; manca il collegamento con l'app (Q27b).
- **Valutazione:** non c'è ancora un test con domande reali di studenti, né una rubrica di qualità delle spiegazioni.
- **Memoria:** non aggiorna la memoria di apprendimento (Q22–Q26).
