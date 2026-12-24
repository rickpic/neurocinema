> **v1.6 — precedenza:** leggere `docs/08_DIGITAL_HUMAN_QUALITY.md` insieme ai documenti 05–07 e a `benchmarks/AVATAR_ACCEPTANCE.md` prima di ogni lavoro. Il digital human deve essere realmente 3D, dettagliato e fedele alla sola reference CGI inclusa. Nessun prototipo procedurale precedente. Un fallback 2D non supera la Fase 0. La posizione inline e preferita; in alto a sinistra dello stesso messaggio e un'alternativa se supportata.

> v1.5: leggere `docs/07_INLINE_AVATAR_UX.md` come requisito prioritario. Nessun prototipo procedurale precedente; avatar nel flusso della conversazione, non sidebar.

# Indice del pacchetto NeuroCinema

- `CLAUDE.md`: invarianti permanenti.
- `MASTER_PROMPT.md`: istruzione d'avvio e fasi obbligatorie.
- `STATUS.md` / `DECISIONS.md`: stato persistente e decision ledger.
- `docs/01_PRODUCT.md`: requisiti e journey consolidati.
- `docs/02_ARCHITECTURE.md`: architettura candidata, dati, contratti, sicurezza.
- `docs/03_CINEMA_AND_AUDIO.md`: produzione professionale, montaggio, codec, audio, color, QA.
- `docs/04_LEARNING_AND_RESEARCH.md`: pedagogia, memoria, raccomandazione, tutor, TRIBE e ricerca.
- `docs/00_DOSSIER_STORICO.md`: dossier cumulativo originale, fonti/decisioni precedenti; subordinato ai requisiti aggiornati.
- `research/02_CROSS_DOMAIN_REASONING.md`: profilo operativo del committente e metodo obbligatorio di ricerca trasversale; esempio droni/CineMPC, template e gate.
- `research/01_RESEARCH_BACKLOG.md`: 35 quesiti, priorità, output e template audit.
- `research/REPOSITORY_REGISTRY.csv`: candidati tecnici, link, ruoli e livelli di verifica.
- `research/LEARNREEL_EVIDENCE_STORICA.md`: base di ricerca precedente; riconfermare fonti.
- `research/PROJECT_ARCHITECT_REFERENCE.md`: skill fornita dall'utente, riferimento metodologico, non hook eseguibile.
- `benchmarks/ACCEPTANCE.md`: sei benchmark, hard gates e rubrica.
- `schemas/scene_spec.schema.json` e `benchmarks/determinant.scene.json`: contratto illustrativo valido e fixture, da versionare dopo spike.
- `.claude/skills/neurocinema-discovery/SKILL.md`: procedura invocabile Claude Code.
- `.claude/skills/cross-domain-research/SKILL.md`: skill separata per applicare il metodo trasversale.

Prima di partire, aprire master, product, status, decisions e protocollo cross-domain; il resto su richiesta. Nessun hook o server MCP è abilitato automaticamente.

- `research/03_GABRIELE_PERSPECTIVE.md`: lettura iniziale obbligatoria; profilo intellettuale portabile, attribuzioni, collaborazione con Riccardo, esempi e test.

- `AVVIO_RICCARDO.md`: messaggio di avvio pronto da inviare a Claude.

## Nuova precedenza v1.3
- `docs/05_AVATAR_PHASE_ZERO.md`: prima fase operativa obbligatoria.
- `benchmarks/AVATAR_ACCEPTANCE.md`: gate e test del companion.
- `assets/gabriele_avatar_reference.png` e `assets/README.md`: reference definitiva e provenienza.
- `GLOBAL_CLAUDE_COMPANION.md`: istruzioni globali opzionali e setup reversibile.
- `.claude/skills/gabriele-avatar/SKILL.md`: procedura specializzata.


## v1.4 priority refinement
Read `docs/06_FULL_HEAD_3D_GATE.md` before Phase 0 implementation. Use `assets/gabriele_avatar_reference.png` as the definitive visual target. The rejected procedural avatar and all its assets have been removed. Reconstruct from the approved CGI reference only. Verify 360 geometry, natural motion and actual speech before claiming success.


# v1.5 — Intervento di Gabriele nel flusso della chat (prioritario)

Gabriele ha rifiutato il precedente modello procedurale: eliminato insieme a codice, video e immagini dimostrative. Non recuperarlo da versioni precedenti. Costruire un nuovo personaggio tridimensionale fedele esclusivamente alla reference CGI approvata. Tutti i requisiti di animazione e qualità dei documenti 05 e 06 rimangono obbligatori.

UX desiderata: quando Claude formula un contributo ispirato a Gabriele, l'avatar appare come interlocutore visivo dentro la conversazione, vicino al testo specifico che pronuncia, preferibilmente a sinistra del blocco testuale (su mobile sopra o integrato nel blocco). Non è una sidebar fissa, né un pannello separato, né un video decorativo sopra tutta la risposta. Il blocco si inserisce tra i paragrafi di Claude; l'avatar parla con lip-sync, espressioni, cenni e movimenti naturali della testa. Etichetta sempre Gabriele · avatar AI e distingui dichiarazioni documentate da inferenze. Controlli audio, replay, stop e sottotitoli. Riproduzione vocale automatica solo con opt-in e nel rispetto delle policy autoplay del client.

Verifica per prima cosa i meccanismi ufficiali del client Claude effettivamente disponibile. Usa MCP App inline nel flusso se supportato. Non promettere posizionamento arbitrario tra paragrafi o accanto al testo nativo: il client decide dove renderizzare le risorse. Se non supporta l'esatta composizione, realizzare una scheda inline autocontenuta con avatar e suo testo affiancati; se nemmeno quella è disponibile, fornire fallback esplicitamente marcato e NON dichiarare superato il requisito di integrazione. Non sostituire la UX con una sidebar senza approvazione. Configurazione globale solo con consenso di Riccardo, senza DOM injection o bypass. Testare una chat nuova, desktop e mobile se disponibili. La Fase 0 precede la discovery generale; verificare il vero risultato, non un mockup.

## v1.6
- `docs/08_DIGITAL_HUMAN_QUALITY.md`: specifica artistica, anatomica, animazione, pipeline e gate vincolante.
- `AVVIO_RICCARDO.md`: unico prompt di avvio aggiornato.
- `benchmarks/AVATAR_ACCEPTANCE.md`: nuovi test A10–A15.
