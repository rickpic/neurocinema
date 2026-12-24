# Installare NeuroCinema sul proprio Mac

Ognuno lavora sulla propria copia locale; le modifiche passano da questo repository privato (`git pull` / `git push`, oppure branch e pull request).

## Cosa c'è nel repository e cosa no
Ci sono codice, specifiche, decisioni (`DECISIONS.md`, `STATUS.md`) e i report piccoli delle verifiche.

Non ci sono, di proposito:
- **Dati personali:** account dell'app (`app/data/`), password di prova, registrazioni vocali di riferimento.
- **Volto di Gabriele:** la reference del companion (`assets/gabriele_avatar_reference.png`) e tutto ciò che ne deriva (`avatar/build/`, `avatar/evidence/`). Senza questi file il companion non si può ricostruire.
- **File rigenerabili o pesanti:** cartelle `build/`, ambienti Python, `node_modules/`, video MP4/WAV.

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
