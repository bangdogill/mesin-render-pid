#!/usr/bin/env python3
"""Fit durasi naskah/VO ke target sebelum render (pipeline kita).

Teknik terinspirasi fit.py dari thuann-vn/claude-3d-animated-shorts
(lisensi MIT, atribusi di README repo): tempo dibatasi, jeda antarbaris
diatur, naskah kepanjangan diperingatkan untuk dipotong — bukan suara
dicepetin paksa. Implementasi ini tulisan sendiri untuk pipeline kita.

Sumber timing kata, urutan prioritas di finish.sh:
  1. timing dari TTS (--words file timing TTS), paling tepat;
  2. fallback faster-whisper (whisper_words.py, koreksi proporsional).
Format --words yang diterima:
  - [{"word","start","end"}, ...]            (words.json kita)
  - {"lines":[{"text","words":[{"w","t"}]}]} (timing gaya repo thuann-vn)
  - {"words":[{"word","start","end"}]}
Tanpa --words, durasi diperkirakan dari --script (kata per detik).

Pakai:
  python3 pipeline/fit_duration.py --words out/words.json \
      --lines "Baris satu|Baris dua" --target 15 \
      -o out/timing.json --words-out out/words.json \
      [--audio vo.wav --audio-out out/vo-fit.wav]
Keluar 0 bila muat, 3 bila kepanjangan (timing tetap ditulis, tempo
dibatasi --max-tempo, peringatan + saran potong kata dicetak).
"""
import argparse, json, os, subprocess, sys

MAX_TEMPO_DEFAULT = 1.15


def load_words(path):
    """Baca timing kata dari TTS/whisper, kembalikan [(word,start,end)]."""
    data = json.load(open(path, encoding="utf-8"))
    out = []
    if isinstance(data, dict) and data.get("lines"):
        for line in data["lines"]:
            ws = line.get("words") or []
            for i, w in enumerate(ws):
                start = float(w.get("t", w.get("start", 0)))
                nxt = ws[i + 1] if i + 1 < len(ws) else None
                end = float(w.get("end", nxt.get("t", start + 0.3)
                                  if nxt else line.get("end", start + 0.3)))
                out.append((str(w.get("w", w.get("word", ""))), start,
                            max(end, start + 0.05)))
    else:
        rows = data.get("words", data) if isinstance(data, dict) else data
        for w in rows:
            start = float(w["start"])
            out.append((str(w["word"]), start,
                        max(float(w["end"]), start + 0.05)))
    if not out:
        raise ValueError(f"timing kosong: {path}")
    return out


def estimate_words(script, wps=2.6):
    """Perkiraan timing dari naskah saja (belum ada VO)."""
    out, t = [], 0.0
    for tok in script.split():
        dur = max(0.22, len(tok) / (wps * 4.2))
        out.append((tok, t, t + dur))
        t += dur
    return out


def split_lines(words, line_texts):
    """Kelompokkan kata per baris menurut jumlah kata tiap baris."""
    if not line_texts:
        return [words]
    lines, i = [], 0
    for text in line_texts:
        n = len(text.split())
        lines.append(words[i:i + n])
        i += n
    if i < len(words):
        lines[-1].extend(words[i:])
    return [ln for ln in lines if ln]


def fit(words, line_texts, target, max_tempo=MAX_TEMPO_DEFAULT,
        gap=0.25, lead=0.15, tail=0.5):
    """Hitung tempo terbatas + jeda antarbaris; kembalikan dict timing."""
    lines = split_lines(words, line_texts)
    speech = words[-1][2] - words[0][1]
    gaps = gap * max(0, len(lines) - 1)
    room = max(1.0, target - lead - tail - gaps)
    needed = speech / room
    tempo = min(max_tempo, max(0.9, needed))
    warnings, cut_words = [], 0
    if needed > max_tempo:
        excess_speech = speech - room * max_tempo
        wps = len(words) / speech if speech else 0
        cut_words = max(1, round(excess_speech * wps))
        warnings.append(
            f"naskah kepanjangan: butuh tempo {needed:.2f}x untuk target "
            f"{target:.1f} dtk, batas wajar {max_tempo:.2f}x — "
            f"potong sekitar {cut_words} kata, jangan dicepetin paksa")
    # Peta waktu: t' = lead + (t - awal)/tempo + jeda baris sebelumnya.
    origin = words[0][1]
    out_lines, flat = [], []
    for li, line in enumerate(lines):
        shift = lead + gap * li
        ws = []
        for word, start, end in line:
            s = shift + (start - origin) / tempo
            e = shift + (end - origin) / tempo
            ws.append({"word": word, "start": round(s, 3),
                       "end": round(e, 3)})
        flat.extend(ws)
        out_lines.append({
            "id": li, "text": " ".join(w["word"] for w in ws),
            "start": ws[0]["start"], "end": ws[-1]["end"], "words": ws})
    duration = round(out_lines[-1]["end"] + tail, 3)
    return {
        "duration": duration, "target": target,
        "tempo": round(tempo, 4), "tempo_needed": round(needed, 4),
        "max_tempo": max_tempo, "gap": gap, "lead": lead, "tail": tail,
        "fit": not warnings and duration <= target + 0.5,
        "warnings": warnings, "cut_words_suggested": cut_words,
        "lines": out_lines, "words": flat,
    }


