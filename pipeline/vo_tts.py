#!/usr/bin/env python3
"""VO Inggris gratis pipeline: Kokoro-82M ONNX (Apache-2.0) atau Piper lama.

Upgrade Bailian 18 Des 2026: Kokoro jalan CPU, suara per tokoh
(narator/ketua/pahlawan/Ti beda suara+nada+kecepatan), timing kata asli
dari faster-whisper yang disejajarkan ke naskah (difflib), bukan dibagi
proporsional. Piper tetap pilihan rollback: --engine piper.

Pasang Kokoro di VPS: venv khusus + kokoro-v1.0.onnx + voices-v1.0.bin
di $KOKORO_HOME (default ~/vo-kokoro), jalankan dengan python venv itu:
  ~/vo-kokoro/venv/bin/python pipeline/vo_tts.py --lines lines.json \
      -o out/vo.wav --words-out out/words.json
lines.json: [{"speaker":"narrator|chief|hero|ti","text":"..."}]
atau --text "satu baris" --speaker narrator.
"""
import argparse, difflib, json, os, re, subprocess, sys, tempfile

VOICES = {  # speaker: (kokoro voice, speed, pitch semitone)
    "narrator": ("am_michael", 1.00, 0),
    "chief":    ("am_adam",    0.92, -2),
    "hero":     ("am_michael", 1.02, 0),
    "ti":       ("af_bella",   1.08, 2),
}
GAP = 0.25


def pitch_shift(src, dst, semitones):
    if not semitones:
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", src,
                        "-ar", "48000", dst], check=True)
        return
    f = 2 ** (semitones / 12)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", src, "-af",
                    f"aresample=48000,asetrate=48000*{f:.4f},aresample=48000,atempo={1/f:.4f}",
                    "-ar", "48000", dst], check=True)


def synth_kokoro(lines, tmp):
    home = os.path.expanduser(os.environ.get("KOKORO_HOME", "~/vo-kokoro"))
    from kokoro_onnx import Kokoro
    import soundfile as sf
    k = Kokoro(os.path.join(home, "kokoro-v1.0.onnx"),
               os.path.join(home, "voices-v1.0.bin"))
    parts = []
    for i, ln in enumerate(lines):
        voice, speed, pitch = VOICES.get(ln.get("speaker", "narrator"),
                                         VOICES["narrator"])
        s, sr = k.create(ln["text"], voice=voice, speed=speed, lang="en-us")
        raw = os.path.join(tmp, f"raw{i}.wav")
        sf.write(raw, s, sr)
        out = os.path.join(tmp, f"part{i}.wav")
        pitch_shift(raw, out, pitch)
        parts.append(out)
    return parts


def synth_piper(lines, tmp):
    piper = os.environ.get("PIPER_BIN", os.path.expanduser(
        "~/demo-upgrade/venv/bin/piper"))
    model = os.environ.get("PIPER_MODEL", os.path.expanduser(
        "~/demo-upgrade/en_US-lessac-medium.onnx"))
    parts = []
    for i, ln in enumerate(lines):
        raw = os.path.join(tmp, f"raw{i}.wav")
        subprocess.run([piper, "-m", model, "-f", raw],
                       input=ln["text"], text=True, check=True,
                       capture_output=True)
        out = os.path.join(tmp, f"part{i}.wav")
        _, _, pitch = VOICES.get(ln.get("speaker", "narrator"),
                                 VOICES["narrator"])
        pitch_shift(raw, out, pitch)
        parts.append(out)
    return parts


def concat(parts, dst):
    with tempfile.TemporaryDirectory() as tmp:
        sil = os.path.join(tmp, "sil.wav")
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i",
                        f"anullsrc=r=48000:cl=mono", "-t", str(GAP), sil],
                       check=True)
        seq = []
        for i, p in enumerate(parts):
            if i:
                seq.append(sil)
            seq.append(p)
        lst = os.path.join(tmp, "list.txt")
        open(lst, "w").write("".join(f"file '{p}'\n" for p in seq))
        os.makedirs(os.path.dirname(dst) or ".", exist_ok=True)
        # normalisasi level VO: Kokoro mentah ~-22 LUFS, pipeline mix
        # mengoreksi terbatas; angkat ke sekitar -16 LUFS di sini.
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "concat",
                        "-safe", "0", "-i", lst, "-af",
                        "loudnorm=I=-16:TP=-1.5:LRA=11",
                        "-ar", "48000", dst], check=True)


