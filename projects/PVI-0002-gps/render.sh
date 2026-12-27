#!/usr/bin/env bash
# Render PVI-0002 GPS (HyperFrames 40 dtk) + VO Inggris Kokoro + finishing.
# Pakai: bash projects/PVI-0002-gps/render.sh
# VO dibuat dari lines.json via pipeline/vo_tts.py (Kokoro en-us,
# model di $KOKORO_HOME, default ~/vo-kokoro). Tidak ada mode demo.
set -euo pipefail
cd "$(dirname "$0")/../.."
PYTHON=${PYTHON:-python3}
KOKORO_HOME=${KOKORO_HOME:-$HOME/vo-kokoro}
if [ ! -s "$KOKORO_HOME/kokoro-v1.0.onnx" ] || [ ! -s "$KOKORO_HOME/voices-v1.0.bin" ]; then
  echo "::error title=PVI-0002::Model Kokoro tidak ada di $KOKORO_HOME (butuh kokoro-v1.0.onnx + voices-v1.0.bin)" >&2
  exit 2
fi
mkdir -p out
# HyperFrames hanya melayani folder proyek: salin aset terkunci ke proyek
cp engines/hyperframes/gsap.min.js shared/overlay.css shared/overlay.js projects/PVI-0002-gps/
KOKORO_HOME="$KOKORO_HOME" "$PYTHON" pipeline/vo_tts.py \
  --lines projects/PVI-0002-gps/lines.json \
  -o out/vo.wav --words-out out/words-tts.json
(cd projects/PVI-0002-gps && npx hyperframes render -o ../../out/PVI-0002-gps.mp4)
SCRIPT=$(cat projects/PVI-0002-gps/narration.txt)
PYTHON="$PYTHON" TTS_TIMING=out/words-tts.json \
  bash pipeline/finish.sh out/PVI-0002-gps.mp4 out/vo.wav "$SCRIPT"
echo "PVI-0002 selesai: out/PVI-0002-gps.mp4"
