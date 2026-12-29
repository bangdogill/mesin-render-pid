#!/usr/bin/env python3
"""Build PVI-0007 Knight vs Zombie di runner (GitHub Actions).

Pola sama dengan PVI-0006: VO digenerate dari lines.json via Kokoro
(am_michael, speed 1.08), tidak di-commit sebagai WAV. Bedanya yang
disengaja: koreografi pertarungan memakai grid tetap 6 beat x 5 detik
= 30 detik (storyboard still diloloskan Hendra 2026-12-29), jadi
timing beat TIDAK mengikuti durasi VO; baris announcer pendek
diletakkan di awal tiap beat dan build GAGAL bila VO satu baris
melebihi 4,2 detik (supaya tidak menabrak beat berikutnya).

Output:
  index.html      template.html + spec terisi (__SPEC_JSON__/__DURATION__)
  out/vo.wav      trek VO announcer penuh (48 kHz stereo)
  out/sfx.wav     trek SFX penuh dari sfx/ (hanya Kenney CC0, lihat
                  sfx/LICENSES.md; whoosh/bodyfall/amb BigSoundBank
                  TIDAK dipakai karena file mentahnya tidak boleh
                  masuk repo publik — pengganti cloth/hit_soft/metal)
  out/timing.json starts/ends/duration untuk segments.py (6 segmen)
Kontak tinju (CONTACTS) sama persis dengan SPEC.contacts yang dibaca
template.html, jadi SFX pukul sinkron dengan visual.
Butuh: kokoro-onnx, soundfile, numpy; model Kokoro di $KOKORO_HOME.
"""
import json
import os
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
OUT = ROOT / "out"
SR = 48000
VOICE, SPEED = "am_michael", 1.08
BEAT = 5.0
DURATION = 30.0
VO_AT = 0.45          # offset VO dari awal beat
VO_MAX = 4.2          # batas keras per baris announcer
# Detik kontak tinju: beat2, beat3, combo1, combo2, K.O.
CONTACTS = [6.47, 11.48, 16.37, 17.57, 21.37]
LAND_AT = 22.67       # Zombie rata di lantai (kontak + 1,3 dtk jatuh)


def synth(lines):
    home = Path(os.path.expanduser(os.environ.get("KOKORO_HOME", "~/vo-kokoro")))
    for f in ("kokoro-v1.0.onnx", "voices-v1.0.bin"):
        if not (home / f).is_file():
            sys.exit(f"::error::Model Kokoro tidak ada: {home / f}")
    from kokoro_onnx import Kokoro

    k = Kokoro(str(home / "kokoro-v1.0.onnx"), str(home / "voices-v1.0.bin"))
    parts = []
    for ln in lines:
        samples, sr = k.create(ln["text"], voice=VOICE, speed=SPEED, lang="en-us")
        parts.append((np.asarray(samples, dtype=np.float64), sr))
    return parts


def place(track, data, sr, at, gain):
    if sr != SR:  # resample linear, cukup untuk VO/SFX pendek
        n = int(len(data) * SR / sr)
        data = np.stack(
            [np.interp(np.linspace(0, len(data) - 1, n),
                       np.arange(len(data)), data[:, c])
             for c in range(data.shape[1])], axis=1)
    if data.shape[1] == 1:
        data = np.repeat(data, 2, axis=1)
    i0 = int(at * SR)
    i1 = min(len(track), i0 + len(data))
    if i1 > i0:
        track[i0:i1] += data[: i1 - i0] * gain


def main():
    lines = json.loads((HERE / "lines.json").read_text())
    assert len(lines) == 6, f"lines.json harus 6 baris, dapat {len(lines)}"
    parts = synth(lines)
    durs = [len(s) / sr for s, sr in parts]
    for i, d in enumerate(durs):
        print(f"beat {i + 1} VO {d:.2f}s: {lines[i]['text']}")
        if d > VO_MAX:
            sys.exit(f"::error::VO beat {i + 1} {d:.2f}s melebihi {VO_MAX}s; "
                     "pendekkan baris di lines.json")

    starts = [round(i * BEAT + VO_AT, 3) for i in range(6)]
    ends = [round(s + d, 3) for s, d in zip(starts, durs)]
    spec = {"duration": DURATION, "starts": starts, "ends": ends,
            "contacts": CONTACTS}
    html = (HERE / "template.html").read_text()
    data = json.dumps(spec, ensure_ascii=False).replace("</", "<\\/")
    (HERE / "index.html").write_text(
        html.replace("__SPEC_JSON__", data).replace("__DURATION__", f"{DURATION:.3f}"))

    OUT.mkdir(parents=True, exist_ok=True)
    vo = np.zeros((int(DURATION * SR), 2))
    for i, (samples, sr) in enumerate(parts):
        place(vo, samples.reshape(-1, 1), sr, starts[i], 1.0)
    sf.write(OUT / "vo.wav", vo.astype(np.float32), SR)

    sfx = np.zeros((int(DURATION * SR), 2))

    def cue(name, at, gain):
        data, sr = sf.read(HERE / "sfx" / name, always_2d=True)
        place(sfx, data.astype(np.float64), sr, at, gain)

    # Beat 1: langkah masuk + konfirmasi FIGHT!
    for i in range(6):
        cue("step_concrete_0.wav", 0.3 + i * 0.5, 0.5)
    cue("ui_confirm_0.wav", 3.3, 0.35)
    # Beat 2-5: ayunan cloth (pengganti whoosh) + pukul saat kontak
    cue("cloth_1.wav", CONTACTS[0] - 0.35, 0.5)
    cue("punch_0.wav", CONTACTS[0], 0.9)
    cue("hit_soft_0.wav", CONTACTS[0], 0.6)
    cue("cloth_1.wav", CONTACTS[1] - 0.35, 0.5)
    cue("punch_1.wav", CONTACTS[1], 0.85)
    cue("metal_0.wav", CONTACTS[1], 0.55)       # kena armor Knight
    cue("cloth_1.wav", CONTACTS[2] - 0.35, 0.45)
    cue("punch_light_0.wav", CONTACTS[2], 0.8)
    cue("hit_soft_0.wav", CONTACTS[2], 0.5)
    cue("cloth_1.wav", CONTACTS[3] - 0.35, 0.5)
    cue("punch_0.wav", CONTACTS[3], 0.95)
    cue("hit_soft_0.wav", CONTACTS[3], 0.65)
    cue("cloth_1.wav", CONTACTS[4] - 0.35, 0.55)
    cue("punch_1.wav", CONTACTS[4], 1.0)
    cue("hit_soft_0.wav", CONTACTS[4], 0.7)
    # Jatuh: pengganti bodyfall (BigSoundBank tidak di-commit)
    cue("hit_soft_0.wav", LAND_AT, 0.8)
    cue("metal_heavy_1.wav", LAND_AT, 0.4)
    # Beat 6: teks menang
    cue("ui_pop_2.wav", 25.5, 0.4)
    cue("ui_confirm_0.wav", 26.2, 0.35)
    sf.write(OUT / "sfx.wav", sfx.astype(np.float32), SR)

    (OUT / "timing.json").write_text(json.dumps(
        {"starts": starts, "ends": ends, "duration": DURATION,
         "contacts": CONTACTS, "beats": 6}, indent=1))
    print(f"build: duration {DURATION}s contacts {CONTACTS}")


if __name__ == "__main__":
    main()
