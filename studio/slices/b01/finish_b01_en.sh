#!/bin/bash
# B01 English master. The EN narration is locked to the IT slots (lines 1-12, lock_durations.py, MAX_OVERFLOW=0.3);
# only the last line keeps its own length, so only the closing beat is longer (163.83 s vs 162.55 s).
# The 2D layer is captured with  render.html?style=cinema&capture&lang=en&speech=build/b01en/speech&zoomdur=162.55&fps=30&scale=1.5&layer=overlay&out=build/b01en/overlay
# (zoomdur keeps the IT camera push-in, so the Blender frames of the IT cut stay valid except where listed in build/b01en/blender_ranges.txt).
# Run from studio/ after the overlay capture:   slices/b01/finish_b01_en.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
B=build/b01en; E=evidence/b01/en; N=4915; mkdir -p $E
[ "$(ls $B/blender/frames | wc -l | tr -d ' ')" = "$N" ] || { echo "Blender frames incomplete"; exit 1; }
[ "$(ls $B/overlay/f*.png | wc -l | tr -d ' ')" = "$N" ] || { echo "overlay frames incomplete"; exit 1; }
cmp -s <(python3 -c "import json;print(json.dumps(json.load(open('$B/overlay/log.json'))['frames']))") <(python3 -c "import json;print(json.dumps(json.load(open('$B/log_dry_en.json'))['frames']))") \
  || { echo "captured log differs from the dry log the Blender frames were rendered from"; exit 1; }

echo "== checks"
python3 -I slices/b01/oracle.py verify $B/overlay/log.json $E/oracle_report.json | tail -3
python3 -I slices/b01/check_blender_layer.py $B/overlay/log.json $B/blender $E/blender_layer_check.json

echo "== composite and encode"
python3 -I slices/b01/captions.py $B/overlay/log.json $E/b01_negative_determinant.en.vtt
cp $B/overlay/log.json $E/render_log.json
ffmpeg -loglevel error -y -framerate 30 -start_number 1 -i $B/blender/frames/f%04d.jpg -framerate 30 -i $B/overlay/f%05d.png -i $B/mix_music_norm.wav -i $E/b01_negative_determinant.en.vtt \
  -filter_complex "[0][1]overlay=format=auto,noise=alls=2:allf=t,format=yuv420p[v]" -map "[v]" -map 2:a -map 3:s \
  -c:v libx264 -preset slow -crf 19 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 192k -c:s mov_text -metadata:s:s:0 language=eng \
  -t $(python3 -c "print($N/30)") -movflags +faststart $E/b01_negative_determinant.mp4
ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames,width,height,r_frame_rate -of compact $E/b01_negative_determinant.mp4
ffmpeg -hide_banner -i $E/b01_negative_determinant.mp4 -af ebur128=peak=true -f null - 2>&1 | grep -E " I:|Peak:" | tail -2
ffmpeg -loglevel error -y -i $E/b01_negative_determinant.mp4 -vf "fps=1/10,scale=480:-1,tile=4x4:padding=4" -frames:v 1 $E/contact_sheet.jpg
echo "== done"
