# Installare NeuroCinema sul proprio Mac

Ognuno lavora sulla propria copia locale; le modifiche passano da questo repository privato (`git pull` / `git push`, oppure branch e pull request).

## Cosa c'è nel repository e cosa no
Ci sono codice, specifiche, decisioni (`DECISIONS.md`, `STATUS.md`) e i report piccoli delle verifiche.

Non ci sono, di proposito:
- **Dati personali:** account dell'app (`app/data/`), password di prova, registrazioni vocali di riferimento.
- **Volto di Gabriele, media e voce:** sono su Google Drive (sezione sotto).
- **File rigenerabili o pesanti:** cartelle `build/`, ambienti Python, `node_modules/`, video MP4/WAV.

## Materiali privati (Google Drive)
Volto di Gabriele, companion, render, video e voce non sono nel repository. Sono nella cartella Drive privata di Riccardo:
**https://drive.google.com/drive/folders/1nfb3PPizNw8H7IMRA25V9-iGIFyn52xf** (chiunque abbia il link, sola lettura: non diffondere il link).

La cartella `cartelle/` è una **copia speculare sempre aggiornata**: a ogni modifica sul Mac di Riccardo vengono caricati solo i file cambiati (`tools/sync_share.sh`). Sottocartelle, con gli stessi percorsi del repository:

| Percorso | Contenuto |
|---|---|
| `assets/` | reference CGI di Gabriele |
| `avatar/build/` | fit, texture, modello 3D (GLB), modelli MediaPipe e Kokoro |
| `avatar/evidence/` | render, turnaround e video del companion |
| `studio/evidence/` | video B01 e B02, fotogrammi, confronti, report |
| `studio/build/voice_ref/` | i due audio della voce di Riccardo (riferimento per la voce narrante) |
| `studio/build/b01/speech/`, `studio/build/b02/speech/` | narrazioni sintetizzate |

**Per aggiornare la propria copia**, conviene usare `rclone`, con un proprio remote Drive configurato: scarica solo ciò che è cambiato. Si esegue dalla radice del repository:
```
rclone copy "<tuo-remote>:NeuroCinema — materiali privati/cartelle" . --drive-shared-with-me
```
In alternativa: aprire il link, scaricare la cartella `cartelle` (Drive la comprime in zip) ed estrarla nella radice del repository.

**Uso consentito.** Questi materiali servono solo al progetto.
- Non pubblicarli e non caricarli su servizi esterni.
- Il volto è di Gabriele.
- La voce è di Riccardo, che ha acconsentito alla clonazione per la voce narrante dei video del progetto (D60).

## Requisiti (Apple Silicon)
| Strumento | Versione usata | Serve per |
|---|---|---|
| Node.js | 24 | app, studio, tutor, test |
| Python | 3.13 + `uv` | strumenti, oracoli |
| ffmpeg | 9 | codifica audio/video |
| TeX Live (MacTeX) | 2025 | formule LaTeX, fixture dei test |
| Blender | 5.2.6 LTS (download ufficiale, SHA-256) | master 3D di B01 |
| Manim CE | 0.22.1 + SymPy 1.14.0 | B02 (`requirements.lock.txt` in `~/NeuroCinema/runtime/manim`) |
| macOS Swift | di sistema | estrattore PDF (`ingest/pdftext.swift`) |

Voce, facoltativa: Kokoro-82M (file `kokoro-v1.0.onnx` e `voices-v1.0.bin` in `avatar/build/models/`) e OmniVoice via mlx-audio 0.6.13. I pesi di OmniVoice sono **CC-BY-NC**: solo uso non commerciale. La voce narrante di B01 e B02 è quella di Riccardo, clonata con il suo consenso (D60); il riferimento è nella cartella Drive (`studio/build/voice_ref/`) e vale solo per i video del progetto. Chi vuole un'altra voce narrante usa una propria registrazione e il proprio consenso (`--ref-audio … --consent …`).

## Primo avvio
```
git clone https://github.com/rickpic/neurocinema.git && cd neurocinema
cd avatar && npm ci && cd ..                          # three.js (studio e companion)
swiftc -O ingest/pdftext.swift -o ingest/build/pdftext
node app/cli.mjs create-account <nome>               # password da stdin, almeno 12 caratteri
node app/server.mjs                                   # http://127.0.0.1:8380
```

## Verifiche (tutte locali)
```
node app/test/b05.mjs                    # sicurezza e isolamento dell'app (71 test)
python3 -I ingest/test_q06.py            # lettura PDF (18 test)
node tutor/test_tutor.mjs                # strumenti del tutor (19 test)
node tools/validate_schema.mjs schemas/scene_spec.schema.json studio/slices/b01/scene.json
<python di Manim> -I studio/slices/b02/oracle.py /tmp/b02.json   # B02 con SymPy (18 controlli)
```
Per rifare i video B01 e B02 vedere `studio/evidence/b01/README.md` e `studio/evidence/b02/README.md`.
