> v1.5: leggere `docs/07_INLINE_AVATAR_UX.md` come requisito prioritario. Nessun prototipo procedurale precedente; avatar nel flusso della conversazione, non sidebar.

# Decision ledger — stato iniziale

D01–D19 nel dossier storico restano il riferimento; P01–P14 in PRODUCT consolidano il perimetro. I requisiti confermati non devono essere richiesti di nuovo. D20: confermato dall'ultimo messaggio, handoff immediato a Claude con ricerca residua esplicita, non continuare settimane di discussione. D21: proposta, modular pack + alternativa file unico, per gestione contesto. D22: proposta, prima pipeline locale e viewer minimo con due account; rimane da confrontare. D23: proposta, separare codec/container, timeline, DSP e render; FFmpeg baseline da testare, non dipendenza definitiva. D24: proposta, quality gates scientifici, artistici e audio indipendenti. D25: aperto, runtime LLM/costi, OS/hardware e accesso amico; risolvere con audit e domande minime. D26: differito, TRIBE/ottimizzazione neurale, startup e immersione avanzata finché il primo slice funziona. D27: confermato, nessun limite arbitrario alla documentazione; non equivale a caricarla tutta nel contesto a ogni turno.

Template ADR: ID, domanda, status confirmed/assumed/open/deferred, owner, contesto, opzioni (inclusa non adozione), decisione, evidenza, trade-off, rischio, test, trigger riesame. Evidenziare le scelte non confermate dall'utente.

D28: confermato dal committente, trasferire esplicitamente le preferenze operative e il metodo di ricerca interdisciplinare anche a un account Claude senza memoria. D29: proposta metodologica, gate cross-domain e evidence card per decisioni sostanziali; non rende obbligatorie tutte le piste laterali né cambia requisiti tecnici.

D30: confermato da Gabriele, Riccardo e' il destinatario previsto dell'handoff; rendere esplicita la provenienza delle idee e delle proposte ispirate al suo metodo, anche derivato dal contesto generale pertinente. D31: regola di implementazione, distinguere attribuzioni documentate, ipotesi, proposte indipendenti e preferenze di Riccardo; nessuna impersonazione o consenso presunto. D32: mantenere separati i profili e non esportare informazioni estranee al progetto. Il protocollo e' `research/03_GABRIELE_PERSPECTIVE.md`.

## Decisioni confermate v1.3
- Avatar di Gabriele come primo deliverable prima della discovery generale, reference CGI inclusa.
- Voce, visemi, testa, occhi ed espressioni; target 3D con fallback esplicitamente etichettato.
- Companion disponibile anche in altre chat se client e consenso lo permettono. Scope account-wide desiderato, integrazione nativa per ogni messaggio non garantita.
- Nessuna spesa, installazione globale o trasmissione asset esterna non autorizzata. Identità e attribuzione AI sempre esplicite.


# v1.5 — Intervento di Gabriele nel flusso della chat (prioritario)

Gabriele ha rifiutato il precedente modello procedurale: eliminato insieme a codice, video e immagini dimostrative. Non recuperarlo da versioni precedenti. Costruire un nuovo personaggio tridimensionale fedele esclusivamente alla reference CGI approvata. Tutti i requisiti di animazione e qualità dei documenti 05 e 06 rimangono obbligatori.

UX desiderata: quando Claude formula un contributo ispirato a Gabriele, l'avatar appare come interlocutore visivo dentro la conversazione, vicino al testo specifico che pronuncia, preferibilmente a sinistra del blocco testuale (su mobile sopra o integrato nel blocco). Non è una sidebar fissa, né un pannello separato, né un video decorativo sopra tutta la risposta. Il blocco si inserisce tra i paragrafi di Claude; l'avatar parla con lip-sync, espressioni, cenni e movimenti naturali della testa. Etichetta sempre Gabriele · avatar AI e distingui dichiarazioni documentate da inferenze. Controlli audio, replay, stop e sottotitoli. Riproduzione vocale automatica solo con opt-in e nel rispetto delle policy autoplay del client.

Verifica per prima cosa i meccanismi ufficiali del client Claude effettivamente disponibile. Usa MCP App inline nel flusso se supportato. Non promettere posizionamento arbitrario tra paragrafi o accanto al testo nativo: il client decide dove renderizzare le risorse. Se non supporta l'esatta composizione, realizzare una scheda inline autocontenuta con avatar e suo testo affiancati; se nemmeno quella è disponibile, fornire fallback esplicitamente marcato e NON dichiarare superato il requisito di integrazione. Non sostituire la UX con una sidebar senza approvazione. Configurazione globale solo con consenso di Riccardo, senza DOM injection o bypass. Testare una chat nuova, desktop e mobile se disponibili. La Fase 0 precede la discovery generale; verificare il vero risultato, non un mockup.

## v1.6 — Decisione confermata
Digital human realmente 3D, CGI stilizzato quasi realistico, dettagli anatomici/materiali/groom e rig naturale obbligatori. Solo reference approvata, nessun asset procedurale rifiutato. Inline a sinistra del proprio contributo preferito; alto a sinistra dello stesso messaggio alternativa. Gate artistico e runtime indipendenti. Nessuna nuova decisione irrevocabile di stack.

