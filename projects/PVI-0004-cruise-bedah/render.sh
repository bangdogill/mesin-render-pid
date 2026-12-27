#!/usr/bin/env bash
# Render PVI-0004 Cruise Ship Bedah+Exploded+Cutaway (~30 dtk) + VO Inggris Kokoro.
# Pakai: bash projects/PVI-0004-cruise-bedah/render.sh
# Jalur produksi: workflow "Render proyek" (render-project.yml),
# project_id=PVI-0004. VO digenerate di runner dari lines.json
# (build.py, Kokoro am_michael speed 1.08); timing visual/caption
# dihitung dari durasi VO aktual. Tidak ada mode demo.
set -euo pipefail
cd "$(dirname "$0")/../.."
PYTHON=${PYTHON:-python3}
KOKORO_HOME=${KOKORO_HOME:-$HOME/vo-kokoro}
if [ ! -s "$KOKORO_HOME/kokoro-v1.0.onnx" ] || [ ! -s "$KOKORO_HOME/voices-v1.0.bin" ]; then
  echo "::error title=PVI-0004::Model Kokoro tidak ada di $KOKORO_HOME (butuh kokoro-v1.0.onnx + voices-v1.0.bin)" >&2
  exit 2
fi
mkdir -p out
PROJ=projects/PVI-0004-cruise-bedah
# HyperFrames hanya melayani folder proyek: three.js dari dependensi
# repo (package.json, terpasang via npm ci) disalin ke proyek,
# pola sama seperti PVI-0002 menyalin gsap.min.js + overlay.
mkdir -p "$PROJ/vendor/three/addons/environments"
# three 0.180: three.module.js mengimpor ./three.core.js, salin keduanya
cp node_modules/three/build/three.module.js node_modules/three/build/three.core.js \
  "$PROJ/vendor/three/"
cp node_modules/three/examples/jsm/environments/RoomEnvironment.js \
  "$PROJ/vendor/three/addons/environments/"
# Subtitle karaoke: faster-whisper (pin) untuk timing per kata.
# Model base dari cache Hugging Face workflow. Gagal pasang/transkripsi
# tidak menggagalkan render: build.py fallback timing proporsional.
if ! "$PYTHON" -c "import faster_whisper" 2>/dev/null; then
  "$PYTHON" -m pip install -q "faster-whisper==1.2.1" \
    || echo "::warning::faster-whisper gagal dipasang; subtitle fallback proporsional"
fi
# VO + timing + index.html + trek sfx
KOKORO_HOME="$KOKORO_HOME" "$PYTHON" "$PROJ/build.py"
(cd "$PROJ" && npx hyperframes render -o ../../out/PVI-0004-cruise-bedah-silent.mp4)
# Mix VO+SFX ducking + loudnorm -14 LUFS + QC terukur (pipeline repo)
"$PYTHON" pipeline/audio_mix_qc.py --vo out/vo.wav --sfx out/sfx.wav -o out/mix.wav
ffmpeg -y -v error -i out/PVI-0004-cruise-bedah-silent.mp4 -i out/mix.wav \
  -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -ar 48000 -shortest \
  out/PVI-0004-cruise-bedah.mp4
"$PYTHON" pipeline/audio_mix_qc.py --check out/PVI-0004-cruise-bedah.mp4
ffprobe -v error -show_entries stream=codec_type,width,height,r_frame_rate \
  -show_entries format=duration,size -of default=noprint_wrappers=1 \
  out/PVI-0004-cruise-bedah.mp4
echo "PVI-0004 selesai: out/PVI-0004-cruise-bedah.mp4"
