#!/bin/bash
# Live view of what is running for NeuroCinema (read-only): processes, B01 finishing steps, Drive/GitHub sync.
# Refreshes every 5 s; the Drive size is re-read every 30 s. Stop with Ctrl-C.
cd "$(dirname "$0")/.." || exit 1
S=studio; B=$S/build/b01bl; E=$S/evidence/b01; DRIVE=""; n=0
while true; do
  if [ $((n % 6)) -eq 0 ]; then DRIVE=$(rclone size "gdrive:NeuroCinema — materiali privati/cartelle" 2>/dev/null | grep "Total size" | sed 's/Total size: //'); fi
  n=$((n + 1)); clear
  echo "NeuroCinema · avanzamento in tempo reale · $(date '+%H:%M:%S')"; echo
  echo "PROCESSI ATTIVI"
  pgrep -fl "blender_b01.py" >/dev/null && echo "  • Blender: rifaccio i fotogrammi del marcatore"
  pgrep -fl "oracle.py verify" >/dev/null && echo "  • oracolo matematico in corso"
  pgrep -fl "check_blender_layer" >/dev/null && echo "  • controllo allineamento 3D/scritte e facce"
  pgrep -fl "ffmpeg.*b01_determinante" >/dev/null && echo "  • ffmpeg: montaggio e codifica del video B01"
  pgrep -fl "rclone sync" >/dev/null && echo "  • Drive: $(pgrep -fl 'rclone sync' | head -1 | sed -E 's/.*rclone sync ([^ ]+).*/carico la cartella \1/')"
  pgrep -fl "sync_share.sh" >/dev/null || echo "  • sincronizzazione GitHub/Drive: ferma"
  echo
  echo "B01 · MONTAGGIO FINALE"
  if [ -f $B/marker_ranges.txt ]; then
    tot=0; done_=0
    while read a b; do for f in $(seq $a $b); do tot=$((tot + 1)); p=$(printf "$B/blender/frames/f%04d.jpg" $f); [ "$p" -nt $B/marker_ranges.txt ] && done_=$((done_ + 1)); done; done < $B/marker_ranges.txt
    echo "  1. fotogrammi del marcatore rifatti: $done_ / $tot"
  else echo "  1. fotogrammi del marcatore: in attesa"; fi
  [ -f $E/blender_layer_check.json ] && [ $E/blender_layer_check.json -nt $B/marker_ranges.txt ] 2>/dev/null \
    && echo "  2. controlli: $(python3 -c "import json;d=json.load(open('$E/blender_layer_check.json'));print('tutti superati' if d['pass'] else 'FALLITI: '+', '.join(k for k,v in d['checks'].items() if not v['pass']))")" \
    || echo "  2. controlli: in attesa"
  if [ -f $E/b01_determinante_negativo.mp4 ] && [ $E/b01_determinante_negativo.mp4 -nt $B/marker_ranges.txt ] 2>/dev/null; then
    echo "  3. video: $(du -h $E/b01_determinante_negativo.mp4 | cut -f1) scritti$(pgrep -f 'ffmpeg.*b01_determinante' >/dev/null && echo ' (in codifica)' || echo ' (completo)')"
  else echo "  3. video: in attesa"; fi
  echo
  echo "DRIVE (cartella condivisa)"; echo "  caricato: ${DRIVE:-…} su circa 1.7 GiB"
  echo "  ultime righe del registro di sincronizzazione:"; tail -4 .git/sync_share.log 2>/dev/null | sed 's/^/    /'
  echo; echo "(Ctrl-C per chiudere questo monitor: i lavori continuano)"
  sleep 5
done