## Fase 0 — decisioni tecniche (23 dicembre 2026, proposte da Claude; stato assumed salvo indicazione)
- D33 Base del volto: ICT-FaceKit (MIT) adattato alla reference con landmark MediaPipe. Scartati gli avatar gaussiani o neurali (LAM, FHAvatar, OMEGA): richiedono CUDA, assente sull'M1. Riesame se arriva una GPU NVIDIA.
- D34 Runtime: three.js/WebGL in tempo reale con shader personalizzati (SSS, Kajiya-Kay). Il 3D è ispezionabile ed esportabile in GLB. Nessuna dipendenza da servizi.
- D35 Voce: Kokoro-82M v1.0 (Apache-2.0), voce sintetica originale `im_nicola`, non clonata. Il grafo ONNX è modificato per esporre le durate dei fonemi. Le voci macOS italiane disponibili (Alice compact, Eloquence) non danno tempi fonemici e non sono state scelte.
- D36 Lip-sync: coarticolazione a dominanza, chiusura bilabiale risolta sulla mesh, verifica A/V con un oracolo acustico indipendente dal TTS.
- D37 Higgsfield: non adottato. Per l'uso da agente servono abbonamento e crediti, e la reference andrebbe caricata, il che richiede un'autorizzazione specifica. Non offre strumenti di revisione. Riesame con consenso esplicito e budget.
- D38 LivePortrait (codice MIT; modelli InsightFace solo per ricerca non commerciale): solo benchmark locale. Non adottato perché 126 volte più lento del tempo reale sull'M1, 2D frontale e foto animata (esclusa dal pacchetto come risultato finale).
- D39 Capelli: groom procedurale a ringlet come base. Alternativa da valutare: strand groom esportato da un DCC, se disponibile.
- D40 (24/12) Blender 5.2.6 LTS adottato come strumento di authoring per la camicia e il colletto (`avatar/tools/blender/build_shirt.py` → `build/models/shirt.glb`). È GPL ma usato solo come strumento: il GLB prodotto non eredita la licenza. Il runtime resta three.js (D34).
- D41 (24/12) TRELLIS.2 / ComfyUI non adottato. Richiede GPU NVIDIA da 24 GB; i port per Mac chiedono almeno 24 GB di memoria unificata (qui 8 GB). La demo ospitata comporterebbe l'upload della reference, non autorizzato. Darebbe una mesh statica senza rig facciale. Riesame se Riccardo dispone di una GPU adatta: la mesh servirebbe solo come guida di volume per capelli e busto, non come testa parlante.
- D42 (24/12) Capelli v3: nucleo più fili fini (linee GL), ciocche vincolate dal contorno frontale della reference e da un involucro di profondità. Sostituisce i tubi pieni della v2 (D39).
- D43 (24/12) Delighting della texture con irradianza a armoniche sferiche stimata sulle normali del fit. Guadagno di colore e luci tarati su patch allineati al pixel e su landmark MediaPipe del render (`web/likeness.html`). Sono misure di proporzione e colore, non un punteggio di somiglianza: il giudizio resta umano.
- D44 (24/12) Export del personaggio completo in un solo GLB dal runtime (`avatar/web/export.html` → `build/models/gabriele_companion.glb`), con una clip di animazione del parlato. Validato con il glTF-Validator Khronos (npm `gltf-validator` 2.0.0-dev.3.10, Apache-2.0, versione bloccata) e reimportato in Blender e in un visore three.js standard. Per la portabilità, nel file l'iride procedurale è cotta nei colori di vertice e le cornee sono trasparenti; il runtime resta quello con shader propri (D34).
- D45 (24/12) Integrazione host: server MCP stdio senza dipendenze (`avatar/mcp/server.mjs`) con estensione MCP Apps (spec 2026-01-26). Lo strumento `show_gabriele_contribution` è collegato a `ui://gabriele-companion/card.html` (`text/html;profile=mcp-app`, CSP limitata a `http://127.0.0.1:8377`). Regole di provenienza applicate dal server: `documented` richiede un ID esistente (G01–G14, P01–P14 o un D confermato dal committente); `inspired` e `hypothesis` producono avvisi se la formulazione non lo dichiara. `set_gabriele_companion` disattiva il companion. Gli asset passano dal server locale solo sotto `/k/<token>/` e mai la reference. Stato: implementato e provato con client di test e host simulato; **non provato nel client Claude** (richiede la registrazione del connettore, A08).
- D46 (24/12) Rischio aperto sull'host reale: con origine opaca il browser blocca le richieste a 127.0.0.1, e il widget `show_widget` di Claude desktop ammette solo quattro CDN pubblici. La scheda ha quindi un ponte di riserva solo testo. Proposta da verificare: consegnare un pacchetto leggero del personaggio attraverso MCP (`resources/read` con blob) invece che dalla rete locale. Stato: open.
- D47 (24/12) Correzioni dal test del rig (A12): bulbi oculari arretrati di 1 mm (a riposo la palpebra superiore entrava di circa 1,1 mm; la reference ha occhi più incavati), rotazione degli occhi limitata a ±0,34 rad in orizzontale e ±0,30 in verticale, chiusura bilabiale a contatto (gap 0) invece che a −0,3 mm, perché la neutra adattata è leggermente asimmetrica e la compressione spingeva un angolo delle labbra 1,45 mm oltre l'altro. Lip-sync ricontrollato: scarto mediano 35 e 59 ms.
- D48 (24/12) `tools/tts.py`: allineamento monotono fra parole fonetiche e scritte (fusioni e divisioni di espeak, per esempio «NeuroCinema»), così l'evidenziazione delle parole non salta quando i conteggi differiscono.
- D49 (24/12, richiesta di Riccardo «usa VoiceStudio per la voce»; scelta di Riccardo: «solo il motore di VoiceStudio») Voce principale: OmniVoice (k2-fsa), il motore predefinito di VoiceStudio, eseguito su Apple Silicon come fa VoiceStudio: mlx-audio 0.6.13 (MIT) con `mlx-community/OmniVoice-bf16` alla revisione 8fb0b75 rivista da VoiceStudio, SHA-256 dei pesi verificati, venv isolato fuori dal progetto. Non installata l'app VoiceStudio (AGPL-3.0, Electron, condivisione LAN con MCP attiva di default). Voce sintetica progettata da attributi («male, young adult, low pitch», seed 7), nessuna clonazione di persone reali. **Pesi non commerciali (CC-BY-NC)**: ammessi per la ricerca di Fase 0, da riesaminare prima di qualsiasi uso commerciale (G13); Kokoro (Apache-2.0) resta come alternativa e ripiego. OmniVoice non dà tempi fonemici: la timeline di Kokoro sulla stessa frase viene mappata con DTW (MFCC+delta+delta-delta, 5 ms; un'unica variante dichiarata prima del confronto). Sincronia misurata con l'oracolo acustico: mediana 54 ms su 37 chiusure (Kokoro 37,5 ms su 31), entro l'obiettivo di 80 ms. Su M1 da 8 GB: RTF 1,5–1,8, picco 3,3 GB; sintesi in coda una alla volta. Stato: adottata come predefinita nel visore e nel server MCP (con ripiego automatico su Kokoro); il giudizio sul timbro resta di Riccardo e Gabriele all'ascolto (`avatar/evidence/voice/`).
- D50 (24/12, consenso esplicito di Riccardo: «Sì, registralo») Connettore `gabriele-companion` registrato in Claude Desktop (`mcpServers` di `claude_desktop_config.json`, con backup), puntato alla cartella permanente `~/NeuroCinema`. Progetto copiato lì dall'app; ambiente OmniVoice ricreato in `~/NeuroCinema/runtime/omnivoice` con versioni e pesi bloccati. Rollback: togliere solo quella voce (comando in `avatar/mcp/INSTALL.md`). Stato: applicato, verifica nel client dopo il riavvio ancora da fare.
- D51 (24/12 pomeriggio, richiesta di Riccardo «metti un ritmo normale di parlata») Velocità della voce 1,25 in Kokoro, sia nel server MCP sia nelle frasi fisse (test_phon 1,2). Misura sulla frase G11: a 1,0 erano 4,96 sillabe/s, a 1,25 sono 5,94, con pause di circa 0,5 s tra le frasi. 1,35 dava 7,2 sillabe/s, troppo veloce. OmniVoice prende la durata di Kokoro × 1,0 (prima × 1,05; parametro `--dur-factor`). La chiave della cache MCP include la velocità, così l'audio lento già generato non viene riusato. Alternativa scartata: accelerare l'audio a posteriori (time-stretch), che altera il timbro e le pause. Da giudicare all'ascolto.
- D52 (24/12 pomeriggio, richiesta di Riccardo «migliora i movimenti della bocca») Visemi v2 (`web/js/avatar/visemes.js`, v1 in `scratchpad` non conservato). Il foglio del rig v1 mostrava /a o i/ quasi chiuse. Causa misurata: le consonanti /p b m f v/ dominavano anche la mandibola e la limitavano a 0,12 vicino alle vocali, quindi in «mamma, papà» la /a/ arrivava a 0,14–0,33. Correzioni: (1) dominanza separata per la mandibola (le labbra chiudono, la mandibola resta in parte aperta, come in /apa/); (2) limite della mandibola nelle bilabiali a 0,22 su rampe più corte; (3) bersagli delle vocali circa +25%; (4) apertura modulata dal volume reale (inviluppo RMS a 100 Hz scritto da tts.py e tts_omnivoice.py, ±6 dB → ±24%); (5) chiusura limitata in modo che nessuna coppia di labbra si compenetri oltre 0,9 mm (`closeLimit`), anche a costo di lasciare 0,4–0,6 mm d'aria al centro di alcune /m b p/. Risultati: /a/ di «mamma, papà» 0,23–0,61; sincronia mediana 32,5–72,5 ms su sei frasi (Kokoro e OmniVoice), tutte entro 80 ms; compenetrazione massima 0,9 mm (era 1,17). Il giudizio visivo resta umano.
- D53 (24/12, richiesta di Riccardo «Sì, fallo» per lo spike B01) Primo spike di produzione in `studio/`, separato da `avatar/`, con un proprio server su 127.0.0.1:8378 (stesse regole: niente accesso da altri siti, `/save` solo in build/ ed evidence/). Renderer: three.js 0.188 riusato dall'avatar, con cattura deterministica a passo fisso e JPEG, poi ffmpeg. Manim e Blender non vengono scaricati. Oracolo numpy indipendente (`slices/b01/oracle.py`): 14/14 PASS su 1800 fotogrammi. L'orientamento si vede come la faccia del quadrato (fronte se e solo se det > 0, con la camera sempre sopra il piano), verificato a schermo in ogni fotogramma. Sonificazione esplicita: volume ∝ |det|. Alternative non scartate ma rimandate: Manim CE (formule LaTeX native) e Blender (luce e materiali); vanno confrontate sullo stesso B01 prima della scelta del renderer (Q08). Revisione artistica umana non fatta.
- D54 (24/12 sera; scelta di Riccardo «Cinematografica»; critica di Riccardo al racconto v1) B01 v2.
  - **Racconto** riscritto in 13 battute secondo `docs/03`, `docs/04` e lo storyboard di `docs/00` §4.3: hook onesto con risposta nello stesso video, domanda di previsione con silenzio protetto, spiegazione del perché lo zero è obbligatorio, chiarimento che la camera non causa l'inversione, confronto con la rotazione, esercizio di trasferimento su B = [[1, 2], [2, 1]] e cartello finale.
  - **Stile** cinema con camera che segue la figura, scheda in vetro unica, sottotitoli per frase sincronizzati sulle parole e segnali visivi sulle parole.
  - **Oracolo** esteso a 17 controlli (esercizio, tagli su nero, pause di previsione): 17/17 PASS su 4877 fotogrammi. Alla prima cattura l'oracolo ha bloccato un salto di det di 0,078 per fotogramma; la riapertura è stata rallentata invece di alzare la soglia.
  - **Video** di 162,6 s a −15,3 LUFS.
  - **Debolezza nota:** la battuta 3 resta statica per 13 s.
