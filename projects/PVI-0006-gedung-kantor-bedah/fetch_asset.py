#!/usr/bin/env python3
"""Unduh aset Blendkit Free saat run (TIDAK di-commit ke repo publik).

Pin assetBaseId + versi, verifikasi isFree + license royalty_free,
unduh file gltf, verifikasi sha256 terhadap katalog Gudang privat.
Aset hanya hidup di runner selama render; yang dipublikasikan MP4.
"""
import hashlib
import json
import sys
import urllib.request
import uuid
from pathlib import Path

BASE_ID = "c06ce8f8-4969-4b37-b41f-1736cc6461c2"
VERSION_ID = "c0e80ec9-b39b-47de-ad5c-f452412dbaaf"
EXPECTED_SHA256 = "ec66d0ac72d3581a5672e808e82cb7b508e00c75db1c7f55afcde41786251989"
EXPECTED_SIZE = 4208460
OUT = Path(__file__).resolve().parent / "building.glb"
HDRS = {"User-Agent": "Mozilla/5.0", "Accept": "application/json"}


def get_json(url):
    req = urllib.request.Request(url, headers=HDRS)
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.load(r)


def main():
    meta = get_json(
        f"https://www.blendkit.com/api/v1/search/?query=asset_base_id:{BASE_ID}")
    results = meta.get("results") or []
    assert len(results) == 1, f"aset tidak unik: {len(results)}"
    a = results[0]
    assert a["id"] == VERSION_ID, f"versi berubah: {a['id']}"
    assert a["assetBaseId"] == BASE_ID
    assert a["isFree"] is True, "aset tidak lagi Free — berhenti"
    assert a["license"] == "royalty_free", f"lisensi berubah: {a['license']}"
    gltf = [f for f in a["files"] if f["fileType"] == "gltf"]
    assert len(gltf) == 1, "file gltf tidak unik"
    dl = get_json(gltf[0]["downloadUrl"] + f"?scene_uuid={uuid.uuid4()}")
    url = dl["filePath"]
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    data = urllib.request.urlopen(req, timeout=300).read()
    assert len(data) == EXPECTED_SIZE, f"ukuran {len(data)} != {EXPECTED_SIZE}"
    sha = hashlib.sha256(data).hexdigest()
    assert sha == EXPECTED_SHA256, f"sha256 {sha} != katalog"
    OUT.write_bytes(data)
    print(f"aset Blendkit OK: {OUT} {len(data)} byte sha256 {sha[:12]}… "
          f"isFree royalty_free (tidak di-commit)")


if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        print(f"::error::fetch_asset gagal: {e}", file=sys.stderr)
        raise
