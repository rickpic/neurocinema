# NeuroCinema / Personal Knowledge Cinema
## Dossier cumulativo di progettazione — v0.2, 23 dicembre 2026

**Stato:** discovery e ricerca teorica; non costituisce il prompt definitivo né una specifica pronta per implementazione. Stima indicativa di maturità complessiva: 30%. Nessuna integrazione software nuova è stata eseguita in questa fase.

## 1. Visione, requisiti e decision ledger

Il sistema genera contenuti audiovisivi educativi originali, scientificamente accurati, artisticamente ambiziosi e personalizzati. Il prodotto finale può essere un generatore su richiesta, una libreria/feed privato, un ambiente di studio o una combinazione: l'interfaccia non è ancora una decisione irreversibile. La qualità artistica non è subordinata alla facilità di implementazione. I contenuti devono risultare desiderabili per la curiosità e la comprensione, senza ottimizzare compulsione, sessioni infinite o perdita di controllo.

| ID | Stato | Decisione / requisito | Evidenza / condizione di riesame |
|---|---|---|---|
| D01 | confermato | Minimo due account, Gabriele e un amico, con memoria, obiettivi e progressi distinti | Richiesta esplicita; isolamento account da verificare |
| D02 | confermato | Uso durante studio, esplorazione e momenti liberi | Risposte discovery 1 |
| D03 | confermato | Scelta argomenti utente + AI + scoperta guidata dagli interessi | Discovery 1–2 |
| D04 | confermato | Fonti proprie per studio; ricerca autonoma per discovery | Discovery 2 |
| D05 | confermato | Video originali, riuso selettivo dei contenuti generati, qualità variabile senza sacrificare la qualità minima | Discovery 2–3 e richiesta esplicita |
| D06 | confermato | Stile secondo la materia, italiano e inglese, dialoghi con personaggi originali | Discovery 1–3 |
| D07 | confermato | Tutor contestuale, approfondimenti, mappa delle conoscenze, simulazioni e immersione | Discovery 2–3 |
| D08 | confermato | Memoria dettagliata di conoscenze, errori, preferenze, interessi e obiettivi a lungo termine | Discovery 2–3 |
| D09 | confermato | Libertà nel feed; più rigore e correzione delle lacune in studio | Discovery 3 |
| D10 | confermato | Possibile evoluzione scientifica o startup; non obbligatoria | Discovery 2 |
| D11 | confermato | Nessun limite arbitrario alla documentazione definitiva per Claude; prima ricerca e progettazione | Richieste esplicite |
| D12 | confermato | Animazioni matematiche e scientifiche anche molto complesse; es. orientazione e determinante negativo | Richiesta esplicita |
| D13 | requisito aspirazionale | Nessuna spesa software/API aggiuntiva obbligatoria | Hardware, elettricità, quote Claude e licenze da verificare; zero costo totale non garantibile |
| D14 | proposta | Motore produttivo separato dal viewer; modello semantico comune per video e simulazione | Confrontare con pipeline più semplice |
| D15 | proposta | Asset condivisi solo se non privati e autorizzati; dati e job personali isolati | Threat model, licenze, test accesso incrociato |
| D16 | proposta | TRIBE v2 esclusivamente modulo sperimentale, mai misura autonoma dell'apprendimento | Verificare licenza corrente, fattibilità, valore predittivo incrementale |
| D17 | aperto | Hardware, OS, accesso Claude Code, requisiti di latenza, spazio disco | Audit prima di specifica eseguibile |
| D18 | aperto | Scelta interfaccia e topologia di deployment | Prima dimostrazione end-to-end con due account |
| D19 | proposta | Separare prestazioni tecniche, qualità artistica, coinvolgimento volontario e learning outcomes | Definire rubriche, baseline e validazione |

Metodo di lavoro: applicare la skill allegata project-architect (SKILL.md ispezionato): decision ledger, assunzioni esplicite, alternative, criteri osservabili, vertical slice, test e review avversariale prima dell'handoff. Non iniziare implementazione durante discovery senza richiesta.

## 2. Esperienza di apprendimento

Modalità: Discovery, Mastery, Connection, Retention, Research. Esperienze Watch (video), Explore (simulazioni), Understand (tutor). Oggetti didattici riusabili: fonte, concetto, prerequisiti, affermazioni con provenance, scene, video, esercizi, quiz, simulazione, collegamenti e tutor contestuale. Profondità graduata: hook, intuizione, formalizzazione, dimostrazione, applicazione, ricerca. Durate adattive, non limiti rigidi.

