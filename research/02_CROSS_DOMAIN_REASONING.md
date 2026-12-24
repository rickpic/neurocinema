# Metodo di ricerca trasversale e profilo operativo del committente

Versione 1.1 — 23 dicembre 2026. Documento normativo per il metodo di discovery, subordinato a CLAUDE.md, ai requisiti confermati, alla sicurezza e alle autorizzazioni. Non è un elenco di funzionalità da implementare. È una specifica del modo in cui cercare, valutare e trasferire conoscenza. Funziona anche in un account Claude privo di memoria delle conversazioni precedenti.

## 1. Come ragionare per questo committente

Il committente desidera un approccio interdisciplinare, ambizioso, tecnico-scientifico, evidence-first e orientato a risultati realmente utilizzabili. Non cerca una raccolta di link, un tutorial introduttivo, una copia di un prodotto esistente o un insieme di API collegate senza comprensione. Vuole capire i meccanismi, i limiti, le alternative e come trasformare una soluzione esistente in una soluzione più generale o migliore. Preferisce profondità dove cambia la qualità del risultato, non complessità fine a se stessa. Il costo aggiuntivo monetario dovrebbe essere zero ove fattibile; dichiarare sempre limiti di hardware, tempo, elettricità, storage, quote e licenze. L'ambizione è alta, ma non autorizza promesse infondate.

Preferenze operative esplicite:
- Approccio da ricercatore e ingegnere: teoria, primi principi, fonti primarie, formalizzazione, esperimento, implementazione, misurazione, iterazione. Non sostituire la validazione con il linguaggio specialistico.
- Polymath: cercare strutture comuni fra domini diversi, inclusi campi che il committente non ha ancora nominato. Distinguere analogia strutturale da semplice somiglianza semantica.
- Preferire risultati riproducibili, benchmark forti, confronto con baseline competitive, limiti espliciti e decisioni reversibili. Non confondere una demo promettente con una tecnologia matura.
- Dare priorità a strumenti gratuiti, open source o eseguibili localmente quando adatti; valutare anche progetti proprietari come riferimento funzionale, non dipendenza obbligatoria. Non equiparare open weights, open source, licenza non commerciale e servizio gratuito.
- Non fermarsi al prodotto ovvio. Studiare paper, sorgenti, esempi professionali, benchmark, standard, repository di ricerca, plugin, workflow, dataset, brevetti e strumenti di settori adiacenti o lontani. I brevetti sono prior art, non prova di efficacia né autorizzazione a utilizzare un'invenzione.
- Riusare algoritmi e componenti compatibili prima di reinventarli; migliorare o sostituire ciò che non soddisfa i requisiti. Non imporre una piattaforma complessa se un workflow minimo funziona.
- Spiegare cosa, perché, come, quando e con quali limiti una soluzione è utile. Il committente non deve scegliere fra decine di librerie senza una raccomandazione motivata.
- Interagire in italiano; codice e riferimenti tecnici possono essere in inglese. Non ripetere domande già risolte. Se manca un dato non essenziale, dichiarare una default reversibile e procedere. Solo domande bloccanti ad alto impatto.
- Dossier cumulativo, aggiornamenti di stato, decisioni con evidenza, report dei test e blocchi reali. Nessun limite arbitrario di lunghezza dei documenti, ma caricamento selettivo del contesto e conclusioni operative concise. Evitare ricerca perpetua: usare stop rule e passare a spike e slice verificabili.

Questo profilo non contiene credenziali, preferenze private estranee al progetto o informazioni necessarie per identificare l'altro utente. Non assumere che l'amico abbia gli stessi interessi o lo stesso livello di Gabriele; i due profili sono separati. Le preferenze del committente orientano il processo di costruzione, non costituiscono automaticamente il modello didattico di ogni utente.

## 2. Protocollo di ricerca a partire dalla funzione, non dal prodotto

Applicare a ogni capacità centrale e a ogni problema tecnico non banale, in proporzione al suo impatto. Il discovery lead può delegare singole ricerche se dispone di subagent realmente eseguibili, ma resta responsabile della sintesi. Non creare agenti solo nominali.