- D55 (24/12 sera, «proseguiamo con gli altri passaggi») Q07: validatore JSON Schema senza dipendenze (`tools/validate_schema.mjs`), con un sottoinsieme della draft 2020-12, auto-test e rifiuto di qualunque keyword non implementata. Ha trovato un errore reale: `scene.json` di B01 aveva una proprietà `style` non ammessa dallo schema (corretto, ora VALID). Lacune dello schema v0.1 da chiudere nella v0.2: stile e renderer con parametri, camera e luce, ID dei claim per ogni cue, entità come oggetti con ID stabili, mappe multiple e tagli, base temporale razionale. Una libreria mantenuta (ajv) è rimandata a quando ci sarà il permesso di installare pacchetti.
- D56 (24/12 sera) Q32/Q04/Q05: modello di minaccia minimo (`research/05_THREAT_MODEL.md`) e app locale configurazione A (`app/`). Node senza dipendenze, 127.0.0.1, scrypt, sessioni in memoria salvate come hash, CSRF a due livelli, controllo dell'header Host, ID opachi e 404 uniforme, file con nomi fissi, cestino invece di cancellazione, clone APFS all'import. B05: 35/35 PASS, con i test verificati da due bug inseriti apposta. B01 importato in `demo_a` con la traccia WebVTT (`studio/slices/b01/captions.py`, 40 cue), spenta di default perché il video ha i sottotitoli impressi. Accesso dell'amico (Q02) ancora da decidere: finché non si decide, solo locale.
- D57 (24/12 sera; consenso di Riccardo «fai tutto il necessario») Q08: confronto di three.js 0.188, Manim CE 0.22.1 e Blender 5.2.6 LTS sulla stessa inquadratura di B01 (ribaltamento, 318 fotogrammi, 1080p) guidata da una timeline condivisa.
  - **Oracolo comune**, con controllo dei pixel e controlli positivi del classificatore: 7/7 PASS per tutti e tre.
  - **Tempi:** 22 s, 56 s e 955 s.
  - **Proposta:** three.js per animatic, anteprima e versione interattiva; Blender EEVEE per il master 3D finale; LaTeX compilato in SVG (latex + dvisvgm) come asset comune; Manim da riprovare su B02.
  - **Installazioni:**
    - Blender in `~/NeuroCinema/runtime/blender`, dal DMG ufficiale verificato con SHA-256 e notarizzato da Apple.
    - Manim in `~/NeuroCinema/runtime/manim/venv` (versioni in `requirements.lock.txt`). pycairo è compilato contro la cairo di Homebrew, con descrittori pkg-config minimi per zlib, bzip2 ed expat dell'SDK di macOS, tutti dentro l'ambiente; srt è installato da sorgente (MIT, puro Python).
  - **Dettagli:** `research/06_RENDERER_COMPARISON.md`.
- D58 (24/12 sera; richiesta di Riccardo «usa la skill higgsfield e rivedi il modello 3d del companion e il video»; autorizzazione esplicita all'invio: «Video e companion») Prova di Higgsfield con CLI 1.2.5, l'ultima pubblicata. L'account (workspace Private) è sul piano free, con 10 crediti. Esito: nessun lavoro del progetto eseguito e nessun credito consumato da questi tentativi. Il saldo è comunque sceso a 8,5 per un lavoro Nano Banana 2 delle 17:26 (prompt «cat astronaut», non lanciato da Claude: probabilmente l'esempio del sito dopo la registrazione).
  - **Multi-Image to 3D** costa 30 crediti: oltre il saldo.
  - **Virality Predictor** (`brain_activity`): la CLI rifiuta i modelli con output testuale («not supported by generate create yet»). Non è stato aggirato con chiamate dirette all'API.
  - **GPT Image 2.6** come riferimento di look-dev (2 crediti): «job_minimum_basic_plan_required».
  - **File caricati:** sei, cioè la copia di revisione di B01, quattro viste del turnaround del companion e un fotogramma di B01. Restano sul CDN di Higgsfield con URL non indovinabili ma pubblici, perché la CLI non ha un comando per cancellarli. ID in `studio/build/higgsfield/uploads.txt` (locale). Da cancellare dall'interfaccia web, se disponibile.
  - **Revisione manuale** fatta al posto di Higgsfield (render frontale contro reference): pelle troppo arancione e uniforme, occhi piccoli senza riflessi, sopracciglia spesse, ricci troppo fitti e senza luce di contorno, camicia plastica con colletto sbagliato.
- D59 (24/12 sera, Riccardo: «procedi in locale») Companion v2.1, ritocchi locali misurati contro la reference con lo stesso rilevatore di landmark (`web/likeness.html`).
  - **Misura iniziale** (18:28): RMS sui 468 landmark 5,13 px, larghezza agli zigomi 1,058, mandibola 1,038.
  - **Modifiche tenute:**
    - restringimento degli zigomi (`cheeks` da 0,025 a 0,06 in `head.js`);
    - sopracciglia più scure e nette (`materials.js`: mix 0,52 lineare diventa smoothstep × 0,70);
    - cornea con più riflessi per i catchlight (`envMapIntensity` da 0,8 a 2,6);
    - bagliore caldo in alto a sinistra sul fondo dello stage, come nella reference.
  - **Risultato:** RMS 4,46 px (−13%), zigomi 1,029, mandibola 1,019.
  - **Scartato:** più volume e attaccatura più alta per i capelli. Nessun effetto sulla misura e, di profilo, una «visiera»; è stato ripristinato.
  - **Mie stime a occhio sbagliate:** la tonalità della pelle (guance 0,92–1,07) e la dimensione degli occhi (apertura 0,93–1,06) erano già vicine alla reference.
  - **Controlli:** labbra PASS (−0,09 cm). Palpebre FAIL come prima (minimo esterno −0,194 cm, invariato).
  - **Ancora lontani dalla reference:** forma dei capelli (frangia compatta), camicia e colletto (da rifare con `build_shirt.py` in Blender), mento più lungo dell'8–9% (dipende dall'espressione del fit), GLB da riesportare.
