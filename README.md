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