def fit_audio(src, dst, timing, words):
    """Terapkan tempo + jeda antarbaris ke audio VO dengan ffmpeg."""
    tempo = timing["tempo"]
    lines = timing["lines"]
    if len(lines) <= 1 or timing["gap"] <= 0:
        filt = f"[0:a]atempo={tempo:.4f},adelay={int(timing['lead']*1000)}:all=1[o]"
        cmd = ["ffmpeg", "-v", "error", "-y", "-i", src,
               "-filter_complex", filt, "-map", "[o]", dst]
    else:
        # Potong di tengah jeda asli antarbaris, sisipkan senyap gap.
        raw = split_lines(words, [ln["text"] for ln in lines])
        cuts = [(raw[i][-1][2] + raw[i + 1][0][1]) / 2 - words[0][1]
                for i in range(len(raw) - 1)]
        parts, labels = [], []
        bounds = [0.0] + [c / tempo for c in cuts] + [None]
        for i in range(len(lines)):
            a, b = bounds[i], bounds[i + 1]
            trim = f"atrim={a:.3f}" + (f":{b:.3f}" if b else "")
            parts.append(f"[t]{trim},asetpts=PTS-STARTPTS[p{i}]")
            labels.append(f"[p{i}]")
            if i < len(lines) - 1:
                parts.append(f"anullsrc=r=48000:cl=mono,"
                             f"atrim=0:{timing['gap']}[g{i}]")
                labels.append(f"[g{i}]")
        splits = "".join(f"[s{i}]" for i in range(len(lines)))
        parts = [part.replace("[t]", f"[s{i}]", 1)
                 for i, part in enumerate(
                     [x for x in parts if x.startswith("[t]")])] + \
                [x for x in parts if not x.startswith("[t]")]
        filt = (f"[0:a]atempo={tempo:.4f},asplit={len(lines)}{splits};" +
                ";".join(parts) + ";" +
                "".join(labels) +
                f"concat=n={len(labels)}:v=0:a=1,"
                f"adelay={int(timing['lead']*1000)}:all=1[o]")
        cmd = ["ffmpeg", "-v", "error", "-y", "-i", src,
               "-filter_complex", filt, "-map", "[o]",
               "-ar", "48000", "-ac", "1", dst]
    subprocess.run(cmd, check=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--words", default="",
                    help="timing kata dari TTS (utama) atau whisper")
    ap.add_argument("--script", default="", help="naskah (perkiraan bila "
                    "tanpa --words; teks baris bila --lines kosong)")
    ap.add_argument("--lines", default="",
                    help="baris naskah dipisah '|' untuk jeda antarbaris")
    ap.add_argument("--target", type=float, required=True)
    ap.add_argument("--max-tempo", type=float, default=MAX_TEMPO_DEFAULT)
    ap.add_argument("--gap", type=float, default=0.25)
    ap.add_argument("--lead", type=float, default=0.15)
    ap.add_argument("--tail", type=float, default=0.5)
    ap.add_argument("-o", "--output", default="out/timing.json")
    ap.add_argument("--words-out", default="",
                    help="tulis words.json hasil fit (buat caption karaoke)")
    ap.add_argument("--audio", default="")
    ap.add_argument("--audio-out", default="")
    a = ap.parse_args()

    if a.words:
        words, source = load_words(a.words), f"timing {a.words}"
    elif a.script:
        words, source = estimate_words(a.script), "perkiraan naskah"
    else:
        print("fit: butuh --words atau --script", file=sys.stderr)
        return 2
    line_texts = [s.strip() for s in a.lines.split("|") if s.strip()]
    timing = fit(words, line_texts, a.target, a.max_tempo,
                 a.gap, a.lead, a.tail)
    timing["source"] = source
    for path, payload in [(a.output, timing),
                          (a.words_out, timing["words"])]:
        if path:
            os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
            json.dump(payload, open(path, "w", encoding="utf-8"),
                      indent=1, ensure_ascii=False)
    if a.audio and a.audio_out:
        fit_audio(a.audio, a.audio_out, timing, words)
    for ln in timing["lines"]:
        print(f"fit: baris {ln['id']} {ln['start']:.2f}-{ln['end']:.2f} "
              f"{ln['text']}")
    print(f"fit: tempo x{timing['tempo']:.2f} (butuh "
          f"x{timing['tempo_needed']:.2f}) durasi {timing['duration']} dtk "
          f"target {a.target} sumber {source} -> {a.output}")
    for w in timing["warnings"]:
        print(f"fit: PERINGATAN {w}", file=sys.stderr)
    return 0 if timing["fit"] else 3


if __name__ == "__main__":
    sys.exit(main())