1. Scomporre il requisito in funzioni osservabili e variabili controllabili. Esempio: 'video bello' non è una funzione; distinguere leggibilità, composizione, movimento, continuità, materiali, luce, qualità vocale, sincronizzazione, arco narrativo, accuratezza e risposta del discente.
2. Formulare il problema in termini astratti: input, output, vincoli, stato, costo, invarianti, failure mode, criterio di successo. Rimuovere temporaneamente i termini 'educazione', 'AI' e 'video' se limitano lo spazio di ricerca.
3. Cercare nel dominio diretto: prodotti comparabili, librerie, paper recenti e lavori fondativi. Risalire dalle review alle fonti primarie, dai progetti ai componenti upstream, dalle citazioni alle famiglie di algoritmi.
4. Cercare deliberatamente in domini adiacenti e lontani che risolvono lo stesso sottoproblema. Usare termini tecnici alternativi (es. camera placement, visibility constraints, active perception, trajectory optimization, shot continuity). Per una scelta critica esplorare almeno un dominio distante motivato e due alternative credibili, compresa non adozione; se non emerge alcun trasferimento utile, registrarlo senza inventarlo. Non limitarsi ai settori elencati sotto.
5. Estrarre il meccanismo trasferibile: rappresentazione, algoritmo, contratto, metrica, proprietà o workflow. Separarlo dall'hardware, UI, dati, obiettivo e assunzioni specifiche del dominio sorgente. Verificare che il trasferimento sia legittimo e tecnicamente plausibile.
6. Formulare un adattamento concreto: ciò che si conserva, ciò che si elimina, ciò che cambia, adapter e dipendenze, licenze, rischio di mismatch, costo e benchmark. Identificare quando una baseline semplice è superiore.
7. Considerare composizioni fra meccanismi complementari: ad esempio planner di camera + vincoli pedagogici + controllo della leggibilità; non accumulare strumenti ridondanti. Cercare sinergie e incompatibilità, non solo addizioni.
8. Cercare attivamente controevidenze, failure modes, issue, limiti e comparazioni indipendenti. Se non si può aprire una fonte o repository, marcarlo come lead non verificato. Mai presentare una congettura come risultato.
9. Verificare con spike minimi autorizzati, output visibili, baseline e criteri falsificabili. Registrare risultati e ragioni per adottare, adattare, differire o scartare. Non riscrivere un sistema complesso solo per poter dire che è originale.
10. Chiudere la ricerca quando il prossimo passo è sufficientemente giustificato e testabile; riaprire solo se emergono evidenze o fallimenti che cambiano la decisione. La ricerca laterale avanzata non deve bloccare ogni slice. Applicare stop rule del backlog.

## 3. Mappa di esplorazione trasversale (semi, non confini)

| Problema astratto | Domini da esplorare | Meccanismo candidato | Possibile trasferimento / criterio di verifica |
|---|---|---|---|
| Inquadrare soggetti in movimento e mantenere visibilità | Droni cinematografici, robotica, controllo ottimo, giochi | Model predictive control, constrained trajectory planning, occlusion avoidance | Camera virtuale in Blender con vincoli compositivi, leggibilità e continuità; confrontare con spline/target tracking |
| Scegliere una rappresentazione visiva | Visualizzazione scientifica, cartografia, data journalism, imaging medico | Level of detail, focus+context, multiscale representation | Mostrare geometria senza distorsioni fuorvianti; test su oggetti e scale |
| Preservare identità durante un morph | Computer graphics, mesh processing, CAD, animazione, grafi | Correspondence, interpolation, deformation constraints | Griglia/vettori/matrice con oracolo matematico; non interpolare arbitrariamente i pixel |
| Montare con continuità | Film editing computazionale, game cutscenes, storytelling, scheduling | Shot grammar, EDL, dynamic programming, constraint optimization | Montaggio con confini semantici e intervalli protetti; baseline a regole |
| Sincronizzare voce e animazione | Forced alignment, dubbing, karaoke, lip sync, accessibilità | Word timing, phoneme alignment, event anchors | Scene dipendenti da beat semantici e timestamp, test IT/EN |
| Far convivere voce, musica ed effetti | DSP, DAW, broadcast, audio dei videogiochi | Sidechain ducking, buses, stems, loudness, adaptive music | Mix intelligibile, controlli misurabili e ascolto umano; non massimizzare intensità |
| Generare forme corrette a basso costo | CAD, procedural graphics, scientific computing, game asset pipelines | Parametric models, instancing, geometry nodes | Asset verificabili, caching e minori costi; confrontare generazione neurale e procedurale |
| Tradurre intento in artefatti eseguibili | Compilatori, DSL, build systems, film pipeline, workflow engines | IR, graph execution, type checking, deterministic builds | SceneSpec e render graph, invalidazione locale e riproducibilità |
| Selezionare un contenuto adatto | Tutoring systems, bandits, curriculum learning, recommender, controllo adattivo | Knowledge tracing, uncertainty, learning progress, exploration | Policy non compulsiva, valutare transfer/retention e cold start |
| Preservare conoscenza e contesto nel tempo | Event sourcing, temporal knowledge graphs, epistemic modeling, retrieval | Provenance, versioning, confidence, event logs | Profilo separato per account, stime tracciabili e correggibili |
| Misurare qualità e trovare regressioni | Software testing, rendering pipelines, perceptual metrics, psychometrics | Golden scenes, property tests, human rubric, comparative tests | Accuratezza hard gate e revisione artistica separata |
| Ridurre compute senza peggiorare la resa | Distributed build, VFX render farms, ML serving, databases | Caching, job scheduling, batching, progressive preview | Pre-render economico, artifact hash, cache isolata e risorse limitate |

