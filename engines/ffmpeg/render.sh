#!/usr/bin/env bash
# FFmpeg murni: latar gradasi bergerak + header overlay terkunci Hendra
# (nilai sama shared/overlay.css), lalu finishing pipeline satu sistem:
# faster-whisper timestamp kata dari VO contoh (teks naskah ACC),
# caption karaoke ASS zona aman dibakar, SFX/ambience ducking di bawah
# VO, loudnorm dua tahap -14 LUFS + QC terukur (pipeline/finish.sh).
# Font Bitter/Roboto/Josefin dipakai bila terpasang, selain itu DejaVu.
set -euo pipefail
trap 'echo "::error title=ffmpeg-engine::gagal di baris $LINENO: $BASH_COMMAND"' ERR
echo "::notice title=ffmpeg-engine::mulai python=$(python3 --version 2>&1)"
mkdir -p out
font() { fc-match -f '%{file}' "$1" 2>/dev/null || echo /usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf; }
F_KICKER=$(font 'Bitter:bold')
F_TITLE=$(font 'Roboto Slab:bold')
F_BADGE=$(font 'Bitter')
F_CREDIT=$(font 'Josefin Slab')

ffmpeg -y \
  -f lavfi -i "gradients=s=1080x1920:r=30:d=3:c0=0x1b2a6b:c1=0x7b2d8b:c2=0x0e7a6d:c3=0xf2b705:speed=0.02" \
  -filter_complex "[0:v]drawbox=x=0:y=0:w=1080:h=230:color=0x0a1826@0.55:t=fill,drawbox=x=0:y=1574:w=1080:h=346:color=0x0a1826@0.55:t=fill,drawtext=fontfile=$F_KICKER:text='MESIN RENDER':fontsize=30:fontcolor=0xffd23f:x=56:y=44,drawtext=fontfile=$F_TITLE:text='FFmpeg — rakit frame dan suara':fontsize=35:fontcolor=white:x=56:y=92,drawbox=x=824:y=44:w=200:h=58:color=0xff7a1a:t=fill,drawtext=fontfile=$F_BADGE:text='FFMPEG':fontsize=28:fontcolor=white:x=824+(200-text_w)/2:y=58,drawtext=fontfile=$F_CREDIT:text='CC \: aset 3D polyfork (4.0)':fontsize=15:fontcolor=white@0.9:x=w-text_w-28:y=h-44[v]" \
  -map "[v]" -c:v libx264 -pix_fmt yuv420p -r 30 out/ffmpeg.mp4

echo "::notice title=ffmpeg-engine::gradients beres, pasang venv whisper"
# faster-whisper di venv sendiri (av dikunci, lihat pipeline/requirements.txt).
# av dipasang dari wheel binary; kalau python runner tidak punya wheel
# (run #6: pip build sdist av gagal, libav dev tidak ada), pasang paket
# dev libav lewat apt lalu ulangi pip supaya build sdist bisa jalan.
# Python runner 3.14: tokenizers/av 14.2 tidak ada wheel cp314 dan
# build sdist gagal (run #11). Venv whisper wajib python <=3.13:
# pakai yang terpasang bila ada, selain itu unduh via uv.
PYBIN=""
for c in python3.12 python3.13 python3.11 \
    /opt/hostedtoolcache/Python/3.12*/x64/bin/python3.12 \
    /opt/hostedtoolcache/Python/3.13*/x64/bin/python3.13; do
  if command -v "$c" >/dev/null 2>&1; then PYBIN=$c; break; fi
done
if [ -n "$PYBIN" ]; then
  echo "::notice title=ffmpeg-engine::venv whisper pakai $PYBIN"
  "$PYBIN" -m venv /tmp/venv-whisper
else
  echo "::notice title=ffmpeg-engine::python <=3.13 tidak ada, unduh via uv"
  curl -LsSf https://astral.sh/uv/install.sh | sh
  export PATH="$HOME/.local/bin:$PATH"
  uv python install 3.12
  uv venv --seed --python 3.12 /tmp/venv-whisper
fi
if ! /tmp/venv-whisper/bin/pip install -q --prefer-binary \
    -r pipeline/requirements.txt; then
  echo "pip gagal (wheel av tidak ada?), pasang libav dev lalu ulangi"
  sudo apt-get update -qq
  sudo apt-get install -y -qq pkg-config libavformat-dev libavcodec-dev \
    libavdevice-dev libavutil-dev libavfilter-dev libswscale-dev \
    libswresample-dev
  /tmp/venv-whisper/bin/pip install -q -r pipeline/requirements.txt
fi
echo "::notice title=ffmpeg-engine::pip requirements beres, mulai finish whisper"
PYTHON=/tmp/venv-whisper/bin/python WHISPER=1 BURN=1 \
  ALLOW_DEMO_VO=1 bash pipeline/finish.sh out/ffmpeg.mp4
echo "OK out/ffmpeg.mp4"
