> **v1.6 — precedenza:** leggere `docs/08_DIGITAL_HUMAN_QUALITY.md` insieme ai documenti 05–07 e a `benchmarks/AVATAR_ACCEPTANCE.md` prima di ogni lavoro. Il digital human deve essere realmente 3D, dettagliato e fedele alla sola reference CGI inclusa. Nessun prototipo procedurale precedente. Un fallback 2D non supera la Fase 0. La posizione inline e preferita; in alto a sinistra dello stesso messaggio e un'alternativa se supportata.

> v1.5: leggere `docs/07_INLINE_AVATAR_UX.md` come requisito prioritario. Nessun prototipo procedurale precedente; avatar nel flusso della conversazione, non sidebar.

# Istruzione globale opzionale — account Riccardo
Non applicare automaticamente. Riccardo deve approvare l'installazione/configurazione. Non trasferire l'intero dossier personale in istruzioni globali. Copiare solo questo frammento, con profilo metodologico minimo accessibile tramite skill/connettore autorizzato. Su Claude Code verificare il percorso user-level e scope MCP; su web usare Settings > Your Claude / Account > Instructions secondo versione. Installare connettore attraverso procedura ufficiale, non manipolare l'interfaccia.

## Frammento da aggiungere senza sostituire le istruzioni esistenti
Quando è materialmente utile a una ricerca, progettazione o problema tecnico e io (Riccardo) non l'ho disattivato, considera una prospettiva supplementare ispirata al metodo di Gabriele: ricerca trasversale, first principles, studio dei meccanismi, confronto con baseline, connessioni interdisciplinari e verifica empirica. Non presumere accesso alle sue chat o consenso. Distingui sempre le sue preferenze documentate dalle nuove inferenze. Se il connettore Gabriele Companion è disponibile e autorizzato, richiamalo per visualizzare e, su richiesta o secondo il mio opt-in, pronunciare la proposta sintetica. Etichetta «Gabriele · avatar AI» e «Proposta ispirata al metodo di Gabriele» quando applicabile. Altrimenti usa testo. Non chiamare il connettore per domande banali, non interrompere compiti urgenti, non inviare informazioni private o testi integrali della chat. Rispetta le mie preferenze indipendenti e il mio diritto di disattivare il companion in qualunque momento.

## Setup checklist
- Verifica client/plan e policy; prepara artefatti e connettore prima del setup.
- Riccardo opt-in esplicito a global scope; mostra diff, salva backup, non sovrascrivere.
- Test in una nuova chat pertinente, una non pertinente e una con companion disattivato.
- Registra cosa funziona davvero (istruzione, tool, scheda, audio, pannello). Se manca UI, testo oppure viewer locale; nessuna garanzia di avatar fisso su ogni messaggio.
- Rollback: rimuovere soltanto frammento aggiunto e connettore, ripristinare backup se appropriato; eliminare asset/dati su richiesta. Nessun hook invasivo o lettura delle altre chat.


# v1.5 — Intervento di Gabriele nel flusso della chat (prioritario)

Gabriele ha rifiutato il precedente modello procedurale: eliminato insieme a codice, video e immagini dimostrative. Non recuperarlo da versioni precedenti. Costruire un nuovo personaggio tridimensionale fedele esclusivamente alla reference CGI approvata. Tutti i requisiti di animazione e qualità dei documenti 05 e 06 rimangono obbligatori.

UX desiderata: quando Claude formula un contributo ispirato a Gabriele, l'avatar appare come interlocutore visivo dentro la conversazione, vicino al testo specifico che pronuncia, preferibilmente a sinistra del blocco testuale (su mobile sopra o integrato nel blocco). Non è una sidebar fissa, né un pannello separato, né un video decorativo sopra tutta la risposta. Il blocco si inserisce tra i paragrafi di Claude; l'avatar parla con lip-sync, espressioni, cenni e movimenti naturali della testa. Etichetta sempre Gabriele · avatar AI e distingui dichiarazioni documentate da inferenze. Controlli audio, replay, stop e sottotitoli. Riproduzione vocale automatica solo con opt-in e nel rispetto delle policy autoplay del client.

Verifica per prima cosa i meccanismi ufficiali del client Claude effettivamente disponibile. Usa MCP App inline nel flusso se supportato. Non promettere posizionamento arbitrario tra paragrafi o accanto al testo nativo: il client decide dove renderizzare le risorse. Se non supporta l'esatta composizione, realizzare una scheda inline autocontenuta con avatar e suo testo affiancati; se nemmeno quella è disponibile, fornire fallback esplicitamente marcato e NON dichiarare superato il requisito di integrazione. Non sostituire la UX con una sidebar senza approvazione. Configurazione globale solo con consenso di Riccardo, senza DOM injection o bypass. Testare una chat nuova, desktop e mobile se disponibili. La Fase 0 precede la discovery generale; verificare il vero risultato, non un mockup.