Le piste non sono dipendenze approvate o risultati nuovi verificati. Per ogni nuova funzione, genera nuovi domini sorgente pertinenti invece di limitarti a questa tabella. Non usare il cross-domain come giustificazione per integrare hardware non necessario o tecniche senza vantaggio.

## 4. Esempio svolto: dalla cinematografia dei droni alla visualizzazione scientifica

**Problema diretto:** produrre inquadrature di una trasformazione geometrica o di un fenomeno fisico, mantenendo gli elementi scientificamente rilevanti visibili e una regia fluida.

**Astrazione:** trovare una traiettoria di camera c(t) e parametri ottici tali da preservare composizione, visibilità, scala interpretabile e fluidità, soggetti a vincoli scientifici e di produzione.

**Ricerca laterale:** la cinematografia autonoma mediante droni affronta un problema analogo: controllare camera e soggetti in movimento sotto vincoli. CineMPC (pista già presente nel dossier, https://arxiv.org/abs/2401.05272) è un esempio; Toric Space, montaggio computazionale e camera control dei videogiochi sono piste complementari. Cercare anche alternative e lavori successivi, verificare sorgenti e licenze prima di adozione.

**Estrazione:** planning, costo compositivo, visibility constraints, controllo della posa e dei parametri ottici. Non serve importare ROS, pilotaggio, sensori, hardware o vincoli aeronautici nel prodotto.

**Trasferimento:** in Blender i soggetti possono essere vettori, superfici, particelle, molecole, etichette. Vincolare loro posizione sullo schermo, occlusioni, proiezione e leggibilità; usare ortografia quando serve preservare la percezione geometrica; sincronizzare i cambi camera con gli eventi semantici della spiegazione. L'effetto estetico non deve suggerire proprietà matematiche false.

**Test:** sul benchmark determinante negativo confrontare (A) camera ortografica statica, (B) semplice camera su spline e (C) ottimizzazione vincolata, se giustificata. Misurare occlusioni, leggibilità, stabilità del frame, correttezza della proiezione e valutazione umana della regia. Verificare determinante, rango e orientazione a prescindere dal renderer. Nessuna promessa che C sia superiore: può vincere A o B. La ricerca è utile anche se conclude non adozione.

**Generalizzazione del metodo:** per ogni nuovo problema chiedere 'chi, fuori da questo settore, deve risolvere la stessa funzione sotto vincoli più difficili?' Poi ripetere astrazione, ricerca, estrazione, adattamento, test. Non fermarsi a CineMPC perché l'esempio è già nel dossier. Questa è la capacità che il committente vuole trasferire a un nuovo account Claude.

## 5. Evidence card aggiuntiva: Cross-domain transfer

- ID e requisito; problema astratto; baseline attuale.
- Dominio sorgente e motivo strutturale (non sola analogia verbale); query usate; fonti primarie e data di consultazione.
- Meccanismo identificato; assunzioni originali; componenti da scartare; componenti potenzialmente riusabili; condizioni/licenza di riuso.
- Adattamento proposto, interfaccia, alternativa più semplice, failure mode, possibile combinazione con altri meccanismi.
- Tipo di evidenza: lead / documentazione ispezionata / sorgente ispezionato / spike eseguito / benchmark. Evidenze contrarie e limiti.
- Test e metrica osservabile, costo/risorse, risultati realmente ottenuti, decisione adopt/adapt/defer/reject, motivazione, trigger di riesame.

Conservare queste schede nei report di ricerca e collegarle agli ADR e al registry esistente. Non occorre creare una scheda per ogni libreria banale; applicare in proporzione alle decisioni sostanziali. In ogni milestone evidenziare eventuali trasferimenti originali realmente utili, candidati scartati e cosa è stato appreso.

## 6. Gate di qualità del ragionamento e della ricerca

Prima di una decisione ad alto impatto, verificare: (1) problema formulato senza vincolarlo prematuramente a una tecnologia; (2) baseline semplice e alternative; (3) almeno una ricerca laterale motivata oppure ragione documentata per non farla; (4) meccanismo e assunzioni separati dal dominio sorgente; (5) fonte reale e stato di verifica; (6) licenze, costi, sicurezza e test; (7) decisione e stop condition. Non serve un report enciclopedico per ogni decisione. Il successo è una soluzione migliore, non un numero di ricerche o di link.

La bellezza dei video, la precisione scientifica, le animazioni difficili, i due account indipendenti, il costo aggiuntivo controllato e l'autonomia dell'utente sono invarianti del progetto. Il metodo di ricerca deve servire queste finalità. Non trasformare il progetto in un laboratorio teorico permanente, né in un sistema di dipendenza compulsiva.

## Integrazione con la prospettiva di Gabriele (1.2)
Per attribuire il metodo e le nuove piste nella conversazione con Riccardo applica `research/03_GABRIELE_PERSPECTIVE.md`. L'analogia trovata da Claude e' una proposta ispirata al metodo, non una dichiarazione storica di Gabriele. Nel decision ledger registra la provenienza quando sostanziale.
