#!/usr/bin/env bash
# FFmpeg murni: latar gradasi bergerak + header/subtitle overlay terkunci
# Hendra (nilai sama shared/overlay.css) + nada, loudnorm -14 LUFS.
# Header drawtext: kicker Bitter 30 kuning rata kiri, judul Roboto Slab 35
# rata kiri, badge Bitter 500 28 oranye atas kanan, kredit 15 kanan bawah.
# Subtitle ASS karaoke: Josefin Slab 56 center, kata aktif kuning,
# 3 kata per kelompok dari words.json (shared/words.json contoh).
# Font Bitter/Roboto/Josefin dipakai bila terpasang, selain itu DejaVu.
set -euo pipefail
mkdir -p out
font() { fc-match -f '%{file}' "$1" 2>/dev/null || echo /usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf; }
F_KICKER=$(font 'Bitter:bold')
F_TITLE=$(font 'Roboto Slab:bold')
F_BADGE=$(font 'Bitter')
F_CREDIT=$(font 'Josefin Slab')

# ASS karaoke dari shared/words.json: \k centidetik per kata.
python3 - <<'PY'
import json
words = json.load(open('shared/words.json'))
def ts(s):
    return f"0:{int(s//60):02d}:{s%60:05.2f}"
lines = ["""[Script Info]
PlayResX: 1080
PlayResY: 1920

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Alignment, MarginL, MarginR, MarginV, Outline, Shadow
Style: Sub,Josefin Slab,56,&H003FD2FF,&H00F8F0E8,&H00000000,&H64000000,-1,2,60,60,210,2,1

[Events]
Format: Layer, Start, End, Style, Text"""]
for i in range(0, len(words), 3):
    g = words[i:i+3]
    text = ' '.join('{\\k%d}%s' % (max(1, round((w['end']-w['start'])*100)), w['word']) for w in g)
    lines.append(f"Dialogue: 0,{ts(g[0]['start'])},{ts(g[-1]['end']+0.15)},Sub,{text}")
open('out/subtitle.ass', 'w').write('\n'.join(lines) + '\n')
PY

ffmpeg -y \
  -f lavfi -i "gradients=s=1080x1920:r=30:d=3:c0=0x1b2a6b:c1=0x7b2d8b:c2=0x0e7a6d:c3=0xf2b705:speed=0.02" \
  -f lavfi -i "sine=frequency=440:sample_rate=48000:duration=3" \
  -filter_complex "[0:v]drawbox=x=0:y=0:w=1080:h=230:color=0x0a1826@0.55:t=fill,drawbox=x=0:y=1574:w=1080:h=346:color=0x0a1826@0.55:t=fill,drawtext=fontfile=$F_KICKER:text='MESIN RENDER':fontsize=30:fontcolor=0xffd23f:x=56:y=44,drawtext=fontfile=$F_TITLE:text='FFmpeg — rakit frame dan suara':fontsize=35:fontcolor=white:x=56:y=92,drawbox=x=824:y=44:w=200:h=58:color=0xff7a1a:t=fill,drawtext=fontfile=$F_BADGE:text='FFMPEG':fontsize=28:fontcolor=white:x=824+(200-text_w)/2:y=58,drawtext=fontfile=$F_CREDIT:text='CC \: aset 3D polyfork (4.0)':fontsize=15:fontcolor=white@0.9:x=w-text_w-28:y=h-44,ass=out/subtitle.ass[v];[1:a]loudnorm=I=-14:TP=-1:LRA=11[a]" \
  -map "[v]" -map "[a]" -c:v libx264 -pix_fmt yuv420p -r 30 -c:a aac -ar 48000 -shortest out/ffmpeg.mp4
echo "OK out/ffmpeg.mp4"
