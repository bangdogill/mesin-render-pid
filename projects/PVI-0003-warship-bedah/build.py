#!/usr/bin/env python3
"""Build PVI-0003 Warship Bedah+Exploded di runner (GitHub Actions).

VO TIDAK di-commit sebagai WAV: digenerate di sini dari lines.json via
Kokoro (am_michael, speed 1.08, sama persis dengan produksi lokal yang
storyboard-nya sudah lolos QC). Timing bab/caption/explode/reassemble
dihitung dari durasi VO AKTUAL hasil generate, jadi caption dan visual
selalu sinkron walau durasi TTS bergeser sedikit antar-runner.

Output:
  index.html      template.html + spec terisi (dibaca HyperFrames)
  out/vo.wav      trek VO penuh (48 kHz stereo, padding diam)
  out/sfx.wav     trek SFX penuh dari sfx/ (hanya file yang dipakai)
  out/timing.json starts/ends/duration untuk QC
Mixing + loudnorm -14 LUFS + QC: pipeline/audio_mix_qc.py (lihat render.sh).
Butuh: kokoro-onnx, soundfile, numpy; model di $KOKORO_HOME
(default ~/vo-kokoro, diunduh+cache oleh workflow render-project.yml).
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
VOICE, SPEED = "am_michael", 1.08  # sama dengan tts.py lokal (storyboard QC)
LEAD, GAP, TAIL = 0.45, 0.25, 0.6

CAPS = [
    ["This <b>warship comes apart</b>:", "<b>six layers</b>, one fighting machine."],
    ["Beside a <b>container ship</b> it looks small,", "but size is not its weapon."],
    ["About <b>120 metres</b> long, <b>15 metres</b> wide.", "Compact, fast, and agile."],
    ["Every shape has a job.", "Now let's <b>pull it apart</b>, layer by layer."],
    ["The <b>mast</b> carries the radar — the ship's eyes.", "Scanning for aircraft, ships, and missiles."],
    ["The <b>bridge</b> is the command center.", "From here, the crew navigates and controls the ship."],
    ["The <b>main gun</b> sits on the bow.", "Missile cells behind it launch longer-range weapons."],
    ["The <b>funnel</b> vents engine exhaust.", "The <b>hangar</b> shelters a helicopter."],
    ["The <b>deck</b> is the working surface.", "Mooring gear, life rafts, and a heli spot aft."],
    ["The <b>hull</b> holds engines, crew, fuel, and magazines.", "Much of it below the waterline."],
    ["Now watch it work: the <b>radar sweeps</b>,", "the <b>gun tracks</b>, and the <b>helicopter lifts off</b>."],
    ["Below the waterline: <b>propeller</b>, <b>rudder</b>,", "and a <b>sonar dome</b> listening for submarines."],
    ["Cut the hull open:", "<b>engines</b>, fuel tanks, magazines, and crew bunks."],
    ["<b>Six layers. One machine.</b>", "Built to move, sense, and fight."],
]
PARTS = [-1, -1, -1, -1, 0, 1, 2, 3, 4, 5, -1, -1, -1, -1]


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
    assert len(lines) == 14, f"lines.json harus 14 baris, dapat {len(lines)}"
    parts = synth(lines)
    durs = [len(s) / sr for s, sr in parts]

    starts, t = [], LEAD
    for i, d in enumerate(durs):
        starts.append(round(t, 3))
        t += d + (GAP if i < 13 else 0)
    ends = [round(s + d, 3) for s, d in zip(starts, durs)]
    duration = round(ends[13] + TAIL, 3)
    explode = round(starts[3] + 2.2, 3)
    reassemble = round(starts[10] - 1.7, 3)

    segments = [{"start": starts[i],
                 "end": round(ends[i] + (GAP if i < 13 else TAIL), 3),
                 "part": PARTS[i]} for i in range(14)]
    captions = []
    for i in range(14):
        mid = starts[i] + (ends[i] - starts[i]) * 0.48
        captions.append({"start": starts[i], "end": round(mid, 3), "text": CAPS[i][0]})
        captions.append({"start": round(mid, 3), "end": round(ends[i] + 0.2, 3),
                         "text": CAPS[i][1]})
    spec = {
        "title": "Warship", "subtitle": "Bedah + exploded",
        "template": "template.html",
        "labels": [["Mast & radar", "the ship's eyes"], ["Bridge", "command center"],
                   ["Main gun", "on the bow"], ["Funnel & hangar", "exhaust & heli"],
                   ["Deck", "main deck"], ["Hull", "the ship's body"]],
        "time": "9:41", "date": "Saturday", "accent": "#E8A33D",
        "segments": segments, "captions": captions,
        "explodeStart": explode, "reassembleStart": reassemble,
        "duration": duration, "starts": starts, "ends": ends,
        "hold": round(duration - 4.2, 3), "out": "PVI-0003-warship-bedah.mp4",
    }
    html = (HERE / "template.html").read_text()
    data = json.dumps(spec, ensure_ascii=False).replace("</", "<\\/")
    (HERE / "index.html").write_text(
        html.replace("__SPEC__", data).replace("__DURATION__", f"{duration:.3f}"))

    OUT.mkdir(parents=True, exist_ok=True)
    vo = np.zeros((int(duration * SR), 2))
    for i, (samples, sr) in enumerate(parts):
        place(vo, samples.reshape(-1, 1), sr, starts[i], 1.0)
    sf.write(OUT / "vo.wav", vo.astype(np.float32), SR)

    sfx = np.zeros((int(duration * SR), 2))

    def cue(name, at, gain):
        data, sr = sf.read(HERE / "sfx" / name, always_2d=True)
        place(sfx, data.astype(np.float64), sr, at, gain)

    cue("whoosh_0.wav", 0.15, 0.5)             # opening promise separation
    cue("whoosh_1.wav", starts[1] - 1.05, 0.35)  # reassemble for scale
    cue("metal_0.wav", starts[1] - 0.15, 0.15)
    cue("whoosh_0.wav", explode + 0.1, 0.55)
    for i in range(4, 10):
        cue("ui_pop_0.wav", starts[i] - 0.05, 0.22)
    cue("whoosh_1.wav", reassemble + 0.1, 0.4)
    cue("metal_0.wav", reassemble + 1.75, 0.18)
    cue("whoosh_2.wav", starts[10] + 3.4, 0.35)  # heli liftoff
    cue("ui_pop_1.wav", starts[11] - 0.05, 0.2)
    cue("ui_pop_2.wav", starts[12] - 0.05, 0.2)
    cue("ui_confirm_0.wav", starts[13] - 0.05, 0.18)
    sf.write(OUT / "sfx.wav", sfx.astype(np.float32), SR)

    (OUT / "timing.json").write_text(json.dumps(
        {"starts": starts, "ends": ends, "explodeStart": explode,
         "reassembleStart": reassemble, "duration": duration}, indent=1))
    print(f"build: duration {duration}s explode {explode} reassemble {reassemble}")
    for i in range(14):
        print(i, starts[i], ends[i])


if __name__ == "__main__":
    main()
