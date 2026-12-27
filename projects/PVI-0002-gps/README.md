# PVI-0002 — How Does GPS Know Where You Are?

Scene HyperFrames 40 detik, 1080×1920, 7 adegan sesuai storyboard
proposal PVI (diagram satelit + lingkaran jarak, SVG prosedural,
overlay shared terkunci tidak diubah).

Narasi **Inggris** (keputusan Hendra 2026-12-27) memakai TTS yang
sudah ada: Kokoro en-us via `pipeline/vo_tts.py`, naskah di
`narration.txt` / `lines.json` (speaker `narrator`).

Status: CODE_READY (belum dirender; render final menunggu approval
chat Hendra terikat SHA).

## Render

Jalur produksi: workflow **Render proyek** (`render-project.yml`)
di tab Actions — input `project_id`, `commit_sha`, dan
`approval_commit_sha` (wajib identik). Workflow memasang dependensi,
mengunduh model Kokoro (ter-cache), menjalankan `render.sh`, dan
mengunggah artifact `video-PVI-0002-<sha>`.

Lokal (butuh model Kokoro di `~/vo-kokoro` atau `$KOKORO_HOME`):

```bash
bash projects/PVI-0002-gps/render.sh
```

- VO dibuat otomatis dari `lines.json`; tanpa model Kokoro script
  gagal jelas. Tidak ada mode demo.
- Timing kata dari TTS (`out/words-tts.json`) masuk ke
  `pipeline/finish.sh` via `TTS_TIMING`.
- Output: `out/PVI-0002-gps.mp4`, loudnorm -14 LUFS + QC terukur.

Catatan: timing subtitle overlay di `index.html` masih proporsional
per adegan (placeholder dari naskah Inggris). Timing final TTS harus
menggantikannya sebelum render produksi, atau caption dibakar via
jalur BURN.
