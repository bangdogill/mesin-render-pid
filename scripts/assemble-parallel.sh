#!/usr/bin/env bash
# Rakit segmen paralel jadi video final + audio.
# Pakai (dari root repo): bash scripts/assemble-parallel.sh <OUT_MP4> <SEG_DIR>
# SEG_DIR berisi seg-0.mp4 .. seg-N.mp4 berurutan; out/vo.wav dan
# out/sfx.wav dari job prepare. Audio: pipeline/audio_mix_qc.py
# (loudnorm -14 LUFS, pola render.sh PVI-0005).
set -euo pipefail
OUT_MP4=${1:?OUT_MP4 wajib}
SEG_DIR=${2:-segments}
PYTHON=${PYTHON:-python3}
mkdir -p out "$(dirname "$OUT_MP4")"
LIST=$(mktemp)
trap 'rm -f "$LIST"' EXIT
# urut numerik seg-0, seg-1, ... seg-10 (bukan leksikografis)
for f in $(ls "$SEG_DIR"/seg-*.mp4 | sort -t- -k2 -n); do
  echo "file '$(cd "$(dirname "$f")" && pwd)/$(basename "$f")'" >> "$LIST"
done
echo "segmen:"; cat "$LIST"
ffmpeg -y -v error -f concat -safe 0 -i "$LIST" -c copy out/silent-joined.mp4
"$PYTHON" pipeline/audio_mix_qc.py --vo out/vo.wav --sfx out/sfx.wav -o out/mix.wav
ffmpeg -y -v error -i out/silent-joined.mp4 -i out/mix.wav \
  -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -ar 48000 -shortest \
  "$OUT_MP4"
"$PYTHON" pipeline/audio_mix_qc.py --check "$OUT_MP4"
ffprobe -v error -show_entries stream=codec_type,width,height,r_frame_rate \
  -show_entries format=duration,size -of default=noprint_wrappers=1 "$OUT_MP4"
echo "rakit selesai: $OUT_MP4"
