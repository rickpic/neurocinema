# Avvio delle fasi dopo la Fase 0 — 24/12/2026

Riccardo ha chiesto il 24/12: «fai anche le altre fasi». Vale come accordo a proseguire con la Fase 0 ancora aperta su due punti documentati:
- A01 e A14 restano FAIL provvisori, in attesa della revisione umana di somiglianza e qualità;
- la scheda va ancora provata nella scheda Chat di Claude Desktop.

Questo documento è la «prima risposta dopo la Fase 0» richiesta da `MASTER_PROMPT.md`, punti (a)–(e). Qui niente è implementato: è un piano. La sola parte misurata è la sezione (b).

## (a) Requisiti non negoziabili, in sintesi
- **Video:** originali, belli, scientificamente fedeli (P02–P04, G11). Slide generiche o un'interfaccia senza vera produzione audiovisiva non contano come risultato.
- **Account:** due account isolati per dati, memoria, fonti, job e media, con test negativi (P01, B05).
- **Fonti e verifica:** fonti dell'utente con il riferimento a pagina e passo; ricerca autonoma separata; matematica verificata con oracoli indipendenti (P05, B01–B03).
- **Lingue e voci:** italiano e inglese, voci originali, nessuna clonazione senza consenso (P06).
- **Tutor e memoria:** tutor legato a scena e timecode; memoria con evidenze datate e incertezza. La padronanza non si deduce dalla visione (P07, P09).
- **Costi e licenze:** nessuna spesa o API a pagamento; componenti non commerciali isolati (P12, P14). La voce OmniVoice è CC-BY-NC.
- **Motivazione:** nessun dark pattern, sessioni finite (P13).

## (b) Audit dell'ambiente, misurato il 24/12 (Q01, parziale)
| Risorsa | Valore | Conseguenza |
|---|---|---|
| CPU/GPU | Apple M1, 8 core CPU, GPU 7 core, Metal 4 | Niente CUDA: i modelli video neurali grandi (Wan, Hunyuan, LTX) sono fuori portata in locale o molto lenti (D41). |
| RAM | 8 GB unificata | Un solo modello pesante alla volta: OmniVoice ha un picco di 3,3 GB. |
| Disco | 9,2 GB liberi su 228 (96% pieno) | È il vincolo più stretto. Il progetto occupa già 1,4 GB, il runtime della voce 1,6 GB. Servono pulizia o un disco esterno prima di pesi o render grandi. |
| Alimentazione | Portatile: durante la sessione la batteria era all'11% | Render lunghi solo con il caricatore. |
| Software | ffmpeg 9.0.2 (libx264, VideoToolbox H.264/HEVC/ProRes, SVT-AV1, AAC), TeX Live (pdflatex, xelatex), Node 24, Python 3.14 e 3.13, uv, three.js 0.188, Kokoro e OmniVoice locali | Base sufficiente per uno spike B01 senza nuovi download. Manim non è installato. Blender 5.2.6 portatile era nella cartella di lavoro iniziale e non è stato copiato. |
| Client | Claude Desktop (Code e Chat), connettore MCP locale funzionante con scheda inline e audio | Il tutor e il companion possono vivere come MCP App. Non è ancora verificato se Claude sia un runtime necessario (Q03). |

Ignoti, da chiedere solo se bloccano:
- come accede l'amico: stessa rete o da remoto (Q02);
- se l'iPad è un requisito per il primo slice;
- la quota Claude disponibile.

## (c) Domande ad alto impatto (al massimo tre, nessuna urgente)
1. **Accesso dell'amico:** stessa Wi-Fi o da remoto? Cambia il modello di minaccia e l'esposizione di rete. Default reversibile: solo locale, legato a 127.0.0.1, con due account sulla stessa macchina.
2. **Disco:** possiamo liberare spazio o usare un disco esterno? Senza, il limite pratico è circa 5 GB di artefatti.

## (d) Piano di ricerca e decisioni, ordinato per dipendenze
1. **Q01/Q35 readiness** (questo documento) e **Q32** modello di minaccia minimo. *Q32 fatto il 24/12: `research/05_THREAT_MODEL.md`.*
2. **Q07** contratto SceneSpec/Timeline: esiste già `schemas/scene_spec.schema.json`, da validare con B01. *Validato il 24/12 (D55); lacune per la v0.2 elencate in D55.*
3. **Q08 + Q09 spike B01, determinante negativo.**
   - Renderer candidati: (1) three.js con cattura deterministica, già provata con il companion; (2) Manim CE con LaTeX; (3) Blender.
   - Oracolo numpy: vertici = A(t)·v, area orientata (shoelace) = det, rango 1 a t = 0,5.
   - Encode H.264 + AAC e controllo con ffprobe.
   - *Confronto dei renderer fatto il 24/12 (D57, `research/06_RENDERER_COMPARISON.md`).*
4. **Q10/Q13** voce già pronta: Kokoro con tempi fonetici e OmniVoice (D49, D51). Restano lettura delle formule, inglese, mix e loudness -16 LUFS.
5. **Q11** timeline: prima ffmpeg diretto con schema proprio, OTIO solo per l'export; MLT o Remotion solo se servono.
6. **Q04/Q05** app minima: viewer web locale con due account e storage separato, test B05. *Fatta il 24/12: `app/`, B05 35/35 (D56).*
7. **Q06** ingestion di PDF/LaTeX con riferimento a pagina (*baseline fatta il 24/12, D61*); **Q27** tutor via MCP sulla scena corrente (*strumenti di base fatti il 24/12, D62*).
8. In seguito: Q12–Q16 (montaggio, musica, luce, camera), Q22–Q26 (pedagogia e learner model), Q18/Q19 (video neurale, ridimensionato dall'hardware).

**Piste laterali.** Seguendo il metodo di Gabriele [G03], proporrei di trattare la camera di B01 come un problema di visibilità e vincoli. Le tecniche vengono dalla robotica e dalla cinematografia computazionale (Toric Space, CineMPC), da confrontare con una baseline a spline fissa. Per il sound design del «collasso» a t = 0,5 si può prendere la sonificazione dei dati: una mappatura esplicita dal valore del determinante a un parametro sonoro. Sono proposte mie, non scelte approvate.

## (e) Prima azione concreta
**Fatta il 24/12 sera, vedi `studio/evidence/b01/README.md` e D53.** Spike B01 con il renderer già provato: three.js con cattura PNG a passo fisso e ffmpeg, che non richiede download.
- **Scene:** griglia, quadrato, e1/e2, marcatore di orientamento, etichetta det(A(t)) e una sosta su t = 0,5.
- **Narrazione:** in italiano, OmniVoice a velocità 1,25.
- **Oracolo:** separato, ai cinque campioni t = 0 / 0,25 / 0,5 / 0,75 / 1.
- **Report:** oracolo, contact sheet e MP4.
- **Criterio di fallimento:** qualunque scarto dell'oracolo sopra 1e-6, o rotazione di 180° confusa con un'inversione.

La revisione artistica umana resta separata.
