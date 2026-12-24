# Evidenze e componenti — 23 dicembre 2026

## Principi pedagogici
- Gruber, Gelman & Ranganath (2014), Neuron. https://doi.org/10.1016/j.neuron.2014.08.060 — curiosità e memoria in condizioni sperimentali; non prova che gli hook dei Reel aumentino la memoria.
- Guo, Kim & Rubin (2014), L@S. https://doi.org/10.1145/2556325.2566239 — studio osservazionale di engagement in MOOC; durata e visione non equivalgono a apprendimento.
- Brame (2016). https://pmc.ncbi.nlm.nih.gov/articles/PMC5132380/ — carico cognitivo, engagement, apprendimento attivo.
- Fiorella (2021). https://www.cambridge.org/core/books/abs/cambridge-handbook-of-multimedia-learning/multimedia-learning-with-instructional-video/ECE19433A23D0608BD6EE81CA7D224F2 — design, segmentazione, attività generative.
- Szpunar, Khan & Schacter (2013). https://doi.org/10.1073/pnas.1221764110 — test intervallati nelle videolezioni.
- Sailer & Homner (2020). https://doi.org/10.1007/s10648-019-09498-w — meta-analisi gamification; effetti medi eterogenei.
- Otto (2025). https://doi.org/10.1016/j.compedu.2025.105330 — risultati sfavorevoli ai video brevi rispetto al testo nelle condizioni studiate. Non generalizzare a ogni video.
- Feeds, Feelings, and Focus. https://doi.org/10.1037/bul0000498 — associazioni tra consumo SFV e indicatori cognitivi; non inferire causalità.
- https://github.com/open-spaced-repetition/fsrs4anki — scheduling ripasso, non renderer.
- https://patents.google.com/patent/US11403959B1/en — brevetto su learning snippets e recall; non è prova di efficacia né una licenza di implementazione commerciale.

## Componenti candidati, non installati/testati in questo pacchetto
- https://github.com/HarleyCoops/Math-To-Manim — prerequisiti, animazione e workflow.
- https://github.com/showlab/Code2Video — planner/coder/critic; API e dipendenze da verificare.
- https://github.com/HyperCluster-Tech/manimator — animazioni da paper; API e dipendenze da verificare.
- https://github.com/sid-thephysicskid/leap-mcp — animazioni con narrazione, usa API; integrazione documentata per Claude Code.
- https://github.com/abhiemj/manim-mcp-server — wrapper di rendering, esecuzione codice da isolare.
- https://github.com/ahujasid/mcp-for-blender — controllo Blender locale, esecuzione codice; alcuni servizi opzionali a pagamento. Non esporre pubblicamente la porta di controllo.
- https://github.com/facebookresearch/tribev2 e https://huggingface.co/facebook/tribev2 — BOLD previsto per soggetto medio, CC BY-NC 4.0 per pesi. Verificare risorse GPU, termini, dipendenze e allineamento temporale prima di installare.
- https://support.google.com/gemininotebook/answer/16454555 — alternativa esterna pronta per video overview da fonti; controllo stilistico minore, accesso variabile.

## Protocollo NEURO opzionale
Prima stabilire una baseline pedagogica e comportamentale. Crea clip A/B di durata simile con contenuto e livello equivalenti; varia un solo fattore (segnalazione, ritmo o grafica). Randomizza l'assegnazione a concetti comparabili, non ripetere lo stesso concetto come se fosse nuovo. Pretest breve, post-test, esercizio nuovo a 24h e 7 giorni. Registra errori, punteggi, tempo e sforzo percepito. Usa predizioni TRIBE solo come covariate esplorative, non come target da massimizzare. Con N=1 e pochi episodi, interpreta solo descrittivamente e considera pratica, ordine, difficoltà e carryover. Non assumere che massimizzare una regione aumenti apprendimento. Eventuale modello predittivo: confronta baseline con baseline+feature neurali su concetti non usati per addestramento. Non richiedere fMRI personale per MVP.
