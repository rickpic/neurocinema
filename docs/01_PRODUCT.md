# Product brief e requisiti consolidati

## Risultato desiderato
Un sistema che crea video e altre rappresentazioni originali da fonti personali o ricerca autonoma, capisce le conoscenze e gli obiettivi dell'utente, propone contenuti belli e interessanti, consente di approfondire e imparare rigorosamente. Non è obbligatorio un social network, un'app nativa o un editor video proprietario. Il motore produttivo è il nucleo. L'esperienza dovrebbe essere accessibile anche dall'iPad; il calcolo può essere altrove, ma la topologia resta da decidere.

### Requisiti vincolanti
| ID | Requisito | Evidenza di accettazione |
|---|---|---|
| P01 | Almeno due account (Gabriele e amico), separazione di fonti, memoria, progetti, video, quiz, job e storico | Test A/B e tentativo di accesso non autorizzato, anche tramite URL/media/cache/export |
| P02 | Video originali AI-assisted; riuso selettivo dei propri contenuti o asset leciti | Manifest di origine per ogni clip e asset |
| P03 | Qualità cinematografica: luce, ombre, camera, ritmo, design, voce, musica, SFX, montaggio e color grading | Animatic e review del master con rubriche, non slide generiche |
| P04 | Rappresentazione di concetti matematici e scientifici anche molto complessi | Benchmark determinante, equazioni e simulazioni verificate |
| P05 | Fonti proprie in studio, ricerca autonoma in esplorazione | Claim collegati a sorgente/pagina; separazione dei modi |
| P06 | Italiano e inglese, voci diverse e dialoghi tra personaggi originali | Test lettura matematica e pronuncia in entrambe le lingue |
| P07 | Tutor contestuale: domande sul video, alternative, esempi, dimostrazioni | Timestamp, scene e fonti inviati al tutor, non solo titolo |
| P08 | Modalità watch/explore/understand; simulazioni e immersione quando utili | Modifica di parametro con oracolo e spiegazione coerente |
| P09 | Memoria dettagliata di conoscenze, lacune, errori, obiettivi, preferenze | Evidenze datate, incertezza, possibilità di correggere/export/delete |
| P10 | Selezione argomenti utente + AI, nicchie pertinenti, connessioni interdisciplinari | Sessioni con rationale e prerequisiti; non solo similarità semantica |
| P11 | Studio rigoroso, feed libero, durata adattiva, video singoli/serie/feed | Modalità esplicite e controllabili |
| P12 | Nessuna spesa software/API obbligatoria aggiuntiva | Budget guard, audit risorse; fallback reale e dichiarato |
| P13 | Interesse e motivazione intrinseca senza ottimizzazione compulsiva | Fine sessione naturale, autonomia, no dark pattern, test di apprendimento |
| P14 | Possibile ricerca/startup futura senza imporla al prodotto iniziale | Componenti non commerciali isolati, portabilità e provenance |

### Modalità e journey
- Discovery: sessioni finite, interesse e sorpresa rilevante; hook con risposta, approfondimento facoltativo, nessun quiz forzato.
- Mastery: fonti del corso, prerequisiti, intuizione, formalizzazione, worked examples, fading degli aiuti, problemi autonomi, ritenzione.
- Connection: collegamenti fondati su strutture comuni, esplicitare condizioni e limiti delle analogie.
- Retention: recupero attivo e problemi nuovi, ripassi distanziati, riuso selettivo.
- Research: paper, metodo, risultati, limiti, citazioni, distinguere stato peer review e ipotesi.
- Watch/Explore/Understand sono modalità trasversali, non app diverse.
- Livelli: curiosità, intuizione, formalizzazione, dimostrazione, applicazione, ricerca. Durate proposte non prescrittive: microcontenuti da decine di secondi, lezioni/documentari quando necessario.

### Esempio end-to-end
Gabriele carica una dispensa e chiede una spiegazione del determinante negativo. Il sistema estrae fonti e prerequisiti, costruisce scene ancorate a una matrice, genera una narrazione IT, animazioni fedeli, musica discreta, MP4 e simulazione. Gabriele guarda il video, ferma al collasso, chiede perché è necessario, modifica una matrice, risponde a un problema nuovo. Il tutor registra le evidenze senza dedurre padronanza dalla visione. L'amico può generare una versione EN o con altro livello, ma non accede alla dispensa privata. Asset generici possono essere condivisi con autorizzazione esplicita.

## Scope
Essenziale: ingestion, grounding, production, timeline/render, QA, private playback, basic learner state and tutor. Next: serie, feed, recupero, interattività; poi optional advanced AI generative, cinematic optimization, TRIBE. Non-goals iniziali: social pubblico, follower/ads, addestramento foundation model, editor NLE proprietario, VR hardware obbligatorio, cloud costoso, fMRI personale, diagnosi mediche o promessa di miglioramento cognitivo. Qualità artistica non è rinviabile: il primo slice deve avere un vero obiettivo visivo e sound design; iterare sui risultati invece di gonfiare il numero di feature.

## Ipotesi reversibili, non preferenze confermate
Viewer web responsivo + worker locale è candidato, non prescrizione. Formato 9:16 1080x1920/30 fps per master breve e 16:9 opzionale sono target da validare. Latenza, hardware, disponibilità Claude, modalità di accesso dell'amico, risorse massime e eventuali licenze commerciali sono da risolvere. L'utente non ha autorizzato spese, esposizione pubblica, download illimitati o uso di API private.

**Aggiornamento v1.3:** prima della discovery generale applicare `docs/05_AVATAR_PHASE_ZERO.md` e il gate `benchmarks/AVATAR_ACCEPTANCE.md`. Ogni contributo avatar mantiene attribuzione AI e distinzione fatto/inferenza; non dichiarare installazione globale senza consenso e verifica.
