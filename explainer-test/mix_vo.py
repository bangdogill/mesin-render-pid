#!/usr/bin/env python3
"""VO Piper per segmen caption demo machine-cutaway-3d, mix + loudnorm -14 LUFS.
Pakai: mix_vo.py <input-novoice.mp4> <output.mp4>
Model Piper di /tmp/en_US-lessac-medium.onnx (diunduh workflow)."""
import subprocess, sys, os

SEGMENTS_BY_STYLE = {
 "machine-cutaway-3d": [  # (mulai_detik, teks) sesuai caption demo upstream
    (0.2, "What lifts a bulldozer's blade?"),
    (3.6, "Two hydraulic cylinders pull it up."),
    (7.0, "Inside each barrel, a piston slides with the rod."),
    (11.0, "Oil pushes the piston in, pulling the rod back."),
    (15.0, "Pressure on the other side pushes the rod out."),
    (19.0, "When both rods pull together, the blade swings up."),
 ],
 "lesics-engineering-3d": [
    (0.2, "How does a brushless motor turn a fan?"),
    (4.4, "Slide it apart: magnets outside, copper coils inside."),
    (9.0, "Three phase currents switch in sequence."),
    (14.6, "Their magnetic field rotates, pulling the rotor around."),
    (19.6, "The spinning shaft drives the fan."),
 ],
 "civic-infra-exploded": [  # caption demo upstream; dua kalimat terpotong digabung
    (0.18, "How does a video cross an ocean?"),
    (4.08, "It starts with a pulse of light."),
    (6.36, "A buried line takes it to the coast."),
    (9.10, "Steel wire protects the cable."),
    (11.55, "Glass fibers carry the light."),
    (14.08, "The cable runs along the seabed, all the way across the Atlantic."),
    (19.08, "On the far shore, a local network delivers the video to your screen."),
 ],
 "structural-load-sketch": [  # caption demo upstream, 6 bab x 4 dtk
    (0.12, "What keeps a retaining wall upright?"),
    (4.12, "Soil pushes harder as depth increases."),
    (8.12, "Shear and bending moment peak at the base."),
    (12.12, "If resistance falls short, the wall slides."),
    (16.12, "The wall can also tip about its toe."),
    (20.12, "Soil on the heel helps hold the wall down."),
 ],
}
MODEL = "/tmp/en_US-lessac-medium.onnx"

def run(cmd, **kw):
    print("+", " ".join(cmd)); subprocess.run(cmd, check=True, **kw)

def main():
    inp, out = sys.argv[1], sys.argv[2]
    style = sys.argv[3] if len(sys.argv) > 3 else "machine-cutaway-3d"
    SEGMENTS = SEGMENTS_BY_STYLE[style]
    wavs = []
    for i, (start, text) in enumerate(SEGMENTS):
        wav = f"/tmp/vo{i}.wav"
        run(["piper", "--model", MODEL, "--output_file", wav],
            input=text.encode())
        wavs.append((start, wav))
    inputs = ["-i", inp]
    for _, wav in wavs:
        inputs += ["-i", wav]
    delays = ";".join(
        f"[{i+1}:a]adelay={int(s*1000)}|{int(s*1000)}[v{i}]"
        for i, (s, _) in enumerate(wavs))
    mix_in = "".join(f"[v{i}]" for i in range(len(wavs)))
    fc = (f"{delays};{mix_in}amix=inputs={len(wavs)}:normalize=0[vo];"
          f"[0:a]volume=0.35[bg];[bg][vo]amix=inputs=2:normalize=0,"
          f"loudnorm=I=-14:TP=-1.5:LRA=11[aout]")
    run(["ffmpeg", "-y", "-v", "error", *inputs,
         "-filter_complex", fc, "-map", "0:v", "-map", "[aout]",
         "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-shortest", out])
    print("OK", out, os.path.getsize(out), "bytes")

if __name__ == "__main__":
    main()
