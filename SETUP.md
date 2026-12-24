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

| Archivio | Contenuto |
|---|---|
| `01_volto_e_companion_build.zip` | reference di Gabriele (`assets/`) e `avatar/build/` (fit, texture, modello 3D, MediaPipe), senza i due modelli Kokoro |
| `02_modelli_kokoro.zip` | `kokoro-v1.0.onnx`, `kokoro-v1.0-dur.onnx` |
| `03_companion_evidence.zip` | `avatar/evidence/`: render, turnaround, video del companion |
| `04_video_studio.zip` | `studio/evidence/`: video B01 e B02, fotogrammi, confronti |
| `05_voce_riccardo_e_narrazioni.zip` | i due audio della voce di Riccardo e le narrazioni di B01/B02 |

Si estraggono **nella radice del repository**, perché i percorsi sono relativi:
```
cd neurocinema
for z in ~/Downloads/0*_*.zip; do unzip -o "$z"; done
shasum -a 256 -c SHA256SUMS.txt   # nella cartella dei download, prima di estrarre
```
Checksum SHA-256:
```
f286f7761621a0dd46061dbab7821b9c436811589a39128beee985c9f34b39f7  01_volto_e_companion_build.zip
9cf19ee20d63bf7bcd5853cbd938287c43e046f5e47cb9427a73c96934e5888c  02_modelli_kokoro.zip
5c30195860066356bde2b1cbcd6e808b2cc59c9e87c029692bc62e7a376876da  03_companion_evidence.zip
128e09a44747168f81664193ef7ea8bf9baaf2b4d4efc1eb8b025dac99b49702  04_video_studio.zip
cece5ea0dd37135ce66e1c3b2417ddb06875442b614383787f356fcf1e4b0e34  05_voce_riccardo_e_narrazioni.zip
```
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

Voce, facoltativa: Kokoro-82M (file `kokoro-v1.0.onnx` e `voices-v1.0.bin` in `avatar/build/models/`) e OmniVoice via mlx-audio 0.6.13. I pesi di OmniVoice sono **CC-BY-NC**: solo uso non commerciale. Non c'è nessuna voce clonata: chi vuole la propria voce narrante deve usare una propria registrazione e dare il proprio consenso (`--ref-audio … --consent …`).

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
node app/test/b05.mjs                    # sicurezza e isolamento dell'app (65 test)
python3 -I ingest/test_q06.py            # lettura PDF (18 test)
node tutor/test_tutor.mjs                # strumenti del tutor (19 test)
node tools/validate_schema.mjs schemas/scene_spec.schema.json studio/slices/b01/scene.json
<python di Manim> -I studio/slices/b02/oracle.py /tmp/b02.json   # B02 con SymPy (18 controlli)
```
Per rifare i video B01 e B02 vedere `studio/evidence/b01/README.md` e `studio/evidence/b02/README.md`.
