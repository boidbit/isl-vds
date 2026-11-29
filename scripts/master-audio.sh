#!/usr/bin/env bash
# Final audio master of a rendered film (idea from github.com/mromidev/claude-animated-shorts, MIT; ffmpeg-only here):
# two-pass EBU R128 loudness normalisation to YouTube's reference level and a true-peak ceiling, so no sound effect
# ever peaks too loud and every video plays at the same volume. The video stream is copied untouched.
#   scripts/master-audio.sh out/<name>.mp4            (replaces the file in place)
# Targets: -14 LUFS integrated, true peak <= -1.5 dBTP, loudness range <= 11 LU.
set -euo pipefail
in="$1"
tmp="${in%.mp4}.master.mp4"
I=-14
TP=-1.5
LRA=11
# pass 1: measure
json=$(ffmpeg -hide_banner -nostats -i "$in" -af "loudnorm=I=$I:TP=$TP:LRA=$LRA:print_format=json" -f null - 2>&1 | sed -n '/^{/,/^}/p')
get() { echo "$json" | sed -n "s/.*\"$1\" : \"\([^\"]*\)\".*/\1/p"; }
mi=$(get input_i); mtp=$(get input_tp); mlra=$(get input_lra); mth=$(get input_thresh); off=$(get target_offset)
echo "measured: ${mi} LUFS, ${mtp} dBTP, LRA ${mlra}"
# pass 2: linear normalisation with the measured values + a look-ahead limiter as a safety ceiling
ffmpeg -hide_banner -loglevel error -y -i "$in" -c:v copy \
  -af "loudnorm=I=$I:TP=$TP:LRA=$LRA:measured_I=$mi:measured_TP=$mtp:measured_LRA=$mlra:measured_thresh=$mth:offset=$off:linear=true,alimiter=limit=0.84:level=false,aresample=48000" \
  -c:a aac -b:a 192k -movflags +faststart "$tmp"
mv "$tmp" "$in"
ffmpeg -hide_banner -nostats -i "$in" -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+(I:|Peak:)" | sed 's/^ */after: /'
