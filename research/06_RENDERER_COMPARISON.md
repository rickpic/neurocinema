# Q08 — Confronto dei renderer sulla stessa scena (24/12/2026 sera)

Riccardo ha detto «fai tutto il necessario» e ha dato il consenso a scaricare Manim e Blender. Le versioni sono bloccate e le licenze controllate.

## Metodo
- **Inquadratura:** il ribaltamento di B01, t da 0,5 a 1, 318 fotogrammi (10,6 s), 1920×1080 a 30 fps.
- **Timeline condivisa:** `build/q08/timeline.json`, esportata dalla cattura three.js. I tre renderer leggono gli stessi t per fotogramma e scrivono un log nello stesso formato (vertici, etichetta det, vertici proiettati in pixel, verso a schermo). È il «contratto adapter» di `docs/02`: la scena è un dato, il renderer è sostituibile.
- **Oracolo comune** (`studio/q08/oracle_q08.py`). Controlla i log contro numpy e, in modo indipendente dai log, i **pixel** reali:
  - al centro del quadrato, con det < 0, deve esserci il colore del rovescio;
  - ai fotogrammi singolari la lastra deve sparire.
- **Controlli positivi** del classificatore di colore, su fotogrammi veri di B01 con det = +1 e det = −2. Hanno trovato un difetto del test: la soglia di saturazione era troppo alta per il verde illuminato dello stile cinema. Corretto prima del verdetto.

## Risultati misurati (M1, 8 GB)
| | three.js 0.188 | Manim CE 0.22.1 | Blender 5.2.6 LTS EEVEE |
|---|---|---|---|
| Oracolo comune (7 controlli) | 7/7 PASS | 7/7 PASS | 7/7 PASS |
| Errore massimo sui vertici | 0 | 3,3e−16 | 5,9e−8 (float32) |
| Tempo per 318 fotogrammi | ≈ 22 s (incluso JPEG e salvataggio) | 56 s | 955 s |
| Tempo per fotogramma | ≈ 0,07 s | 0,18 s | 3,0 s |
| Stima per B01 intero (4877 fotogrammi) | ≈ 6 min | ≈ 15 min | ≈ 4 h |
| Come si vede l'orientamento | faccia posteriore scelta dalla GPU (geometria) | colore scelto nel codice dal segno di det (2D, nessun rovescio) | input Backfacing dello shader (geometria) |
| Formule | testo su canvas (LaTeX possibile via SVG, vedi sotto) | LaTeX vero (MathTex) | testo Blender; LaTeX solo importando SVG |
| Luce e materiali | PBR in tempo reale, ombre semplici | nessuno (2D vettoriale) | i migliori dei tre: clearcoat, ombre morbide, riflessi |
| Interattività (slider t richiesto da B01) | sì, nativa nel browser | no | no |
| Spazio installato | 0 (già presente) | 230 MB | 907 MB |
| Licenza | MIT | MIT (pycairo LGPL/MPL) | GPL-3 (i file prodotti sono nostri) |

Confronto visivo: `studio/evidence/q08/q08_confronto.jpg` e `q08_affiancati.mp4`. Report: `oracle_q08_report.json`.

## Lettura (mia valutazione)
- **Correttezza:** nessuno dei tre la compromette se guidato dalla timeline. La differenza sta nel modo in cui si vede l'orientamento. In three.js e in Blender il rovescio è una conseguenza fisica della geometria; in Manim è una regola scritta nel codice. La prima soluzione è più robusta: un errore nella matrice si vede.
- **Qualità d'immagine:** Blender è chiaramente superiore per materiali e luce. È il candidato naturale per la tua critica «qualità video bassa». three.js ha il layout più rifinito solo perché ci ho già lavorato; i colori risultano più slavati (emissione e tone mapping).
- **Formule:** il LaTeX vero non richiede Manim. Con la TeX Live installata, `latex` più `dvisvgm --no-fonts` compila una formula in SVG vettoriale in 0,73 s, e l'SVG è usabile in three.js (canvas) e in Blender (import di curve).
- **Costo:** Blender costa circa 43 volte three.js in tempo. Su questo Mac un master intero richiede ore, con il caricatore collegato.

## Decisione proposta (reversibile, D57)
1. **three.js** resta il motore di animatic, anteprima, iterazione e versione interattiva (lo slider t e la matrice editabile richiesti da B01). L'oracolo gira su ogni cattura.
2. **Blender EEVEE** diventa il motore del master finale delle scene 3D, con lo stesso contratto timeline/log/oracolo. Prossima prova: B01 intero in Blender con LaTeX importato, a 1080p.
3. **Formule:** compilate da LaTeX in SVG (`latex` + `dvisvgm`) come asset comuni ai renderer.
4. **Manim:** non per B01. Da riprovare su B02 (integrazione per parti), dove le trasformazioni tra espressioni (TransformMatchingTex) sono il suo punto di forza.

## Limiti
- Ho provato un solo shot e un solo stile; EEVEE con impostazioni medie (48 campioni). Cycles non è stato provato.
- In Blender il testo non è ancora LaTeX e l'inquadratura è fissa (non segue la figura come in three.js).
- Il tempo di three.js è misurato dall'esterno e include il salvataggio via HTTP; gli altri due sono misurati dal processo.
- La revisione estetica è mia, non di una persona del progetto.
