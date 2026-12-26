#!/usr/bin/env bash
# Finishing satu sistem: pasang trek suara (VO + SFX/ambience ducking,
# loudnorm -14 LUFS, QC terukur) ke hasil render mesin mana pun.
# Caption sudah nempel dari overlay tiap mesin; burn caption terpisah
# ada di pipeline/burn_caption.sh buat materi tanpa overlay.
#
# Pakai: bash pipeline/finish.sh out/<mesin>.mp4 [vo.wav] [naskah ACC]
#   vo.wav WAJIB untuk produksi. Demo hanya bila ALLOW_DEMO_VO=1
#   (memakai shared/vo-contoh.wav + shared/words.json).
#   WHISPER=1 -> words.json dibuat ulang dari VO (faster-whisper),
#   teks dari naskah ACC, timing dari Whisper. Butuh pipeline/requirements.txt.
#   FIT=1 -> fit_duration.py: tempo dibatasi 1,15x + jeda antarbaris,
#   caption memakai timing hasil fit. TARGET=<detik> wajib bersama FIT.
#   TTS_TIMING=<file> timing kata dari TTS (utama); tanpa itu fallback
#   timing whisper/shared yang ada. FIT mati (default) = perilaku lama.
set -euo pipefail
VIDEO=$1
VO=${2:-}
if [ -z "$VO" ]; then
  if [ "${ALLOW_DEMO_VO:-0}" = "1" ]; then
    VO=shared/vo-contoh.wav
    echo "::warning title=finish::MODE DEMO: memakai VO contoh, bukan produksi"
  else
    echo "::error title=finish::VO wajib diisi untuk produksi (atau ALLOW_DEMO_VO=1 untuk demo)" >&2
    exit 2
  fi
fi
SCRIPT=${3:-Header dan subtitle sekarang masuk semua mesin render}
FFMPEG=/usr/bin/ffmpeg; [ -x "$FFMPEG" ] || FFMPEG=ffmpeg
FFPROBE=/usr/bin/ffprobe; [ -x "$FFPROBE" ] || FFPROBE=ffprobe
DUR=$($FFPROBE -v error -show_entries format=duration -of csv=p=0 "$VIDEO")
mkdir -p out
echo "::notice title=finish::mulai $VIDEO ffmpeg=$FFMPEG"
# VO contoh disimpan base64 (push konektor hanya teks UTF-8).
if [ ! -f "$VO" ] && [ -f "$VO.b64" ]; then base64 -d "$VO.b64" > "$VO"; fi
if [ ! -s "$VO" ]; then
  echo "::error title=finish::File VO tidak ditemukan/kosong: $VO" >&2
  exit 2
fi

if [ "${WHISPER:-0}" = "1" ]; then
  "${PYTHON:-python3}" pipeline/whisper_words.py "$VO" -o out/words.json --script "$SCRIPT"
elif [ -n "${TTS_TIMING:-}" ]; then
  cp "$TTS_TIMING" out/words.json
elif [ "${ALLOW_DEMO_VO:-0}" = "1" ]; then
  cp shared/words.json out/words.json
else
  echo "::error title=finish::Timing kata wajib: WHISPER=1 atau TTS_TIMING=<file>" >&2
  exit 2
fi
if [ "${FIT:-0}" = "1" ]; then
  : "${TARGET:?FIT=1 butuh TARGET=<detik>}"
  FIT_SRC=${TTS_TIMING:-out/words.json}
  "${PYTHON:-python3}" pipeline/fit_duration.py --words "$FIT_SRC" \
    --lines "${LINES:-}" --target "$TARGET" \
    -o out/timing.json --words-out out/words.json \
    --audio "$VO" --audio-out out/vo-fit.wav || [ $? -eq 3 ]
  VO=out/vo-fit.wav
fi
"${PYTHON:-python3}" pipeline/karaoke_ass.py out/words.json \
  --ass out/caption.ass --srt out/caption.srt
"${PYTHON:-python3}" pipeline/sfx_ambience.py --cues shared/sfx-cues.json \
  --duration "$DUR" -o out/sfx.wav
"${PYTHON:-python3}" pipeline/audio_mix_qc.py --vo "$VO" --sfx out/sfx.wav -o out/mix.wav

if [ "${BURN:-0}" = "1" ]; then
  # Materi tanpa overlay: caption karaoke dibakar permanen (zona aman).
  bash pipeline/burn_caption.sh "$VIDEO" out/caption.ass "${VIDEO%.mp4}.burn.mp4"
  mv "${VIDEO%.mp4}.burn.mp4" "$VIDEO"
fi
TMP="${VIDEO%.mp4}.finish.mp4"
"$FFMPEG" -y -i "$VIDEO" -i out/mix.wav -map 0:v -map 1:a \
  -c:v copy -c:a aac -b:a 192k -ar 48000 -t "$DUR" "$TMP"
mv "$TMP" "$VIDEO"
echo "::notice title=finish::durasi video $DUR sfx $(sha256sum out/sfx.wav | cut -c1-12) mix $(sha256sum out/mix.wav | cut -c1-12)"
"${PYTHON:-python3}" pipeline/audio_mix_qc.py --check "$VIDEO"
echo "finish: $VIDEO"
