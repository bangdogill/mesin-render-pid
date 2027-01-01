#!/usr/bin/env python3
"""Build audio PVI-0009 Desa Air Episode 2 di runner GitHub Actions.

Grid 9 scene terkunci [0,5,13,21,29,39,46,52,58,65] (total 65 dtk,
vertikal 1080x1920). VO Inggris mulai start scene + 0,4 dtk dan WAJIB
muat di scene-nya; build gagal keras bila VO hilang/melebihi jendela.

VO: Riko (Google AI Studio Gemini 3.8 Flash TTS), dipilih Hendra.
File vo/vo1..vo9.mp3 digenerate terpisah lalu dicommit; build ini
tidak memanggil layanan online apa pun.

Musik folk + SFX tahap pembangunan (cangkul, batu, kayu, tali,
rumbia, sorak, petir jauh): sintesis deterministik sendiri + cue
Kenney CC0 sfx/ (lihat sfx/LICENSES.md). Loudnorm -14 LUFS di
assemble workflow; VO dominan, musik kira-kira -18 dB di bawah VO.

Output: index.html, out/vo.wav, out/sfx.wav,
out/timing.json {starts, ends, duration: 65}.
Di repo mesin-render-pid (projects/<proyek>/build.py) out/ = root repo;
di paket lokal out/ = folder proyek ini. OUT_DIR menimpa keduanya.
"""
import asyncio
import json
import os
import subprocess
import sys
import tempfile
import time
from pathlib import Path

import numpy as np
import soundfile as sf

HERE = Path(__file__).resolve().parent
if os.environ.get("OUT_DIR"):
    OUT = Path(os.environ["OUT_DIR"])
elif HERE.parent.name == "projects":
    OUT = HERE.parents[1] / "out"
else:
    OUT = HERE / "out"

SR = 48000
GRID = [0.0, 5.0, 13.0, 21.0, 29.0, 39.0, 46.0, 52.0, 58.0, 65.0]
DURATION = 65.0
VO_LEAD = 0.4
SEED = 20270101


def fail(msg):
    sys.exit(f"::error::PVI-0009 audio: {msg}")


# ---------------------------------------------------------------- VO


def decode_mp3(mp3_bytes):
    """MP3 VO ElevenLabs -> float64 mono. soundfile dulu,
    ffmpeg sebagai cadangan; gagal keras bila dua-duanya tidak bisa."""
    with tempfile.NamedTemporaryFile(suffix=".mp3", delete=False) as f:
        f.write(mp3_bytes)
        tmp = f.name
    try:
        try:
            data, sr = sf.read(tmp, always_2d=False)
            return np.asarray(data, dtype=np.float64).reshape(-1), sr
        except Exception:
            proc = subprocess.run(
                ["ffmpeg", "-v", "error", "-i", tmp, "-ac", "1",
                 "-f", "f32le", "pipe:1"],
                capture_output=True,
            )
            if proc.returncode != 0 or not proc.stdout:
                fail("decode MP3 VO gagal (soundfile dan ffmpeg)")
            fail("decode MP3 VO gagal (soundfile dan ffmpeg)")
    finally:
        os.unlink(tmp)


def trim_silence(data, sr, thresh=0.02, head_pad=0.05, tail_pad=0.08):  # rapat: VO3 Riko 7,62 dtk mentah harus muat jendela 7,6
    idx = np.where(np.abs(data) > thresh)[0]
    if len(idx) == 0:
        fail("VO hasil generate isinya senyap")
    a = max(0, idx[0] - int(head_pad * sr))
    b = min(len(data), idx[-1] + int(tail_pad * sr))
    return data[a:b]


def resample_fft(data, sr, target=SR):
    if sr == target:
        return data
    n = int(round(len(data) * target / sr))
    spec = np.fft.rfft(data)
    out = np.fft.irfft(spec, n=n) * (n / len(data))
    return out


