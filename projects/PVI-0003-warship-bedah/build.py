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
Subtitle karaoke kata-per-kata: timing dari faster-whisper
(word_timestamps=True, model base, cache workflow) atas VO hasil
generate; bila transkripsi gagal, fallback timing proporsional per
kata dalam baris (render TIDAK gagal). Chunk 3-5 kata.
Mixing + loudnorm -14 LUFS + QC: pipeline/audio_mix_qc.py (lihat render.sh).
Butuh: kokoro-onnx, soundfile, numpy; faster-whisper==1.2.1
(dipasang render.sh); model Kokoro di $KOKORO_HOME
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


def proportional_words(text, dur):
    """Fallback: bagi durasi baris proporsional panjang kata."""
    words = text.split()
    weights = [len(w) + 1 for w in words]
    total = sum(weights)
    out, t = [], 0.0
    for w, wt in zip(words, weights):
        d = dur * wt / total
        out.append((w, t, t + d))
        t += d
    return out


def whisper_words(lines, parts, durs):
    """Timing per kata via faster-whisper; None bila gagal (fallback).

    Teks yang ditampilkan tetap teks naskah; timing hasil transkripsi
    dipetakan ke kata naskah per indeks (interpolasi bila jumlah kata
    hasil transkripsi beda).
    """
    try:
        import tempfile

        from faster_whisper import WhisperModel

        model = WhisperModel("base", device="cpu", compute_type="int8")
        result = []
        for ln, (samples, sr), dur in zip(lines, parts, durs):
            with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as f:
                tmp = f.name
            try:
                sf.write(tmp, np.asarray(samples, dtype=np.float32), sr)
                segments, _ = model.transcribe(
                    tmp, language="en", word_timestamps=True, vad_filter=False)
                heard = [(w.start, w.end) for seg in segments for w in (seg.words or [])]
            finally:
                os.unlink(tmp)
            script = ln["text"].split()
            if not heard:
                result.append(proportional_words(ln["text"], dur))
                continue
            mapped = []
            for k, w in enumerate(script):
                pos = k * (len(heard) - 1) / max(1, len(script) - 1) if len(script) > 1 else 0
                lo, hi = int(pos), min(int(pos) + 1, len(heard) - 1)
                frac = pos - lo
                start = heard[lo][0] + (heard[hi][0] - heard[lo][0]) * frac
                end = heard[lo][1] + (heard[hi][1] - heard[lo][1]) * frac
                mapped.append((w, max(0.0, start), min(dur, max(end, start + 0.05))))
            # rapikan: monoton, tidak tumpang tindih
            for k in range(1, len(mapped)):
                if mapped[k][1] < mapped[k - 1][2]:
                    w, a, b = mapped[k]
                    mapped[k] = (w, mapped[k - 1][2], max(b, mapped[k - 1][2] + 0.05))
            result.append(mapped)
        return result
    except Exception as e:  # jangan gagalkan render karena subtitle
        print(f"::warning::faster-whisper gagal ({e}); fallback timing proporsional")
        return None


def chunk_words(words_abs, line_end):
    """Chunk 3-5 kata seimbang dari [(kata,start,end)] absolut."""
    n = len(words_abs)
    nchunks = max(1, -(-n // 4))
    base, extra = divmod(n, nchunks)
    chunks, i = [], 0
    for c in range(nchunks):
        size = base + (1 if c < extra else 0)
        group = words_abs[i:i + size]
        i += size
        end = words_abs[i][1] if i < n else line_end + 0.2
        chunks.append({"start": round(group[0][1], 3), "end": round(end, 3),
                       "words": [{"w": w, "start": round(a, 3), "end": round(b, 3)}
                                 for w, a, b in group]})
    return chunks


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
    heard = whisper_words(lines, parts, durs)
    word_source = "faster-whisper-base" if heard else "proportional-fallback"
    captions = []
    for i in range(14):
        rel = heard[i] if heard else proportional_words(lines[i]["text"], durs[i])
        words_abs = [(w, starts[i] + a, starts[i] + b) for w, a, b in rel]
        captions.extend(chunk_words(words_abs, ends[i]))
    print(f"subtitle word timing: {word_source}, {len(captions)} chunks")
    spec = {
        "title": "Warship", "subtitle": "Bedah + exploded",
        "template": "template.html",
        "labels": [["Mast & radar", "the ship's eyes"], ["Bridge", "command center"],
                   ["Main gun", "on the bow"], ["Funnel & hangar", "exhaust & heli"],
                   ["Deck", "main deck"], ["Hull", "the ship's body"]],
        "time": "9:41", "date": "Saturday", "accent": "#FF6B1A",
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
         "reassembleStart": reassemble, "duration": duration,
         "wordTimingSource": word_source, "captionChunks": len(captions)}, indent=1))
    print(f"build: duration {duration}s explode {explode} reassemble {reassemble}")
    for i in range(14):
        print(i, starts[i], ends[i])


if __name__ == "__main__":
    main()
