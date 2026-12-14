#!/usr/bin/env bash
# FFmpeg murni: latar gradasi bergerak + drawtext + nada, loudnorm -14 LUFS.
set -euo pipefail
mkdir -p out
FONT=$(fc-match -f '%{file}' 'DejaVu Sans:bold' 2>/dev/null || echo /usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf)
ffmpeg -y   -f lavfi -i "gradients=s=1080x1920:r=30:d=3:c0=0x1b2a6b:c1=0x7b2d8b:c2=0x0e7a6d:c3=0xf2b705:speed=0.02"   -f lavfi -i "sine=frequency=440:sample_rate=48000:duration=3"   -filter_complex "[0:v]drawtext=fontfile=$FONT:text='FFMPEG':fontsize=130:fontcolor=white:x=60:y=300,drawtext=fontfile=$FONT:text='rakit frame, suara, subtitle':fontsize=52:fontcolor=white:x=64:y=480[v];[1:a]loudnorm=I=-14:TP=-1:LRA=11[a]"   -map "[v]" -map "[a]" -c:v libx264 -pix_fmt yuv420p -r 30 -c:a aac -ar 48000 -shortest out/ffmpeg.mp4
echo "OK out/ffmpeg.mp4"
