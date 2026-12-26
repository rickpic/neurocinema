# Paper NeuroCinema — rapporto tecnico per verifica indipendente

Rapporto in italiano (termini tecnici in inglese) su tutto il lavoro fino al 26/12/2026 (D1–D80) e sul lavoro futuro. Pensato per essere dato ad altre AI o persone che devono **verificare** il lavoro: ogni numero rimanda a un file del repository.

## Compilare
Serve TeX Live (testato con TeX Live 2025, pdfTeX 1.40.27, biber). Dalla cartella `paper/`:

```
pdflatex main.tex
biber main
pdflatex main.tex
pdflatex main.tex
```
oppure `latexmk -pdf main.tex`. Uscita: `main.pdf` (34 pagine alla stesura).

## Struttura
- `main.tex`: preambolo, frontespizio, sommario, indice, inclusioni.
- `sections/`: 01 introduzione e requisiti, 02 lavori correlati, 03 architettura, 04 metodologia e verifica, 05 risultati, 06 limiti e minacce alla validità, 07 etica e consenso, 08 riproducibilità, 09 lavoro futuro; appendici A (registro delle decisioni), B (mappa dei file), C (uso di ogni fonte esterna).
- `references.bib`: tutte le fonti esterne con URL, data di accesso 2026-12-26 e campo `note` con l'uso nel progetto. Le fonti non accessibili o non riverificate lo dicono nella nota.
- `figures/`: copie ridotte (JPEG) di evidenze del repository: contact sheet di B01 e B02, confronto Q08, log del movimento e un foglio di **render generati dell'avatar AI** (nessuna fotografia, nessuna reference, nessun fotogramma della cattura privata).

## Cosa non contiene, di proposito
- La reference CGI `assets/gabriele_avatar_reference.png` e qualsiasi immagine che la includa (per esempio i confronti affiancati reference/render).
- Qualsiasi file di `avatar/build/private_capture/` (video del volto di Riccardo): solo statistiche aggregate già presenti in `DECISIONS.md` (D79).
- Dati di `app/data/`, credenziali, link della cartella Drive, email.

## Avvertenze per chi verifica
- La decisione D80 (lookdev/render del companion) era in corso in un'altra sessione durante la stesura e non era ancora in `DECISIONS.md`: il paper la descrive solo dai commenti nel codice e da `avatar/build/tex/skin_albedo_v2_report.json`. Le evidenze in `avatar/evidence/` possono essere state rigenerate dopo.
- Il turnaround presente in `avatar/evidence/turnaround/` al momento della stesura era uno stato intermedio di D80 (capelli mancanti) e non è stato incluso.

## Git e condivisione
`paper/.gitignore` esclude da git il render del companion (`figures/mouth_before_after_v4_render.jpg`) e `main.pdf` che lo incorpora, con la stessa regola di `avatar/evidence/` (D67). Senza quel file il sorgente compila lo stesso e mostra un riquadro al posto della figura. Il PDF completo va condiviso in privato.

Attenzione: l'hook Stop del progetto (`tools/sync_share.sh`, D69) fa `git add -A`, commit e push a fine turno; il `.gitignore` serve a evitare che il render finisca nel repository.
