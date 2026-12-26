#!/usr/bin/env bash
# Render Three.js: bila projects/active.json ada, render proyek itu
# (halaman + durasi dari file itu, audio ambience rendah, subtitle dari
# overlay proyek). Tanpa proyek aktif: demo mesin 3 detik + finishing VO.
set -euo pipefail
if [ -f projects/active.json ]; then
  PAGE=$(python3 -c "import json;print(json.load(open('projects/active.json'))['page'])")
  DUR=$(python3 -c "import json;print(json.load(open('projects/active.json'))['dur'])")
  OUT=$(python3 -c "import json;print(json.load(open('projects/active.json')).get('out','threejs'))")
  echo "::notice title=render-threejs::proyek aktif $PAGE durasi ${DUR}s"
  PAGE="$PAGE" DUR="$DUR" OUT="$OUT" node scripts/capture.mjs threejs
  python3 pipeline/sfx_ambience.py --cues shared/sfx-cues.json --duration "$DUR" -o out/ambience.wav
  ffmpeg -y -i "out/$OUT.mp4" -i out/ambience.wav -map 0:v -map 1:a \
    -c:v copy -c:a aac -b:a 192k -ar 48000 -shortest "out/$OUT.final.mp4"
  mv "out/$OUT.final.mp4" "out/$OUT.mp4"
else
  node scripts/capture.mjs threejs && ALLOW_DEMO_VO=1 bash pipeline/finish.sh out/threejs.mp4
fi
