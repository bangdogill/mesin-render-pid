# PVI-0002 — Bagaimana GPS Tahu Posisimu?

Scene HyperFrames 40 detik, 1080×1920, 7 adegan sesuai storyboard
proposal PVI (diagram satelit + lingkaran jarak, SVG prosedural,
overlay shared terkunci tidak diubah).

Status: CODE_READY (belum dirender; render final menunggu approval
chat Hendra terikat SHA).

## Render

```bash
bash projects/PVI-0002-gps/render.sh <vo.wav>
```

- VO wajib: hasil TTS dari `narration.txt` (7 baris). Tanpa VO script
  gagal jelas; tidak ada mode demo.
- Finishing via `pipeline/finish.sh` dengan `WHISPER=1`: timing kata
  dibuat ulang dari VO asli (butuh `pipeline/requirements.txt`;
  unduhan model Whisper bisa kena rate-limit Hugging Face — cache
  model belum dipasang).
- Output: `out/PVI-0002-gps.mp4`, loudnorm -14 LUFS + QC terukur.

Catatan: timing subtitle di `index.html` masih proporsional per
adegan (placeholder). Timing final dari TTS/Whisper harus menggantikannya
sebelum render produksi, atau caption dibakar via jalur BURN.