def synth_vo(lines):
    parts = []
    for i, ln in enumerate(lines):
        path = HERE / "vo" / f"vo{i + 1}.mp3"
        if not path.is_file():
            fail(f"file VO Riko hilang: vo/vo{i + 1}.mp3")
        data, sr = decode_mp3(path.read_bytes())
        data = trim_silence(data, sr)
        parts.append(resample_fft(data, sr))
        print(f"VO {i + 1}: {len(parts[-1]) / SR:.2f} dtk "
              f"(jendela {GRID[i + 1] - GRID[i] - VO_LEAD:.1f} dtk)")
    return parts


# ------------------------------------------------------- timing karaoke
def proportional_words(text, dur):
    words = text.split()
    weights = [len(w.strip(".,:!?")) + 1 for w in words]
    out, t = [], 0.0
    for w, wt in zip(words, weights):
        d = dur * wt / sum(weights)
        out.append((w, t, t + d))
        t += d
    return out


def chunk_words(words_abs, line_end):
    n = len(words_abs)
    nchunks = max(1, -(-n // 4))
    base, extra = divmod(n, nchunks)
    chunks, i = [], 0
    for c in range(nchunks):
        size = base + (1 if c < extra else 0)
        group = words_abs[i:i + size]
        i += size
        end = words_abs[i][1] if i < n else line_end + 0.2
        chunks.append({
            "start": round(group[0][1], 3),
            "end": round(end, 3),
            "words": [{"w": w, "start": round(a, 3), "end": round(b, 3)}
                      for w, a, b in group],
        })
    return chunks


# ------------------------------------------------------------- sintesis
def place(track, data, at, gain=1.0):
    """data: (n,) mono atau (n,2) stereo -> track stereo."""
    if data.ndim == 1:
        data = np.stack([data, data], axis=1)
    i0 = int(at * SR)
    i1 = min(len(track), i0 + len(data))
    if i1 > max(i0, 0):
        lo = max(i0, 0)
        track[lo:i1] += data[lo - i0:i1 - i0] * gain


def envelope(n, attack, release):
    env = np.ones(n)
    a, r = int(attack * SR), int(release * SR)
    if a > 0:
        env[:a] = np.linspace(0, 1, a) ** 2
    if r > 0:
        env[-r:] = np.linspace(1, 0, r) ** 2
    return env


def music_track(rng):
    """Petikan pentatonik lembut (gamelan-ish: sine + harmonik decay),
    pola deterministik, 72 bpm, root rendah tiap birama. Karya sendiri."""
    track = np.zeros((int(DURATION * SR), 2))
    scale = [0, 2, 4, 7, 9, 12, 14, 16]  # pentatonik mayor, 1 oktaf+
    base = 220.0  # A3
    # melodi 32 ketuk, diulang dengan variasi oktaf; -1 = diam
    melody = [4, -1, 3, 2, 4, -1, 5, 4, 3, -1, 2, 1, 2, -1, -1, -1,
              4, -1, 3, 2, 4, -1, 6, 5, 4, 3, 2, 1, 0, -1, -1, -1]
    roots = [0, -5, -3, -5]  # A, E, F#, E (semitone dari base/2)
    beat = 60.0 / 72.0
    t = 0.6
    step = 0
    while t < DURATION - 1.0:
        idx = melody[step % len(melody)]
        bar = (step // 8) % len(roots)
        if step % 8 == 0:  # root rendah awal birama
            f = base / 2 * 2 ** (roots[bar] / 12)
            n = int(3.2 * SR)
            tt = np.arange(n) / SR
            tone = (np.sin(2 * np.pi * f * tt)
                    + 0.35 * np.sin(2 * np.pi * 2 * f * tt)) \
                * np.exp(-tt * 1.1)
            place(track, tone, t, 0.30)
        if idx >= 0:
            f = base * 2 ** (scale[idx] / 12)
            n = int(1.6 * SR)
            tt = np.arange(n) / SR
            tone = (np.sin(2 * np.pi * f * tt)
                    + 0.45 * np.sin(2 * np.pi * 2 * f * tt)
                    + 0.18 * np.sin(2 * np.pi * 3.01 * f * tt)) \
                * np.exp(-tt * 2.6)
            pan = 0.85 if step % 2 else 1.0  # lebar stereo halus
            stereo = np.stack([tone * pan, tone * (2 - pan) * 0.85], axis=1) \
                if step % 2 else np.stack([tone, tone * 0.85], axis=1)
            place(track, stereo, t, 0.32)
        t += beat
        step += 1
    track *= envelope(len(track), 1.2, 2.5)[:, None]
    return track


def river_track(rng):
    """Sungai latar pelan: noise terfilter + LFO lambat."""
    track = np.zeros((int(DURATION * SR), 2))
    cues = [(0.0, 65.0, 0.05)]  # sungai latar sangat pelan sepanjang ep2
    for start, end, gain in cues:
        n = int((end - start) * SR)
        seg = np.zeros((n, 2))
        for ch in range(2):
            noise = rng.standard_normal(n)
            # lowpass satu kutub berulang -> desis air, bukan white noise
            y = noise
            for alpha in (0.08, 0.05, 0.03):
                # lowpass via FFT (deterministik, tanpa loop sampel)
                spec = np.fft.rfft(y)
                freqs = np.fft.rfftfreq(n, 1 / SR)
                spec *= 1.0 / (1.0 + (freqs / (alpha * SR / 6)) ** 2)
                y = np.fft.irfft(spec, n=n)
            # buang komponen sangat rendah (gemuruh) dengan highpass FFT
            spec = np.fft.rfft(y)
            freqs = np.fft.rfftfreq(n, 1 / SR)
            spec *= (freqs / 180.0) ** 2 / (1.0 + (freqs / 180.0) ** 2)
            y = np.fft.irfft(spec, n=n)
            y /= (np.abs(y).max() + 1e-9)
            tt = np.arange(n) / SR
            lfo = 0.82 + 0.18 * np.sin(2 * np.pi * 0.13 * tt + ch * 1.7)
            seg[:, ch] = y * lfo
        seg *= envelope(n, 1.0, 1.0)[:, None]
        place(track, seg, start, gain)
    return track


def birds_track(rng):
    """Kicau burung sintesis: sine sweep pendek, latar sangat pelan,
    tersebar deterministik sepanjang video."""
    track = np.zeros((int(DURATION * SR), 2))
    t = 1.8
    k = 0
    while t < DURATION - 1.5:
        for j in range(2 + (k % 3)):  # 2-4 kicau per kelompok
            f0 = 2600 + 500 * ((k * 7 + j * 3) % 5) / 4
            dur = 0.11 + 0.03 * ((k + j) % 3)
            n = int(dur * SR)
            tt = np.arange(n) / SR
            freq = f0 * (1 + 0.35 * np.sin(np.pi * tt / dur))
            phase = 2 * np.pi * np.cumsum(freq) / SR
            chirp = np.sin(phase) * np.sin(np.pi * tt / dur) ** 2
            pan_l = 0.55 + 0.45 * ((k % 4) / 3)
            stereo = np.stack([chirp * pan_l, chirp * (1.55 - pan_l)],
                              axis=1)
            place(track, stereo, t + j * (dur + 0.09), 0.035)
        t += 4.7 + 1.3 * ((k * 5) % 4) / 3
        k += 1
    return track


def sfx_cues(track, rng):
    """Cue per tahap: cangkul S2, batu S3-S4, kayu+tali S5-S6,
    rumbia S7-S8, pintu S8, sorak+petir jauh S9. File Kenney CC0 +
    sintesis sendiri (desis rumbia, sorak, guruh)."""
    def cue(name, at, gain):
        path = HERE / "sfx" / name
        if not path.is_file():
            fail(f"file SFX tidak ada: {path}")
        data, sr = sf.read(path, always_2d=False)
        data = np.asarray(data, dtype=np.float64)
        if data.ndim > 1:
            data = data[:, 0]
        place(track, resample_fft(data, sr), at, gain)

    hits = ["hit_soft_0.wav", "hit_soft_1.wav", "hit_soft_2.wav"]
    # S2 meratakan lahan: cangkul ritme kerja
    t, i = 5.7, 0
    while t < 12.4:
        cue(hits[i % 3], t, 0.30); cue("wood_knock_1.wav", t + 0.03, 0.08)
        t += 1.15 + 0.12 * ((i * 3) % 3 - 1); i += 1
    # S3 material diangkut/ditumpuk: ketuk batu-kayu berselang
    t, i = 13.8, 0
    while t < 20.4:
        cue("wood_knock_1.wav", t, 0.22); cue(hits[i % 3], t + 0.45, 0.18)
        t += 1.6; i += 1
    # S4 fondasi: batu dipasang, ketuk pendek rapat
    t, i = 21.8, 0
    while t < 28.4:
        cue(hits[i % 3], t, 0.26)
        t += 0.95 + 0.1 * ((i * 5) % 3 - 1); i += 1
    # S5 rangka + tiang miring: kayu berderak (knock rendah) + tali
    for at, g in [(29.6, .3), (31.4, .22), (33.8, .3), (36.2, .38), (38.0, .25)]:
        cue("wood_knock_1.wav", at, g); cue("door_open_1.wav", at + 0.08, 0.12)
    # S6 kasau diangkat tali: derak pelan berkala
    for at in (39.8, 41.6, 43.4, 45.0):
        cue("door_open_1.wav", at, 0.16); cue("wood_knock_1.wav", at + 0.5, 0.18)
    # S7-S8 rumbia: desis noise highpass sintesis
    for start, end in [(46.4, 51.6), (52.4, 55.4)]:
        n = int((end - start) * SR); tt = np.arange(n) / SR
        noise = rng.standard_normal(n)
        spec = np.fft.rfft(noise); fr = np.fft.rfftfreq(n, 1 / SR)
        spec *= (fr / 2500.0) ** 2 / (1.0 + (fr / 2500.0) ** 2)
        y = np.fft.irfft(spec, n=n); y /= (np.abs(y).max() + 1e-9)
        y *= 0.6 + 0.4 * np.sin(2 * np.pi * 0.45 * tt) ** 2
        place(track, y * envelope(n, 0.5, 0.5), start, 0.10)
    # S8 pintu dipasang lalu dibuka-tutup uji engsel tali
    cue("wood_knock_1.wav", 55.6, 0.25)
    cue("door_open_1.wav", 56.3, 0.35); cue("door_close_0.wav", 57.4, 0.20)
    # S9 sorak: swell noise terfilter + tepuk (burst pendek), lalu
    # guruh petir jauh di akhir sebagai teaser badai
    n = int(3.4 * SR); tt = np.arange(n) / SR
    noise = rng.standard_normal(n)
    spec = np.fft.rfft(noise); fr = np.fft.rfftfreq(n, 1 / SR)
    spec *= 1.0 / (1.0 + (fr / 900.0) ** 2)
    y = np.fft.irfft(spec, n=n); y /= (np.abs(y).max() + 1e-9)
    place(track, y * envelope(n, 0.35, 1.4), 58.3, 0.20)
    for k in range(14):
        at = 58.5 + k * 0.21 + 0.05 * ((k * 7) % 3)
        cue(hits[k % 3], at, 0.10)
    n = int(2.6 * SR); tt = np.arange(n) / SR
    noise = rng.standard_normal(n)
    spec = np.fft.rfft(noise); fr = np.fft.rfftfreq(n, 1 / SR)
    spec *= 1.0 / (1.0 + (fr / 110.0) ** 2)
    y = np.fft.irfft(spec, n=n); y /= (np.abs(y).max() + 1e-9)
    place(track, y * envelope(n, 0.25, 1.8), 62.2, 0.34)


def peak_limit(track, ceiling=0.89):
    peak = np.abs(track).max()
    if peak > ceiling:
        track = track * (ceiling / peak)
    return track


# ----------------------------------------------------------------- main
def main():
    lines = json.loads((HERE / "lines.json").read_text())
    if len(lines) != 9:
        fail(f"lines.json harus 9 baris, dapat {len(lines)}")
    starts = []
    for i, ln in enumerate(lines):
        want = GRID[i] + VO_LEAD
        if abs(float(ln["start"]) - want) > 1e-6:
            fail(f"lines.json baris {i + 1} start {ln['start']} != {want}")
        starts.append(round(want, 3))

    parts = synth_vo(lines)
    ends = []
    for i, part in enumerate(parts):
        end = starts[i] + len(part) / SR
        if end > GRID[i + 1]:
            fail(f"VO scene {i + 1} berakhir {end:.2f} dtk, melewati "
                 f"batas scene {GRID[i + 1]:.0f} dtk")
        ends.append(round(end, 3))

    captions, scenes = [], []
    for i, ln in enumerate(lines):
        rel = proportional_words(ln["text"], ends[i] - starts[i])
        words_abs = [(w, starts[i] + a, starts[i] + b) for w, a, b in rel]
        captions.extend(chunk_words(words_abs, ends[i]))
        # bentuk scenes[i] yang dibaca karaoke scene*.html jalur animasi
        scenes.append({
            "start": GRID[i], "end": GRID[i + 1], "text": ln["text"],
            "voStart": starts[i], "voEnd": ends[i],
            "words": [{"w": w, "start": round(a, 3), "end": round(b, 3)}
                      for w, a, b in words_abs],
        })
    spec = {
        "starts": starts,
        "ends": ends,
        "duration": DURATION,
        "fps": 30, "width": 1080, "height": 1920,
        "grid": GRID,
        "scenes": scenes,
        "captions": captions,
        "wordTimingSource": "proportional-from-measured-vo",
    }

    template = HERE / "template.html"
    if not template.is_file():
        fail("template.html tidak ada di folder proyek")
    html = template.read_text()
    for token in ("__SPEC_JSON__", "__DURATION__"):
        if token not in html:
            fail(f"template.html tidak mengandung {token}")
    html = html.replace(
        "__SPEC_JSON__", json.dumps(spec).replace("</", "<\\/"))
    html = html.replace("__DURATION__", f"{DURATION:.3f}")
    (HERE / "index.html").write_text(html)

    # trek VO: normalisasi peak ke 0,89 supaya dominan
    vo = np.zeros((int(DURATION * SR), 2))
    for i, part in enumerate(parts):
        place(vo, part, starts[i], 1.0)
    peak = np.abs(vo).max()
    if peak <= 0:
        fail("trek VO senyap")
    vo *= 0.89 / peak
    speech = np.concatenate(parts) * (0.89 / peak)
    vo_rms = float(np.sqrt((speech ** 2).mean()))

    # trek SFX = musik + sungai + burung + cue Kenney
    rng = np.random.default_rng(SEED)
    music = music_track(rng)
    music_rms = float(np.sqrt((music ** 2).mean()))
    if music_rms > 0:  # musik kira-kira -18 dB di bawah VO
        music *= (vo_rms * 10 ** (-18 / 20)) / music_rms
    sfx = music + river_track(rng) + birds_track(rng)
    sfx_cues(sfx, rng)
    sfx = peak_limit(sfx, 0.89)

    OUT.mkdir(parents=True, exist_ok=True)
    sf.write(OUT / "vo.wav", vo.astype(np.float32), SR)
    sf.write(OUT / "sfx.wav", sfx.astype(np.float32), SR)
    (OUT / "timing.json").write_text(json.dumps(
        {"starts": starts, "ends": ends, "duration": 65,
         "wordTimingSource": spec["wordTimingSource"],
         "captionChunks": len(captions)}, indent=1))
    print(f"build PVI-0009: duration {DURATION:.0f}s, "
          f"VO peak {np.abs(vo).max():.3f}, SFX peak "
          f"{np.abs(sfx).max():.3f}, {len(captions)} caption chunks")
    for i in range(9):
        print(f"scene {i + 1}: VO {starts[i]:.2f}-{ends[i]:.2f} "
              f"(scene {GRID[i]:.0f}-{GRID[i + 1]:.0f})")


if __name__ == "__main__":
    main()
