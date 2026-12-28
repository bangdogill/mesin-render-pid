#!/usr/bin/env python3
"""Bagi timing video jadi segmen per bab untuk render paralel.

Batas segmen = titik tengah jeda antar bab (antara ends[i] dan
starts[i+1]), disejajarkan ke frame 30fps. Segmen menutup tepat
[0, total_frames) tanpa celah dan tanpa tumpang tindih, jadi hasil
concat identik urutan frame-nya dengan render serial.

Pakai:
  python3 segments.py out/timing.json            -> JSON matrix GitHub
  python3 segments.py --test                     -> uji logika lokal
"""
import json
import sys

FPS = 30


def plan(timing):
    starts, ends, duration = timing["starts"], timing["ends"], timing["duration"]
    assert len(starts) == len(ends) >= 1, "starts/ends tidak seimbang"
    total_frames = round(duration * FPS)
    bounds = [0]
    for i in range(len(starts) - 1):
        mid = (ends[i] + starts[i + 1]) / 2
        bounds.append(round(mid * FPS))
    bounds.append(total_frames)
    segs = []
    for i in range(len(starts)):
        a, b = bounds[i], bounds[i + 1]
        assert b > a, f"segmen {i} kosong: {a}..{b}"
        segs.append({"index": i, "start_frame": a, "end_frame": b,
                     "frames": b - a,
                     "start_s": round(a / FPS, 3), "end_s": round(b / FPS, 3)})
    assert segs[0]["start_frame"] == 0 and segs[-1]["end_frame"] == total_frames
    for x, y in zip(segs, segs[1:]):
        assert x["end_frame"] == y["start_frame"], "celah/tumpang tindih segmen"
    return {"total_frames": total_frames, "duration": duration, "segments": segs}


def test():
    # timing sintetis mirip PVI-0005: 8 bab, total ~42 detik
    starts = [0.45, 4.6, 9.8, 15.1, 20.4, 25.9, 31.2, 36.8]
    ends = [4.35, 9.55, 14.85, 20.15, 25.65, 30.95, 36.55, 41.47]
    p = plan({"starts": starts, "ends": ends, "duration": 42.07})
    assert p["total_frames"] == 1262, p["total_frames"]
    assert len(p["segments"]) == 8
    assert sum(s["frames"] for s in p["segments"]) == 1262
    print("test OK:", p["total_frames"], "frame,", len(p["segments"]), "segmen")
    for s in p["segments"]:
        print(f"  seg {s['index']}: frame {s['start_frame']}-{s['end_frame']}"
              f" ({s['frames']} frame, {s['start_s']}s-{s['end_s']}s)")


if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "--test":
        test()
    else:
        timing = json.load(open(sys.argv[1] if len(sys.argv) > 1 else "out/timing.json"))
        p = plan(timing)
        # format matrix GitHub Actions: {"include": [ {...}, ... ]}
        print(json.dumps({"include": p["segments"]}))
