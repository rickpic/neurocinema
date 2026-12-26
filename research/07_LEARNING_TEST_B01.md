# Test di apprendimento pilota su B01 (D86)

Versione 1.0, 26/12/2026. Protocollo fissato **prima** della raccolta dei dati: ipotesi, misure e analisi non si cambiano dopo
aver visto i risultati. Ogni modifica va registrata qui con data e motivo.

## 1. Perché
- Gabriele ha indicato video originali, bellissimi e matematicamente accurati [G11], la qualità cinematografica [P03] e la
  separazione fra evidenza e proxy [G05, G07].
- L'accuratezza di B01 è verificata da un oracolo indipendente (17/17 controlli PASS). Nessuno ha però misurato se con B01 si
  impara. Il gradimento e il tempo di visione non lo dicono [G07, P13].
- Questo pilota non dimostra niente in generale. Serve a capire se il formato cinematografico aggiunge qualcosa rispetto a una
  spiegazione statica con lo stesso contenuto, e a provare il protocollo prima di uno studio più grande.

## 2. Domanda e ipotesi
- **Domanda:** a parità di contenuto, il video cinematografico B01 porta a una comprensione del determinante più duratura del
  testo con fotogrammi?
- **H1 (direzionale, da verificare):** il gruppo video ha un punteggio a 7 giorni (forma C) maggiore o uguale a quello del gruppo testo.
- **Criterio di smentita fissato ora:** se il gruppo video ha almeno un punto in meno del gruppo testo a 7 giorni (scala 0–8), oppure
  l'intervallo di confidenza di g sta tutto sotto zero, il formato attuale non giustifica il suo costo. Allora si rivede B01 (racconto,
  ritmo, voce) prima di produrre altri video.
- **Esito atteso onesto:** con n ≤ 12 l'intervallo sarà ampio. Un risultato «incerto» è l'esito più probabile e va riportato così.

## 3. Disegno
- **Tra soggetti, due bracci:**
  - **video:** B01 v4, 162,6 s, con audio e sottotitoli;
  - **testo:** la stessa narrazione, presa dai sottotitoli `b01_determinante_negativo.it.vtt`, con gli stessi 8–9 fotogrammi
    chiave, statici.
  Il confronto isola il formato (movimento, voce, musica, ritmo), non il contenuto.
- **Randomizzazione:** a blocchi di 4 (2 video e 2 testo), seme 20261226, fissata in `studio/learning_test/b01/assignment.json`
  per i codici P01–P12, prima del reclutamento.
- **Fasi:**
  1. consenso e codice anonimo;
  2. pre-test (forma A);
  3. materiale;
  4. post-test immediato (forma B);
  5. tre valutazioni da 1 a 5 (curiosità, chiarezza, voglia di vederne un altro);
  6. dopo 7 giorni (±1), test ritardato (forma C).
  Durata: circa 15 minuti, più 5 minuti a distanza di una settimana.
- **Partecipanti:** 6–12 adulti, con matematica da scuola superiore e senza studi universitari di algebra lineare (da chiedere a
  voce al reclutamento, senza registrarlo). Volontari, non pagati.
- **Esclusioni fissate:** chi dichiara di aver già visto B01; chi non completa il materiale (video non arrivato alla fine, o testo
  letto in meno di 60 s); chi fa il ritardato oltre gli 8 giorni. Gli esclusi si contano e si riportano.

