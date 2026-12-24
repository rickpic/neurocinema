> **v1.6 — precedenza:** leggere `docs/08_DIGITAL_HUMAN_QUALITY.md` insieme ai documenti 05–07 e a `benchmarks/AVATAR_ACCEPTANCE.md` prima di ogni lavoro. Il digital human deve essere realmente 3D, dettagliato e fedele alla sola reference CGI inclusa. Nessun prototipo procedurale precedente. Un fallback 2D non supera la Fase 0. La posizione inline e preferita; in alto a sinistra dello stesso messaggio e un'alternativa se supportata.

> v1.5: leggere `docs/07_INLINE_AVATAR_UX.md` come requisito prioritario. Nessun prototipo procedurale precedente; avatar nel flusso della conversazione, non sidebar.

# NeuroCinema — pacchetto di trasferimento

**Avvio v1.6:** usa esclusivamente `AVVIO_RICCARDO.md` come comando iniziale. La Fase 0 avatar precede ogni discovery generale. La reference PNG e inclusa nello ZIP; per il dossier unico Markdown allegala separatamente. La configurazione globale richiede consenso.

## Claude Code (consigliato se hai un computer)
Estrai tutto lo ZIP in una cartella dedicata e apri Claude Code in quella cartella con permessi normali, non in modalita bypass. Invia il testo di `AVVIO_RICCARDO.md`.
Il pacchetto non contiene software installato; Claude deve ispezionare e verificare prima di eseguire. Il file skill è una procedura opzionale, non un'installazione di tool. L'accesso a Claude Code e terminale dipende dal tuo ambiente e dalle quote.

## Claude web / Projects
Carica la versione unica Markdown separata (oppure i file Markdown estratti), incolla il MASTER_PROMPT o il comando breve. Se disponibile un campo istruzioni, inserisci CLAUDE.md. Un file ZIP non è necessariamente leggibile integralmente in ogni interfaccia. La chat web potrebbe non avere Blender, GPU o accesso al computer; in quel caso deve produrre una specifica e script, non dichiarare di aver renderizzato. Per implementazione completa trasferisci poi i file a un ambiente esecutivo autorizzato.

Non serve leggere tutto manualmente. Il dossier è lungo per preservare requisiti e piste, non per imporre un'architettura gonfia. Il pacchetto non promette prestazioni o costo totale zero.

## Estensione 1.2 (account di Riccardo)
Aggiungi alla lettura iniziale `research/03_GABRIELE_PERSPECTIVE.md`. Claude deve distinguere Gabriele (committente), Riccardo (interlocutore previsto) e le proprie proposte. Non servono le vecchie chat. Usa il nuovo `AVVIO_RICCARDO.md` come messaggio di avvio, anche nel dossier a file unico.


# v1.5 — Intervento di Gabriele nel flusso della chat (prioritario)

Gabriele ha rifiutato il precedente modello procedurale: eliminato insieme a codice, video e immagini dimostrative. Non recuperarlo da versioni precedenti. Costruire un nuovo personaggio tridimensionale fedele esclusivamente alla reference CGI approvata. Tutti i requisiti di animazione e qualità dei documenti 05 e 06 rimangono obbligatori.

UX desiderata: quando Claude formula un contributo ispirato a Gabriele, l'avatar appare come interlocutore visivo dentro la conversazione, vicino al testo specifico che pronuncia, preferibilmente a sinistra del blocco testuale (su mobile sopra o integrato nel blocco). Non è una sidebar fissa, né un pannello separato, né un video decorativo sopra tutta la risposta. Il blocco si inserisce tra i paragrafi di Claude; l'avatar parla con lip-sync, espressioni, cenni e movimenti naturali della testa. Etichetta sempre Gabriele · avatar AI e distingui dichiarazioni documentate da inferenze. Controlli audio, replay, stop e sottotitoli. Riproduzione vocale automatica solo con opt-in e nel rispetto delle policy autoplay del client.

Verifica per prima cosa i meccanismi ufficiali del client Claude effettivamente disponibile. Usa MCP App inline nel flusso se supportato. Non promettere posizionamento arbitrario tra paragrafi o accanto al testo nativo: il client decide dove renderizzare le risorse. Se non supporta l'esatta composizione, realizzare una scheda inline autocontenuta con avatar e suo testo affiancati; se nemmeno quella è disponibile, fornire fallback esplicitamente marcato e NON dichiarare superato il requisito di integrazione. Non sostituire la UX con una sidebar senza approvazione. Configurazione globale solo con consenso di Riccardo, senza DOM injection o bypass. Testare una chat nuova, desktop e mobile se disponibili. La Fase 0 precede la discovery generale; verificare il vero risultato, non un mockup.

> Installazione locale, collaboratori e materiali privati (Google Drive): vedi [SETUP.md](SETUP.md).
