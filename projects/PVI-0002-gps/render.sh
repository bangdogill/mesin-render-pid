#!/usr/bin/env bash
# Render PVI-0002 GPS (HyperFrames 40 dtk) + finishing produksi.
# Pakai: bash projects/PVI-0002-gps/render.sh <vo.wav>
# VO wajib (hasil TTS dari narration.txt); tidak ada mode demo di sini.
set -euo pipefail
cd "$(dirname "$0")/../.."
VO=${1:-}
if [ -z "$VO" ] || [ ! -s "$VO" ]; then
  echo "::error title=PVI-0002::VO wajib diberikan dan file harus ada: render.sh <vo.wav>" >&2
  exit 2
fi
mkdir -p out
(cd projects/PVI-0002-gps && npx hyperframes render -o ../../out/PVI-0002-gps.mp4)
SCRIPT=$(cat projects/PVI-0002-gps/narration.txt)
WHISPER=1 bash pipeline/finish.sh out/PVI-0002-gps.mp4 "$VO" "$SCRIPT"
echo "PVI-0002 selesai: out/PVI-0002-gps.mp4"
