#!/bin/bash
# B01 9:16 cut (1080x1920), IT or EN. The 3D picture is the 16:9 Blender frame cropped 1:1 (no upscaling) at the rectangle the
# vertical capture logs (format.crop_px, placed at format.at_px); every 2D element is laid out again by render.html?format=vertical.
# Capture first (browser pane visible):
#   it: render.html?style=cinema&capture&format=vertical&fps=30&scale=1.5&layer=overlay&out=build/b01v/overlay_it
#   en: render.html?style=cinema&capture&format=vertical&lang=en&speech=build/b01en/speech&zoomdur=162.55&fps=30&scale=1.5&layer=overlay&out=build/b01v/overlay_en
# Then, from studio/:   slices/b01/finish_b01_vertical.sh it|en
set -euo pipefail
cd "$(dirname "$0")/../.."
LG=${1:?it or en}
if [ "$LG" = it ]; then BL=build/b01bl; REF=$BL/overlay/log.json; MIX=$BL/mix_music_norm.wav; E=evidence/b01/vertical; NAME=b01_determinante_negativo_9x16; SL=ita
else BL=build/b01en; REF=$BL/log_dry_en.json; MIX=$BL/mix_music_norm.wav; E=evidence/b01/en/vertical; NAME=b01_negative_determinant_9x16; SL=eng; fi
O=build/b01v/overlay_$LG; mkdir -p $E
N=$(python3 -c "import json;print(len(json.load(open('$REF'))['frames']))")
[ "$(ls $O/f*.png | wc -l | tr -d ' ')" = "$N" ] || { echo "overlay frames incomplete"; exit 1; }

echo "== checks"
# the vertical capture must drive exactly the frames of the 16:9 cut whose Blender layer it reuses (only screen-space fields may differ)
python3 -I - "$O/log.json" "$REF" <<'EOF'
import json, sys
V = json.load(open(sys.argv[1])); R = json.load(open(sys.argv[2])); keys = ('i', 's', 'beat', 'map', 't', 'theta', 'vertices', 'det_label', 'screen_winding', 'seg', 'cut', 'fade', 'mark', 'cam', 'screen_px')
bad = [a['i'] for a, b in zip(V['frames'], R['frames']) if any(a[k] != b[k] for k in keys)]
ok = len(V['frames']) == len(R['frames']) and not bad and V['format']['vertical']
print(('PASS' if ok else 'FAIL'), f"vertical log = 16:9 log on {len(V['frames'])} frames (state, camera, projection); differing {bad[:5]}; crop {V['format']['crop_px']} at {V['format']['at_px']}")
sys.exit(0 if ok else 1)
EOF
python3 -I slices/b01/oracle.py verify $O/log.json $E/oracle_report.json | tail -3
read CX CY CW CH AX AY < <(python3 -c "import json;f=json.load(open('$O/log.json'))['format'];print(*f['crop_px'],*f['at_px'])")
python3 -I slices/b01/captions.py $O/log.json $E/$NAME.$LG.vtt

echo "== composite and encode"
ffmpeg -loglevel error -y -f lavfi -i "color=c=0x04060b:s=1080x1920:r=30" -framerate 30 -start_number 1 -i $BL/blender/frames/f%04d.jpg -framerate 30 -i $O/f%05d.png -i $MIX -i $E/$NAME.$LG.vtt \
  -filter_complex "[1]crop=$CW:$CH:$CX:$CY[c];[0][c]overlay=$AX:$AY:shortest=1[b];[b][2]overlay=format=auto,noise=alls=2:allf=t,format=yuv420p[v]" -map "[v]" -map 3:a -map 4:s \
  -c:v libx264 -preset slow -crf 19 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 192k -c:s mov_text -metadata:s:s:0 language=$SL \
  -t $(python3 -c "print($N/30)") -movflags +faststart $E/$NAME.mp4
ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames,width,height,r_frame_rate -of compact $E/$NAME.mp4
ffmpeg -hide_banner -i $E/$NAME.mp4 -af ebur128=peak=true -f null - 2>&1 | grep -E " I:|Peak:" | tail -2
ffmpeg -loglevel error -y -i $E/$NAME.mp4 -vf "fps=1/12,scale=270:-1,tile=7x2:padding=4" -frames:v 1 $E/contact_sheet.jpg
echo "== done"
