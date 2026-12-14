#!/usr/bin/env python3
"""Skill local-faster-whisper-caption: VO -> words.json timestamp kata.

Aturan skill: timestamp dari Whisper, teks dari naskah ACC (--script).
ASR bisa salah dengar, jadi teks ASR tidak pernah dipakai bila naskah ada.
Model tiny cukup untuk timing kata (CPU, int8, offline sesudah unduh sekali).

Pakai:
  python3 pipeline/whisper_words.py vo.wav -o out/words.json \
      --script "Header dan subtitle sekarang masuk semua mesin render"
"""
import argparse, json, sys


def align_script(words, script):
    """Pasang teks naskah ke timestamp Whisper."""
    tokens = script.split()
    if len(tokens) == len(words):
        return [{"word": t, "start": w["start"], "end": w["end"]}
                for t, w in zip(tokens, words)]
    # Jumlah kata beda: bagi rentang suara menurut panjang kata naskah.
    start, end = words[0]["start"], words[-1]["end"]
    total = sum(len(t) for t in tokens) or 1
    out, t = [], start
    for tok in tokens:
        dur = (end - start) * len(tok) / total
        out.append({"word": tok, "start": round(t, 3),
                    "end": round(t + dur, 3)})
        t += dur
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("audio")
    ap.add_argument("-o", "--output", default="out/words.json")
    ap.add_argument("--script", default="",
                    help="naskah VO yang sudah ACC (teks caption)")
    ap.add_argument("--model", default="tiny")
    ap.add_argument("--language", default="en")
    a = ap.parse_args()

    from faster_whisper import WhisperModel
    m = WhisperModel(a.model, device="cpu", compute_type="int8")
    segs, _ = m.transcribe(a.audio, language=a.language,
                           word_timestamps=True, vad_filter=True,
                           vad_parameters=dict(min_silence_duration_ms=500))
    words = [{"word": w.word.strip(), "start": round(w.start, 3),
              "end": round(w.end, 3)}
             for s in segs for w in (s.words or []) if w.word.strip()]
    if not words:
        print("whisper: tidak ada kata terdeteksi", file=sys.stderr)
        return 1
    if a.script:
        words = align_script(words, a.script)
    import os
    os.makedirs(os.path.dirname(a.output) or ".", exist_ok=True)
    json.dump(words, open(a.output, "w"), indent=1, ensure_ascii=False)
    print(f"whisper: {len(words)} kata -> {a.output}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
