#!/usr/bin/env python3
"""Skill local-audio-mix-qc: mix VO + SFX/ambience, loudnorm, QC terukur.

Aturan skill: VO jelas di atas SFX/ambience (sidechain ducking), tidak
clipping, loudness -14 LUFS, true peak <= -1.0 dBTP. Loudnorm dua tahap
(ukur lalu terapkan nilai terukur) supaya hasil tepat, bukan kira-kira.
QC gagal = exit 1, render berhenti bunyi, bukan lolos diam-diam.

Pakai:
  python3 pipeline/audio_mix_qc.py --vo vo.wav --sfx out/sfx.wav \
      -o out/mix.wav
  python3 pipeline/audio_mix_qc.py --check out/final.mp4
"""
import argparse, json, os, re, subprocess, sys

TARGET_I, TARGET_TP, TOL = -14.0, -1.0, 1.0
# Paksa ffmpeg sistem: hyperframes/remotion membawa ffmpeg bundel di
# node_modules/.bin yang menimpa PATH saat npm run, dan loudnorm-nya
# beda perilaku (run #9: mix -15,5 LUFS TP mentok -1, QC gagal),
# sedangkan ffmpeg sistem lolos -14,02 (gsap/threejs).
FFMPEG = "/usr/bin/ffmpeg" if os.path.exists("/usr/bin/ffmpeg") else "ffmpeg"


def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        print(r.stderr[-2000:], file=sys.stderr)
        raise SystemExit(1)
    return r.stderr


def measure(path):
    """Ukur integrated loudness + true peak pakai loudnorm print_format."""
    err = run([FFMPEG, "-i", path, "-vn", "-af",
               f"loudnorm=I={TARGET_I}:TP={TARGET_TP}:LRA=11:print_format=json",
               "-f", "null", "-"])
    m = re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", err, re.S)
    if not m:
        print("qc: loudnorm tidak mengeluarkan hasil ukur", file=sys.stderr)
        raise SystemExit(1)
    return json.loads(m.group(0))


def qc(path):
    d = measure(path)
    i, tp = float(d["input_i"]), float(d["input_tp"])
    ok = abs(i - TARGET_I) <= TOL and tp <= TARGET_TP + 0.1
    print(f"qc {path}: {i:.2f} LUFS (target {TARGET_I}±{TOL}), "
          f"true peak {tp:.2f} dBTP (maks {TARGET_TP}) -> "
          + ("LOLOS" if ok else "GAGAL"))
    # Anotasi GitHub Actions: angka QC terbaca dari API annotations
    # tanpa membuka log job (log butuh auth, anotasi publik).
    print(f"::{'notice' if ok else 'error'} title=QC loudness::"
          f"{path} {i:.2f} LUFS TP {tp:.2f} dBTP")
    return ok


def mix(vo, sfx, out):
    # Tahap 1: ducking SFX di bawah VO + ukur loudness hasil mix.
    tmp = out + ".tmp.wav"
    # Kompresor+limiter di VO dulu: puncak VO mentah 0 dB bikin loudnorm
    # linear mentok di true peak dan LUFS tidak sampai target.
    graph = ("[0:a]acompressor=threshold=-20dB:ratio=4:attack=5:"
             "release=150,alimiter=limit=0.89,asplit=2[vo][key];"
             "[1:a][key]sidechaincompress=threshold=0.02:ratio=8:"
             "attack=20:release=300[sfxd];"
             "[vo][sfxd]amix=inputs=2:duration=first:"
             "dropout_transition=0[mix]")
    run([FFMPEG, "-y", "-i", vo, "-i", sfx, "-filter_complex", graph,
         "-map", "[mix]", "-ar", "48000", tmp])
    d = measure(tmp)
    # Tahap 2: loudnorm linear dengan nilai terukur. linear=true = satu
    # gain tetap, geseran LUFS persis sebesar gain. linear=false (dinamis)
    # di klip pendek 3 detik undershoot ~1,15 dB di ffmpeg runner GitHub
    # (run #6: threejs/hyperframes -15,15 LUFS, QC gagal), jadi jangan.
    af = (f"loudnorm=I={TARGET_I}:TP={TARGET_TP}:LRA=11:"
          f"measured_I={d['input_i']}:measured_TP={d['input_tp']}:"
          f"measured_LRA={d['input_lra']}:measured_thresh={d['input_thresh']}:"
          f"offset={d['target_offset']}:linear=true")
    os.makedirs(os.path.dirname(out) or ".", exist_ok=True)
    run([FFMPEG, "-y", "-i", tmp, "-af", af, "-ar", "48000", out])
    os.remove(tmp)
    # Tahap 3: koreksi iteratif. Ukur hasil, geser gain sebesar selisih
    # ke target, ukur lagi. Maks 3x sampai |LUFS - target| <= 0,25,
    # jauh di dalam toleransi QC ±1, supaya beda versi ffmpeg/AAC tidak
    # bikin borderline gagal lagi. Volume saja (tanpa alimiter: opsi
    # level=false tidak dikenal ffmpeg runner lama, run #7 gagal, dan
    # auto-level bawaan alimiter menggeser loudness lagi). Gain positif
    # dibatasi headroom true peak supaya TP tetap <= -1 dBTP.
    for _ in range(3):
        d = measure(out)
        diff = TARGET_I - float(d["input_i"])
        if abs(diff) <= 0.25:
            break
        gain = min(diff, TARGET_TP - float(d["input_tp"]))
        if gain <= 0.05 and diff > 0:
            break  # mentok true peak, QC akhir yang memutuskan
        tmp = out + ".corr.wav"
        run([FFMPEG, "-y", "-i", out, "-af", f"volume={gain:.2f}dB",
             "-ar", "48000", tmp])
        os.replace(tmp, out)
        print(f"mix: koreksi loudness {gain:+.2f} dB "
              f"(terukur {float(d['input_i']):.2f} LUFS)")
    print(f"mix: VO + SFX ducking + loudnorm dua tahap -> {out}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--vo", default="")
    ap.add_argument("--sfx", default="")
    ap.add_argument("-o", "--output", default="out/mix.wav")
    ap.add_argument("--check", default="", help="QC saja, tanpa mix")
    a = ap.parse_args()
    if a.check:
        return 0 if qc(a.check) else 1
    if not (a.vo and a.sfx):
        print("mix: butuh --vo dan --sfx", file=sys.stderr)
        return 1
    mix(a.vo, a.sfx, a.output)
    return 0 if qc(a.output) else 1


if __name__ == "__main__":
    sys.exit(main())
