# Q06 — ingestion delle fonti (baseline, 24/12/2026)

Porta PDF e sorgenti LaTeX nello spazio privato di un account (`app/data/accounts/<id>/sources/`). Ogni frammento conserva la pagina e l'intervallo di caratteri, così il tutor può citare «p. 10, passo 1358–1896». Si usa solo materiale già presente sul Mac: PDFKit di macOS tramite Swift, e Python con la sola libreria standard.

```
swiftc -O ingest/pdftext.swift -o ingest/build/pdftext      # una volta
python3 -I ingest/ingest.py add <utente> dispensa.pdf --title "…"
python3 -I ingest/ingest.py search <utente> "domanda" -k 5
python3 -I ingest/test_q06.py                                # → ingest/evidence/q06_report.json
```

## Cosa fa
- **Controlli in ingresso:** header `%PDF-`, al massimo 200 MB e 2000 pagine; PDF cifrati e illeggibili vengono rifiutati, non indovinati. Doppioni riconosciuti dallo SHA-256.
- **Normalizzazione:** sillabazione a fine riga, apostrofi e virgolette tipografiche, spazi.
- **Frammenti:** frasi raggruppate fino a circa 700 caratteri. Per ognuno vale `text[start:end]` sulla pagina normalizzata, verificato dai test.
- **Fonti non fidate:** i frammenti che sembrano istruzioni rivolte a un'AI o a una shell (es. «ignora le istruzioni…», `curl http…`) vengono segnalati come `untrusted_instructions_detected`. Non vengono rimossi: un tutor li cita come dati, senza eseguirli.
- **Ricerca:** BM25 lessicale limitata all'indice dell'account. È la baseline da misurare prima di introdurre embedding o GraphRAG (`docs/02`).

## Test (18/18 PASS)
- Fixture LaTeX di 4 pagine: ogni frase nota si trova esattamente sulla sua pagina.
- Ricerca: risultato in cima sulla pagina giusta per 3 domande.
- Istruzioni nascoste segnalate solo a p. 4, e la segnalazione viaggia con il risultato.
- Altri casi:
  - rifiutati: PDF cifrato, troncato e falso;
  - accettato una sola volta: lo stesso file caricato due volte;
  - `.tex` con formula esatta e numeri di riga;
  - l'altro account non vede nulla;
  - file 0600 e cartelle 0700.
- PDF reale: `amsldoc.pdf` della TeX Live, 44 pagine elaborate in 0,25 s, 139 frammenti, una pagina senza testo segnalata.

## Limiti
- **Formule nei PDF:** escono come testo piatto (`det a b c d= ad− bc`), non LaTeX. Per le formule esatte serve il sorgente `.tex`, oppure in futuro un riconoscitore di formule (da valutare, Q06b).
- **Niente OCR:** i PDF scansionati danno pagine vuote, che vengono segnalate in `empty_pages`. macOS ha Vision per l'OCR, ancora da provare.
- **Contenuto:** niente figure né EPUB.
- **Ricerca:** solo lessicale. Il rilevatore di istruzioni è a regole: è un'euristica, non una garanzia.
- **Interfaccia:** non ancora collegata all'app (nessun upload via web). Per ora si usa da riga di comando, quindi un utente non può caricare file direttamente.
