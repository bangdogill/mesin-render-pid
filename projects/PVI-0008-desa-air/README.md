# PVI-0008 — Desa Air Episode 1: "Gimana Desa Dulu Dapat Air?"

Paket animasi lokal siap repo, 60 detik, 16:9 1920×1080 30 fps,
narasi Indonesia. Dibangun dari 6 still final yang sudah lolos
verdict Hendra (2026-12-31); komposisi/isi still tidak diubah —
framing still adalah titik tengah/akhir gerakan kamera tiap scene,
pose karakter still persis pada waktu still-nya.

## Isi

| File | Isi |
|---|---|
| `template.html` | Wrapper: 6 iframe scene 1920×1080, `window.__ready` setelah semua scene ready, `window.__seek(t global 0..60)`, `window.__duration=60` |
| `scene1.html` … `scene6.html` | Scene animasi deterministik (murni fungsi `t` global, tanpa jam dinding/random) |
| `assets/` | Hanya aset yang benar-benar dipakai 6 scene (57 file, 40.786.401 byte ≈ 38,9 MiB) |
| `assets/LICENSES.md` | Asal + lisensi aset |
| `build.py`, `lines.json`, `sfx/` | Build VO/SFX/musik (edge-tts + sintesis + Kenney CC0, lihat `sfx/LICENSES.md`); menghasilkan `index.html` dari template + `out/vo.wav`/`out/sfx.wav` |

Grid waktu: scene 1 `0–7`, 2 `7–17`, 3 `17–29`, 4 `29–40`,
5 `40–52`, 6 `52–60` detik. `template.html` memilih scene aktif
berdasar grid itu dan meneruskan `t` global ke `__seek` scene aktif;
tiap scene juga bisa dibuka sendiri (seek memakai `t` global yang
sama, framing still tampil saat load).

## Animasi per scene

1. **0–7 Ladang kering** — kamera mulai lebih dekat, mundur ke
   framing still lalu diam; air sungai di latar bergerak; saluran
   kering, palang tertutup.
2. **7–17 Sungai** — kamera naik dari desa bergerak ke sungai
   melewati framing still di tengah; sungai mengalir (shader +
   offset normal); saluran tetap kering, palang tertutup.
3. **17–29 Saluran digali** — kamera mengikuti saluran menyamping;
   dua penggali `PickUp` berulang (cangkul ikut gerak kecil), panah
   aliran berdenyut; alur masih kering.
4. **29–40 Pintu air dibuka** — kamera mulai dekat palang, daun
   palang terangkat, air masuk mengalir di dalam alur batu sampai
   ujung saluran (front air + buih), warga `Victory` merayakan
   menghadap kamera, penggerak engkol bergerak; kamera lalu
   mengikuti air ke arah ladang.
5. **40–52 Sumur** — orbit pelan mengelilingi sumur melewati
   framing still di tengah; timba naik-turun kecil, Worker `Idle`;
   lahan belum ditanami.
6. **52–60 Penutup** — kamera naik tinggi menjauh memperlihatkan
   sungai, saluran berair, ladang hijau, sumur, patok rumah pertama;
   warga berkegiatan (`PickUp`/`Walk_Carry`/`Victory`/`Idle`).

Semua scene: label HUD bernomor + leader line diproyeksikan ulang
tiap seek (titik oranye menempel objek, label dijaga di dalam frame),
subtitle karaoke kata-per-kata (kata aktif oranye).

## Timing VO / spec

Tanpa build, karaoke memakai jendela default: VO mulai
`start scene + 0,4` detik, durasi tiap kata proporsional panjang
kata. `build.py` boleh mengganti placeholder `__SPEC_JSON__`
(JSON) dan `__DURATION__` di `template.html`; format spec yang
dibaca scene: `scenes[i].words[{start,end}]` (waktu global) atau
`scenes[i].voStart`/`voEnd`. Template tetap jalan tanpa build
(default spec grid + teks narasi storyboard).

## Cara render (alur PVI terkunci)

Paket ini lokal, belum PR/render. Langkah berikutnya sesuai alur:
satu PR via browser berisi paket utuh → satu approval Hendra →
render paralel per chapter di GitHub Actions
(`render-parallel.yml` menyalin `vendor/three/` saat run; importmap
scene menunjuk `./vendor/three/three.module.js` dan
`./vendor/three/addons/`). `build.py` mengisi placeholder spec
template dari timing VO terukur.

## Asal aset

- `assets/tekstur/` (16 file, 18.725.761 byte): tekstur kit terrain
  MAT_BS01/02/03/06 (BaseColor/Normal/Roughness), MAT_BS07 dan
  MAT_OS06 (BaseColor/Normal) — CC0/unrestricted, lihat
  `assets/LICENSES.md`.
- `assets/` (10 GLB, 464.548 byte): model Bob buatan sendiri
  (ember, lining-batu, pasak-kayu, palang-irigasi, cangkul,
  kandang, kandang-v2, sumur-desa-v3, bouwplank-rumah,
  batu-bantaran).
- `assets/` (6 GLB, 8.470.164 byte): karakter Quaternius
  CC0 (Worker + 5 warga).
- `assets/alam/` (25 file, 13.125.928 byte): model alam Quaternius
  CC0 (rumput, pohon, semak, bunga) + `.bin`/tekstur pendamping
  glTF-nya.