## 4. Materiali e misure
- **Quiz:** `studio/learning_test/b01/quiz.json`, generato da `make_quiz.py`. Chiavi calcolate e verificate da numpy
  (determinante uguale all'area con segno di Gauss, rotazioni con det = +1, attraversamento dello zero lungo un cammino continuo):
  `oracle_report.json`.
  - 3 forme parallele (A, B, C) con 8 domande ciascuna, sugli stessi obiettivi e nello stesso ordine: O1 fattore di area, O2 segno
    e verso, O3 il passaggio per lo zero è obbligato, O4 ruotare non è capovolgere, O5 calcolo e interpretazione.
  - La domanda 8 è di **trasferimento**: determinante 3×3 e volume, con l'orientamento della terna. B01 non la tratta.
  - L'ordine delle scelte è mescolato per partecipante e forma.
- **Punteggio** (`score.py`): una domanda numerica vale 1 solo se sono giusti determinante (±0,01), fattore (±0,01) e verso; il
  credito parziale si riporta a parte. Le domande a scelta valgono 0/1.
- **Esito primario:** punteggio della forma C (0–8).
- **Esiti secondari:** forma B; guadagno B − A e C − A; domanda di trasferimento; calibrazione della sicurezza (sicurezza media sulle
  risposte giuste meno quella sulle sbagliate); le tre valutazioni (descrittive, non sono apprendimento); tempo sul materiale.
- **Strumento:** `studio/learning_test/b01/test.html`, servito dal server locale dello studio:
  `http://127.0.0.1:8378/learning_test/b01/test.html`, e `...?phase=delayed` per il ritardato.

## 5. Analisi (fissata ora)
- Media e deviazione standard per braccio su A, B e C.
- g di Hedges (video − testo) sulla forma C, con intervallo bootstrap al 95 % (4.000 ricampionamenti, seme 1).
- Nessun p-value usato come prova. Con n ≤ 12 la potenza è minima: si riportano effetto e incertezza.
- Analisi di sensibilità: la stessa analisi sul guadagno C − A, per tener conto del punto di partenza.
- Si riportano tutti i partecipanti randomizzati, gli esclusi con il motivo e ogni deviazione dal protocollo.

## 6. Minacce alla validità, dichiarate prima
- **Campione piccolo e di conoscenti di Riccardo:** possibile gentilezza nelle valutazioni (le misure principali sono oggettive).
- **Forme parallele non tarate:** difficoltà forse diverse fra A, B e C. Mitigazione: il confronto è fra bracci sulla stessa forma.
- **Effetto della prova:** il pre-test può far imparare. Vale per entrambi i bracci.
- **Stessa voce narrante:** il braccio testo non sente la voce. È una scelta: si misura il pacchetto «video», non le sue parti.
- **Fotogrammi nel testo:** tolgono al braccio testo il movimento, non l'informazione visiva.
- **Novità:** un video «cinematografico» può piacere perché nuovo. Per questo l'esito primario è a 7 giorni.

## 7. Etica, privacy e consenso
- Solo un codice anonimo P01–P12, nessun dato personale. Consenso esplicito nella prima schermata; ritiro possibile in qualunque momento.
- Risposte salvate sul Mac di Riccardo in `studio/build/learning_test/b01/` (esclusa da git e dalla copia su Drive). Il
  partecipante può scaricarne una copia.
- Nessuna misura biometrica e nessuna registrazione.
- B01 usa la voce clonata di Riccardo con il suo consenso (D60), con pesi a licenza non commerciale: va bene per un pilota non
  commerciale. Va detto ai partecipanti che la voce è sintetica.

## 8. Come si svolge (per Riccardo)
1. Avvia il server dello studio, se non è già attivo: `node studio/server.mjs`.
2. Assegna i codici nell'ordine P01, P02, … ai partecipanti, man mano che arrivano. Non scegliere il codice in base alla persona.
3. Fai aprire la pagina sul tuo Mac, con le cuffie; restare in silenzio, senza aiutare.
4. Dopo 7 giorni, stessa pagina con `?phase=delayed`.
5. A fine raccolta: `python3 -I studio/learning_test/b01/score.py`, e si registrano i risultati in DECISIONS.

## 9. Dopo il pilota
- **Se il criterio di smentita scatta:** prima di altri video si rivedono racconto e ritmo di B01, con la griglia di valutazione
  dell'animatic [P03].
- **Se l'esito è incerto o favorevole:** si prepara lo stesso protocollo per B02 e un disegno incrociato (ciascuno vede un argomento
  come video e l'altro come testo), che usa meglio pochi partecipanti.
