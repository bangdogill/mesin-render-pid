# Demo berbincang 15 detik — narator membaca, tokoh berakting

Trio bawaan thuann-vn/claude-3d-animated-shorts (Thừa, Trưởng đoàn, Tí,
engine stickrig.js MIT, lihat LICENSE-upstream) di desa Polyfork.
Satu suara narator (Gemini Achird, VO gratis kita) membaca naskah;
tokoh berakting seolah berbincang: mulut talk sinkron kata hanya pada
pembicara, gestur menunjuk/tertawa/melambai, pendengar bereaksi,
kamera fokus berganti per segmen, akhir semua pucat saat tanah bergetar.

- Timing kata: faster-whisper atas VO (pipeline/whisper_words.py),
  tertanam di index.html.
- Caption karaoke kata-per-kata dari overlay proyek, kata aktif kuning.
- SFX + mix akhir -14 LUFS lewat pipeline/ (sfx_ambience.py cue sheet
  + audio_mix_qc.py) sesudah render gambar GitHub Actions.
- Kredit "CC : aset 3D polyfork (4.0)" tampil di video.
- Aset GLB Polyfork (CC BY 4.0) dan Xbot dimuat dari CDN saat render.
