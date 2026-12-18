# mesin-render-pid

Satu sistem render di GitHub Actions, lima mesin. Tiap video pilih mesinnya:

| Mesin | Folder | Buat apa |
|---|---|---|
| Three.js | `engines/threejs/` | dunia 3D low-poly |
| HyperFrames | `engines/hyperframes/` | teks, label, diagram bergerak (HTML+GSAP) |
| Remotion | `engines/remotion/` | video seri, satu template banyak episode (React) |
| GSAP | `engines/gsap/` | gerak halus seekable, nempel di mesin lain |
| FFmpeg | `engines/ffmpeg/` | rakit frame, suara, subtitle jadi video final |

## Render di GitHub

Actions → **Render mesin** → Run workflow → pilih mesin (`all` = kelimanya).
Hasil: artifact `video-<mesin>` berisi MP4 1080x1920.

Three.js dan GSAP dirender frame-per-frame pakai Playwright (Chromium headless)
lalu dirakit FFmpeg. HyperFrames dan Remotion pakai renderer bawaannya.
FFmpeg murni: filter + drawtext + loudnorm -14 LUFS.

## Header dan subtitle

Setting terkunci Hendra di `shared/overlay.css` + `shared/overlay.js`:
badge Bitter 500 28px oranye atas kanan, kicker Bitter 30px kuning rata
kiri, judul Roboto Slab 35px rata kiri, subtitle Josefin Slab 56px center
kata aktif kuning (3 kata per kelompok, timing `words.json`
faster-whisper), kredit Josefin Slab 15px kanan bawah.

Terpasang di kelima mesin: Three.js dan GSAP lewat `shared/` +
`__subtitle(t)` di `__seek`, HyperFrames lewat salinan lokal
`engines/hyperframes/overlay.*` (komposisi disalin ke folder temp) dengan
subtitle digerakkan timeline, Remotion lewat komponen
`engines/remotion/src/Overlay.tsx`, FFmpeg lewat drawtext header + ASS
karaoke dari `shared/words.json`.

## Pipeline suara dan caption

Finishing nempel di semua mesin lewat `pipeline/finish.sh` sesudah render:
trek suara VO + SFX/ambience dipasang, loudnorm -14 LUFS, QC terukur
(gagal = render berhenti). Modulnya:

| Skill | Modul | Kegunaan |
|---|---|---|
| local-faster-whisper-caption | `pipeline/whisper_words.py` | VO -> `words.json` timestamp kata; teks dari naskah ACC, timing dari Whisper |
| local-caption-srt-burn | `pipeline/burn_caption.sh` | burn caption ASS/SRT permanen, frasa 3 kata |
| local-reframe-caption-916 | `pipeline/karaoke_ass.py` + `REFRAME=1` | karaoke ASS zona aman platform, center-crop 1080x1920 |
| local-audio-mix-qc | `pipeline/audio_mix_qc.py` | VO di atas SFX (ducking), loudnorm dua tahap -14 LUFS, QC true peak |
| local-sfx-ambience-design | `pipeline/sfx_ambience.py` | trek ambience + cue SFX dari `shared/sfx-cues.json`, level di bawah VO |
| fit durasi (teknik terinspirasi fit.py thuann-vn/claude-3d-animated-shorts, MIT; implementasi sendiri) | `pipeline/fit_duration.py` + `FIT=1 TARGET=<detik>` di finish.sh | tempo VO dibatasi 1,15x + jeda antarbaris sebelum render; naskah kepanjangan diperingatkan + saran potong kata; timing kata dari TTS (`TTS_TIMING=`) utama, fallback whisper; caption memakai timing hasil fit |
| VO Kokoro (Kokoro-82M ONNX, Apache-2.0, gratis CPU; upgrade Bailian 18 Des 2026) | `pipeline/vo_tts.py --engine kokoro\|piper` | VO Inggris narator am_michael, suara per tokoh (chief am_adam -2st lambat, hero am_michael, Ti af_bella +2st cepat), timing kata asli faster-whisper per baris (difflib align) buat caption/mulut; Piper en_US-lessac tetap pilihan rollback. Pasang di VPS: venv ~/vo-kokoro + kokoro-v1.0.onnx/voices-v1.0.bin, jalankan python venv itu |

Mesin FFmpeg menjalankan kelimanya penuh (`WHISPER=1 BURN=1`, VO contoh
`shared/vo-contoh.wav`, faster-whisper di venv dari
`pipeline/requirements.txt`). Mesin lain: caption dari overlay, finishing
suara + QC yang sama. Cue SFX asli: isi `shared/sfx-cues.json` dengan
file + detik aksi visualnya.
