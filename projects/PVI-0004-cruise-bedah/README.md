# PVI-0004 — Cruise Ship: Bedah + Exploded + Cutaway

Explainer vertikal 1080×1920/30fps, ±30 detik, bahasa Inggris.
Kapal pesiar generik prosedural three.js di laut senja (tanpa logo/
merek dagang), storyboard 4 still disetujui Hendra 2026-12-27:
opening utuh → lapisan terpisah (top deck / cabin blocks / hull) →
cutaway dollhouse interior berlabel → menyatu loop.
Dimensi dinyatakan tipikal ("about three hundred metres"), bukan
spesifikasi kapal tertentu. Tanpa musik (dinyatakan apa adanya).

## Isi folder

- `template.html` — scene Three.js prosedural seekable
  (`window.__ready`, `window.__seek(t)`, event `hf-seek`);
  placeholder `__SPEC__`/`__DURATION__` diisi `build.py`.
  Judul HUD Barlow Condensed 88px oranye #FF6B1A pojok kiri atas,
  subtitle karaoke 58px y≈1500 kata aktif siku oranye.
- `index.html` — spec estimasi lokal untuk QC still; di runner
  ditulis ulang `build.py` mengikuti durasi VO aktual.
- `lines.json` / `narration.txt` — naskah 6 baris Inggris, 70 kata.
- `build.py` — VO Kokoro `am_michael` speed 1.08, timing
  bab/caption/explode/cutaway/reassemble dari durasi VO aktual,
  subtitle karaoke faster-whisper (word_timestamps, model base),
  fallback proporsional. Output `index.html`, `out/vo.wav`,
  `out/sfx.wav`, `out/timing.json`. VO tidak di-commit.
- `render.sh` — salin three.js dari `node_modules` repo ke
  `vendor/`, render HyperFrames, mix VO+SFX + loudnorm -14 LUFS +
  QC via `pipeline/audio_mix_qc.py`, mux AAC.
- `fonts/` — Barlow Condensed + Inter + JetBrains Mono (OFL).
- `sfx/` — hanya file yang dipakai (whoosh/pop/metal/confirm dari
  Gudang Asset); lisensi di `sfx/LICENSES.md`.
- `spec.json` — spec estimasi lokal QC (durasi ±29,8 dtk).
- `qc/` — still QC lokal, tidak masuk repo (.gitignore).

## Render

Jalur produksi: workflow **Render proyek** (`render-project.yml`),
input `project_id=PVI-0004`, `commit_sha`, `approval_commit_sha`
identik (approval chat Hendra terikat SHA). Output
`out/PVI-0004-cruise-bedah.mp4`, artifact `video-PVI-0004-<sha>`.

CATATAN: `render-project.yml` saat ini hanya mengenal PVI-0002 dan
PVI-0003 pada langkah "Tentukan proyek". Case PVI-0004 harus
ditambahkan ke workflow (file workflow hanya bisa diubah via
browser) sebelum render final dijalankan.
