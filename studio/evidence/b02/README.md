# B02 — integrazione per parti ciclica (24/12/2026, in corso)

Secondo benchmark obbligatorio (`benchmarks/ACCEPTANCE.md` B02): ∫ eˣ sin x dx, con l'esercizio di trasferimento ∫ e²ˣ cos 3x dx. Renderer: Manim CE 0.22.1, scelto in Q08 (D57) perché qui contano le trasformazioni fra espressioni, non la luce.

## Una sola fonte per ciò che si vede e ciò che si verifica
- **`slices/b02/steps.py`:** ogni passaggio è un'equazione SymPy, costruita senza valutazione automatica (`evaluate=False`) perché SymPy non riordini né semplifichi ciò che va mostrato (per esempio la parentesi «eˣ sin x − (eˣ cos x + I)», da cui nasce il ciclo). Anche il LaTeX a schermo viene stampato da questi oggetti, comprese le scelte u/dv, la trappola, la verifica e l'esercizio (`display()`).
- **`slices/b02/oracle.py`:** controlla ogni passaggio. Sostituisce I e J con gli integrali veri e richiede d/dx(sinistra − destra) = 0, cioè che i due lati differiscano al più per una costante. Controlla poi:
  - le formule per parti di ciascuna scelta;
  - la trappola, che restituisce I = I;
  - la derivata esatta del risultato e il confronto con `sympy.integrate`;
  - la costante, che compare solo alla fine;
  - l'esercizio di trasferimento;
  - una derivata numerica su 5 punti.

  Con il log della scena verifica anche che sullo schermo compaiano solo stringhe di `display()`.
- **Esito:** 18 controlli PASS, le 21 formule mostrate tutte verificate. Tre errori inseriti apposta (un segno nella sostituzione, uno nel primo passaggio, 1/3 al posto di 1/2) vengono rilevati.

## Racconto (13 battute, `slices/b02/narration.json`)
1. **Apertura onesta:** «sembra un vicolo cieco, è la soluzione».
2. **Due passaggi per parti**, con la scelta di u e dv mostrata.
3. **Il ritorno di I e l'equazione:** I = eˣ sin x − (eˣ cos x + I).
4. **Soluzione:** costante solo alla fine, poi verifica per derivazione.
5. **Trappola:** se la seconda volta si cambia scelta, si ottiene I = I.
6. **Quando funziona:** eᵃˣ sin bx, eᵃˣ cos bx.
7. **Prova tu:** 5 s di pausa, poi la soluzione.

## Voce e tempi
- **Voce (25/12, D72):** la voce clonata di Riccardo, con il suo consenso (D60), rigenerata con trascrizione del riferimento, durata libera e best-of-3 per Whisper. WER 5,1 % sulle frasi pulite (prima 37,8 %) e 7,2 % sul mix finale; quel che resta è notazione («2x» per «due x»). Video di 129,2 s, 3875 fotogrammi, −16,2 LUFS, oracolo 18/18.
- **Sincronia:** le battute registrano l'istante d'inizio reale dalla scena, e la voce viene posata su quegli istanti.
- **Sottotitoli:** WebVTT dalle parole, anche come traccia separata dentro l'MP4.

## Musica
C'è un sottofondo originale procedurale (`slices/b02/music_b02.py`, stesso motore di B01), in Re minore. Entra nei momenti narrativi (apertura, ritorno di I, trappola, esercizio, chiusura) e resta quasi muto durante i passaggi di calcolo. Ha un ducking sotto la voce.

## Limiti
- Niente versione inglese, niente formato 9:16.
- Nessuna revisione di una persona.
- La pronuncia delle formule (per esempio «e alla x») non è stata verificata all'ascolto.
- **English (25/12, D73):** cut in `en/`, same cloned voice, English on-screen text and captions; all checks PASS (see DECISIONS D73).
- **9:16 (25/12, D74):** vertical cuts in `vertical/` and `en/vertical/`; checks PASS (see DECISIONS D74).
