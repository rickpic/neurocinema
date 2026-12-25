# B01 — determinante negativo (v2, 24/12/2026 sera)

Seconda versione dello spike. Riccardo ha scelto la direzione **cinematografica scientifica** e ha bocciato il racconto della v1 («fa schifo il modo in cui viene raccontato»). Il racconto è stato riscritto da zero (D54). La matematica e la pipeline sono le stesse; l'oracolo è stato esteso. Revisione artistica umana: non ancora fatta.

| File | Contenuto |
|---|---|
| `b01_determinante_negativo.mp4` | 162,6 s, 1280×720, 30 fps, H.264 yuv420p BT.709 + AAC 48 kHz stereo, faststart, 92 MB. Narrazione italiana, sottotitoli impressi frase per frase. |
| `oracle_report.json` | 17/17 controlli PASS su 4877 fotogrammi (oracolo numpy indipendente dal renderer). |
| `render_log.json` | Log per fotogramma: mappa, parametro, vertici, e1/e2, etichetta det, orientamento a schermo, elevazione camera, segmento e tagli. |
| `contact_sheet.jpg`, `frame_*s.jpg` | Un fotogramma ogni 10 s; fotogrammi chiave dal master. |
| `styles/` | Confronto delle tre direzioni (v1 della scelta). |

## Il racconto (13 battute, `slices/b01/narration.json`)
Struttura da `docs/03` (setup, domanda, modello, meccanismo, svolta, risultato, generalizzazione, esercizio) e storyboard del dossier (`docs/00` §4.3):
1. **Hook onesto.** Si apre sulla figura finale con det = −2 e la domanda «come può un'area essere negativa?». Niente spoiler: la scheda mostra solo il numero. La risposta arriva nello stesso video.
2. **Il verso.** Si torna all'inizio: e₁, e₂ e il verso antiorario, sottolineato quando la voce dice «antiorario».
3. Che cosa misura il determinante: il fattore di area e il verso.
4. La deformazione A(t).
5. **Previsione.** «Se e₁ arriva a zero, che fine fa il quadrato?» Il moto rallenta e seguono 2,6 s di silenzio protetto.
6. **Collasso:** rango 1, con un rintocco e una sosta di 11 s.
7. **Ribaltamento:** il rovescio della lastra; il verso diventa orario.
8. **Che cosa vuol dire −2:** il quadrato unitario resta tratteggiato con le scritte «area 1 / area 2». Non è un trucco di camera, perché la camera resta sopra il piano.
9. **Perché lo zero è obbligatorio:** continuità del determinante, valida per qualunque percorso, non solo questo.
10. Capovolgere non è ruotare: R(θ), det = +1.
11. **Prova tu:** B = [[1, 2], [2, 1]], seguito da 4,2 s di silenzio per pensare.
12. **Soluzione:** il cammino (1−s)I + sB schiaccia il piano a s = ½, poi si riapre rovesciato. 1·1 − 2·2 = −3: area tripla, verso invertito.
13. **Cartello finale:** il segno corrisponde all'orientamento, |det| al fattore di area.

## Stile (cinema)
- **Scena:** lastra fisica con spessore, clearcoat e bordo metallico; luce chiave, luce di contorno e ombre morbide; camera prospettica a 50° sopra il piano.
- **Inquadratura:** la camera segue il riquadro della figura trasformata, quindi niente esce dal campo. Il movimento è calcolato dalla matrice, non è un'interpolazione, ed è continuo; salta solo nei tre tagli, che cadono su nero.
- **Scheda in vetro unica:** capitolo, matrice viva, determinante, stato e grafico, con il tratto già percorso evidenziato.
- **Sottotitoli:** fascia morbida in basso, una frase alla volta, sincronizzati sulle parole.
- **Finitura:** vignettatura e grana leggera, deterministica per fotogramma.
- **Segnali visivi** agganciati alle parole: verso, doppio, zero.

## Controlli dell'oracolo (`slices/b01/oracle.py verify`)
- Campioni t = 0 / 0,25 / 0,5 / 0,75 / 1: vertici con errore 0; det della pagina uguale a numpy; area di Gauss (shoelace) uguale a det; rango A(0,5) = 1; det A(0) = 1 e det A(1) = −2.
- Esercizio: det B = −3 mostrato con la faccia rovesciata; il cammino (1−s)I + sB si ferma 1 s esatto sul punto singolare s = ½.
- Tagli: tre, ognuno su un fotogramma nero (fade ≤ 0,05).
- Pause di previsione: almeno 2 s dopo la domanda e almeno 3,5 s dopo l'esercizio (misurate 2,6 e 4,2 s).
- Tutti i fotogrammi:
  - errore massimo tra vertice e A·v pari a 2,2e−16;
  - etichetta det corretta al centesimo;
  - orientamento a schermo uguale al segno di det;
  - la rotazione conserva l'orientamento;
  - variazione massima del determinante tra fotogrammi 0,049 (soglia 0,06: alla prima cattura l'oracolo ha trovato 0,078 nella soluzione dell'esercizio, e la riapertura è stata rallentata);
  - nessun salto oltre lo zero;
  - origine fissa;
  - sosta sul fotogramma singolare ≥ 2 s (misurata 11,0 s).