- D60 (24/12 sera) Voce narrante di NeuroCinema.
  - **Prima prova:** otto candidate locali sulla stessa frase (`studio/build/voices/ascolto.html`). Poi Riccardo ha fornito due suoi audio come riferimento.
  - **Consenso:** alla domanda «di chi è la voce, e quella persona acconsente che venga clonata per la voce narrante?» ha risposto «È mia, acconsento» (24/12/2026).
  - **Clonazione:** OmniVoice con `--ref-audio` (10 s del secondo audio, 24 kHz). L'opzione rifiuta di partire senza `--consent`, e i metadati di ogni frase registrano il consenso.
  - **Riservatezza:** i file restano locali in `studio/build/voice_ref/` e non vanno inviati a servizi esterni né pubblicati.
  - **PyTorch non necessario:** il riferimento passa come array al tokenizer MLX.
  - **Misura:** altezza 103 Hz con escursione 29 Hz, contro 110 e 27 del riferimento.
  - **Limiti:** il consenso vale per la voce narrante dei video del progetto, non per altri usi. I pesi OmniVoice sono CC-BY-NC, quindi solo per uso non commerciale. La voce del companion «Gabriele · avatar AI» resta un'altra cosa: non va mai clonata dalla voce di Gabriele senza il suo consenso.
