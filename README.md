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
