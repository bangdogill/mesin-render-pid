# PVI-0009 — Village Water Episode 2: The First House

Paket animasi siap PR, vertikal 1080×1920, 30 fps, 65 detik,
9 scene. Dibangun dari 9 still yang lolos verdict Hendra
2027-01-01; komposisi/logika pembangunan still tidak diubah —
framing still adalah titik tengah gerakan kamera tiap scene.
Urutan pembangunan terkunci: material tidak muncul sebelum
penyiapan material, fondasi setelah material, rangka dinding
sebelum rangka atap, tiang utama + bubungan satu batang utuh,
finishing atap/pintu/jalan/kebun sebelum perayaan.

## Isi

| File | Isi |
|---|---|
| `template.html` | Wrapper 9 iframe scene 1080×1920, `__ready` setelah semua scene ready, `__seek(t global 0..65)`, `__duration=65` |
| `scene1.html` … `scene9.html` | Scene animasi deterministik (murni fungsi `t` global) |
| `assets/` | Aset Episode 1 yang dipakai ulang (tekstur kit terrain CC0, karakter/alam Quaternius CC0, model Bob; lihat `assets/LICENSES.md`) |
| `aset-material/` | 7 GLB Bob buatan sendiri: tumpuk-batu/kayu/rumbia, ikat-bambu, gerobak-batu, keranjang-batu, balok-pikul |
| `aset-rangka/` | 6 GLB Bob buatan sendiri: rangka-rumah, rangka-atap, rumah-dinding-atap, rumah-finishing, rumah-selesai, daun-pintu |
| `build.py`, `lines.json`, `sfx/` | Build VO/SFX/musik; menghasilkan `index.html` + `out/vo.wav`/`out/sfx.wav`/`out/timing.json` |
| `vo/` | VO Riko `vo1.mp3` … `vo9.mp3` — sudah ada 9 file; build gagal keras bila hilang |

Grid: S1 0–5 lahan, S2 5–13 meratakan, S3 13–21 material,
S4 21–29 fondasi, S5 29–39 rangka dinding (tiang miring),
S6 39–46 rangka atap aman, S7 46–52 dinding/sekat/rumbia,
S8 52–58 finishing (rumbia terakhir, pintu, jalan, kebun),
S9 58–65 perayaan + teaser Episode 3.

Label maks 2 per scene, besar kuning `#ffe45c` outline gelap.
Karaoke kata-per-kata sinkron jendela VO (spec dari build.py;
tanpa build memakai jendela default start+0,4).

## Audio

VO Riko (Google AI Studio Gemini 3.8 Flash TTS, dipilih Hendra),
satu file per scene di `vo/`. Musik folk pentatonik sintesis
sendiri gaya Episode 1. SFX per tahap: cangkul S2, batu/kayu
S3–S4, derak kayu/tali S5–S6, desis rumbia S7–S8, pintu S8,
sorak + guruh petir jauh S9 (Kenney CC0 + sintesis, lihat
`sfx/LICENSES.md`). Loudnorm −14 LUFS di assemble workflow.

## Render (alur PVI terkunci)

Satu PR via browser berisi paket utuh + mapping workflow
`render-parallel.yml` PVI-0009 (1080×1920) → satu approval
Hendra terikat SHA → render paralel per chapter GitHub Actions
(workflow menyalin `vendor/three/` saat run; importmap scene
menunjuk `./vendor/three/three.module.js`).
