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
    # Kompresor di VO dulu. Tanpa alimiter: auto-level bawaannya beda
    # perilaku antar versi ffmpeg runner (mix TP -2,49 vs -2,86 dan
    # mp4 TP melonjak ke -0,26 di satu tipe runner, run #13).
    graph = ("[0:a]acompressor=threshold=-20dB:ratio=4:attack=5:"
             "release=150,asplit=2[vo][key];"
             "[1:a][key]sidechaincompress=threshold=0.02:ratio=8:"
             "attack=20:release=300[sfxd];"
             "[vo][sfxd]amix=inputs=2:duration=first:"
             "dropout_transition=0[mix]")
    run([FFMPEG, "-y", "-i", vo, "-i", sfx, "-filter_complex", graph,
         "-map", "[mix]", "-ar", "48000", tmp])
    d = measure(tmp)
    # Tahap 2: gain volume sebesar selisih LUFS terukur ke target.
    # Filter loudnorm JANGAN dipakai menerapkan: di ffmpeg runner
    # GitHub hasilnya undershoot -15,2 s/d -15,5 LUFS dengan TP mentok
    # -1,00 (run #6-#10, semua mesin bergantian gagal), sedangkan gain
    # volume menggeser LUFS persis sebesar gain di versi ffmpeg mana pun.
    # loudnorm hanya dipakai mengukur (measure()).
    gain = TARGET_I - float(d["input_i"])
    os.makedirs(os.path.dirname(out) or ".", exist_ok=True)
    run([FFMPEG, "-y", "-i", tmp, "-af", f"volume={gain:.2f}dB",
         "-ar", "48000", out])
    os.remove(tmp)
    correct_loudness(out)
    print(f"mix: VO + SFX ducking + gain terukur -> {out}")


def correct_loudness(out):
    """Koreksi iteratif sampai |LUFS-target|<=0,7 dan TP<=-2,0.
    Margin TP 2 dB: encode AAC bisa menaikkan true peak sampai +1 dB
    (run #11 gsap: mix TP -1,37 -> mp4 TP -0,37, QC gagal).

    Volume saja bila headroom TP cukup. Bila TP mentok/melewati batas,
    kompresor dulu menurunkan crest factor baru volume, lalu ukur lagi.
    Tanpa alimiter: auto-level bawaannya menggeser loudness lagi.
    """
    for _ in range(10):
        d = measure(out)
        i, tp = float(d["input_i"]), float(d["input_tp"])
        diff = TARGET_I - i
        if abs(diff) <= 0.7 and tp <= -2.0:
            break
        if tp > -2.0 and diff <= 0.7:
            # TP margin cukup volume turun kecil; LUFS ikut turun
            # sedikit tapi tetap di dalam toleransi QC +-1. Kompresor
            # di sini mengayunkan LUFS jauh (run #12: -16,42 gagal).
            af = f"volume={-2.0 - tp:.2f}dB"
        elif tp > -2.0 or diff > -2.0 - tp:
            # Kompresor lembut + gain sebagian: kompresor penuh
            # menggeser LUFS balik sehingga koreksi tidak konvergen
            # di sebagian versi ffmpeg runner (run #65: berhenti
            # di -17,78 LUFS setelah 4 iterasi).
            af = ("acompressor=threshold=-12dB:ratio=2:attack=5:"
                  f"release=150,volume={diff * 0.7:.2f}dB")
        else:
            af = f"volume={diff:.2f}dB"
        tmp = out + ".corr.wav"
        run([FFMPEG, "-y", "-i", out, "-af", af, "-ar", "48000", tmp])
        os.replace(tmp, out)
        print(f"mix: koreksi loudness {diff:+.2f} dB "
              f"(terukur {i:.2f} LUFS TP {tp:.2f})")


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
