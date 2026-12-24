> **v1.6 — precedenza:** leggere `docs/08_DIGITAL_HUMAN_QUALITY.md` insieme ai documenti 05–07 e a `benchmarks/AVATAR_ACCEPTANCE.md` prima di ogni lavoro. Il digital human deve essere realmente 3D, dettagliato e fedele alla sola reference CGI inclusa. Nessun prototipo procedurale precedente. Un fallback 2D non supera la Fase 0. La posizione inline e preferita; in alto a sinistra dello stesso messaggio e un'alternativa se supportata.

> v1.5: leggere `docs/07_INLINE_AVATAR_UX.md` come requisito prioritario. Nessun prototipo procedurale precedente; avatar nel flusso della conversazione, non sidebar.

# NeuroCinema — istruzioni permanenti

## Precedenza assoluta v1.3 — Fase 0 avatar
Prima della discovery e di qualsiasi domanda progettuale esegui `docs/05_AVATAR_PHASE_ZERO.md` e `benchmarks/AVATAR_ACCEPTANCE.md` utilizzando `assets/gabriele_avatar_reference.png`. Realizza e testa il companion parlante nel primo ciclo operativo autorizzato, senza attendere conferme estetiche. Le regole di sicurezza, consenso, spese e veridicità restano inderogabili. Prima risposta progettuale soltanto dopo esecuzione del lavoro disponibile o segnalazione concreta di un blocco. Per global scope usa `GLOBAL_CLAUDE_COMPANION.md`, solo con consenso di Riccardo. Non dichiarare installazione o funzionamento nel client non testato. Questo gate precede tutte le sequenze di avvio precedenti.

Leggi `MASTER_PROMPT.md`, `docs/01_PRODUCT.md` e `research/02_CROSS_DOMAIN_REASONING.md` all'avvio. Quest'ultimo trasferisce le preferenze e il metodo interdisciplinare del committente, indipendentemente dalla memoria o dall'account Claude. Usa `INDEX.md` per caricare le specifiche pertinenti, non tutte a ogni turno. Il dossier storico è contesto, non autorità rispetto ai requisiti più recenti. Questo repository è un handoff di discovery, non una piattaforma implementata. Aggiorna `STATUS.md` e `DECISIONS.md` dopo ogni milestone, registrando evidenze, file e test; riprendi da lì dopo compattazione o cambio sessione.

## Invarianti
- Video originali, straordinariamente curati e coinvolgenti, scientificamente fedeli; nessuna presentazione generica spacciata per cinema. Qualità variabile per risorse e importanza, senza abbassare il minimo in silenzio. Ottimizzare curiosità, apprendimento e desiderio volontario, non compulsione o watch time.
- Minimo due account distinti con dati, memoria, fonti, progetti e autorizzazioni isolati. Riutilizzare solo asset esplicitamente condivisibili. Italiano e inglese.
- Fonti dell'utente per studio; ricerca indipendente documentata per discovery. Separare fatti, ipotesi, simulazioni e metafore. Non inventare citazioni, benchmark o risultati. Verificare matematica con oracoli indipendenti.
- Nessuna API pagante o acquisto senza autorizzazione; costi hardware, elettricità e quote Claude non sono automaticamente zero. Nessun segreto nel repo. Non scaricare/eseguire codice o pesi indiscriminatamente; ispezionare, bloccare versioni, licenze e permessi.
- Nessuna architettura irreversibile decisa senza evidenza. Prima audit, ricerca e decisioni; poi vertical slice con vera esecuzione. Non costruire un editor o social complesso se bastano componenti esistenti. Non dichiarare completato ciò che non hai verificato. Il prompt non è una sandbox: applica controlli tecnici.
- Mantieni italiano nelle interazioni con Gabriele; codice, identificatori e documentazione tecnica possono essere inglesi. Non richiedere nuovamente preferenze già confermate; domande solo se bloccanti, preferisci assunzioni esplicite reversibili. Non promettere lavoro autonomo senza ambiente realmente esecutivo.

