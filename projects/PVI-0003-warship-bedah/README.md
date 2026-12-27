# PVI-0003 — Warship: Bedah + Exploded

Explainer vertikal 1080×1920/30fps, ±75 detik, bahasa Inggris.
Format gabungan: grammar bab /bedah (hook skala → dimensi →
walkaround → mekanisme → bawah garis air → cutaway → recap) dengan
exploded view 6 lapisan sebagai bab inti. Kapal frigate generik,
dimensi dinyatakan tipikal ("about 120 m / 15 m"), bukan spesifikasi
kapal tertentu. Tanpa musik (dinyatakan apa adanya).

## Isi folder

- `template.html` — scene Three.js prosedural (placeholder
  `__SPEC__`/`__DURATION__` diisi `build.py` saat render).
- `index.html` — hasil isi spec dari produksi lokal (timing
  storyboard yang sudah lolos QC); di runner ditulis ulang `build.py`
  mengikuti durasi VO aktual.
- `lines.json` / `narration.txt` — naskah 14 baris Inggris.
- `build.py` — generate VO Kokoro `am_michael` speed 1.08 dari
  `lines.json`, hitung timing bab/caption dari durasi VO aktual,
  tulis `index.html`, `out/vo.wav`, `out/sfx.wav`, `out/timing.json`.
  VO tidak di-commit sebagai WAV.
- `render.sh` — salin three.js dari `node_modules` repo ke
  `vendor/` proyek (HyperFrames hanya melayani folder proyek, pola
  PVI-0002), render HyperFrames, mix VO+SFX + loudnorm -14 LUFS +
  QC via `pipeline/audio_mix_qc.py`, mux AAC.
- `fonts/` — Inter 500/600/700 + JetBrains Mono 500 (OFL, lisensi
  ikut di folder).
- `sfx/` — hanya 8 file yang dipakai video ini (aturan gudang
  asset); lisensi di `sfx/LICENSES.md`.
- `spec.json` — spec/timing produksi lokal, referensi QC storyboard.

## Render

Jalur produksi: workflow **Render proyek** (`render-project.yml`)
di tab Actions — input `project_id=PVI-0003`, `commit_sha`, dan
`approval_commit_sha` (wajib identik, approval chat Hendra terikat
SHA). Output `out/PVI-0003-warship-bedah.mp4`, artifact
`video-PVI-0003-<sha>`.

Lokal (butuh model Kokoro di `~/vo-kokoro` atau `$KOKORO_HOME`,
`npm ci` sudah jalan): `bash projects/PVI-0003-warship-bedah/render.sh`
— hanya untuk QC/still; render penuh produksi di GitHub Actions.


## Revisi subtitle HUD (2026-12-27)

Judul HUD pojok kiri atas (Barlow Condensed Bold 88px, oranye
#FF6B1A) + subtitle karaoke kata-per-kata tengah bawah y≈1500
(58px uppercase, kata aktif dikunci siku oranye). Timing per kata
dari faster-whisper==1.2.1 (word_timestamps, model base dari cache
workflow) atas VO Kokoro; fallback proporsional bila gagal.
Font Barlow Condensed OFL di `fonts/` (+ `OFL-barlow.txt`).
