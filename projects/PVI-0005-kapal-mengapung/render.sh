#!/usr/bin/env bash
# Render PVI-0005 Kapal Mengapung (bedah gaya apung, 8 bab) + VO Kokoro.
# Pakai: bash projects/PVI-0005-kapal-mengapung/render.sh
# Jalur produksi: workflow "Render proyek", project_id=PVI-0005.
set -euo pipefail
cd "$(dirname "$0")/../.."
PYTHON=${PYTHON:-python3}
KOKORO_HOME=${KOKORO_HOME:-$HOME/vo-kokoro}
if [ ! -s "$KOKORO_HOME/kokoro-v1.0.onnx" ] || [ ! -s "$KOKORO_HOME/voices-v1.0.bin" ]; then
  echo "::error title=PVI-0005::Model Kokoro tidak ada di $KOKORO_HOME" >&2
  exit 2
fi
mkdir -p out
PROJ=projects/PVI-0005-kapal-mengapung
# three.js dari dependensi repo disalin ke proyek (pola PVI-0003 warship)
mkdir -p "$PROJ/vendor/three/addons/environments"
cp node_modules/three/build/three.module.js node_modules/three/build/three.core.js "$PROJ/vendor/three/"
cp node_modules/three/examples/jsm/environments/RoomEnvironment.js "$PROJ/vendor/three/addons/environments/"
if ! "$PYTHON" -c "import faster_whisper" 2>/dev/null; then
  "$PYTHON" -m pip install -q "faster-whisper==1.2.1" \
    || echo "::warning::faster-whisper gagal dipasang; subtitle fallback proporsional"
fi
KOKORO_HOME="$KOKORO_HOME" "$PYTHON" "$PROJ/build.py"
DUR=$("$PYTHON" -c "import json;print(json.load(open('out/timing.json'))['duration'])")
PAGE="$PROJ/index.html" DUR="$DUR" OUT="PVI-0005-kapal-mengapung-silent" node scripts/capture.mjs threejs
"$PYTHON" pipeline/audio_mix_qc.py --vo out/vo.wav --sfx out/sfx.wav -o out/mix.wav
ffmpeg -y -v error -i out/PVI-0005-kapal-mengapung-silent.mp4 -i out/mix.wav \
  -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -ar 48000 -shortest \
  out/PVI-0005-kapal-mengapung.mp4
"$PYTHON" pipeline/audio_mix_qc.py --check out/PVI-0005-kapal-mengapung.mp4
ffprobe -v error -show_entries stream=codec_type,width,height,r_frame_rate \
  -show_entries format=duration,size -of default=noprint_wrappers=1 \
  out/PVI-0005-kapal-mengapung.mp4
echo "PVI-0005 selesai: out/PVI-0005-kapal-mengapung.mp4"
