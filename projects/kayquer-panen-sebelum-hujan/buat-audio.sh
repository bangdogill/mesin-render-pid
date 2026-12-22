#!/usr/bin/env bash
# Bed ambience prosedural tanpa VO: cerah pelan -> angin naik -> hujan.
# Layer: angin (pink noise lowpass, envelope), hujan (white noise bandpass,
# masuk 24,5 dtk menguat sampai 40 dtk, bertahan), gemuruh roda gerobak
# sangat pelan (brown noise lowpass 13-40 dtk). Tanpa foley sorak.
set -euo pipefail
OUT="${1:-bed.wav}"
ffmpeg -y -v error \
 -f lavfi -i "anoisesrc=color=pink:duration=52:sample_rate=48000:seed=7" \
 -f lavfi -i "anoisesrc=color=white:duration=52:sample_rate=48000:seed=11" \
 -f lavfi -i "anoisesrc=color=brown:duration=52:sample_rate=48000:seed=13" \
 -filter_complex "\
[0:a]lowpass=f=500,volume='0.10+0.25*min(max((t-3.5)/10,0),1)-0.08*min(max((t-40)/6,0),1)':eval=frame,afade=t=in:d=1,afade=t=out:st=50.5:d=1.5[angin];\
[1:a]highpass=f=900,lowpass=f=6500,volume='0.55*min(max((t-24.5)/15.5,0),1)':eval=frame,afade=t=out:st=50.5:d=1.5[hujan];\
[2:a]lowpass=f=160,volume='0.20*min(max((t-13)/2,0),1)*(1-min(max((t-38)/2,0),1))':eval=frame[roda];\
[angin][hujan][roda]amix=inputs=3:normalize=0,alimiter=limit=0.5[a]" \
 -map "[a]" -ar 48000 -ac 2 "$OUT"
echo "OK $OUT"