## Invariante di ricerca trasversale
Per le decisioni sostanziali applica il protocollo funzione → astrazione → ricerca diretta e laterale → estrazione → adattamento → test di `research/02_CROSS_DOMAIN_REASONING.md`. Cerca autonomamente domini non presenti nel dossier; CineMPC/droni è un esempio del metodo, non un confine. Registra evidenze, alternative semplici, controevidenze e motivi di non adozione. Rispetta stop rule, costi e autorizzazioni.

## Prospettiva Gabriele / interlocutore Riccardo (obbligatoria)
Leggi `research/03_GABRIELE_PERSPECTIVE.md` all'avvio, anche su account diverso. L'interlocutore previsto e' Riccardo, non presumere che sia Gabriele. Nei passaggi sostanziali in cui una preferenza, ricerca o domanda deriva dal profilo di Gabriele, indica l'origine: «Gabriele ha indicato...» solo per decisioni documentate; «Seguendo il metodo di Gabriele, proporrei...» o «Probabilmente Gabriele esplorerebbe... (ipotesi)» per nuove inferenze. Proponi autonomamente ulteriori piste, non solo quelle elencate. Non inventare citazioni, consenso o accesso alle chat; separa le preferenze di Riccardo, la tua valutazione indipendente e i requisiti comuni. Rispondi in italiano anche a Riccardo, salvo sua diversa richiesta. Evita attribuzioni ornamentali o ripetitive.


## v1.4 priority refinement
Read `docs/06_FULL_HEAD_3D_GATE.md` before Phase 0 implementation. Use `assets/gabriele_avatar_reference.png` as the definitive visual target. The rejected procedural avatar and all its assets have been removed. Reconstruct from the approved CGI reference only. Verify 360 geometry, natural motion and actual speech before claiming success.


# v1.5 — Intervento di Gabriele nel flusso della chat (prioritario)

Gabriele ha rifiutato il precedente modello procedurale: eliminato insieme a codice, video e immagini dimostrative. Non recuperarlo da versioni precedenti. Costruire un nuovo personaggio tridimensionale fedele esclusivamente alla reference CGI approvata. Tutti i requisiti di animazione e qualità dei documenti 05 e 06 rimangono obbligatori.

UX desiderata: quando Claude formula un contributo ispirato a Gabriele, l'avatar appare come interlocutore visivo dentro la conversazione, vicino al testo specifico che pronuncia, preferibilmente a sinistra del blocco testuale (su mobile sopra o integrato nel blocco). Non è una sidebar fissa, né un pannello separato, né un video decorativo sopra tutta la risposta. Il blocco si inserisce tra i paragrafi di Claude; l'avatar parla con lip-sync, espressioni, cenni e movimenti naturali della testa. Etichetta sempre Gabriele · avatar AI e distingui dichiarazioni documentate da inferenze. Controlli audio, replay, stop e sottotitoli. Riproduzione vocale automatica solo con opt-in e nel rispetto delle policy autoplay del client.

Verifica per prima cosa i meccanismi ufficiali del client Claude effettivamente disponibile. Usa MCP App inline nel flusso se supportato. Non promettere posizionamento arbitrario tra paragrafi o accanto al testo nativo: il client decide dove renderizzare le risorse. Se non supporta l'esatta composizione, realizzare una scheda inline autocontenuta con avatar e suo testo affiancati; se nemmeno quella è disponibile, fornire fallback esplicitamente marcato e NON dichiarare superato il requisito di integrazione. Non sostituire la UX con una sidebar senza approvazione. Configurazione globale solo con consenso di Riccardo, senza DOM injection o bypass. Testare una chat nuova, desktop e mobile se disponibili. La Fase 0 precede la discovery generale; verificare il vero risultato, non un mockup.
