# PVI-0010 — Village Water Episode 3: The First Storm

Paket animasi siap PR, vertikal 1080×1920, 30 fps, 58 detik,
7 scene. Dibangun dari 7 still lolos verdict Hendra 2027-01-02
(scene1 Eteru, scene2 v2, scene3 v2, scene4, scene5, scene6 v4,
scene7 v2); komposisi still tidak diubah, kecuali scene1
disesuaikan ke grid 0–5 dtk dan subtitle mengikuti narasi
upgrade. Sebab-akibat terkunci: pintu air DITUTUP saat badai +
tanggul menahan banjir, atap diperbaiki dari DALAM, air sumur
keruh dari banjir dan tidak diminum. Karakter bergerak mengikuti
rute kegiatan, tidak di tempat.

## Isi

| File | Isi |
|---|---|
| `template.html` | Wrapper lazy SATU iframe (pola PVI-0009 PR #24), `__seek(t global 0..58)` async menunggu scene ready, `__duration=58` |
| `scene1.html` … `scene7.html` | Scene animasi deterministik (murni fungsi `t` global) |
| `eteru/` | 3 modul Eteru Apache-2.0 ekspor resmi: Driving Rain #53, Summit Thunderstorm #4785, Morning Mist #63 (seed + update(tt)) |
| `assets/` | Aset Episode 1/2 dipakai ulang (kit terrain CC0, Quaternius CC0, model Bob; `assets/LICENSES.md`) |
| `aset-material/`, `aset-rangka/` | GLB Bob Episode 2 dipakai ulang |
| `build.py`, `lines.json`, `sfx/` | Build VO/SFX/musik; `index.html` + `out/vo.wav`/`out/sfx.wav`/`out/timing.json` |
| `vo/` | VO Riko `vo1.mp3` … `vo7.mp3` (Google AI Studio Gemini 3.8 Flash TTS, digenerate 2027-01-02); build gagal keras bila hilang/melebihi jendela — vo1 digenerate ulang lebih cepat 2027-01-02, trimmed 4,00 dtk / jendela 4,6 dtk — muat, build preflight lolos |

Grid: S1 0–5 hook badai, S2 5–13 bersiap/ikat tali,
S3 13–21 sungai naik/pintu air ditutup, S4 21–30 tali lepas/
bocor/ikat dari dalam, S5 30–39 fondasi/lantai kering,
S6 39–48 pagi berkabut/periksa, S7 48–58 sumur keruh.
Label maks 2 per scene, besar kuning `#ffe45c` outline gelap.
Karaoke kata-per-kata sinkron jendela VO.

## Audio

VO Riko (Google AI Studio Gemini 3.8 Flash TTS). Musik folk
pentatonik sintesis sendiri pelan. SFX badai sintesis: hujan +
angin intensitas per scene (puncak S3–S5, berhenti S6) dengan
ducking −9 dB saat VO bicara, guruh petir S1/S3/S4, tetes bocor
S4, pintu air S3, ember sumur S7, burung pagi S6–S7 (Kenney
CC0 + sintesis, `sfx/LICENSES.md`). Scene 6 VO mulai +1,4 dtk
(hening pagi dulu). Loudnorm −14 LUFS di assemble workflow.

## Render (alur PVI terkunci)

Satu PR via browser berisi paket utuh + mapping workflow
`render-parallel.yml` PVI-0010 (1080×1920) → satu approval
Hendra terikat SHA → render paralel per chapter GitHub Actions
(workflow menyalin `vendor/three/` saat run).