- D61 (24/12 sera, «vai avanti con lavoro intanto») Q06 baseline in `ingest/`: PDFKit di macOS via Swift (nessun download) più Python standard. Frammenti con pagina e intervallo di caratteri, istruzioni nascoste segnalate come dati non fidati, ricerca BM25 per account. 18/18 test su fixture LaTeX e casi ostili; PDF reale di 44 pagine in 0,25 s. Limiti: formule PDF come testo piatto, niente OCR, solo riga di comando. Dettagli in `ingest/README.md`.
- D62 (24/12 sera, «vai avanti con gli altri step») Q27 baseline in `tutor/`. Server MCP stdio con tre strumenti: `scene_context` (stato reale della scena all'istante t), `simulate_matrix` (calcolo verificato, mai immaginato) e `search_sources` (fonti Q06 dell'account fissato all'avvio). 19/19 test sul protocollo reale; simulazione confrontata con numpy su 300 matrici. Non registrato in nessuna configurazione. Limiti in `tutor/README.md`.
- D63 (24/12 sera) Fonti nell'app: upload web di PDF e `.tex`, elenco e ricerca con citazione della pagina, sopra l'ingestion Q06. Coda di ingestion in serie; account solo dalla sessione; errori senza percorsi. B05 sale a 47/47 PASS con 12 test sugli upload. Durante lo sviluppo i test hanno trovato due difetti: l'helper di test serializzava i Buffer come JSON, e il server, rispondendo 413, chiudeva la connessione prima di aver inviato la risposta.
- D64 (24/12 sera) Modello di apprendimento di base (Q22–Q26) in `app/lib/learner.mjs`, collegato all'app (sezione «Esercizi su B01»).
  - **Esercizi B01:**
    - segno e area di una matrice non diagonale;
    - rotazione o riflessione;
    - spiegazione libera del perché lo zero è obbligatorio.
  - **Correzione:** esatta sul server, con l'esercizio rigenerato dal seed. Le spiegazioni libere non sono valutate in automatico: le criteri vengono mostrati e la correzione si aggiunge come nuova voce.
  - **Evidenze:** per account, solo in aggiunta. Correzioni come nuove voci; cancellazione su richiesta con traccia di cancellazione senza contenuto.
  - **Stato:** etichette a regole con motivo e incertezza («nessuna evidenza», «da valutare», «in apprendimento», «mostrato», «consolidato (provvisorio)»), mai percentuali. Guardare un video non conta.
  - **Test:** B05 sale a 59/59 PASS; la correzione è verificata leggendo la matrice dal testo dell'esercizio, in modo indipendente.
  - **Limiti:** nessuna calibrazione statistica (BKT/FSRS richiedono dati), nessuna ripetizione distanziata, rubrica applicata dall'utente o dal tutor.
- 24/12 sera, incidente: i blocchi 3–5 del render Blender sono falliti subito perché avevo spostato `overlay/log.json` per la ricattura. Riavviati da una copia stabile del log (geometria e camera identiche); circa 2,2 h di ritardo.
- D65 (24/12 sera) B02 (integrazione per parti ciclica) fatto con Manim CE 0.22.1 e SymPy 1.14.0 (BSD, installato nell'ambiente Manim con versione bloccata).
  - **Unica fonte** `steps.py` per formule mostrate e verificate: costruzione senza valutazione automatica, così l'ordine e le parentesi didattiche restano visibili.
  - **Oracolo SymPy:** 18/18 PASS. Le 21 formule mostrate sono verificate, e tre errori inseriti apposta vengono rilevati.
  - **Narrazione:** 13 battute con la voce clonata di Riccardo (D60); le battute registrano l'istante reale e la voce vi è posata.
  - **Master:** 143 s a 1080p, −15,8 LUFS, sottotitoli come traccia separata e in VTT. Render in 40 s.
  - **Due correzioni trovate guardando i fotogrammi:** l'ordine riscritto da SymPy che nascondeva la parentesi del ciclo, e l'integranda dell'esercizio in ordine diverso da quello letto dalla voce.
  - **Limiti:** niente musica, inglese né 9:16; ascolto e revisione umana non fatti.
- 24/12 sera: copione inglese di B01 scritto (`slices/b01/narration_en.json`); `tts_omnivoice.py` ora usa la lingua di ogni frase. Sintesi e render in inglese rinviati a quando il Mac è libero.
- D66 (24/12 sera, Riccardo: «Da remoto») Q02 decisa: l'amico accede da remoto. Proposta Tailscale con HTTPS (`tailscale serve`, non funnel); l'app resta su 127.0.0.1. Nuova modalità `APP_PUBLIC_ORIGIN` (solo https): host e origine ammessi, cookie Secure, HSTS. `APP_TRUST_PROXY` per un throttling per client dietro il proxy. B05 65/65 PASS (6 test nuovi). Installazione e account Tailscale spettano a Riccardo; manca il cambio password nell'app.
- 24/12 sera, secondo incidente del render B01: Blender si è fermato al fotogramma 2767 (processo a 0% CPU per 30 min), probabilmente per contesa sulla GPU con i render Manim di B02. Fermata la catena; il log dei fotogrammi 2001–2767, che si scrive solo a fine blocco, è stato ricostruito con la nuova modalità `B01_LOG_ONLY` (0,3 s, nessun rendering). Ripresa da 2768 con il log aggiornato alla nuova voce. Regola: mai due render GPU in parallelo.
- D67 [vedi D83: il repository è in realtà pubblico] (24/12 sera, Riccardo: «crea una repo GitHub privata in collaborazione, ognuno con la sua versione in locale») Repository privato `rickpic/neurocinema` (2 commit: codice, specifiche, decisioni, report piccoli; 3,3 MB). Esclusi per default con `.gitignore`: dati personali (account dell'app, password di prova, audio di riferimento della voce), reference di Gabriele e tutto ciò che ne deriva (`avatar/build`, `avatar/evidence`), build e video. Scansione dei segreti pulita. `SETUP.md` per l'installazione locale. L'accesso remoto con Tailscale (D66) diventa superfluo: resta nel codice, non attivo. Manca l'invito del collaboratore, per cui serve il suo username GitHub.
- D68 (24/12 sera, Riccardo) Condivisione con il collaboratore.
  - **GitHub:** `GabriSheik`, l'unico follower di `rickpic`, confermato da Riccardo, invitato con permesso di scrittura su `rickpic/neurocinema`.
  - **Drive:** media, volto di Gabriele, companion e voce in 5 zip (1,65 GB, SHA-256 in `SETUP.md`) nella cartella privata «NeuroCinema — materiali privati» del Drive di Riccardo, con il link in `SETUP.md`.
  - **Autorizzazioni esplicite di Riccardo:** «i media, il volto ecc… metti tutto nel mio drive»; per gli audio originali della sua voce: «Sì, anche gli audio originali».
  - **Caricamento:** con il `rclone` già configurato da Riccardo (`gdrive:`), perché il connettore Drive rifiuta file sopra pochi MB (HTTP 413).
  - **Accesso:** la cartella resta riservata finché non viene condivisa con l'email Google del collaboratore.
- 24/12 sera, Riccardo: «Link per chiunque». La cartella Drive dei materiali privati è condivisa a chiunque abbia il link, in sola lettura. Gli avevo sconsigliato questa opzione rispetto alla condivisione via email, perché contiene il volto di Gabriele e la voce di Riccardo; la scelta è di Riccardo. Il link si trova solo in `SETUP.md` del repository privato.
- D69 (24/12 sera, Riccardo: «le cose che modifichi modificale anche su github e su drive») `tools/sync_share.sh`: commit e push con controllo dei segreti, poi copia speculare con rclone delle cartelle private in `cartelle/` della cartella Drive condivisa (si caricano solo i file cambiati). Gli zip del primo caricamento sono stati spostati nel cestino di Drive. L'hook Stop automatico in `.claude/settings.local.json` è stato bloccato dal controllo dei permessi: lo script lo lancio io a fine lavoro (regola salvata in memoria), finché Riccardo non approva l'hook.
- 24/12 sera: Riccardo ha approvato l'hook. Stop asincrono in `.claude/settings.local.json` (escluso da git), che esegue `tools/sync_share.sh` a fine turno. JSON validato con `jq`, comando provato (exit 0). Si attiva dalla prossima sessione, perché la cartella `.claude` non esisteva all'avvio di questa; fino ad allora lo lancio a mano.
- D70 (24/12 sera) Musica originale di B01, sintetizzata in modo procedurale (`studio/slices/b01/music.py`, solo numpy: niente campioni, modelli o materiale di terzi).
  - **Cue sheet** su 13 battute in La minore, consonante con la sonificazione:
    - domanda: Am(add9);
    - tensione nella pausa di previsione: Esus4;
    - collasso quasi muto, dove parla il rintocco;
    - rivelazione: F(add9) → C;
    - esercizio: Dm(add9);
    - soluzione: Dm → E → Am;
    - chiusura: F → C → Am.
  - **Suono:** dissolvenze di 1,9 s tra le battute, nessun ritmo che competa con quello del parlato, riverbero per convoluzione.
  - **Mix:** stem opzionale in `mix.py`, con ducking sotto la voce. Misura: voce 20,7 dB sopra la musica durante il parlato; musica a −35,5 dB nelle pause; −16 LUFS integrati.
  - **Da giudicare all'ascolto:** gusto e timbro.
- 24/12 sera: B02 rimontato con un sottofondo procedurale più rado (`music_b02.py`, Re minore). È quasi muto durante i passaggi di calcolo ed entra nei momenti narrativi; −15,8 LUFS.
- D71 (24/12 sera) Cambio password nell'app: richiede la password attuale, almeno 12 caratteri e CSRF; chiude le altre sessioni dell'account; massimo 5 tentativi sbagliati al minuto. Reset da riga di comando (`set-password`) sul Mac che ospita l'app. B05 sale a 71/71. Il README ha ora in cima una mappa del progetto per il collaboratore.
- D72 (25/12, Riccardo: la voce «sembra quella di qualcuno che sta registrando un audio, l'italiano non si capisce») Correzione della voce clonata di B01.
  - **Oracolo di intelligibilità:** `tools/asr_check.py` (Whisper large-v3-turbo MLX, revisione bloccata `a4aaeec`, modello originale MIT) trascrive ogni frase e calcola il WER con normalizzazione di accenti, numeri e apostrofi.
  - **Cause misurate:** riferimento WhatsApp a 16 kHz (timbro da memo vocale); nessun `ref_text`; durata forzata a quella di Kokoro, che tagliava le parole.
  - **Misura su 4 frasi:** impostazioni vecchie 51,7 % di WER; con `ref_text` e durata libera 11,6 %; con riferimento filtrato 14,6 %; con durata ×1,15 13,0 %. Su tutte le 13 frasi: da 33,7 % a circa 6 % (best-of-3 semi per WER). Kokoro come riferimento: 10,6 % (pavimento dovuto alla notazione, es. «e uno» → «E1»).
  - **Codice:** `tts_omnivoice.py` con `--ref-text`, `--free-duration`, `--seeds` (sceglie la ripresa con WER minore); `lock_durations.py` con `MAX_OVERFLOW` (b01_09 e b01_13 sforano di 0,36 s nella pausa, senza tagliare parlato).
  - **Resta:** il timbro dipende dal riferimento. Copione per una registrazione pulita in `studio/VOICE_REF_SCRIPT.md`, in attesa di Riccardo.
- 25/12: stessa correzione su B02 (D72). WER da 37,8 % a 5,1 % sulle frasi e 7,2 % sul mix finale (il resto è notazione: «2x» per «due x»). Le durate cambiano, quindi la scena Manim è stata ri-renderizzata sui tempi nuovi (23 s): 129,2 s, oracolo 18/18, −16,2 LUFS. B01 v4 sul mix finale: WER 10,2 %.
- D73 (25/12, «fai tutto il necessario») Versioni inglesi di B01 e B02.
  - **Voce:** stessa voce clonata di Riccardo (consenso 24/12), stesse impostazioni di D72, tempi da Kokoro EN (`am_michael`). `tools/asr_check.py` accetta `ASR_LANG=en` (Whisper in inglese, numeri in parole inglesi). WER sulle frasi: B01 5,2 %, B02 6,2 %; sul mix finale di B01 12,7 %. Gli errori residui sono notazione («E1» per «e one», «2x» per «two x»), più un «e» sentito come «a» in b02en_12.
  - **Semi:** in B01 EN i tre semi 7, 11, 23 hanno dato audio identico, frase per frase. Con durata libera e riferimento il seme non sembra cambiare l'uscita, quindi il best-of-3 qui non serve. B02 EN usa un solo seme. Non verificato se valga anche per le riprese italiane.
  - **B01, stessa timeline dell'italiano:** la voce clonata in inglese è più veloce di Kokoro e sta negli slot italiani. Le frasi 1–12 sono bloccate alle durate IT con `lock_durations.py` (`MAX_OVERFLOW=0.3`: b01en_05 sfora di 0,28 s e b01en_12 di 0,16 s nella pausa). La 13 tiene la sua durata (8,48 s), quindi si allunga solo la chiusura: 163,83 s invece di 162,55 s.
  - **`render.html`:**
    - `?lang=en` traduce testi a schermo, capitoli, parole guida della voce («counterclockwise», «clockwise», «twice», «zero») e separatore decimale.
    - `?zoomdur=162.55` tiene il push-in della camera dell'italiano.
    - `?dry` scrive solo `log.json`, per verificare la timeline prima della cattura.
    - Regressione: il dry run italiano riproduce il log IT identico, 4877 fotogrammi su 4877.
  - **Blender:** si riusano i fotogrammi IT (clone APFS). Ri-renderizzati solo i 6 intervalli del marcatore di orientamento più 4854–4915 (dissolvenza finale e fotogrammi nuovi): 350 fotogrammi, 16 min invece di circa 4 h. `check_blender_layer.py` legge i log in ordine di data, così l'ultimo render di un fotogramma vince.
  - **Risultati:**
    - B01 EN: oracolo 17/17, controllo Blender tutto PASS (proiezione 0,010 px, 0 facce sbagliate), 40 sottotitoli, 4915 fotogrammi, −16,1 LUFS.
    - B02 EN: `B02_LANG=en` in `scene.py` e `finish.py`; oracolo 18/18, 29 sottotitoli, 131,4 s, −16,1 LUFS. Il log italiano di B02 resta identico.
    - Uscite in `studio/evidence/b01/en/` e `studio/evidence/b02/en/`.
  - **Cattura:** con il pannello del browser visibile la cattura dello strato 2D richiede circa 5 min invece di circa 5 h. Nascosto, il browser rallenta la pagina in background.
- D74 (25/12, Riccardo: «vai avanti con i tagli 9:16») Tagli verticali 1080×1920 di B01 e B02, in italiano e inglese.
  - **B01: reframe dell'immagine 3D, impaginazione 2D nuova.** La lastra resta sempre fra x 339–891 e y 303–745 px del fotogramma 1920×1080, quindi basta un ritaglio fisso 1:1 di 1080×780 px da (75, 150), posto a y = 225. Si riusano i fotogrammi Blender del 16:9, senza ingrandimento e senza nuovo render 3D.
    - `render.html?format=vertical` reimpagina tutto il resto: titolo in alto, finestra 3D con bordi sfumati, sottotitoli a 30 px fra la finestra e la scheda, scheda in basso (matrice e parametro a sinistra, determinante a destra, grafico sotto). Le etichette 3D sono riportate nelle coordinate del ritaglio.
    - Il log registra `format.crop_px` e `at_px`, che `finish_b01_vertical.sh it|en` usa per comporre.
    - **Controlli:** il log verticale coincide con quello 16:9 in stato, camera e proiezione su tutti i fotogrammi (4877 IT, 4915 EN); oracolo PASS; 40 sottotitoli senza sovrapposizioni; −16,2 LUFS (IT) e −16,1 LUFS (EN).
    - Il dry run 16:9 dà ancora il log IT identico.
  - **B02: Manim.** Con `B02_FORMAT=vertical` e `-r 1080,1920` il quadro è largo 8 unità e alto 14,2. Formule e testi più larghi del 90 % vengono ridotti, le note di scelta u/dv vanno sopra la derivazione, la frase finale va su due righe.
    - **Controlli:** oracolo 18/18 in entrambe le lingue; 29 sottotitoli; 3875 fotogrammi (IT) e 3941 (EN). Il log 16:9 resta identico.
    - La formula della soluzione dell'esercizio resta su una riga larga il 90 %, perché l'oracolo vuole a schermo esattamente l'espressione di SymPy.
    - Il terzo inferiore resta vuoto, dove le app per telefono mettono i loro controlli.
  - **Uscite:**
    - `studio/evidence/b01/vertical/b01_determinante_negativo_9x16.mp4`
    - `studio/evidence/b01/en/vertical/b01_negative_determinant_9x16.mp4`
    - `studio/evidence/b02/vertical/b02_integrazione_ciclica_9x16.mp4`
    - `studio/evidence/b02/en/vertical/b02_cyclic_integration_9x16.mp4`
  - I PNG dello strato 2D sono stati cancellati dopo la codifica, per lo spazio su disco: si rigenerano in circa 5 min con il pannello del browser visibile.
- D75 (26/12, «Sì, parti») Q27b: tutor nella pagina dei video dell'app.
  - **Come funziona:** pannello sotto il player che segue il punto del video. Mostra capitolo, matrice e det (B01) o le formule esatte sullo schermo (B02) e la frase della narrazione. Offre domande suggerite per il capitolo, una casella per domande libere, i salti ai capitoli e un laboratorio: una matrice propria per B01, e^(ax)·sin/cos(bx) per B02.
  - **Senza modello linguistico:** non ce n'è uno locale installato, e scaricarlo richiede consenso e disco (6,6 GB liberi). Le risposte vengono da 23 schede IT/EN scritte per i video (`tutor/cards.mjs`) o da calcoli eseguiti. Ogni numero delle schede è ricontrollato con numpy (B01) e SymPy (B02). Se nessuna scheda corrisponde, il tutor lo dice, propone domande vicine e cerca nelle fonti dell'account. Le domande aperte restano a Claude con il server MCP (`tutor/mcp.mjs`, ora anche B02 ed EN).
  - **Aggancio:** solo ai render di cui si conosce la timeline: SHA-256 degli 8 MP4 pubblicati di B01/B02, IT/EN, 16:9 e 9:16. Per altri file il tutor non risponde e lo spiega. Il vecchio B01 v2 nell'account demo resta senza tutor.
  - **Nessuno spoiler:** prima del capitolo «Soluzione» il tutor dà un suggerimento al posto della soluzione, che arriva solo su richiesta esplicita.
  - **Test:** `tutor/test_cards.mjs` 20/21 e B05 81/81 (11 nuovi sul tutor: isolamento fra account, CSRF, input non validi, spoiler, file sconosciuto). `tutor/test_tutor.mjs` 19/19. Prova nel browser su desktop e mobile (375 px).
  - **Limite misurato:** il riconoscimento è a parole chiave. Su 20 domande nuove, non usate per tararlo, la prima risposta è giusta 13 volte (criterio 75 % fissato prima: FAIL); la scheda giusta compare fra quelle mostrate 18 volte. Le parole chiave sono state tarate su altre 34 domande (34/34).
- D76 (26/12, «Sì, procedi») Difetti del companion: capelli, camicia, palpebre. Misurati contro la reference con la stessa camera del fit (`avatar/web/evidence.html?task=compare`); prima/dopo in `avatar/evidence/compare/v26/`.
  - **Capelli (groom v4, `hair.js`):**
    - **Problema:** la sagoma era già vicina alla reference (IoU di contorno 0,84 con lo script nuovo `avatar/tools/hair_metrics.py`). Il difetto era l'interno: ricci piccoli e aggrovigliati, effetto «lana d'acciaio».
    - **Modifiche:** meno radici (1143 invece di 1704); boccoli più larghi (raggio 0,85–1,5 cm invece di 0,82–1,22) e più irregolari; fili più raccolti per ciocca (32 invece di 18, raggio del ciuffo 0,20–0,30 cm invece di 0,28–0,40); colore più scuro e caldo; riflesso primario più netto.
    - **Misure:** IoU 0,84 → 0,83. Lunghezza d'onda della trama 42,7 px, uguale alla reference. Luminanza mediana 0,079 → 0,075 (reference 0,067); 90° percentile 0,24 (reference 0,18): restano più chiari.
    - **Prestazioni:** stesso costo, 44,5 contro 42,9 fps con sincronizzazione forzata sull'M1.
  - **Camicia (`build_shirt.py`, `body.js`):**
    - **Modifiche:** pieghe morbide di tensione (diagonali dalle punte del colletto alle ascelle, cadute verticali sotto il petto, 1,5–6 mm); bordo della scollatura e della V rilassato come curva (prima era a dente di sega); fascia sotto il collo stirata. Nel materiale: albedo rosa-lavanda (0,46/0,425/0,46), sheen ridotto, occlusione ambientale del tessuto.
    - **Misure:** mediana del bianco 0,84 → 0,76, come la reference (0,76). Gamma ancora compressa (10°–90° percentile 0,66–0,77 contro 0,61–0,92): il tone mapping ACES dello stage, tarato sul viso, appiattisce i chiari.
    - **Invariata:** la forma del colletto. Dalla sovrapposizione dei contorni è già vicina alla reference.
  - **Occhi (`materials.js`):**
    - **Causa dei «puntini chiari»:** era la sclera vista fra le ciglia. Diagnosi nascondendo in sequenza cornea, ciglia e bulbi (`evidence.html?hide=…`).
    - **Modifiche:** ombra della palpebra superiore nel bulbo, lungo una linea che scende verso gli angoli; ciglia opache con radice piena; sclera grigio-rosa più scura; velo lacrimale tenue e caldo.
    - **Misure:** luminanza della sclera 0,61 → 0,50 (reference 0,40).
  - **Non rifatti:** GLB esportato, video e turnaround video. Il visore, la scheda MCP e l'evidenza statica usano già la versione nuova. Il GLB va riesportato con `web/export.html`.
  - **Restano:** capelli più chiari e lucidi della reference e frangia a tesa compatta; colletto aperto e punte meno verticali; collo e pelle più arancioni; sopracciglia «dipinte»; texture della pelle a scalini nei primi piani macro.
- D77 (26/12, Riccardo: «Sì, riesporta») Riesportati GLB e video del companion con capelli, camicia e occhi di D76.
  - **GLB:** `avatar/build/models/gabriele_companion.glb`, 96,7 MB. glTF-Validator: 0 errori, 3 avvisi (tangenti, come prima). Reimportato in Blender 5.2.6 (armatura a 5 ossa, 53 shape key, azione `speak_test_ai`) e nel visore three.js standard (`evidence/glb/plain_gltf_viewer_sheet.png`). La clip ora usa i tempi attuali di Kokoro (12,0 s; quella vecchia, 13,9 s, era anteriore alla rigenerazione del parlato).
  - **Nuclei dei capelli più spessi solo nel file** (`export.html?core=`, default 2,2; `hairCoreScale` nel file info). Nei visori standard i fili fini diventano linee da 1 pixel, e con i nuclei di D76 si vedeva la pelle di lato e dietro. Il runtime resta a 1. Provato 3,2: i riccioli sembrano corde e il vuoto sulla tempia resta (mancano radici, non spessore). Limite noto: nel visore standard la tempia resta un po' rada di profilo.
  - **Video** (`avatar/evidence/video/`, 1280×720, 30 fps): frase OmniVoice 12,1 s, frase Kokoro 12,1 s, stati 29,0 s, orbita 12 s. Analisi del movimento degli stati: cenno 5,1° a 2,3 Hz, scuotimento 5,6° a 2,3 Hz, come prima. Il controllo A/V del lip-sync non è stato rifatto: tempi e codice della bocca non sono cambiati.
  - Backup dei file vecchi fuori dal repo, nello scratchpad della sessione.
- D78 (26/12, Riccardo: «Migliora in locale», dopo «mi sembra ancora molto finto… sia i movimenti della bocca che in generale le caratteristiche») Labiale v3 e mimica legata alla voce, senza download.
  - **Diagnosi misurata:** con il labiale v2 le labbra interne restavano aperte in mediana 1,31 cm durante il parlato (p90 1,99, massimo 3,11 cm) e i denti superiori si vedevano quasi sempre: una bocca da pupazzo. Per una conversazione normale è troppo (stima mia, nessun dato di riferimento misurato).
  - **Modifiche:** `jawGain` 0,55 e `raiseGain` 0,45 in `buildTrack` (`visemes.js`). Ora mediana 0,74 cm, p90 1,18, massimo 1,60 cm. In `performer.js`, durante il parlato: il volume (envelope) muove un poco testa e sopracciglia; mento, guance e narici seguono mandibola e volume; palpebre meno pesanti (0,12 invece di 0,17).
  - **Controlli:** oracolo A/V su `test_ai` OmniVoice invariato: mediana 35 ms, massimo 117,5 ms su 22 chiusure, soglia 80 ms. Gesti degli stati invariati: cenno 5,1° e scuotimento 5,6° a 2,3 Hz.
  - **Rifatti:** due video parlati, video degli stati, GLB (0 errori). Orbita invariata, perché lì il companion non parla. Prima/dopo in `avatar/evidence/lipsync/mouth_before_after_v3.png`.
  - **Bug trovato e corretto nel corso del lavoro:** a fine frase il nuovo codice leggeva la frase già chiusa e bloccava la registrazione; nel visore avrebbe dato un errore a ogni fine frase.
  - **Limite:** il labiale resta fatto a regole. Per avvicinarsi al realismo dei video indicati da Riccardo (Digital Domain, Google GNM) serve una cattura del movimento da un volto reale: vedi la proposta in STATUS.
  - **Fonti viste:** due video YouTube indicati da Riccardo (un test di chatbot e una sponsorizzazione di Neural4D) e la pagina ScaleSpot: nessuno tratta l'animazione facciale. Hyper3D ChatAvatar: cloud, a pagamento, quindi non usato. Unreal MetaHuman: secondo Epic richiede 32 GB di RAM, quindi non gira su questo M1 da 8 GB.
- D79 (26/12, Riccardo: «Sì, autorizzo» a registrare e analizzare sul Mac un video del suo viso mentre legge, solo per ricavarne il movimento) Labiale v4 calibrato su un volto reale.
  - **Privacy:** video e audio in `avatar/build/private_capture/`, esclusa da git (`.gitignore`) e dalla copia su Drive (`--exclude` in `tools/sync_share.sh`). Nel repo vanno solo statistiche aggregate. Escluso dalla copia anche `avatar/build/.card_token`; la copia già su Drive è stata spostata nel cestino.
  - **Strumenti nuovi:** `avatar/web/record.html` (registrazione con testo da leggere, 36 frasi più una parte libera), `avatar/web/mocap.html` (MediaPipe Face Landmarker già presente in locale, su fotogrammi estratti con ffmpeg: 52 blendshape, posa della testa, geometria delle labbra), `avatar/tools/mocap_compare.py` (statistiche durante il parlato), parametro `?lip=` di `companion.html` per la taratura.
  - **Dati:** registrazione di 44 s (pausa iniziale e frasi 1–5); 27,6 s di parlato analizzati. Il companion è misurato con lo stesso strumento sul proprio video.
  - **Taratura** (tre prove A, B, C; scelta C): `jawGain` 0,6, curva di contrasto `jawGamma` 2,2 (`jawRef` 0,35), `puckerGain` 3, `funnelGain` 0,25. Mentre parla: sorriso quasi nullo, movimento della testa continuo, sopracciglia dimezzate, circa 15 battiti al minuto.
  - **Risultati, umano → companion:**
    - varco labiale/distanza occhi p10/50/90: umano 0,011/0,037/0,121; v3 0,021/0,119/0,174; v4 0,010/0,041/0,123.
    - pucker p90: umano 0,58; v3 0,10; v4 0,34.
    - funnel p90: umano 0,04; v3 0,13; v4 0,08.
    - sorriso: umano 0,00; v3 0,12; v4 0,05.
    - deviazione della testa (beccheggio/rollio): umano 2,1°/1,6°; v3 0,8°/0,2°; v4 2,0°/1,4°. Lo yaw umano (8,8°) non è usato, perché Riccardo leggeva un testo a lato.
  - **Controlli:** oracolo A/V mediana 37,5 ms, massimo 117,5 ms su 22 chiusure (soglia 80 ms, pass); varco massimo alle bilabiali 0,11 mm. Gesti degli stati invariati. GLB 0 errori. Prima/dopo in `avatar/evidence/lipsync/mouth_before_after_v4.png`.
  - **Limiti:**
    - È una taratura statistica su circa 30 s di un solo parlante che legge, non un labiale imparato suono per suono: per quello servono la registrazione completa e l'allineamento dei fonemi (non ancora fatto).
    - La variabilità delle sopracciglia misurata sul companion resta 0,044 contro 0,013 e non scende riducendo i comandi: probabilmente è rumore di misura sulle sopracciglia «dipinte».
    - Velocità del labbro p90 1,19 contro 0,77.
    - Su 12 s il conteggio dei battiti non è affidabile.
- D80 (26/12, Riccardo: «il render è ancora un fantoccio, voglio renderlo più umano possibile», poi «fai quello più necessario», «è molto inespressivo, sembra un ebete») Render e espressività del companion.
  - **Pelle:** `tools/skin_texture.py`, texture v2 `build/tex/skin_albedo_v2.png`.
    - Fuori dal viso il colore era piatto: ora ha grana presa da tasselli di pelle pulita della reference.
    - Il viso è «de-illuminato»: era circa il 10 % più chiaro della pelle intorno e dava una banda sulla guancia.
    - Occhiaie schiarite.
    - Shader: `specularIntensity` 0,24 → 0,50, `roughness` 0,68 → 0,56, pori più marcati, diffusione più ampia.
  - **Sopracciglia vere:** `web/js/avatar/brows.js`, 1.440 peli 3D sulle zone scure della reference. Sono skinnati e portano le 53 espressioni della testa; lo strato dipinto ora fa solo da ombra.
  - **Luce:** principale più alta, laterale e calda; luce di riempimento ridotta; ombre morbide (raggio 16). Colore medio della pelle entro il 4 % della reference (`tools/skin_tone.py`).
  - **Espressività** (misurata con MediaPipe su reference, companion e Riccardo):
    - palpebre meno chiuse e simmetriche (la sinistra era 0,19 contro 0,07);
    - esterno delle sopracciglia sollevato invece dell'interno, che dava un'aria preoccupata;
    - sorriso caldo a riposo e moderato mentre parla.
  - **Bug corretti:**
    - un trascinamento nel pannello durante la registrazione muoveva la telecamera: ora i controlli sono disattivati in cattura;
    - colori per vertice delle sopracciglia fuori dall'intervallo nel GLB (33.204 errori, poi 0).
  - **Rifatti:** quattro video e GLB (0 errori).
  - **Limiti onesti:** con un modello statistico del volto, un'immagine AI e un rendering in tempo reale il risultato resta una CGI curata, non un umano vero. Le fonti studiate (Renderpeople, CGTrader, TurboSquid, Digital Domain) ottengono il realismo da scansioni di persone reali e rendering offline. La barra scura di profilo è la frangia, non le sopracciglia.
  - **Fonti studiate su richiesta di Riccardo:**
    - leggibili: video YouTube (cbBrFfYjOig, yjxYOIu2NUg, ALJ4GBj_64o, Iwf8S70CbY8), Park e DeSouza 2004, Kung e Liang 2025, MIT News 2024, tesi MIT di Qi He 2020;
    - non accessibili: ResearchGate 3961962 (403) e Remondino 2006 (errore di certificato).
- D81 (26/12, Riccardo: «migliora la grafica del connettore… design apple… vedi i vari bug») Scheda inline in stile Apple (`web/card.html`, `web/js/card.js`), dalla skill awesome-design-md (apple).
  - **Stile:** un solo colore d'azione blu (#0066cc / #2997ff); testo a 17 px; raggi 18 / 11 / pillola; linee sottili invece dei bordi; unica ombra sotto l'avatar; pressione con scala 0,95.
  - **Controlli:** icone circolari con etichette accessibili, pulsante «Ascolta» a pillola, linea di avanzamento sotto il testo, chip di stato smerigliato, tema scuro, avatar 4:3 su telefono, inquadratura con tutti i capelli.
  - **Bug:** la scheda cercava per 4 minuti un audio mancante; ora si ferma subito e mostra «Solo testo».
  - **Verifiche:** simulatore dell'host chiaro, scuro e a 375 px; tutti i controlli provati; protocollo 26/26. Prove in `avatar/evidence/mcp/host_sim_card_d81_*.jpg`.
- D82 (26/12, Riccardo: connettore su GitHub installabile su altri dispositivi; «se richiamo gabriele inizia a parlare da solo»; «/gabriele… includi gabriele anche in council»)
  - **Avvio automatico (opt-in di Riccardo):** `set_gabriele_companion` con `autoplay`, impostazione in `build/companion_settings.json`. Se l'host blocca l'audio la scheda chiede un tocco; nel simulatore parte da sola.
  - **`gabriele_perspective`:** nuovo strumento MCP, ricerca BM25 locale (radici di 6 lettere e qualche sinonimo) su G01–G14, P01–P14 e passi del metodo M01–M12, sempre con ID e file. La «rete neurale» è Claude ancorato a queste basi; nessun modello scaricato.
  - **Plugin Claude Code** `gabriele-companion` (`.claude-plugin/`, marketplace `neurocinema`, validato): connettore, skill `/gabriele` (`skills/gabriele`) e agente `council-gabriele` (`agents/`).
  - **Su questo Mac, con il consenso esplicito di Riccardo alla configurazione globale:** `/gabriele` in `~/.claude/skills/gabriele`, agente in `~/.claude/agents/council-gabriele.md`, riga aggiunta al roster di `~/.claude/skills/council/SKILL.md` (membro opzionale, non in `--full` né nei triadi). Backup del roster nello scratchpad.
  - **Runtime separato** (`GABRIELE_RUNTIME`, predefinito `~/.neurocinema/companion`): build e three.js fuori dalla cache del plugin; `tools/companion_setup.sh` scarica da una release privata e da npm. Provato in una copia con soli file tracciati più il pacchetto runtime (28 MB): avatar caricato.
  - **In attesa del consenso:** caricare il pacchetto runtime (contiene fit e texture derivati dalla reference) come asset di release nel repository privato.
- D83 (26/12) Visibilità del repository.
  - **Correzione di D67:** `rickpic/neurocinema` è pubblico dalla creazione (24/12 20:40, evento PublicEvent), non privato come scritto in D67. L'errore di registrazione è di Claude.
  - **Scelta di Riccardo:** «Lascia pubblico».
  - **Conseguenza:** il pacchetto runtime del companion (fit e texture ricavati dalla reference) NON va in una release del repository finché Riccardo non autorizza esplicitamente la pubblicazione pubblica di quei materiali. Restano esclusi da git reference, render, registrazioni e dati dell'app.
