# PVI-0005 — Why Doesn't a Giant Ship Sink?

Video bedah vertikal 1080×1920/30fps: kenapa kapal baja besar tidak
tenggelam. Adegan canvas kode terkendali, template warship terkunci
(label bernomor oranye nempel komponen, HUD kecil kiri atas, subtitle
karaoke kata-per-kata kurung oranye, laut gelap tenang).

8 bab: hook lapisan terpisah → dimensi/skala → label luar → exploded
rongga udara → gravitasi vs gaya apung → draft/air dipindahkan →
cutaway sekat kedap + ballast → recap miring-tegak lagi (loop).

Fakta: prinsip Archimedes (gaya apung = berat air dipindahkan),
lambung berongga udara, draft/garis air, stabilitas pusat gravitasi vs
pusat apung, ballast rendah, sekat kedap air. Tanpa angka karangan;
"hundreds of metres" perbandingan umum kapal besar.

Render: workflow "Render proyek" (render-project.yml),
project_id=PVI-0005, approval terikat SHA. VO Kokoro am_michael
speed 1.08 dari lines.json di runner; karaoke faster-whisper;
SFX dari Gudang Asset (lihat sfx/LICENSES.md); loudnorm -14 LUFS
pipeline/audio_mix_qc.py; frame capture scripts/capture.mjs.
