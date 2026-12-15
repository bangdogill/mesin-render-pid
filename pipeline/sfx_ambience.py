#!/usr/bin/env python3
"""Skill local-sfx-ambience-design: bangun trek SFX + ambience dari cue sheet.

Aturan skill: SFX sesuai aksi visual, level di bawah VO, jangan menumpuk
banyak efek di detik yang sama. Cue sheet JSON:
  {"ambience": {"file": "angin.wav", "gain_db": -28},
   "cues": [{"file": "klik.wav", "start": 1.2, "gain_db": -14}, ...]}
File relatif terhadap folder cue sheet. Tanpa file ambience, dibuat
ambience prosedural (pink noise lowpass tipis) supaya pipeline tetap jalan.

Pakai:
  python3 pipeline/sfx_ambience.py --cues shared/sfx-cues.json \
      --duration 3 -o out/sfx.wav
"""
import argparse, json, os, subprocess, sys

FFMPEG = "/usr/bin/ffmpeg" if os.path.exists("/usr/bin/ffmpeg") else "ffmpeg"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--cues", default="")
    ap.add_argument("--duration", type=float, required=True)
    ap.add_argument("-o", "--output", default="out/sfx.wav")
    a = ap.parse_args()
    dur = a.duration
    sheet = json.load(open(a.cues)) if a.cues and os.path.exists(a.cues) else {}
    base = os.path.dirname(os.path.abspath(a.cues)) if a.cues else "."
    inputs, filters, labels = [], [], []

    amb = sheet.get("ambience") or {}
    amb_file = os.path.join(base, amb["file"]) if amb.get("file") else ""
    if amb_file and os.path.exists(amb_file):
        inputs += ["-stream_loop", "-1", "-i", amb_file]
    else:  # ambience prosedural tipis
        inputs += ["-f", "lavfi", "-i",
                   f"anoisesrc=color=pink:duration={dur}:sample_rate=48000:seed=42"]
    gain = amb.get("gain_db", -30)
    filters.append(f"[0:a]atrim=0:{dur},lowpass=f=800,"
                   f"volume={gain}dB,afade=t=in:d=0.3,"
                   f"afade=t=out:st={max(0, dur - 0.3)}:d=0.3[amb]")
    labels.append("[amb]")

    cues = sheet.get("cues") or []
    starts = [c.get("start", 0) for c in cues]
    for i, c in enumerate(cues):
        f = os.path.join(base, c["file"])
        if not os.path.exists(f):
            print(f"sfx: cue dilewati, file tidak ada: {f}", file=sys.stderr)
            continue
        if starts.count(c.get("start", 0)) > 2:
            print("sfx: peringatan, >2 efek di detik yang sama",
                  file=sys.stderr)
        inputs += ["-i", f]
        idx = len(labels)  # indeks input ffmpeg berikutnya
        delay = int(c.get("start", 0) * 1000)
        filters.append(f"[{idx}:a]adelay={delay}|{delay},"
                       f"volume={c.get('gain_db', -14)}dB[c{i}]")
        labels.append(f"[c{i}]")

    if len(labels) == 1:
        graph = filters[0].replace("[amb]", "[out]")
    else:
        graph = (";".join(filters) + ";" + "".join(labels) +
                 f"amix=inputs={len(labels)}:duration=first:"
                 "dropout_transition=0[out]")
    os.makedirs(os.path.dirname(a.output) or ".", exist_ok=True)
    cmd = [FFMPEG, "-y", *inputs, "-filter_complex", graph,
           "-map", "[out]", "-t", str(dur), "-ar", "48000", a.output]
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        print(r.stderr[-2000:], file=sys.stderr)
        return 1
    print(f"sfx: ambience + {len(labels) - 1} cue -> {a.output}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