## Audio
- **Narrazione (v4, 25/12, D72):** voce di Riccardo clonata con il suo consenso (D60), OmniVoice (pesi CC-BY-NC, solo uso non commerciale) con trascrizione del riferimento (`--ref-text`), durata scelta dal modello e best-of-3 semi per Whisper (`--seeds 7,11,23`), poi bloccata sulle battute (`lock_durations.py`, `MAX_OVERFLOW=0.4`). Sincronia con Kokoro tramite DTW (D49).
  - **Intelligibilità (Whisper large-v3-turbo, `tools/asr_check.py`):** WER 6,0 % sulle frasi pulite (media per frase) e 10,2 % sul mix finale con musica e AAC; la voce clonata precedente era al 33,7 % già sulle frasi pulite. Kokoro, come confronto: 10,6 %.
  - **Limite:** il timbro da memo vocale viene dal riferimento WhatsApp a 16 kHz; serve una registrazione pulita (`studio/VOICE_REF_SCRIPT.md`).
- **Musica:** originale e procedurale (D70), ducking sotto la voce.
- **Sonificazione** (`slices/b01/mix.py`, volume normalizzato sul |det| massimo del log):
  - un pad a 110/165/220 Hz con volume proporzionale a |det|: tace esattamente al collasso;
  - un parziale più alto quando det < 0;
  - un rintocco a ciascuno dei due punti singolari (56,8 s e 142,3 s);
  - ducking sotto la voce.
- **Loudness:** −16,2 LUFS integrati, picco −1,5 dBFS (true peak, loudnorm TP −1,5), con loudnorm di ffmpeg.

## Rifare
```
node studio/server.mjs                      # 127.0.0.1:8378
# browser: http://127.0.0.1:8378/slices/b01/render.html?style=cinema&capture&fps=30&out=build/b01/frames   (senza ?capture: anteprima)
python3 -I studio/slices/b01/oracle.py verify studio/build/b01/frames/log.json studio/evidence/b01/oracle_report.json
python3 -I studio/slices/b01/mix.py studio/build/b01/frames/log.json studio/build/b01/mix.wav
ffmpeg -i studio/build/b01/mix.wav -af loudnorm=I=-16:TP=-1.5:LRA=11 -ar 48000 studio/build/b01/mix_norm.wav
ffmpeg -framerate 30 -i studio/build/b01/frames/f%05d.jpg -i studio/build/b01/mix_norm.wav -map 0:v -map 1:a -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 192k -shortest -movflags +faststart studio/evidence/b01/b01_determinante_negativo.mp4
```
Narrazione: `tts.py` (Kokoro) e `tts_omnivoice.py` di `avatar/tools` su `slices/b01/narration.json` (comandi in `avatar/PHASE_ZERO_STATUS.md`).

## Limiti, onestamente
- **Battuta 3** («Che cosa misura», 24–37 s): 13 s di immagine ferma mentre la voce spiega. È il punto più debole del ritmo; la prossima correzione è mostrare lì area e verso come due indicatori.
- Mancano l'inglese e il formato 9:16, e le formule sono testo, non LaTeX.
- **Ascolto:** la pronuncia della narrazione (per esempio «A di t», «e uno») non è stata controllata da una persona.
- **Riproduzione:** non provata su iPad.
- **Scheda di regia:** lo stile è stato scelto su immagini fisse; manca un animatic rivisto da una persona.
- **Altri stili:** i controlli dell'oracolo valgono per la cattura `style=cinema`. Gli stili «rigorosa» e «grafica» usano ancora il vecchio pannello, che non conosce la mappa dell'esercizio.
- **SceneSpec:** controllato a mano, non con un validatore JSON Schema.
- **English (25/12, D73):** cut in `en/`, same cloned voice, English on-screen text and captions; all checks PASS (see DECISIONS D73).
- **9:16 (25/12, D74):** vertical cuts in `vertical/` and `en/vertical/`; checks PASS (see DECISIONS D74).
