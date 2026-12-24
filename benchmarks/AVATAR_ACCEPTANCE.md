> **v1.6 — precedenza:** leggere `docs/08_DIGITAL_HUMAN_QUALITY.md` insieme ai documenti 05–07 e a `benchmarks/AVATAR_ACCEPTANCE.md` prima di ogni lavoro. Il digital human deve essere realmente 3D, dettagliato e fedele alla sola reference CGI inclusa. Nessun prototipo procedurale precedente. Un fallback 2D non supera la Fase 0. La posizione inline e preferita; in alto a sinistra dello stesso messaggio e un'alternativa se supportata.

> v1.5: leggere `docs/07_INLINE_AVATAR_UX.md` come requisito prioritario. Nessun prototipo procedurale precedente; avatar nel flusso della conversazione, non sidebar.

# Fase 0 — prove di accettazione obbligatorie
I valori numerici sono obiettivi ingegneristici iniziali, da adattare e motivare in base al dispositivo; non risultati. Conservare output e comandi realmente eseguiti. Separare PASS/FAIL/BLOCKED/NOT RUN per ogni test.

| ID | Test | Prova richiesta |
|---|---|---|
| A01 | Reference | hash della reference, render frontale e 3/4, controllo umano ricci, pelle, labbra, orecchini 2 per lato, camicia bianca, nessuna barba/cuffietta, sopracciglia separate. Valutazione estetica separata; obiettivo 4/5, non auto-certificare somiglianza perfetta |
| A02 | Geometria 3D obbligatoria | GLB ispezionabile con mesh/rig/texture/morph targets validi oppure rappresentazione 3D neurale ispezionabile con controlli equivalenti, camera orbita controllata e retro completo; nessuna immagine piatta dichiarata 3D |
| A03 | Lip-sync italiano | audio realmente riprodotto e timeline visemi monotona; test frase con /p,b,m,f,v/ e vocali; controllo chiusura/apertura labbra, non solo ampiezza audio; ispezionare 3 momenti annotati, target iniziale scarto assoluto mediano <=80 ms se misurabile, riferire metodo e limiti |
| A04 | Head motion | video o log verificabile di yaw/pitch, blink, cenno e scuotimento controllato, continuità con voce, niente jitter o clipping. Posizione neutra durante silenzio |
| A05 | Runtime | avvio da ambiente pulito documentato, replay e stop, pausa e mute, error fallback, nessun servizio a pagamento. 30 fps target su device dichiarato; riportare fps e latenza reali, non inferirli |
| A06 | Attribuzione | requisito documentato, ipotesi e proposta autonoma restano distinti; etichetta avatar AI sempre visibile. Nessuna citazione inventata. Test con 3 messaggi su argomenti diversi |
| A07 | MCP | prova reale di tool + risorsa UI nel client autorizzato, card inline nel flusso del messaggio (non side panel), stop/replay, fallback senza UI. Se host assente BLOCKED; non usare screenshot mockup come prova |
| A08 | Global scope | consenso Riccardo, config diff/backup/rollback, seconda chat nuova nel client target; verificare istruzioni e invocazione pertinente. Non confondere account-wide con apparizione forzata a ogni turno |
| A09 | Privacy/costi | nessun invio reference o audio a terzi senza consenso; no credenziali nel repo; niente spese; separazione account; disattivazione e cancellazione disponibili |

Gate locale: A01, A03–A06, A09 superati; A02 obbligatorio per superare la Fase 0. Gate host: A07, A08 separati, non dichiarare completati se impossibili. Se locale non passa, iterare su difetti verificabili, senza tornare ai questionari generali. Se bloccato dall'ambiente, consegnare artefatti realmente ottenuti e specificare unica azione necessaria. Test di qualità non equivale alla verifica soggettiva definitiva di Gabriele.

Frase prova (test AI, non citazione): «Riccardo, probabilmente Gabriele esplorerebbe anche la robotica. Potremmo confrontare un metodo più semplice con un modello predittivo e verificare come cambia il movimento della camera.» Test fonetico: «Mamma, papà, Fabio beve; poi prova un nuovo modello.» Usare seconda frase solo per diagnosi tecnica, non come opinione del committente.


# v1.5 — Intervento di Gabriele nel flusso della chat (prioritario)

Gabriele ha rifiutato il precedente modello procedurale: eliminato insieme a codice, video e immagini dimostrative. Non recuperarlo da versioni precedenti. Costruire un nuovo personaggio tridimensionale fedele esclusivamente alla reference CGI approvata. Tutti i requisiti di animazione e qualità dei documenti 05 e 06 rimangono obbligatori.

UX desiderata: quando Claude formula un contributo ispirato a Gabriele, l'avatar appare come interlocutore visivo dentro la conversazione, vicino al testo specifico che pronuncia, preferibilmente a sinistra del blocco testuale (su mobile sopra o integrato nel blocco). Non è una sidebar fissa, né un pannello separato, né un video decorativo sopra tutta la risposta. Il blocco si inserisce tra i paragrafi di Claude; l'avatar parla con lip-sync, espressioni, cenni e movimenti naturali della testa. Etichetta sempre Gabriele · avatar AI e distingui dichiarazioni documentate da inferenze. Controlli audio, replay, stop e sottotitoli. Riproduzione vocale automatica solo con opt-in e nel rispetto delle policy autoplay del client.

Verifica per prima cosa i meccanismi ufficiali del client Claude effettivamente disponibile. Usa MCP App inline nel flusso se supportato. Non promettere posizionamento arbitrario tra paragrafi o accanto al testo nativo: il client decide dove renderizzare le risorse. Se non supporta l'esatta composizione, realizzare una scheda inline autocontenuta con avatar e suo testo affiancati; se nemmeno quella è disponibile, fornire fallback esplicitamente marcato e NON dichiarare superato il requisito di integrazione. Non sostituire la UX con una sidebar senza approvazione. Configurazione globale solo con consenso di Riccardo, senza DOM injection o bypass. Testare una chat nuova, desktop e mobile se disponibili. La Fase 0 precede la discovery generale; verificare il vero risultato, non un mockup.

## Estensione v1.6 — gate artistico e motion

| ID | Test | Prova richiesta |
|---|---|---|
| A10 | Turnaround | Fronte, ±45°, ±90°, retro 180°, orbita continua indipendente dal collo; identita e silhouette coerenti, ricci reali sulle tempie e nuca. |
| A11 | Microdettagli | Close-up materiali pelle, occhi, bocca, capelli, tessuto, oro e brillanti; confronto reference/render su sfondo chiaro e scuro. |
| A12 | Facial rig | Blink indipendente, brow raise/furrow indipendenti, gaze, jaw, lips, guance e lingua/denti quando visibili; nessun clipping durante espressioni. |
| A13 | Motion naturale | Registrazione con idle, thinking, speech, nod, shake, discovery e listening; transizioni fluide, limiti anatomici, niente jitter. |
| A14 | Lookdev review | Valutazione separata delle dimensioni di docs/08, target 4/5 ciascuna, difetti documentati, revisione umana quando possibile; no autocertificazione. |
| A15 | Chat UX | Avatar inline a sinistra del contributo o sopra a sinistra dello stesso messaggio se supportato; controlli mute/replay/stop, ingrandimento/orbita e testo accessibile. Test su host reale; fallback non equivale a integrazione. |

A10–A14 sono obbligatori per il gate locale finale insieme ai test precedenti. A15 appartiene al gate host; la sua indisponibilita non prova un successo nativo. Il gate estetico rimane provvisorio senza revisione umana.