Modello studente proposto: distinguere esposizione, riconoscimento, recall, comprensione, applicazione, trasferimento, ritenzione; conservare evidenze e incertezza, mai equiparare visualizzazione a padronanza. Separare obiettivi, conoscenza generale, stato studente, eventi e preferenze. BKT/pyBKT, FSRS, NetworkX e Graphiti sono candidati da verificare; non necessari tutti. Raccomandazione orientata a progresso, readiness, rilevanza, rischio oblio, serendipità e costo di produzione; non watch time. Preferire baseline semplici prima di bandit e modelli complessi. Fonti e profili distinti per account; cancellazione/esportazione individuali; nessun accesso al materiale privato dell'altro senza permesso.

## 3. Mappa tecnologica preliminare (candidati, non dipendenze approvate)

- Generazione deterministica: Blender/bpy, Manim, NumPy, SciPy, SymPy, PyVista, ParaView, MuJoCo; Blender MCP solo se utile e autorizzato.
- Cinema e compositing: HyperFrames (https://github.com/heygen-com/hyperframes), Remotion, FFmpeg, OpenTimelineIO, OpenColorIO, OpenEXR. Confrontare soluzioni in base a licenza, piattaforma, qualità e manutenzione.
- Generazione neurale opzionale: ComfyUI, Wan, LTX, modelli di immagine e 3D (TRELLIS, Hunyuan3D). Verificare ogni checkpoint, licenza, GPU/VRAM, tempi e fallback CPU. Mai affidare formule, geometrie o dati scientifici critici alla sola diffusione.
- Asset: Poly Haven, asset procedurali e Infinigen; registrare provenienza, versione, licenza, attribuzione.
- Audio: Kokoro, Chatterbox, ACE-Step, WhisperX, Pedalboard, Freesound; verificare italiano/inglese, licenze e hardware. Voce sintetica originale; no impersonificazione ingannevole.
- Interattività: Three.js, glTF, React Three Fiber, H5P, PhET come riferimento pedagogico. Nessuna dipendenza obbligatoria finché non confrontata.
- Sistemi didattici da studiare: Code2Video, PIVOT, Manimator, Math-To-Manim, Manim Voiceover, NotebookLM, VideoTutor. Le funzionalità menzionate in conversazioni precedenti sono piste di ricerca, non verifiche di installazione.
- Ricerca: TRIBE v2, modelli saliency e behavioral tests. TRIBE non misura direttamente apprendimento né attività individuale. Licenza non commerciale riportata nella documentazione precedentemente discussa: da riconfermare prima dell'integrazione.

Architettura proposta: fonti -> grounding/claim graph -> obiettivo didattico -> semantic scene model -> shot/timeline compiler -> renderer adapters -> compositing/audio -> QA -> MP4, simulazione, fonti e quiz -> evidenze di apprendimento. Claude pianifica e genera codice, i tool deterministici eseguono e validano. Caching content-addressed, rigenerazione selettiva, versionamento, job cancellation e limiti di risorse. Non imporre multi-agent se un singolo orchestratore + funzioni è sufficiente. Nessun paid endpoint senza consenso.

## 4. Dossier 01: neurocinematografia e cinema programmabile

### 4.1 Letteratura e implicazioni, verifica del 23 dicembre 2026

| Fonte | Tipo e risultato pertinente | Implicazione proposta / limite |
|---|---|---|
| Candan Şimşek et al. (2026), Sustained attention in learning, https://www.nature.com/articles/s41599-026-06917-6 | Integrazione teorica di film cognition e video educativi; abstract consultato, apertura integrale non riuscita | Studiare regia per l'attenzione; non prova superiorità di un prodotto |
| Bruckert, Christie, Le Meur (2023), https://doi.org/10.3758/s13428-022-01949-7 | Dataset gaze + editing; associazioni tra montaggio e distribuzione dello sguardo | Calibrare un valutatore di salienza, non misurare comprensione |
| Dataset, https://github.com/abruckert/eye_tracking_filmmaking | Frame iniziali/finali, mappe di fissazione e salienza, annotazioni; CC BY 4.0 dichiarata; clip da richiedere | Valutare disponibilità e diritti separatamente per video e annotazioni |
| Magliano & Zacks (2011), https://doi.org/10.1111/j.1551-6709.2011.01202.x | Studio comportamentale e fMRI: discontinuità di azione più influenti sui confini degli eventi di discontinuità spazio-temporali | Tagli semanticamente motivati; trasferimento alla didattica da testare |
| Tversky et al. (2002), https://doi.org/10.1006/ijhc.2002.1017 | Principi di congruenza e comprensibilità delle animazioni | Il movimento deve corrispondere al cambiamento concettuale |
| Berney & Bétrancourt (2016), https://doi.org/10.1016/j.compedu.2016.06.005 | Meta-analisi, beneficio medio delle animazioni con moderatori | Non ogni animazione supera un buon diagramma statico |
| Dehghanian et al. (2026), https://doi.org/10.1016/j.cviu.2026.104872 | Survey di camera trajectory generation; abstract/anteprima | Confrontare regole, ottimizzazione, ML e ibridi |
| Lino, https://sites.google.com/site/christophelino/research | Toric Space: riduzione dimensionale in problemi di composizione camera | Generalizzare da personaggi a oggetti scientifici; non assumere applicabilità universale |
| Galvane et al., Continuity Editing for 3D Animation, https://team.inria.fr/imagine/files/2014/11/continuitystyle.pdf | Abstract: montaggio con programmazione dinamica e penalità di continuità | Aggiungere vincoli didattici al costo di editing; testo integrale non esaminato in questa fase |
| Pueyo et al., CineMPC, https://arxiv.org/abs/2401.05272 | Controllo di posa e parametri intrinseci (zoom, fuoco) con MPC, codice ROS | Generalizzare controlli a camere virtuali; non importare robotica inutilmente |
| DeepGaze, https://github.com/matthias-k/DeepGaze | Modelli PyTorch di salienza e scanpath; DeepGaze III usa storia delle fissazioni | QA opzionale; per video considerare baseline temporali, non semplicemente frame indipendenti |
| Cheah et al. (2022), https://doi.org/10.1177/20592043221134392 | Review 95 articoli/154 esperimenti, risultati dipendenti dal task; musica spesso sfavorevole nei compiti difficili/verbali | Audio adattivo; silenzio o musica attenuata durante passaggi densi |
| de la Mora Velasco et al. (2023), https://doi.org/10.1177/03057356231153070 | Meta-analisi 47 studi, effetto medio piccolo positivo d=0.314 | Non contraddizione automatica: contesti, outcome e timing differenti; test A/B |
| Serrano et al. (2018), https://arxiv.org/abs/1806.04924 | Editing e segmentazione in video VR; disallineamento ROI influenza esplorazione | In ambienti immersivi, guidare senza imporre camera; evitare disorientamento |

Questa è una ricerca mirata, non revisione sistematica PRISMA. Le fonti sono distinte da ipotesi e requisiti progettuali; nessun risultato sperimentale proprio.

### 4.2 Grammatica audiovisiva cognitiva proposta

Separare obiettivo concettuale da scelta estetica: focal reveal (selezione), scale journey (scala), structural morph (trasformazione), invariant highlight (identità), counterfactual split (confronto), exploded system (scomposizione), causal flow (meccanismo), prediction pause (previsione), symbol–reality bridge (formalizzazione), temporal compression/expansion (tempo), misconception reveal (correzione). Questi sono nomi di pattern progettuali non validati singolarmente.

Formalizzare shot con: learning objective, target entity, screen-space ROI, mandatory_visible_entities, protected_text, focus target, motion trajectory, timing, safe areas, source claim IDs, invariant constraints, audio cues e rationale. Renderer deve preservare identificatori semantici, coordinate, unità e legende. Separare camera movimento da moto scientifico; usare ortografia per geometria metrica, prospettiva per contesto. Nessun cut attraverso un passaggio critico se impedisce di seguire la trasformazione. Tagli possono enfatizzare cambi concettuali, da verificare. Preferire leggibilità a DOF, bloom o particelle che oscurano informazioni.

Camera planner: generare candidati, eliminare quelli che occludono informazioni/violano vincoli, poi ottimizzare qualità visiva, continuità, composizione e timing. Possibile costo su cammino di shot: somma utilità per shot meno penalità di transizione. Regole semplici, spline e verifica screen-space prima di MPC o apprendimento. Nessuna promessa di equivalenza a cinematografia umana.

Audio: tracce separate narrazione, musica, SFX; sincronizzare cue a eventi; ridurre la musica sotto la voce; lasciare pause per formule e ragionamento; preferire niente liriche durante spiegazioni verbali; mantenere caption e trascrizione; evitare lampeggiamenti e sovrastimolazione. Testare intelligibilità e preferenza indipendentemente da risultati di apprendimento.

### 4.3 Caso benchmark matematico: determinante negativo

Matrice finale A = diag(-1, 2). det A = -2; area raddoppiata, orientazione invertita. Cammino A(t)=diag(1-2t,1+t) per t in [0,1]. det A(t)=(1-2t)(1+t). A(0)=I, A(1/2)=diag(0,1.5) ha rango 1, A(1)=A. Un cammino continuo di matrici reali da I a una matrice a determinante negativo deve attraversare det=0 (continuità del determinante e teorema dei valori intermedi). La particolare traiettoria è scelta narrativa, non unica.

Storyboard: (1) quadrato orientato con base e1,e2 e freccia di percorrenza; hook «Come può un'area diventare negativa?» (2) confronto area geometrica e area orientata; (3) trasformazione di griglia, quadrato, vettori, marcatori e colore sincronizzata dalla stessa A(t); (4) rallentare vicino a t=.5, mostrare collasso su retta e det=0; (5) riapertura sul lato opposto con orientazione invertita, det=-2; (6) confronto con rotazione di 180 gradi, det=+1; (7) esercizio di trasferimento con matrice diversa.

Visual design: ambiente tridimensionale opzionale, piano ortografico per dimostrazione, ombre e luci che non alterano la percezione dell'area; numeri/etichette nitidi in compositing; niente illusione di inversione prodotta soltanto da camera. Sound design: transizione sonora discreta al collasso, voce e formule prevalenti. Modalità interattiva: slider t e controllo degli elementi di A, distinguere orientazione positiva, negativa e singolarità; nessuna freccia orientata non degenere quando area zero.

Oracoli e acceptance: testare A(t) ai tre tempi, coordinate dei vertici, area assoluta da shoelace e determinante, segno dell'area orientata, rank al collasso, posizione di origine, identità visiva delle basi e coerenza della camera. Render MP4 vero e progetto riproducibile con fonte e report. Verifica visiva manuale della leggibilità; tutor deve spiegare differenza tra riflessione e rotazione. Test di apprendimento: prevedere segno/area per nuova matrice e spiegare necessità di attraversare singolarità nel cammino. Stato: caso definito teoricamente, non renderizzato né testato con studenti.

### 4.4 QA e valutazione della regia

Hard gates: accuratezza matematica, tracciabilità delle affermazioni, leggibilità, visibilità dei target, sincronizzazione, audio intelligibile, assenza di artefatti gravi, diritti e isolamento dati. Soft scores separati: composizione, originalità, coerenza, ritmo, impatto estetico, curiosità volontaria. Learning outcomes: comprensione, recall ritardato e transfer. Non compensare un errore scientifico con una grafica migliore. Saliency e TRIBE sono feature sperimentali, non verità su attenzione o apprendimento. Confronti A/B con contenuto, durata e narrazione comparabili; registrare esposizione e confondenti; usare topic differenti e controbilanciamento quando appropriato per evitare carryover. N=2 per uso personale non consente conclusioni generalizzabili.

## 5. Rischi e prossimi dossier

- R01: infrastruttura o modelli eccessivi rispetto all'hardware. Audit e profili degradabili, senza degradare silenziosamente la qualità richiesta.
- R02: qualità grafica generica. Benchmark artistici, style bible, animatic, revisione iterativa e confronti umani.
- R03: errori scientifici mascherati dalla qualità. Oracoli e claim grounding, stop on failure.
- R04: leakage tra account. Auth, ownership, authorization per fonti, video, job, memoria, cache, export/delete; test negativi a due utenti.
- R05: copyright/licenze, dipendenze non mantenute, modelli non commerciali. Registry di licenze di codice/pesi/asset separati, pin e sandbox.
- R06: motivazione manipolativa o proxy neurali inappropriati. Sessioni controllate dall'utente, no obiettivi di compulsione, validazione comportamentale.
- R07: costo zero interpretato come promessa assoluta. Nessuna API pagante obbligatoria; verificare costi reali, limiti e computazione.
- R08: prompt monolitico inefficiente. Pacchetto finale modulare, indice, ADR, schema, test, skill e istruzione di avvio.

Da approfondire: (01) completamento neurocinematografia, colore, animazione e sound-image; (02) curiosità e apprendimento; (03) cinema programmabile e generativo: studio di repository, licensing e benchmark; (04) audio e voci; (05) memoria e multi-account; (06) ranking e curriculum; (07) simulazioni/tutor; (08) esperimenti, architettura e readiness per Claude. Non è stato creato il prompt definitivo. 