def norm(w):
    return re.sub(r"[^a-z0-9']", "", w.lower())


def align(words, script):
    """Sejajarkan teks naskah ke timestamp whisper via difflib.

    Kata yang cocok dapat timestamp aslinya; kata sisipan diinterpolasi
    di antara tetangga cocok terdekat. Bukan pembagian proporsional.
    """
    toks = script.split()
    a = [norm(w["word"]) for w in words]
    b = [norm(t) for t in toks]
    match = {}
    for tag, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, b).get_opcodes():
        if tag == "equal":
            for k in range(i2 - i1):
                match[j1 + k] = words[i1 + k]
    out = []
    for j, tok in enumerate(toks):
        if j in match:
            out.append({"word": tok, "start": match[j]["start"],
                        "end": match[j]["end"], "src": "whisper"})
        else:
            prev = next((out[k]["end"] for k in range(j - 1, -1, -1)), 0.0)
            nxt = next((match[k]["start"] for k in range(j, len(toks))
                        if k in match), prev + 0.3)
            out.append({"word": tok, "start": round(prev, 3),
                        "end": round(max(nxt, prev + 0.05), 3), "src": "interp"})
    return out


def dur_of(p):
    return float(subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "csv=p=0", p]))


def whisper_words(parts, lines):
    """Transkrip per baris (batas baris diketahui persis), offset digeser."""
    from faster_whisper import WhisperModel
    m = WhisperModel(os.environ.get("WHISPER_MODEL", "base"),
                     device="cpu", compute_type="int8")
    out, offset = [], 0.0
    for part, ln in zip(parts, lines):
        segs, _ = m.transcribe(part, language="en", word_timestamps=True)
        words = [{"word": w.word.strip(), "start": round(w.start, 3),
                  "end": round(w.end, 3)}
                 for s in segs for w in (s.words or []) if w.word.strip()]
        aligned = align(words, ln["text"]) if words else [
            {"word": t, "start": 0.0, "end": round(dur_of(part), 3),
             "src": "interp"} for t in ln["text"].split()]
        for w in aligned:
            w["start"] = round(w["start"] + offset, 3)
            w["end"] = round(w["end"] + offset, 3)
            w["speaker"] = ln.get("speaker", "narrator")
        out += aligned
        offset += dur_of(part) + GAP
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--lines", help="JSON [{speaker,text}]")
    ap.add_argument("--text", help="satu baris teks")
    ap.add_argument("--speaker", default="narrator")
    ap.add_argument("--engine", default=os.environ.get("VO_ENGINE", "kokoro"),
                    choices=["kokoro", "piper"])
    ap.add_argument("-o", "--output", default="out/vo.wav")
    ap.add_argument("--words-out", help="tulis words.json timing whisper")
    a = ap.parse_args()
    if a.lines:
        lines = json.load(open(a.lines))
    elif a.text:
        lines = [{"speaker": a.speaker, "text": a.text}]
    else:
        ap.error("butuh --lines atau --text")
    with tempfile.TemporaryDirectory() as tmp:
        parts = (synth_kokoro if a.engine == "kokoro" else synth_piper)(lines, tmp)
        concat(parts, a.output)
        print(f"vo: {a.engine} {len(lines)} baris -> {a.output}")
        if not a.words_out:
            return 0
        words = whisper_words(parts, lines)
        if not words:
            print("vo: whisper tidak menemukan kata", file=sys.stderr)
            return 1
    json.dump(words, open(a.words_out, "w"), indent=1)
    real = sum(1 for w in words if w["src"] == "whisper")
    print(f"vo: timing {real}/{len(words)} kata asli whisper -> {a.words_out}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
