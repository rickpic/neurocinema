#!/bin/bash
# B01 master (v3): Blender 3D layer + three.js 2D layer + narration (Riccardo's cloned voice, D60) + music (D70) + soft subtitles.
# Run from studio/ after the Blender render has finished:   slices/b01/finish_b01.sh
# 1. re-render with the current log the Blender frames whose orientation-marker pulse changed with the new voice timing
# 2. checks: B01 oracle on the log, Blender layer vs 2D layer (projection to the pixel, faces in the pixels)
# 3. composite + grain + audio + subtitles -> evidence/b01/b01_determinante_negativo.mp4, then probe and loudness
set -euo pipefail
cd "$(dirname "$0")/../.."
B=build/b01bl; E=evidence/b01; BL=~/NeuroCinema/runtime/blender/Blender.app/Contents/MacOS/Blender
[ "$(ls $B/blender/frames | wc -l | tr -d ' ')" = "4877" ] || { echo "Blender frames incomplete"; exit 1; }

echo "== 1. marker frames"
[ "${SKIP_MARKER:-0}" = "1" ] || python3 -I - "$B" <<'EOF' > $B/marker_ranges.txt
import json, sys
B = sys.argv[1]; A = json.load(open(f'{B}/log_for_blender.json'))['frames']; N = json.load(open(f'{B}/overlay/log.json'))['frames']
idx = [i for i, (a, n) in enumerate(zip(A, N)) if i < 2767 and abs(a.get('mark', 0) - n.get('mark', 0)) > 0.02]
rng = []
for i in idx:
    if rng and i == rng[-1][1] + 1: rng[-1][1] = i
    else: rng.append([i, i])
for a, b in rng: print(a + 1, b + 1)   # Blender frame numbers are 1-based
EOF
[ "${SKIP_MARKER:-0}" = "1" ] && : > $B/marker_ranges.todo || cp $B/marker_ranges.txt $B/marker_ranges.todo
while read a b; do "$BL" -b --factory-startup -P slices/b01/blender_b01.py -- $B/overlay/log.json $B/blender $a $b 2>&1 | grep -E "Error|B01 blender" || true; done < $B/marker_ranges.todo
for f in $B/blender/blender_log_*.json; do :; done

echo "== 2. checks"
python3 -I slices/b01/oracle.py verify $B/overlay/log.json $E/oracle_report.json | tail -3
python3 -I slices/b01/check_blender_layer.py $B/overlay/log.json $B/blender $E/blender_layer_check.json

echo "== 3. composite and encode"
python3 -I slices/b01/captions.py $B/overlay/log.json $E/b01_determinante_negativo.it.vtt
cp $B/overlay/log.json $E/render_log.json
ffmpeg -loglevel error -y -framerate 30 -start_number 1 -i $B/blender/frames/f%04d.jpg -framerate 30 -i $B/overlay/f%05d.png -i $B/mix_music_norm.wav -i $E/b01_determinante_negativo.it.vtt \
  -filter_complex "[0][1]overlay=format=auto,noise=alls=2:allf=t,format=yuv420p[v]" -map "[v]" -map 2:a -map 3:s \
  -c:v libx264 -preset slow -crf 19 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 192k -c:s mov_text -metadata:s:s:0 language=ita \
  -t $(python3 -c "print(4877/30)") -movflags +faststart $E/b01_determinante_negativo.mp4
ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames,width,height,r_frame_rate -of compact $E/b01_determinante_negativo.mp4
ffmpeg -hide_banner -i $E/b01_determinante_negativo.mp4 -af ebur128=peak=true -f null - 2>&1 | grep -E " I:|Peak:" | tail -2
ffmpeg -loglevel error -y -i $E/b01_determinante_negativo.mp4 -vf "fps=1/10,scale=480:-1,tile=4x4:padding=4" -frames:v 1 $E/contact_sheet.jpg
for t in 5 22 52 60 72 86 132 146 158; do ffmpeg -loglevel error -y -ss $t -i $E/b01_determinante_negativo.mp4 -frames:v 1 -q:v 3 $E/frame_${t}s.jpg; done
echo "== done"
