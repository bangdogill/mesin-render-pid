#!/usr/bin/env bash
# Skill local-caption-srt-burn + local-reframe-caption-916:
# burn caption ASS karaoke / SRT ke video 9:16, dan reframe center-crop
# materi horizontal jadi 1080x1920 sebelum burn.
#
# Pakai:
#   bash pipeline/burn_caption.sh masuk.mp4 out/caption.ass keluar.mp4
#   REFRAME=1 bash pipeline/burn_caption.sh materi.mp4 out/caption.srt keluar.mp4
#   CROP_X=0.3 REFRAME=1 ...   # subjek tidak di tengah: geser crop manual
set -euo pipefail
IN=$1; CAP=$2; OUT=$3
mkdir -p "$(dirname "$OUT")"
case "$CAP" in
  *.ass) CAPF="ass=$CAP" ;;
  *.srt) CAPF="subtitles=$CAP:force_style='FontName=Josefin Slab,FontSize=20,Bold=1,PrimaryColour=&H00F8F0E8,Alignment=2,MarginV=70'" ;;
  *) echo "caption harus .ass atau .srt" >&2; exit 1 ;;
esac
VF="$CAPF"
if [ "${REFRAME:-0}" = "1" ]; then
  # Center-crop aman 9:16 (cek frame contoh dulu siapa yang kepotong).
  VF="crop=w='ih*9/16':h=ih:x='(iw-ih*9/16)*${CROP_X:-0.5}':y=0,scale=1080:1920,$CAPF"
fi
FFMPEG=/usr/bin/ffmpeg; [ -x "$FFMPEG" ] || FFMPEG=ffmpeg
"$FFMPEG" -y -i "$IN" -vf "$VF" -c:v libx264 -pix_fmt yuv420p -r 30 \
  -c:a copy "$OUT"
echo "burn: $CAP -> $OUT"
