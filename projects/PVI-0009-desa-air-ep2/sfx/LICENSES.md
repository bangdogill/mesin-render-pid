# Lisensi audio — PVI-0008 Desa Air Episode 1

## File SFX di folder ini (dari Gudang Asset SFX)

- `hit_soft_0.wav`, `hit_soft_1.wav`, `hit_soft_2.wav` (cangkul),
  `wood_knock_1.wav` (ketukan kayu gagang cangkul),
  `door_open_1.wav`, `door_close_0.wav` (pintu air kayu):
  Kenney "Impact Sounds" / "RPG Audio" (kenney.nl), **CC0 1.0 public
  domain**. Aman dicommit ke repo publik. Sumber gudang:
  `gudang-asset/SFX/LICENSES.md`.
- File BigSoundBank (bird_*, amb_*, whoosh_*) **tidak dipakai** —
  royalty-free tapi file mentahnya tidak boleh disebar ulang, jadi
  tidak dicommit ke repo publik.

## Sintesis sendiri di build.py (karya sendiri, tanpa lisensi pihak ketiga)

- Musik folk lembut: petikan pentatonik sine+harmonik decay,
  deterministik (seed tetap), digenerate `build.py`.
- Sungai: filtered noise deterministik.
- Burung: kicau sine sweep deterministik.
- Ketiganya bukan sampel pihak ketiga; tidak ada kewajiban lisensi.

## Voice-over

- edge-tts 7.4.3 (paket pip; lisensi paket LGPL-3.0-only AND MIT),
  suara `id-ID-ArdiNeural`, rate -10%, tanpa kredensial/API key.
- Catatan jujur: edge-tts memakai layanan TTS online Microsoft Edge
  secara tidak resmi (bukan Azure Speech berbayar). Tidak ada lisensi
  komersial eksplisit dari Microsoft untuk output jalur ini, dan
  endpoint-nya bisa berubah/ditutup sewaktu-waktu. Build gagal keras
  bila VO tidak tergenerate, tidak pernah diam-diam tanpa suara.
  Kalau Hendra mau jalur yang lisensinya bersih penuh, alternatifnya
  Piper TTS offline + model suara Indonesia (kualitas di bawah Ardi).
