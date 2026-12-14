#!/usr/bin/env python3
"""Skill local-reframe-caption-916 (caption karaoke ASS zona aman) +
local-caption-srt-burn (frasa pendek 3 kata, SRT).

words.json -> caption.ass (karaoke \\k, kata aktif kuning, Josefin Slab 56
center, MarginV 210 = di atas zona tombol platform, sama overlay.css)
dan/atau caption.srt (3 kata per baris).

Pakai:
  python3 pipeline/karaoke_ass.py out/words.json --ass out/caption.ass \
      --srt out/caption.srt
"""
import argparse, json, os, sys


def ts_ass(s):
    return f"0:{int(s // 60):02d}:{s % 60:05.2f}"


def ts_srt(s):
    ms = int(round(s * 1000))
    return (f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:"
            f"{ms // 1000 % 60:02d},{ms % 1000:03d}")


def groups(words, n=3):
    return [words[i:i + n] for i in range(0, len(words), n)]


def write_ass(words, path, margin_v=210):
    lines = ["""[Script Info]
PlayResX: 1080
PlayResY: 1920

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Alignment, MarginL, MarginR, MarginV, Outline, Shadow
Style: Sub,Josefin Slab,56,&H003FD2FF,&H00F8F0E8,&H00000000,&H64000000,-1,2,60,60,%d,2,1

[Events]
Format: Layer, Start, End, Style, Text""" % margin_v]
    for g in groups(words):
        text = " ".join("{\\k%d}%s" % (max(1, round((w["end"] - w["start"]) * 100)),
                                        w["word"]) for w in g)
        lines.append(f"Dialogue: 0,{ts_ass(g[0]['start'])},"
                     f"{ts_ass(g[-1]['end'] + 0.15)},Sub,{text}")
    open(path, "w").write("\n".join(lines) + "\n")


def write_srt(words, path):
    blocks = []
    for i, g in enumerate(groups(words), 1):
        blocks.append(f"{i}\n{ts_srt(g[0]['start'])} --> "
                      f"{ts_srt(g[-1]['end'] + 0.15)}\n"
                      + " ".join(w["word"] for w in g))
    open(path, "w").write("\n\n".join(blocks) + "\n")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("words")
    ap.add_argument("--ass", default="")
    ap.add_argument("--srt", default="")
    ap.add_argument("--margin-v", type=int, default=210,
                    help="jarak caption dari bawah (zona aman platform)")
    a = ap.parse_args()
    words = json.load(open(a.words))
    if not words:
        print("karaoke: words.json kosong", file=sys.stderr)
        return 1
    for path, fn in [(a.ass, lambda p: write_ass(words, p, a.margin_v)),
                     (a.srt, lambda p: write_srt(words, p))]:
        if path:
            os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
            fn(path)
            print(f"karaoke: {path}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
