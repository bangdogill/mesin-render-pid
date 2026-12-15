// 04_village/detail_village_a.js
// Builder pengganti detail+animasi kelompok DESA-A (Tahap C kit final).
// Orisinal prosedural faceted flat-shaded. Ukuran native + warna identitas
// dipertahankan kurang lebih sama dengan builder lama di index.js
// (core/scale.js mengalikan faktor tetap + menempelkan min.y ke 0).
// seekTo(t) fungsi murni deterministik dari t detik, loop mulus, tanpa state
// akumulatif. Aset yang memang diam memakai NOOP_SEEK (statis jujur).

import * as THREE from 'three';
import { NOOP_SEEK } from '../../core/animate.js';
import {
  facetedBox,
  facetedCylinder,
  facetedCone,
  facetedRock,
  makeFacetedMesh,
  hashString,
  mulberry32,
} from '../../core/compat/faceted_builder.js';

const TAU = Math.PI * 2;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smooth = (v) => { const u = clamp01(v); return u * u * (3 - 2 * u); };
const lerp = (a, b, u) => a + (b - a) * u;
const fracOf = (t, period) => (((t % period) + period) % period) / period;

// Interpolasi keyframe melingkar: keys = [[frac, [nilai...]], ...] terurut,
// nilai di frac terakhir harus sama dengan frac 0 agar loop mulus.
function keyLerp(keys, frac) {
  const f = ((frac % 1) + 1) % 1;
  for (let i = 0; i < keys.length - 1; i++) {
    const [f0, v0] = keys[i];
    const [f1, v1] = keys[i + 1];
    if (f >= f0 && f <= f1) {
      const u = smooth((f - f0) / Math.max(1e-6, f1 - f0));
      return v0.map((a, j) => lerp(a, v1[j], u));
    }
  }
  return keys[0][1].slice();
}

// ---- helper pembangun per-aset (seed deterministik dari id) ----
function kit(id) {
  let n = 0;
  const s0 = hashString(id);
  const seed = () => s0 + (++n) * 7;
  const rng = mulberry32(s0 ^ 0x9e3779b9);

  function group(parent, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.set(rx, ry, rz);
    parent.add(g);
    return g;
  }
  function B(parent, w, h, d, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, opts = {}) {
    const m = facetedBox(w, h, d, color, { seed: seed(), roughness: 0.92, metalness: 0.04, ...opts });
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    parent.add(m);
    return m;
  }
  function C(parent, rT, rB, h, seg, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, opts = {}) {
    const m = facetedCylinder(rT, rB, h, seg, color, { seed: seed(), roughness: 0.9, metalness: 0.06, ...opts });
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    parent.add(m);
    return m;
  }
  function cone(parent, r, h, seg, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, opts = {}) {
    const m = facetedCone(r, h, seg, color, { seed: seed(), roughness: 0.92, metalness: 0.03, ...opts });
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    parent.add(m);
    return m;
  }
  function rock(parent, r, color, x = 0, y = 0, z = 0, opts = {}) {
    const m = facetedRock(r, 0, color, { seed: seed(), roughness: 0.95, metalness: 0.0, ...opts });
    m.position.set(x, y, z);
    m.rotation.y = opts.ry || 0;
    parent.add(m);
    return m;
  }
  function sphere(parent, r, color, x = 0, y = 0, z = 0, opts = {}) {
    const m = makeFacetedMesh(new THREE.SphereGeometry(r, 7, 5), color,
      { seed: seed(), roughness: 0.9, metalness: 0.03, ...opts });
    m.position.set(x, y, z);
    if (opts.sx || opts.sy || opts.sz) m.scale.set(opts.sx || 1, opts.sy || 1, opts.sz || 1);
    parent.add(m);
    return m;
  }
  function torus(parent, r, tube, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, opts = {}) {
    const m = makeFacetedMesh(new THREE.TorusGeometry(r, tube, 5, 12), color,
      { seed: seed(), roughness: 0.85, metalness: 0.1, ...opts });
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    parent.add(m);
    return m;
  }
  // batang antara dua titik (ruang parent yang sama)
  function bar(parent, p1, p2, th, color, round = false, opts = {}) {
    const a = new THREE.Vector3(...p1);
    const b = new THREE.Vector3(...p2);
    const dir = b.clone().sub(a);
    const len = Math.max(0.001, dir.length());
    const m = round
      ? facetedCylinder(th / 2, th / 2, len, 6, color, { seed: seed(), roughness: 0.88, metalness: 0.08, ...opts })
      : facetedBox(th, len, th, color, { seed: seed(), roughness: 0.92, metalness: 0.04, ...opts });
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    parent.add(m);
    return m;
  }
  // garis patah-patah (kabel melengkung, pipa lengkung, retak) dari titik-titik
  function polyline(parent, pts, th, color, round = true, opts = {}) {
    for (let i = 0; i < pts.length - 1; i++) bar(parent, pts[i], pts[i + 1], th, color, round, opts);
  }
  // kabel melengkung (parabola sag) antara dua titik
  function sagWire(parent, p1, p2, sag, th, color, segs = 10) {
    const pts = [];
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      pts.push([
        lerp(p1[0], p2[0], u),
        lerp(p1[1], p2[1], u) - sag * 4 * u * (1 - u),
        lerp(p1[2], p2[2], u),
      ]);
    }
    polyline(parent, pts, th, color, true);
    return pts;
  }
  // prisma profil (z,y) diekstrusi selebar w di sumbu x, berpusat di x=0
  function prismYZ(parent, profile, w, color, opts = {}) {
    const pos = [];
    const tri = (a, b, c) => pos.push(...a, ...b, ...c);
    const L = profile.map(([z, y]) => [-w / 2, y, z]);
    const R = profile.map(([z, y]) => [w / 2, y, z]);
    for (let i = 1; i < profile.length - 1; i++) {
      tri(L[0], L[i + 1], L[i]);
      tri(R[0], R[i], R[i + 1]);
    }
    for (let i = 0; i < profile.length; i++) {
      const j = (i + 1) % profile.length;
      tri(L[i], R[j], R[i]);
      tri(L[i], L[j], R[j]);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const m = makeFacetedMesh(geo, color, { seed: seed(), roughness: 0.92, metalness: 0.03, ...opts });
    parent.add(m);
    return m;
  }
  // prisma profil (x,y) diekstrusi sedalam d di sumbu z, berpusat di z=0
  function prismXY(parent, profile, d, color, opts = {}) {
    const pos = [];
    const tri = (a, b, c) => pos.push(...a, ...b, ...c);
    const F = profile.map(([x, y]) => [x, y, d / 2]);
    const K = profile.map(([x, y]) => [x, y, -d / 2]);
    for (let i = 1; i < profile.length - 1; i++) {
      tri(F[0], F[i], F[i + 1]);
      tri(K[0], K[i + 1], K[i]);
    }
    for (let i = 0; i < profile.length; i++) {
      const j = (i + 1) % profile.length;
      tri(F[i], K[j], F[j]);
      tri(F[i], K[i], K[j]);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const m = makeFacetedMesh(geo, color, { seed: seed(), roughness: 0.92, metalness: 0.03, ...opts });
    parent.add(m);
    return m;
  }
  return { B, C, cone, rock, sphere, torus, bar, polyline, sagWire, prismYZ, prismXY, group, seed, rng };
}

function wrapper(id, category) {
  const root = new THREE.Group();
  root.name = id;
  root.userData = { assetId: id, module: '04_village', category };
  return { id, module: '04_village', category, root, seekTo: NOOP_SEEK };
}

const GLASS = { transparent: true, opacity: 0.62, roughness: 0.25, metalness: 0.1, shadeVariance: 0.02 };
const DARK = 0x1e293b;
const STEEL = 0x64748b;
const WOOD = 0x92600f;
const WOOD_L = 0xb45309;
const LEAF = 0x3f7d2c;
const LEAF_L = 0x5da244;

// jendela berframe + kaca + mullion + sill, menghadap +z lokal
function windowUnit(k, parent, x, y, z, w, h, ry = 0, frame = 0xf8fafc, glass = 0x9fd4e8, warm = false) {
  const g = k.group(parent, x, y, z, 0, ry, 0);
  k.B(g, w + 0.1, h + 0.1, 0.07, frame, 0, 0, 0);
  k.B(g, w, h, 0.09, glass, 0, 0, 0.012, 0, 0, 0,
    warm ? { emissive: 0xffb84d, emissiveIntensity: 0.55, roughness: 0.4 } : GLASS);
  k.B(g, 0.045, h, 0.11, frame, 0, 0, 0.02);
  k.B(g, w, 0.045, 0.11, frame, 0, 0, 0.02);
  k.B(g, w + 0.18, 0.07, 0.14, frame, 0, -h / 2 - 0.06, 0.03);
  k.B(g, w + 0.14, 0.06, 0.1, frame, 0, h / 2 + 0.07, 0.01);
  return g;
}

// pintu berframe + panel + kenop, menghadap +z lokal, alas di y lokal 0
function doorUnit(k, parent, x, y, z, w, h, color, ry = 0) {
  const g = k.group(parent, x, y, z, 0, ry, 0);
  k.B(g, w + 0.14, h + 0.07, 0.09, 0xf1f5f9, 0, h / 2, -0.01);
  k.B(g, w, h, 0.08, color, 0, h / 2, 0.02);
  k.B(g, w * 0.68, h * 0.34, 0.04, color, 0, h * 0.72, 0.07, 0, 0, 0, { shadeVariance: 0.1 });
  k.B(g, w * 0.68, h * 0.3, 0.04, color, 0, h * 0.28, 0.07, 0, 0, 0, { shadeVariance: 0.1 });
  k.B(g, w * 0.5, h * 0.16, 0.03, 0x9fd4e8, 0, h * 0.84, 0.08, 0, 0, 0, GLASS);
  k.sphere(g, 0.045, 0xd9a441, w * 0.36, h * 0.48, 0.1, { metalness: 0.5, roughness: 0.35 });
  k.B(g, w + 0.2, 0.06, 0.2, 0x94a3b8, 0, 0.03, 0.05);
  return g;
}

// atap pelana genteng beruas: ridge sepanjang x di (0,ridgeY,0), eave z=±halfD,y=eaveY
function tiledRoof(k, parent, width, halfD, eaveY, ridgeY, color, rows = 6) {
  const rise = ridgeY - eaveY;
  const slopeLen = Math.hypot(halfD, rise);
  const ang = Math.atan2(rise, halfD);
  for (const sz of [-1, 1]) {
    k.B(parent, width, 0.1, slopeLen + 0.18, color, 0, (eaveY + ridgeY) / 2, sz * halfD / 2, sz * ang, 0, 0);
    for (let i = 0; i < rows; i++) {
      const u = (i + 0.5) / rows;
      const y = ridgeY - rise * u + 0.055;
      const z = sz * halfD * u;
      k.B(parent, width + 0.02, 0.045, slopeLen / rows * 0.92, color, 0, y, z, sz * ang, 0, 0,
        { shadeVariance: 0.09 });
    }
    // fascia + talang
    k.B(parent, width, 0.14, 0.06, 0xf1f5f9, 0, eaveY - 0.04, sz * (halfD + 0.06));
    k.C(parent, 0.055, 0.055, width, 7, 0xcbd5e1, 0, eaveY - 0.13, sz * (halfD + 0.08), 0, 0, Math.PI / 2);
  }
  k.C(parent, 0.09, 0.09, width + 0.04, 7, color, 0, ridgeY + 0.05, 0, 0, 0, Math.PI / 2,
    { shadeVariance: 0.08 });
}

// kepulan asap/uap deterministik: seek(t) menggerakkan puff naik+drift+memudar
function smokeSystem(k, parent, x, y, z, opts = {}) {
  const count = opts.count || 6;
  const rise = opts.rise || 1.15;
  const drift = opts.drift ?? 0.35;
  const baseR = opts.r || 0.13;
  const color = opts.color || 0xe8edf2;
  const period = opts.period || 5.5;
  const puffs = [];
  for (let i = 0; i < count; i++) {
    const m = k.sphere(parent, baseR, color, x, y, z, {
      transparent: true, opacity: 0.5, roughness: 1, metalness: 0,
      castShadow: false, receiveShadow: false, shadeVariance: 0.04,
    });
    puffs.push(m);
  }
  return {
    seek(t) {
      for (let i = 0; i < count; i++) {
        const u = fracOf(t / period + i / count, 1);
        const m = puffs[i];
        m.position.set(
          x + drift * u * u + Math.sin(u * 9 + i * 2.1) * 0.05 * u,
          y + rise * u,
          z + Math.cos(u * 7 + i * 1.7) * 0.04 * u,
        );
        const s = 0.55 + u * 1.7;
        m.scale.set(s, s * 0.82, s);
        m.material.opacity = 0.52 * Math.sin(Math.PI * Math.min(1, u * 1.15)) * (1 - u * 0.55);
      }
    },
  };
}

// rantai kecil melengkung antara dua titik
function chainLinks(k, parent, p1, p2, sag = 0.09, n = 7) {
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n;
    const x = lerp(p1[0], p2[0], u);
    const y = lerp(p1[1], p2[1], u) - sag * 4 * u * (1 - u);
    const z = lerp(p1[2], p2[2], u);
    k.torus(parent, 0.022, 0.007, 0x475569, x, y, z, i % 2 ? Math.PI / 2 : 0, i % 2 ? 0 : Math.PI / 2, 0,
      { metalness: 0.5, roughness: 0.45 });
  }
}

// rumpun rumput + bunga kecil di alas
function grassTuft(k, parent, x, z, s = 1, y0 = 0) {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + k.rng() * 0.6;
    const h = (0.16 + k.rng() * 0.1) * s;
    k.cone(parent, 0.035 * s, h, 5, i % 2 ? LEAF : LEAF_L,
      x + Math.cos(a) * 0.05 * s, y0 + h * 0.52, z + Math.sin(a) * 0.05 * s,
      Math.sin(a) * 0.28, 0, Math.cos(a) * 0.28);
  }
}
function flowerPatch(k, parent, x, z, color = 0xf472b6, y0 = 0) {
  grassTuft(k, parent, x, z, 0.9, y0);
  for (let i = 0; i < 4; i++) {
    const fx = x + (k.rng() - 0.5) * 0.22;
    const fz = z + (k.rng() - 0.5) * 0.22;
    k.C(parent, 0.012, 0.012, 0.2, 5, LEAF, fx, y0 + 0.1, fz);
    k.sphere(parent, 0.04, i % 2 ? color : 0xfacc15, fx, y0 + 0.22, fz, { sy: 0.75 });
  }
}

// =====================================================================
// 1. SUBURBAN HOUSE — dinding siding berpanel, jendela berframe, pintu,
//    atap genteng beruas, cerobong berasap, lampu teras berdenyut.
//    Native lama ±4.2 x 4.3 x 3.6, dinding 0xf1f5f9, atap 0x991b1b.
// =====================================================================
function buildSuburbanHouse() {
  const a = wrapper('suburban_house_exterior', 'residential');
  const k = kit(a.id);
  const WALL = 0xf1f5f9, ROOF = 0x991b1b;
  // pondasi + lantai
  k.B(a.root, 4.45, 0.3, 3.85, 0x94a3b8, 0, 0.15, 0);
  k.B(a.root, 4.3, 0.1, 3.7, 0xcbd5e1, 0, 0.33, 0);
  // badan dinding
  k.B(a.root, 4.2, 2.45, 3.6, WALL, 0, 0.38 + 1.225, 0, 0, 0, 0, { jitter: 0.008 });
  // siding horizontal berpanel (depan/belakang/samping)
  for (let i = 0; i < 7; i++) {
    const y = 0.62 + i * 0.33;
    k.B(a.root, 4.24, 0.055, 0.045, 0xdde6ef, 0, y, 1.81);
    k.B(a.root, 4.24, 0.055, 0.045, 0xdde6ef, 0, y, -1.81);
    k.B(a.root, 0.045, 0.055, 3.64, 0xdde6ef, 2.11, y, 0);
    k.B(a.root, 0.045, 0.055, 3.64, 0xdde6ef, -2.11, y, 0);
  }
  // trim sudut + lis atas
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    k.B(a.root, 0.14, 2.45, 0.14, 0xffffff, sx * 2.08, 1.6, sz * 1.78);
  }
  k.B(a.root, 4.34, 0.12, 3.74, 0xffffff, 0, 2.86, 0);
  // gable segitiga + atap genteng
  k.prismYZ(a.root, [[-1.8, 2.83], [1.8, 2.83], [0, 4.18]], 4.2, WALL, { jitter: 0.006 });
  tiledRoof(k, a.root, 4.62, 2.02, 2.86, 4.24, ROOF, 6);
  // jendela loteng bundar di gable samping
  for (const sx of [-1, 1]) {
    k.torus(a.root, 0.27, 0.05, 0xffffff, sx * 2.12, 3.45, 0, 0, Math.PI / 2, 0);
    k.C(a.root, 0.25, 0.25, 0.05, 12, 0x9fd4e8, sx * 2.11, 3.45, 0, 0, 0, Math.PI / 2,
      { emissive: 0xffb84d, emissiveIntensity: 0.35 });
    k.B(a.root, 0.04, 0.5, 0.05, 0xffffff, sx * 2.14, 3.45, 0);
    k.B(a.root, 0.04, 0.05, 0.5, 0xffffff, sx * 2.14, 3.45, 0);
  }
  // pintu depan + jendela depan (hangat menyala) + samping
  doorUnit(k, a.root, -1.05, 0.38, 1.82, 0.78, 1.72, 0x78350f);
  windowUnit(k, a.root, 0.75, 1.75, 1.82, 1.05, 1.05, 0, 0xffffff, 0xffd9a0, true);
  windowUnit(k, a.root, -1.05, 2.45, 1.82, 0.7, 0.55, 0, 0xffffff, 0x9fd4e8, false);
  windowUnit(k, a.root, 2.12, 1.75, 0.75, 0.85, 1.0, Math.PI / 2, 0xffffff, 0xffd9a0, true);
  windowUnit(k, a.root, 2.12, 1.75, -0.85, 0.85, 1.0, Math.PI / 2);
  windowUnit(k, a.root, -2.12, 1.75, 0.4, 0.85, 1.0, -Math.PI / 2);
  windowUnit(k, a.root, 0.9, 1.75, -1.82, 0.95, 1.0, Math.PI, 0xffffff, 0xffd9a0, true);
  windowUnit(k, a.root, -0.9, 1.75, -1.82, 0.95, 1.0, Math.PI);
  // shutter jendela depan
  for (const sx of [-1, 1]) {
    const sh = k.B(a.root, 0.3, 1.15, 0.05, 0x166534, 0.75 + sx * 0.78, 1.75, 1.83);
    for (let i = 0; i < 4; i++) k.B(a.root, 0.26, 0.04, 0.03, 0x14532d, 0.75 + sx * 0.78, 1.38 + i * 0.26, 1.87);
    void sh;
  }
  // teras kecil: dek, tiang, atap miring, tangga, lampu
  k.B(a.root, 1.7, 0.14, 0.85, WOOD_L, -1.05, 0.36, 2.2);
  for (let i = 0; i < 5; i++) k.B(a.root, 1.66, 0.04, 0.13, WOOD, -1.05, 0.45, 1.88 + i * 0.17);
  for (const sx of [-1, 1]) {
    k.C(a.root, 0.055, 0.065, 1.85, 8, 0xffffff, -1.05 + sx * 0.75, 1.35, 2.52);
    k.B(a.root, 0.16, 0.1, 0.16, 0xffffff, -1.05 + sx * 0.75, 2.32, 2.52);
  }
  k.B(a.root, 1.95, 0.09, 1.05, ROOF, -1.05, 2.48, 2.18, 0.32, 0, 0);
  k.B(a.root, 0.95, 0.13, 0.34, 0xcbd5e1, -1.05, 0.24, 2.78);
  k.B(a.root, 0.95, 0.13, 0.34, 0xb6c2d1, -1.05, 0.08, 3.02);
  const porchLamp = k.sphere(a.root, 0.09, 0xffe9b0, -0.42, 2.18, 1.92,
    { emissive: 0xffc65c, emissiveIntensity: 1.4, transparent: true, opacity: 0.95 });
  k.C(a.root, 0.11, 0.14, 0.08, 8, DARK, -0.42, 2.3, 1.92);
  // cerobong bata di lereng belakang + asap
  const chim = k.group(a.root, 1.35, 0, -0.55);
  k.B(chim, 0.52, 1.7, 0.52, 0xb45309, 0, 3.95, 0);
  for (let i = 0; i < 6; i++) {
    k.B(chim, 0.56, 0.045, 0.56, 0xe7d8c8, 0, 3.3 + i * 0.27, 0);
  }
  k.B(chim, 0.66, 0.12, 0.66, 0x94a3b8, 0, 4.86, 0);
  k.B(chim, 0.34, 0.22, 0.34, 0x9a3412, 0, 5.0, 0);
  k.B(chim, 0.24, 0.05, 0.24, 0x1c1917, 0, 5.12, 0);
  const smoke = smokeSystem(k, a.root, 1.35, 5.18, -0.55, { rise: 1.25, drift: 0.5, r: 0.14 });
  // downspout sudut
  k.C(a.root, 0.045, 0.045, 2.55, 7, 0xcbd5e1, 2.02, 1.5, 1.95);
  k.bar(a.root, [2.02, 0.24, 1.95], [2.02, 0.06, 2.2], 0.08, 0xcbd5e1, true);
  // jalan setapak batu + semak + bunga
  for (let i = 0; i < 3; i++) {
    k.C(a.root, 0.32 - i * 0.02, 0.36 - i * 0.02, 0.07, 8, 0xb6c2d1,
      -1.05 + (i % 2 ? 0.09 : -0.09), 0.035, 3.4 + i * 0.48, 0, k.rng() * 0.6, 0);
  }
  for (const [bx, bz, br] of [[1.75, 2.05, 0.42], [0.15, 2.1, 0.34], [-2.0, 2.0, 0.38], [2.18, -0.2, 0.4], [-2.18, -1.2, 0.38]]) {
    k.rock(a.root, br, LEAF, bx, br * 0.82, bz, { scaleY: 0.72, jitter: br * 0.16 });
    k.rock(a.root, br * 0.62, LEAF_L, bx + br * 0.45, br * 0.95, bz + 0.08, { scaleY: 0.75 });
  }
  flowerPatch(k, a.root, 1.15, 2.25, 0xef4444);
  flowerPatch(k, a.root, -1.95, 2.35, 0xa78bfa);
  grassTuft(k, a.root, 2.3, 1.6, 1.2);
  grassTuft(k, a.root, -2.35, 0.6, 1.1);

  a.seekTo = (t) => {
    smoke.seek(t);
    porchLamp.material.emissiveIntensity = 1.25 + 0.35 * Math.sin(t * 2.2);
    const s = 1 + 0.08 * Math.sin(t * 2.2);
    porchLamp.scale.set(s, s, s);
  };
  a.seekTo(0);
  return a;
}

// =====================================================================
// 2. HOUSE CROSS-SECTION SHELL — potongan rumah 2 lantai: dinding belakang,
//    lantai kayu, tangga, perabot, rafter atap terbuka, kipas langit-langit
//    berputar + lampu gantung. Native ±4.6 x 3.2 x 2.4.
// =====================================================================
function buildHouseCrossSection() {
  const a = wrapper('house_cross_section_shell', 'residential');
  const k = kit(a.id);
  const CUT = 0xf59e0b; // warna tepi potongan
  // dinding belakang berpanel wallpaper + jendela
  k.B(a.root, 4.6, 3.2, 0.18, 0xe2e8f0, 0, 1.6, -1.2, 0, 0, 0, { jitter: 0.006 });
  for (let i = 0; i < 8; i++) {
    k.B(a.root, 0.05, 3.1, 0.04, i % 2 ? 0xd7e3ee : 0xe9eff5, -2.0 + i * 0.57, 1.6, -1.09);
  }
  windowUnit(k, a.root, 1.35, 2.35, -1.08, 0.95, 0.95, 0, 0xffffff, 0xbfe6f5, false);
  windowUnit(k, a.root, -1.5, 0.95, -1.08, 0.8, 0.8, 0, 0xffffff, 0xffd9a0, true);
  // dinding samping + tepi potongan oranye di muka terbuka
  for (const sx of [-1, 1]) {
    k.B(a.root, 0.18, 3.2, 2.4, 0xcbd5e1, sx * 2.21, 1.6, 0, 0, 0, 0, { jitter: 0.006 });
    k.B(a.root, 0.2, 3.2, 0.09, CUT, sx * 2.21, 1.6, 1.22);
    k.B(a.root, 0.2, 0.09, 2.44, CUT, sx * 2.21, 3.22, 0);
    // bata ekspos di sisi luar dinding samping
    for (let r = 0; r < 6; r++) {
      k.B(a.root, 0.04, 0.09, 2.3, 0xb45309, sx * 2.32, 0.35 + r * 0.52, 0, 0, 0, 0, { shadeVariance: 0.08 });
    }
  }
  // lantai dasar + lantai tengah papan kayu + tepi potongan
  k.B(a.root, 4.6, 0.16, 2.4, 0x94a3b8, 0, 0.08, 0);
  for (let i = 0; i < 7; i++) {
    k.B(a.root, 4.42, 0.05, 0.3, i % 2 ? 0xd97706 : 0xc2700a, 0, 0.19, -1.02 + i * 0.34);
  }
  k.B(a.root, 4.6, 0.16, 2.4, 0xd97706, 0, 1.68, 0);
  for (let i = 0; i < 7; i++) {
    k.B(a.root, 4.42, 0.045, 0.3, i % 2 ? 0xe08a1e : 0xd97706, 0, 1.79, -1.02 + i * 0.34);
  }
  k.B(a.root, 4.62, 0.18, 0.09, CUT, 0, 1.68, 1.22);
  k.B(a.root, 4.62, 0.18, 0.09, CUT, 0, 0.08, 1.22);
  // joist bawah lantai tengah terlihat dari ruang bawah
  for (let i = 0; i < 8; i++) k.B(a.root, 0.09, 0.14, 2.3, WOOD, -1.95 + i * 0.56, 1.53, 0);
  // atap terbuka: rafter miring sebagian + genteng separuh belakang
  for (let i = 0; i < 7; i++) {
    const x = -1.95 + i * 0.65;
    k.bar(a.root, [x, 3.18, 1.15], [x, 3.85, -0.15], 0.09, WOOD);
    k.bar(a.root, [x, 3.85, -0.15], [x, 3.18, -1.25], 0.09, WOOD);
  }
  k.B(a.root, 4.7, 0.1, 0.12, WOOD, 0, 3.87, -0.15);
  k.B(a.root, 4.72, 0.08, 1.5, 0x7f1d1d, 0, 3.56, -0.72, -0.47, 0, 0);
  for (let i = 0; i < 4; i++) {
    k.B(a.root, 4.74, 0.04, 0.3, 0x991b1b, 0, 3.78 - i * 0.17, -0.32 - i * 0.3, -0.47, 0, 0,
      { shadeVariance: 0.09 });
  }
  // tangga antar lantai (kiri) + railing
  for (let i = 0; i < 7; i++) {
    k.B(a.root, 0.34, 0.09, 0.85, WOOD_L, -1.85 + i * 0.27, 0.32 + i * 0.21, 0.62);
  }
  k.bar(a.root, [-2.0, 0.95, 1.02], [-0.15, 2.35, 1.02], 0.06, WOOD, true);
  for (let i = 0; i < 5; i++) {
    k.C(a.root, 0.025, 0.025, 0.62, 6, WOOD, -1.85 + i * 0.42, 0.75 + i * 0.3, 1.02);
  }
  // ruang bawah: sofa, meja, karpet, lampu lantai
  k.B(a.root, 1.5, 0.12, 0.95, 0xbe3455, 0.55, 0.24, 0.55);
  const sofa = k.group(a.root, 0.55, 0.21, -0.55);
  k.B(sofa, 1.45, 0.38, 0.62, 0x0d9488, 0, 0.28, 0);
  k.B(sofa, 1.45, 0.55, 0.18, 0x0f766e, 0, 0.62, -0.26);
  for (const sx of [-1, 1]) k.B(sofa, 0.2, 0.42, 0.62, 0x0f766e, sx * 0.66, 0.48, 0);
  k.B(sofa, 0.55, 0.14, 0.45, 0x14b8a6, -0.32, 0.52, 0.04);
  k.B(sofa, 0.55, 0.14, 0.45, 0x14b8a6, 0.32, 0.52, 0.04);
  k.B(sofa, 0.34, 0.34, 0.12, 0xfacc15, -0.45, 0.68, -0.14, -0.25, 0, 0.15);
  k.B(a.root, 0.85, 0.07, 0.45, WOOD, 0.55, 0.5, 0.45);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    k.C(a.root, 0.03, 0.03, 0.3, 6, WOOD, 0.55 + sx * 0.36, 0.34, 0.45 + sz * 0.16);
  }
  k.B(a.root, 0.3, 0.05, 0.22, 0x2563eb, 0.4, 0.56, 0.45, 0, 0.3, 0);
  k.C(a.root, 0.16, 0.2, 0.06, 10, DARK, 1.65, 0.24, -0.6);
  k.C(a.root, 0.025, 0.025, 1.05, 6, DARK, 1.65, 0.78, -0.6);
  const shade = k.cone(a.root, 0.24, 0.3, 9, 0xfde68a, 1.65, 1.42, -0.6, Math.PI, 0, 0,
    { emissive: 0xffc65c, emissiveIntensity: 0.8 });
  // dapur mini kanan bawah
  k.B(a.root, 0.95, 0.72, 0.55, 0xf8fafc, 1.72, 0.57, 0.72);
  k.B(a.root, 1.02, 0.07, 0.62, 0x475569, 1.72, 0.97, 0.72);
  k.B(a.root, 0.4, 0.5, 0.04, 0xe2e8f0, 1.5, 0.55, 1.01);
  k.B(a.root, 0.4, 0.5, 0.04, 0xe2e8f0, 1.95, 0.55, 1.01);
  // ruang atas: ranjang, lemari, meja belajar, lukisan
  const bed = k.group(a.root, 1.25, 1.81, -0.45);
  k.B(bed, 1.5, 0.22, 0.95, WOOD, 0, 0.16, 0);
  k.B(bed, 1.44, 0.18, 0.9, 0xf8fafc, 0, 0.36, 0);
  k.B(bed, 0.95, 0.1, 0.92, 0x38bdf8, 0.22, 0.47, 0);
  k.B(bed, 0.42, 0.13, 0.6, 0xffffff, -0.48, 0.5, 0);
  k.B(bed, 0.1, 0.75, 0.95, WOOD, -0.78, 0.42, 0);
  k.B(a.root, 0.75, 1.15, 0.45, WOOD_L, -1.7, 2.39, -0.85);
  k.B(a.root, 0.33, 1.0, 0.04, WOOD, -1.88, 2.39, -0.61);
  k.B(a.root, 0.33, 1.0, 0.04, WOOD, -1.52, 2.39, -0.61);
  k.B(a.root, 0.95, 0.07, 0.5, WOOD, -0.35, 2.28, -0.8);
  for (const sx of [-1, 1]) k.B(a.root, 0.07, 0.48, 0.45, WOOD, -0.35 + sx * 0.4, 2.03, -0.8);
  k.B(a.root, 0.42, 0.3, 0.04, 0x1e293b, -0.35, 2.52, -0.92, -0.12, 0, 0);
  k.B(a.root, 0.38, 0.26, 0.02, 0x7dd3fc, -0.35, 2.52, -0.89, -0.12, 0, 0,
    { emissive: 0x38bdf8, emissiveIntensity: 0.5 });
  k.B(a.root, 0.62, 0.48, 0.05, WOOD, 0.35, 2.62, -1.06);
  k.B(a.root, 0.52, 0.38, 0.03, 0xa7c957, 0.35, 2.62, -1.03);
  k.cone(a.root, 0.13, 0.24, 6, 0x386641, 0.22, 2.56, -1.0);
  k.sphere(a.root, 0.07, 0xfacc15, 0.5, 2.74, -1.0, { emissive: 0xfacc15, emissiveIntensity: 0.4 });
  // kipas langit-langit ruang atas (berputar) + lampu gantung bawah
  k.C(a.root, 0.03, 0.03, 0.34, 6, DARK, 0.55, 3.02, 0.25);
  const fan = k.group(a.root, 0.55, 2.86, 0.25);
  k.sphere(fan, 0.11, 0x475569, 0, 0, 0, { sy: 0.7 });
  for (let i = 0; i < 3; i++) {
    const bg = k.group(fan, 0, 0, 0, 0, (i / 3) * TAU, 0);
    k.B(bg, 0.62, 0.03, 0.17, WOOD_L, 0.42, 0, 0, 0, 0, 0.1);
  }
  const fanLight = k.sphere(fan, 0.09, 0xffe9b0, 0, -0.1, 0,
    { emissive: 0xffc65c, emissiveIntensity: 1.1 });
  k.C(a.root, 0.02, 0.02, 0.3, 5, DARK, 0.55, 1.45, 0.45);
  const pendant = k.cone(a.root, 0.2, 0.24, 9, 0x334155, 0.55, 1.24, 0.45, Math.PI, 0, 0);
  const pendantBulb = k.sphere(a.root, 0.07, 0xffe9b0, 0.55, 1.16, 0.45,
    { emissive: 0xffc65c, emissiveIntensity: 1.3 });
  void pendant;

  a.seekTo = (t) => {
    fan.rotation.y = (t * 2.6) % TAU;
    const glow = 1.05 + 0.3 * Math.sin(t * 1.7);
    fanLight.material.emissiveIntensity = glow;
    pendantBulb.material.emissiveIntensity = 1.2 + 0.3 * Math.sin(t * 1.7 + 1.2);
    shade.material.emissiveIntensity = 0.75 + 0.2 * Math.sin(t * 1.7 + 2.4);
  };
  a.seekTo(0);
  return a;
}

// =====================================================================
// 3. PITCHED ROOF ASSEMBLY — rakitan atap: rafter, ridge, purlin, reng,
//    genteng separuh terpasang, fascia, talang. Native 3.4x1.25x2.6, 0x7f1d1d.
//    Statis jujur.
// =====================================================================
function buildPitchedRoof() {
  const a = wrapper('pitched_roof_assembly', 'residential');
  const k = kit(a.id);
  const ROOF = 0x7f1d1d;
  // balok tumpuan (wall plate) dua sisi
  for (const sz of [-1, 1]) {
    k.B(a.root, 3.4, 0.16, 0.2, WOOD, 0, 0.08, sz * 1.18);
    k.B(a.root, 3.4, 0.07, 0.3, 0xcbd5e1, 0, 0.035, sz * 1.18);
  }
  // rafter berpasangan + collar tie
  for (let i = 0; i < 7; i++) {
    const x = -1.5 + i * 0.5;
    k.bar(a.root, [x, 0.16, 1.28], [x, 1.22, 0.02], 0.1, WOOD);
    k.bar(a.root, [x, 0.16, -1.28], [x, 1.22, -0.02], 0.1, WOOD);
    k.B(a.root, 0.08, 0.08, 1.5, WOOD_L, x, 0.82, 0);
  }
  k.B(a.root, 3.5, 0.14, 0.12, WOOD, 0, 1.24, 0); // ridge beam
  // purlin memanjang di bawah rafter
  for (const sz of [-1, 1]) for (const u of [0.38, 0.72]) {
    k.B(a.root, 3.4, 0.08, 0.08, WOOD_L, 0, 1.22 - 1.06 * u - 0.09, sz * 1.28 * u);
  }
  // lereng depan (+z): genteng penuh beruas
  const ang = Math.atan2(1.06, 1.28);
  k.B(a.root, 3.55, 0.07, 1.78, 0x5b21b6, 0, 0.72, 0.63, ang, 0, 0, { shadeVariance: 0.03 }); // underlayment tipis gelap
  for (let i = 0; i < 6; i++) {
    const u = (i + 0.5) / 6;
    k.B(a.root, 3.58, 0.05, 0.3, i % 2 ? ROOF : 0x991b1b, 0, 1.28 - 1.06 * u, 1.3 * u, ang, 0, 0,
      { shadeVariance: 0.09 });
  }
  // lereng belakang: reng (battens) terbuka, genteng baru separuh atas
  for (let i = 0; i < 7; i++) {
    const u = i / 6;
    k.B(a.root, 3.45, 0.045, 0.07, WOOD_L, 0, 1.26 - 1.06 * u, -1.3 * u, -ang, 0, 0);
  }
  for (let i = 0; i < 3; i++) {
    const u = (i + 0.5) / 6;
    k.B(a.root, 3.58, 0.05, 0.3, ROOF, 0, 1.3 - 1.06 * u, -1.3 * u, -ang, 0, 0, { shadeVariance: 0.09 });
  }
  // tumpukan genteng cadangan di lereng belakang bawah
  for (let i = 0; i < 4; i++) {
    k.B(a.root, 0.62, 0.045, 0.42, i % 2 ? ROOF : 0x991b1b, 1.05, 0.34 + i * 0.055, -1.02, -ang, 0.06 * (i % 2 ? 1 : -1), 0);
  }
  // genteng bubungan + flashing
  k.C(a.root, 0.1, 0.1, 3.6, 7, ROOF, 0, 1.34, 0, 0, 0, Math.PI / 2, { shadeVariance: 0.08 });
  for (let i = 0; i < 8; i++) {
    k.C(a.root, 0.115, 0.115, 0.06, 7, 0x991b1b, -1.55 + i * 0.44, 1.34, 0, 0, 0, Math.PI / 2);
  }
  // fascia, talang, downspout stub
  for (const sz of [-1, 1]) {
    k.B(a.root, 3.55, 0.16, 0.06, 0xf1f5f9, 0, 0.14, sz * 1.36);
    k.C(a.root, 0.06, 0.06, 3.55, 7, 0xcbd5e1, 0, 0.05, sz * 1.4, 0, 0, Math.PI / 2);
  }
  k.C(a.root, 0.045, 0.045, 0.5, 7, 0xcbd5e1, 1.68, 0.28, 1.4);
  // bargeboard gable ujung
  for (const sx of [-1, 1]) {
    k.bar(a.root, [sx * 1.76, 0.18, 1.34], [sx * 1.76, 1.3, 0], 0.09, 0xf1f5f9);
    k.bar(a.root, [sx * 1.76, 0.18, -1.34], [sx * 1.76, 1.3, 0], 0.09, 0xf1f5f9);
  }
  return a;
}

// =====================================================================
// 4. FOUNDATION BASEMENT CUTAWAY — lapisan tanah, dinding pondasi, footing,
//    joist, pipa, sump pit + pompa, air tanah bergerak. Native 3.6x1.35x2.4.
// =====================================================================
function buildFoundationBasement() {
  const a = wrapper('foundation_basement_cutaway', 'residential');
  const k = kit(a.id);
  const CONC = 0x94a3b8;
  // blok tanah belakang + samping berlapis strata
  const strata = [[0x6b4f2a, 0.34], [0x8a6a3b, 0.3], [0xa98a5b, 0.28], [0x5d8a3c, 0.14]];
  let sy = 0;
  for (const [c, h] of strata) {
    k.B(a.root, 3.6, h, 0.55, c, 0, sy + h / 2, -0.95, 0, 0, 0, { jitter: 0.015 });
    k.B(a.root, 0.5, h, 1.9, c, -1.56, sy + h / 2, 0.1, 0, 0, 0, { jitter: 0.015 });
    k.B(a.root, 0.5, h, 1.9, c, 1.56, sy + h / 2, 0.1, 0, 0, 0, { jitter: 0.015 });
    sy += h;
  }
  // kerikil di tanah
  for (let i = 0; i < 14; i++) {
    const gx = -1.7 + k.rng() * 3.4;
    k.rock(a.root, 0.05 + k.rng() * 0.05, 0x9a8f7d, gx, 1.08 + k.rng() * 0.12, -0.95 + (k.rng() - 0.5) * 0.4,
      { scaleY: 0.7 });
  }
  grassTuft(k, a.root, -1.45, -0.95, 1.1, 1.06);
  grassTuft(k, a.root, 1.3, -0.9, 1.0, 1.06);
  flowerPatch(k, a.root, 0.6, -0.98, 0xfacc15, 1.06);
  // dinding pondasi beton (belakang + samping dalam) berpanel formwork
  k.B(a.root, 2.7, 1.06, 0.18, CONC, 0, 0.62, -0.62, 0, 0, 0, { jitter: 0.008 });
  for (const sx of [-1, 1]) k.B(a.root, 0.18, 1.06, 1.75, CONC, sx * 1.27, 0.62, 0.18, 0, 0, 0, { jitter: 0.008 });
  for (let i = 0; i < 5; i++) {
    k.B(a.root, 0.04, 1.0, 0.04, 0x7d8ea3, -1.05 + i * 0.52, 0.62, -0.51);
    k.C(a.root, 0.035, 0.035, 0.05, 6, 0x64748b, -1.05 + i * 0.52, 0.95, -0.51, Math.PI / 2, 0, 0);
  }
  k.B(a.root, 2.7, 0.05, 0.04, 0x7d8ea3, 0, 0.62, -0.51);
  // footing lebar + lapisan kerikil drainase + pipa drain tile
  k.B(a.root, 3.0, 0.18, 0.42, 0x7d8ea3, 0, 0.09, -0.62);
  for (const sx of [-1, 1]) k.B(a.root, 0.42, 0.18, 2.0, 0x7d8ea3, sx * 1.27, 0.09, 0.18);
  for (let i = 0; i < 16; i++) {
    k.rock(a.root, 0.055, 0xb8b0a0, -1.35 + i * 0.18, 0.24, -0.38, { scaleY: 0.65 });
  }
  k.C(a.root, 0.07, 0.07, 2.7, 8, 0x334155, 0, 0.3, -0.36, 0, 0, Math.PI / 2);
  for (let i = 0; i < 9; i++) {
    k.torus(a.root, 0.072, 0.014, 0x1e293b, -1.2 + i * 0.3, 0.3, -0.36, 0, Math.PI / 2, 0);
  }
  // lantai basement + retak
  k.B(a.root, 2.55, 0.1, 1.85, 0xb6c2d1, 0, 0.2, 0.22);
  k.polyline(a.root, [[-0.9, 0.26, 0.9], [-0.55, 0.26, 0.62], [-0.2, 0.26, 0.78], [0.15, 0.26, 0.5]],
    0.025, 0x64748b, false);
  // joist lantai atas + subfloor separuh + insulasi pink
  for (let i = 0; i < 7; i++) k.B(a.root, 0.1, 0.16, 1.95, WOOD, -1.2 + i * 0.4, 1.24, 0.15);
  k.B(a.root, 2.75, 0.07, 1.1, WOOD_L, 0, 1.36, -0.35);
  for (let i = 0; i < 6; i++) {
    k.B(a.root, 0.3, 0.12, 0.85, 0xf472b6, -1.0 + i * 0.4, 1.24, 0.62, 0, 0, 0, { jitter: 0.02 });
  }
  // jendela basement + window well
  windowUnit(k, a.root, -0.75, 0.92, -0.5, 0.62, 0.42, 0, 0xf1f5f9, 0xbfe6f5, false);
  k.B(a.root, 0.8, 0.3, 0.3, 0x7d8ea3, -0.75, 1.18, -0.78);
  // pipa air + saluran pembuangan di langit-langit basement
  k.C(a.root, 0.04, 0.04, 2.4, 7, 0xb45309, 0, 1.08, -0.42, 0, 0, Math.PI / 2, { metalness: 0.4, roughness: 0.4 });
  k.C(a.root, 0.035, 0.035, 2.4, 7, 0x2563eb, 0, 1.0, -0.42, 0, 0, Math.PI / 2);
  k.C(a.root, 0.075, 0.075, 2.2, 8, 0xf1f5f9, 0.1, 0.9, -0.42, 0, 0, Math.PI / 2);
  k.bar(a.root, [1.05, 0.9, -0.42], [1.05, 0.35, -0.42], 0.14, 0xf1f5f9, true);
  k.torus(a.root, 0.09, 0.045, 0xe2e8f0, 1.05, 0.32, -0.42, 0, Math.PI / 2, 0);
  // furnace kecil + duct
  k.B(a.root, 0.55, 0.72, 0.5, 0x64748b, -0.85, 0.61, 0.35);
  k.B(a.root, 0.45, 0.5, 0.04, 0x475569, -0.85, 0.62, 0.62);
  const pilot = k.sphere(a.root, 0.035, 0xffb84d, -0.85, 0.45, 0.66,
    { emissive: 0xff8c1a, emissiveIntensity: 1.6 });
  k.B(a.root, 0.4, 0.42, 0.4, 0x94a3b8, -0.85, 1.18, 0.35);
  // sump pit + pompa + pipa buang
  k.C(a.root, 0.3, 0.34, 0.1, 12, 0x334155, 0.85, 0.27, 0.55);
  k.C(a.root, 0.24, 0.24, 0.06, 12, 0x0ea5e9, 0.85, 0.3, 0.55, 0, 0, 0,
    { transparent: true, opacity: 0.75, emissive: 0x0284c7, emissiveIntensity: 0.25 });
  k.C(a.root, 0.11, 0.13, 0.26, 9, 0x1e293b, 0.85, 0.42, 0.55);
  k.C(a.root, 0.05, 0.05, 0.12, 7, 0xdc2626, 0.85, 0.6, 0.55);
  k.bar(a.root, [0.85, 0.62, 0.55], [0.85, 1.05, 0.1], 0.07, 0xf1f5f9, true);
  const pumpLight = k.sphere(a.root, 0.032, 0x4ade80, 0.97, 0.52, 0.62,
    { emissive: 0x22c55e, emissiveIntensity: 1.2 });
  // air tanah di muka potongan (bergerak naik-turun halus)
  const groundwater = k.B(a.root, 2.5, 0.16, 0.06, 0x38bdf8, 0, 0.34, 1.12, 0, 0, 0,
    { transparent: true, opacity: 0.55, emissive: 0x0284c7, emissiveIntensity: 0.3, castShadow: false });
  k.B(a.root, 2.62, 0.07, 0.14, 0xf59e0b, 0, 0.1, 1.14); // tepi potongan lantai
  // tetesan dari pipa ke sump
  const droplet = k.sphere(a.root, 0.035, 0x7dd3fc, 0.85, 0.85, 0.3,
    { transparent: true, opacity: 0.9, sy: 1.5, castShadow: false });

  a.seekTo = (t) => {
    groundwater.position.y = 0.34 + 0.045 * Math.sin(t * 0.9);
    groundwater.material.opacity = 0.48 + 0.12 * Math.sin(t * 0.9 + 0.8);
    const u = fracOf(t, 2.6);
    droplet.position.set(0.85, 0.88 - 0.5 * u * u, 0.42);
    const ds = u > 0.92 ? 0.01 : 1;
    droplet.scale.set(ds, ds * 1.5, ds);
    pumpLight.material.emissiveIntensity = (Math.sin(t * 2.4) > 0.55) ? 2.0 : 0.5;
    pilot.material.emissiveIntensity = 1.4 + 0.5 * Math.sin(t * 7.3);
  };
  a.seekTo(0);
  return a;
}

// =====================================================================
// 5. CHIMNEY FLUE STACK — bata per kursus, crown, flue tile, cleanout,
//    flashing, asap naik. Native 0.65x3.4x0.65, 0xb45309.
// =====================================================================
function buildChimneyFlue() {
  const a = wrapper('chimney_flue_stack', 'residential');
  const k = kit(a.id);
  const BRICK = 0xb45309, BRICK_D = 0x9a3412, MORTAR = 0xe7d8c8;
  // alas flashing + inti mortar
  k.B(a.root, 0.92, 0.1, 0.92, 0x64748b, 0, 0.05, 0);
  k.cone(a.root, 0.52, 0.22, 4, 0x94a3b8, 0, 0.2, 0, 0, Math.PI / 4, 0);
  k.B(a.root, 0.58, 3.05, 0.58, MORTAR, 0, 0.28 + 1.525, 0);
  // bata per kursus di 4 muka, selang-seling offset
  const rows = 14;
  for (let r = 0; r < rows; r++) {
    const y = 0.42 + r * 0.205;
    const off = (r % 2) * 0.14;
    for (const sz of [-1, 1]) {
      for (let i = 0; i < 2; i++) {
        k.B(a.root, 0.26, 0.17, 0.07, (r + i) % 3 ? BRICK : BRICK_D,
          -0.145 + i * 0.29 + (i === 0 ? off * 0.4 : -off * 0.4), y, sz * 0.3, 0, 0, 0,
          { jitter: 0.006, shadeVariance: 0.09 });
      }
    }
    for (const sx of [-1, 1]) {
      for (let i = 0; i < 2; i++) {
        k.B(a.root, 0.07, 0.17, 0.26, (r + i + 1) % 3 ? BRICK : BRICK_D,
          sx * 0.3, y, -0.145 + i * 0.29 + (i === 0 ? -off * 0.4 : off * 0.4), 0, 0, 0,
          { jitter: 0.006, shadeVariance: 0.09 });
      }
    }
  }
  // cleanout door besi di bawah + engsel + gagang
  k.B(a.root, 0.34, 0.44, 0.06, 0x334155, 0, 0.55, 0.35);
  k.B(a.root, 0.27, 0.36, 0.04, 0x475569, 0, 0.55, 0.38);
  for (const hy of [0.42, 0.68]) k.C(a.root, 0.028, 0.028, 0.1, 6, DARK, -0.19, hy, 0.37);
  k.torus(a.root, 0.055, 0.014, 0xd9a441, 0.11, 0.55, 0.42, 0, 0, 0, { metalness: 0.5, roughness: 0.4 });
  // crown beton miring + flue tile + lubang gelap
  k.B(a.root, 0.78, 0.1, 0.78, 0x94a3b8, 0, 3.34, 0);
  k.cone(a.root, 0.46, 0.18, 4, 0xb6c2d1, 0, 3.47, 0, 0, Math.PI / 4, 0);
  k.B(a.root, 0.4, 0.3, 0.4, 0xc2613a, 0, 3.62, 0);
  k.B(a.root, 0.44, 0.07, 0.44, 0xa34d2c, 0, 3.79, 0);
  k.B(a.root, 0.28, 0.06, 0.28, 0x1c1917, 0, 3.82, 0);
  // jelaga di mulut flue
  k.B(a.root, 0.42, 0.1, 0.42, 0x292524, 0, 3.72, 0, 0, 0, 0, { shadeVariance: 0.05 });
  const smoke = smokeSystem(k, a.root, 0, 3.92, 0, { rise: 1.35, drift: 0.55, r: 0.15, period: 6 });
  a.seekTo = (t) => { smoke.seek(t); };
  a.seekTo(0);
  return a;
}

// =====================================================================
// 6. SOLAR ROOF ARRAY — 2 panel sel surya bergrid di rangka miring yang
//    mengikuti matahari pelan, inverter + kabel. Native 2.2x1.3, 0x1e3a8a.
// =====================================================================
function buildSolarArray() {
  const a = wrapper('solar_roof_array', 'residential');
  const k = kit(a.id);
  const CELL = 0x1e3a8a, CELL_L = 0x2563eb, FRAME = 0xcbd5e1;
  // kaki rangka tanah
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    k.C(a.root, 0.045, 0.055, 0.62, 7, STEEL, sx * 0.92, 0.31, sz * 0.42);
    k.B(a.root, 0.2, 0.07, 0.2, 0x94a3b8, sx * 0.92, 0.035, sz * 0.42);
  }
  k.bar(a.root, [-0.92, 0.14, -0.42], [0.92, 0.14, 0.42], 0.05, STEEL, true);
  k.bar(a.root, [-0.92, 0.14, 0.42], [0.92, 0.14, -0.42], 0.05, STEEL, true);
  k.C(a.root, 0.05, 0.05, 2.0, 8, STEEL, 0, 0.64, 0, 0, 0, Math.PI / 2); // poros tilt
  for (const sx of [-1, 1]) k.C(a.root, 0.09, 0.09, 0.1, 9, DARK, sx * 0.92, 0.64, 0, 0, 0, Math.PI / 2);
  // grup panel miring (pivot di poros)
  const tilt = k.group(a.root, 0, 0.64, 0);
  k.B(tilt, 2.24, 0.06, 0.09, FRAME, 0, -0.05, 0.6);
  k.B(tilt, 2.24, 0.06, 0.09, FRAME, 0, -0.05, -0.6);
  k.B(tilt, 2.24, 0.05, 0.07, FRAME, 0, -0.05, 0);
  for (const px of [-0.56, 0.56]) {
    const panel = k.group(tilt, px, 0, 0);
    k.B(panel, 1.06, 0.055, 1.28, FRAME, 0, 0, 0);
    k.B(panel, 0.98, 0.04, 1.2, 0x172554, 0, 0.035, 0);
    // sel grid 3x5 dengan busbar
    for (let cx = 0; cx < 3; cx++) for (let cz = 0; cz < 5; cz++) {
      k.B(panel, 0.29, 0.025, 0.21, (cx + cz) % 3 ? CELL : CELL_L,
        -0.325 + cx * 0.325, 0.062, -0.47 + cz * 0.235, 0, 0, 0,
        { roughness: 0.3, metalness: 0.25, shadeVariance: 0.05 });
    }
    for (let cx = 0; cx < 3; cx++) {
      k.B(panel, 0.018, 0.012, 1.16, 0xe8eef4, -0.325 + cx * 0.325, 0.078, 0,
        0, 0, 0, { metalness: 0.6, roughness: 0.3 });
    }
    // junction box + kabel belakang
    k.B(panel, 0.2, 0.07, 0.16, DARK, 0, -0.07, 0.25);
  }
  // kabel melengkung ke inverter di kaki
  k.sagWire(a.root, [0.56, 0.55, 0.3], [1.08, 0.42, 0.55], 0.12, 0.035, DARK, 8);
  k.sagWire(a.root, [-0.56, 0.55, 0.3], [1.02, 0.36, 0.5], 0.16, 0.03, 0x334155, 8);
  // inverter box + lampu status + conduit ke tanah
  k.B(a.root, 0.34, 0.46, 0.14, 0xe2e8f0, 1.12, 0.42, 0.58, 0, -0.5, 0);
  k.B(a.root, 0.26, 0.16, 0.03, 0x0f172a, 1.06, 0.52, 0.66, 0, -0.5, 0,
    { emissive: 0x22c55e, emissiveIntensity: 0.35 });
  const status = k.sphere(a.root, 0.028, 0x4ade80, 1.17, 0.34, 0.67,
    { emissive: 0x22c55e, emissiveIntensity: 1.4 });
  for (let i = 0; i < 4; i++) k.B(a.root, 0.26, 0.03, 0.03, 0xcbd5e1, 1.09, 0.24 + i * 0.05, 0.65, 0, -0.5, 0);
  k.C(a.root, 0.035, 0.035, 0.34, 6, STEEL, 1.18, 0.17, 0.52);
  grassTuft(k, a.root, -1.15, 0.55, 1.0);
  grassTuft(k, a.root, 0.3, 0.75, 0.9);
  flowerPatch(k, a.root, -0.85, -0.7, 0xfacc15);

  a.seekTo = (t) => {
    // mengikuti matahari: tilt berayun pelan periode 24 dtk, loop mulus
    tilt.rotation.x = -0.46 + 0.3 * Math.sin((t / 24) * TAU);
    status.material.emissiveIntensity = 1.1 + 0.7 * Math.sin(t * 3.1);
  };
  a.seekTo(0);
  return a;
}

// =====================================================================
// 7. GARAGE DOOR UNIT — pintu sectional 4 panel membuka-menutup mengikuti
//    rel L, rangka bata, opener. Native 2.4x2.05, 0xe2e8f0.
// =====================================================================
function buildGarageDoor() {
  const a = wrapper('garage_door_unit', 'residential');
  const k = kit(a.id);
  const DOOR = 0xe2e8f0;
  // lantai garasi + dinding belakang/samping gelap (interior terlihat saat buka)
  k.B(a.root, 2.9, 0.09, 2.1, 0x9aa7b8, 0, 0.045, -0.75);
  k.B(a.root, 2.9, 2.3, 0.14, 0x5b6b7f, 0, 1.15, -1.78);
  for (const sx of [-1, 1]) k.B(a.root, 0.14, 2.3, 1.95, 0x6d7f95, sx * 1.42, 1.15, -0.82);
  k.B(a.root, 2.9, 0.12, 2.0, 0x475569, 0, 2.32, -0.8);
  // isi garasi samar: kotak + ban cadangan + rak
  k.B(a.root, 0.55, 0.45, 0.45, 0xb45309, -0.95, 0.32, -1.45);
  k.B(a.root, 0.45, 0.38, 0.4, 0xd97706, -0.92, 0.74, -1.45, 0, 0.2, 0);
  k.torus(a.root, 0.3, 0.11, 0x1e242c, 0.95, 0.42, -1.5, 0, 0.25, 0);
  k.C(a.root, 0.16, 0.16, 0.12, 10, 0xd8dee6, 0.95, 0.42, -1.48, Math.PI / 2 - 0.25, 0, 0);
  for (let i = 0; i < 3; i++) k.B(a.root, 0.8, 0.05, 0.32, WOOD, 0.85, 0.75 + i * 0.45, -1.62);
  k.B(a.root, 0.22, 0.3, 0.22, 0x2563eb, 0.68, 0.95, -1.62);
  k.B(a.root, 0.18, 0.24, 0.18, 0xdc2626, 1.02, 1.4, -1.62);
  // pilar bata muka + header
  for (const sx of [-1, 1]) {
    k.B(a.root, 0.42, 2.32, 0.34, 0xb45309, sx * 1.36, 1.16, 0.08, 0, 0, 0, { jitter: 0.01 });
    for (let r = 0; r < 8; r++) {
      k.B(a.root, 0.45, 0.04, 0.37, 0xe7d8c8, sx * 1.36, 0.22 + r * 0.28, 0.08);
    }
    k.B(a.root, 0.52, 0.12, 0.44, 0x94a3b8, sx * 1.36, 2.38, 0.08);
  }
  k.B(a.root, 3.15, 0.34, 0.34, 0xb45309, 0, 2.2, 0.08, 0, 0, 0, { jitter: 0.01 });
  k.B(a.root, 3.25, 0.1, 0.42, 0x94a3b8, 0, 2.42, 0.08);
  k.B(a.root, 2.5, 0.1, 0.1, 0xf1f5f9, 0, 2.02, 0.14);
  // rel vertikal + horizontal + lengkung sudut
  for (const sx of [-1, 1]) {
    k.B(a.root, 0.07, 2.0, 0.09, STEEL, sx * 1.18, 1.0, -0.06);
    k.B(a.root, 0.07, 0.09, 1.75, STEEL, sx * 1.18, 2.06, -0.92);
    k.bar(a.root, [sx * 1.18, 1.95, -0.06], [sx * 1.18, 2.06, -0.2], 0.07, STEEL);
    // pegas torsi di atas pintu
    k.C(a.root, 0.075, 0.075, 0.55, 9, 0x334155, sx * 0.62, 2.14, -0.12, 0, 0, Math.PI / 2);
  }
  k.C(a.root, 0.035, 0.035, 2.3, 7, STEEL, 0, 2.14, -0.12, 0, 0, Math.PI / 2);
  // opener rel tengah + motor + lampu
  k.B(a.root, 0.09, 0.07, 1.8, 0x475569, 0, 2.24, -0.85);
  k.B(a.root, 0.34, 0.26, 0.45, 0xe2e8f0, 0, 2.12, -1.55);
  const openerLight = k.B(a.root, 0.2, 0.06, 0.24, 0xffe9b0, 0, 1.97, -1.55, 0, 0, 0,
    { emissive: 0xffc65c, emissiveIntensity: 0.4 });
  // panel sectional (4) — posisi mengikuti jalur rel dalam seekTo
  const panelH = 0.48;
  const panels = [];
  for (let i = 0; i < 4; i++) {
    const g = k.group(a.root, 0, 0, 0);
    k.B(g, 2.28, panelH - 0.035, 0.075, DOOR, 0, 0, 0, 0, 0, 0, { shadeVariance: 0.04 });
    // panel timbul (raised panel) 4 kotak
    for (let px = 0; px < 4; px++) {
      k.B(g, 0.44, panelH * 0.62, 0.035, 0xd3dde8, -0.84 + px * 0.56, 0, 0.045, 0, 0, 0,
        { shadeVariance: 0.05 });
    }
    k.B(g, 2.28, 0.045, 0.09, 0xb6c2d1, 0, panelH / 2 - 0.02, 0);
    // roller samping
    for (const sx of [-1, 1]) {
      k.C(g, 0.05, 0.05, 0.05, 8, DARK, sx * 1.18, panelH * 0.32, -0.06, 0, 0, Math.PI / 2);
      k.B(g, 0.1, 0.05, 0.04, STEEL, sx * 1.12, panelH * 0.32, -0.02);
    }
    if (i === 3) { // panel atas berjendela
      for (let px = 0; px < 4; px++) {
        k.B(g, 0.4, 0.26, 0.04, 0x9fd4e8, -0.84 + px * 0.56, 0.02, 0.055, 0, 0, 0, GLASS);
        k.B(g, 0.44, 0.04, 0.05, 0xf8fafc, -0.84 + px * 0.56, 0.17, 0.055);
        k.B(g, 0.44, 0.04, 0.05, 0xf8fafc, -0.84 + px * 0.56, -0.13, 0.055);
      }
    }
    if (i === 1) { // gagang + kunci panel kedua
      k.B(g, 0.3, 0.05, 0.05, 0x334155, 0, -0.05, 0.08);
      k.C(g, 0.035, 0.035, 0.05, 8, 0xd9a441, 0, 0.08, 0.07, Math.PI / 2, 0, 0, { metalness: 0.5, roughness: 0.35 });
    }
    if (i === 0) k.B(g, 2.28, 0.07, 0.09, 0x334155, 0, -panelH / 2 + 0.035, 0); // weather seal
    panels.push(g);
  }
  // jalur rel: vertikal s<1.86, lengkung r=0.2, lalu horizontal ke belakang
  function trackPose(s) {
    const cornerY = 1.86, r = 0.2;
    if (s <= cornerY) return { y: s, z: 0, rx: 0 };
    const arc = (Math.PI / 2) * r;
    if (s <= cornerY + arc) {
      const th = (s - cornerY) / r; // 0..PI/2
      return {
        y: cornerY + r * Math.sin(th),
        z: -r * (1 - Math.cos(th)),
        rx: -th,
      };
    }
    return { y: cornerY + r, z: -r - (s - cornerY - arc), rx: -Math.PI / 2 };
  }
  const keys = [[0, [0]], [0.16, [0]], [0.42, [1]], [0.66, [1]], [0.9, [0]], [1, [0]]];
  a.seekTo = (t) => {
    const [u] = keyLerp(keys, fracOf(t, 11));
    const travel = u * 1.82;
    for (let i = 0; i < 4; i++) {
      const s = (i + 0.5) * panelH + 0.06 + travel;
      const pose = trackPose(s);
      panels[i].position.set(0, pose.y, pose.z);
      panels[i].rotation.x = pose.rx;
    }
    const moving = (u > 0.02 && u < 0.98) ? 1 : 0;
    openerLight.material.emissiveIntensity = 0.4 + moving * (1.1 + 0.5 * Math.sin(t * 9));
  };
  a.seekTo(0);
  return a;
}

// =====================================================================
// 8. PORCH STEPS RAILING — tangga teras 3 anak, dek papan, railing
//    baluster dua sisi. Native 1.4x0.75x1.1, 0xd97706. Statis jujur.
// =====================================================================
function buildPorchSteps() {
  const a = wrapper('porch_steps_railing', 'residential');
  const k = kit(a.id);
  const DECK = 0xd97706;
  // dek landing papan + rangka
  for (let i = 0; i < 6; i++) {
    k.B(a.root, 1.4, 0.06, 0.16, i % 2 ? DECK : 0xc2700a, 0, 0.72, -0.45 + i * 0.18);
  }
  k.B(a.root, 1.44, 0.12, 0.08, WOOD, 0, 0.63, 0.52);
  for (const sx of [-1, 1]) {
    k.B(a.root, 0.12, 0.66, 0.12, WOOD, sx * 0.6, 0.33, -0.42);
    k.B(a.root, 0.12, 0.66, 0.12, WOOD, sx * 0.6, 0.33, 0.42);
    k.B(a.root, 0.22, 0.08, 0.22, 0x94a3b8, sx * 0.6, 0.04, -0.42);
    k.B(a.root, 0.22, 0.08, 0.22, 0x94a3b8, sx * 0.6, 0.04, 0.42);
  }
  // keset + pot tanaman di dek
  k.B(a.root, 0.72, 0.03, 0.42, 0x7c2d12, 0, 0.77, -0.12);
  k.B(a.root, 0.62, 0.035, 0.32, 0x9a3412, 0, 0.775, -0.12);
  k.C(a.root, 0.13, 0.1, 0.2, 9, 0xc2613a, -0.52, 0.85, 0.32);
  k.rock(a.root, 0.17, LEAF, -0.52, 1.06, 0.32, { scaleY: 0.8 });
  k.sphere(a.root, 0.045, 0xef4444, -0.44, 1.14, 0.4);
  k.sphere(a.root, 0.04, 0xfacc15, -0.6, 1.16, 0.26);
  // 3 anak tangga + nosing + stringer
  const steps = [[0.54, 0.72], [0.36, 1.0], [0.18, 1.28]];
  for (const [y, z] of steps) {
    k.B(a.root, 1.05, 0.07, 0.32, DECK, 0, y, z);
    k.B(a.root, 1.05, 0.05, 0.06, WOOD, 0, y - 0.02, z + 0.16);
    k.B(a.root, 1.0, y - 0.04, 0.05, 0xb45309, 0, (y - 0.04) / 2 + 0.02, z + 0.1);
  }
  for (const sx of [-1, 1]) {
    k.bar(a.root, [sx * 0.55, 0.66, 0.55], [sx * 0.55, 0.1, 1.45], 0.09, WOOD);
  }
  // railing: newel + handrail miring + baluster + rail dek belakang samping
  for (const sx of [-1, 1]) {
    const x = sx * 0.62;
    k.B(a.root, 0.11, 0.95, 0.11, WOOD, x, 1.2, 0.48); // newel atas
    k.sphere(a.root, 0.085, WOOD_L, x, 1.73, 0.48, { sy: 0.85 });
    k.B(a.root, 0.11, 0.85, 0.11, WOOD, x, 0.55, 1.42); // newel bawah
    k.sphere(a.root, 0.085, WOOD_L, x, 1.03, 1.42, { sy: 0.85 });
    k.bar(a.root, [x, 1.62, 0.48], [x, 0.95, 1.42], 0.075, WOOD_L, true);
    k.bar(a.root, [x, 0.86, 0.48], [x, 0.3, 1.42], 0.05, WOOD, true);
    for (let i = 0; i < 5; i++) {
      const u = (i + 0.5) / 5;
      const z = lerp(0.55, 1.36, u);
      const topY = lerp(1.57, 1.0, u);
      const botY = lerp(0.82, 0.34, u);
      k.C(a.root, 0.028, 0.028, topY - botY, 6, 0xf1f5f9, x, (topY + botY) / 2, z);
      k.sphere(a.root, 0.04, 0xf1f5f9, x, (topY + botY) / 2, z, { sy: 1.3 });
    }
    // rail samping dek
    k.bar(a.root, [x, 1.62, 0.48], [x, 1.62, -0.48], 0.075, WOOD_L, true);
    k.B(a.root, 0.1, 0.9, 0.1, WOOD, x, 1.18, -0.48);
    for (let i = 0; i < 4; i++) {
      k.C(a.root, 0.028, 0.028, 0.82, 6, 0xf1f5f9, x, 1.18, -0.3 + i * 0.2);
    }
  }
  grassTuft(k, a.root, -0.85, 1.35, 1.1);
  flowerPatch(k, a.root, 0.85, 1.3, 0xef4444);
  return a;
}

// =====================================================================
// 9. ASPHALT ROAD SEGMENT — aspal beragregat, marka putus-putus, retak,
//    tambalan, lubang, bahu kerikil. Native 4.4x0.08x4.0, 0x334155. Statis.
// =====================================================================
function buildAsphaltRoad() {
  const a = wrapper('asphalt_road_segment', 'municipal');
  const k = kit(a.id);
  const ASPH = 0x334155;
  // bahu kerikil dua sisi + badan aspal berpanel
  for (const sx of [-1, 1]) {
    k.B(a.root, 0.5, 0.07, 4.0, 0x8a7f6d, sx * 1.95, 0.035, 0, 0, 0, 0, { jitter: 0.012 });
    for (let i = 0; i < 22; i++) {
      k.rock(a.root, 0.035 + k.rng() * 0.04, i % 2 ? 0x9a8f7d : 0x77694f,
        sx * (1.78 + k.rng() * 0.34), 0.075, -1.95 + k.rng() * 3.9, { scaleY: 0.55 });
    }
  }
  for (let i = 0; i < 4; i++) {
    k.B(a.root, 3.4, 0.09, 0.98, i % 2 ? ASPH : 0x2e3a4a, 0, 0.045, -1.5 + i * 1.0, 0, 0, 0,
      { jitter: 0.006, shadeVariance: 0.05 });
  }
  // agregat halus menonjol
  for (let i = 0; i < 70; i++) {
    k.B(a.root, 0.035, 0.016, 0.035, i % 3 ? 0x475569 : 0x5b6b7f,
      -1.65 + k.rng() * 3.3, 0.095, -1.95 + k.rng() * 3.9, 0, k.rng() * 1.2, 0);
  }
  // marka tengah kuning putus-putus + garis tepi putih
  for (let i = 0; i < 4; i++) {
    k.B(a.root, 0.14, 0.02, 0.62, 0xfacc15, 0, 0.1, -1.55 + i * 1.05, 0, 0, 0, { shadeVariance: 0.06 });
  }
  for (const sx of [-1, 1]) {
    k.B(a.root, 0.11, 0.02, 4.0, 0xf8fafc, sx * 1.52, 0.1, 0, 0, 0, 0, { shadeVariance: 0.05 });
  }
  // tambalan aspal + seam tar
  k.B(a.root, 0.95, 0.025, 1.25, 0x232d3b, -0.85, 0.1, 0.85, 0, 0.04, 0);
  k.B(a.root, 1.0, 0.028, 0.07, 0x141a21, -0.85, 0.102, 0.22);
  k.B(a.root, 1.0, 0.028, 0.07, 0x141a21, -0.85, 0.102, 1.48);
  // retak zigzag
  k.polyline(a.root, [[0.7, 0.102, -1.8], [0.95, 0.102, -1.25], [0.72, 0.102, -0.8], [1.05, 0.102, -0.35], [0.9, 0.102, 0.05]],
    0.035, 0x141a21, false);
  k.polyline(a.root, [[-1.3, 0.102, -0.6], [-0.95, 0.102, -0.95], [-0.6, 0.102, -0.78]],
    0.03, 0x141a21, false);
  // lubang (pothole) + remah tepi
  k.C(a.root, 0.3, 0.34, 0.035, 10, 0x1a222d, 0.95, 0.095, 1.35);
  k.C(a.root, 0.2, 0.24, 0.04, 9, 0x11161d, 0.95, 0.098, 1.35);
  for (let i = 0; i < 9; i++) {
    const ang = (i / 9) * TAU;
    k.rock(a.root, 0.05, 0x475569, 0.95 + Math.cos(ang) * 0.36, 0.1, 1.35 + Math.sin(ang) * 0.36,
      { scaleY: 0.5 });
  }
  // bekas ban memudar
  for (const sx of [-1, 1]) {
    k.B(a.root, 0.34, 0.012, 3.9, 0x2a3542, sx * 0.82, 0.096, 0, 0, 0, 0, { shadeVariance: 0.03 });
  }
  return a;
}

// =====================================================================
// 10. SIDEWALK CURB SEGMENT — slab beton bersambungan, curb, gutter,
//     tactile paving, strip rumput. Native 1.4x0.16x4.0, 0xcbd5e1. Statis.
// =====================================================================
function buildSidewalkCurb() {
  const a = wrapper('sidewalk_curb_segment', 'municipal');
  const k = kit(a.id);
  const CONC = 0xcbd5e1;
  // gutter aspal rendah di sisi jalan (+x)
  k.B(a.root, 0.42, 0.07, 4.0, 0x334155, 0.72, 0.035, 0, 0, 0, 0, { jitter: 0.006 });
  k.B(a.root, 0.3, 0.02, 3.9, 0x38bdf8, 0.74, 0.075, 0, 0, 0, 0,
    { transparent: true, opacity: 0.35, emissive: 0x0284c7, emissiveIntensity: 0.15 });
  // curb tegak + bevel atas
  k.B(a.root, 0.18, 0.24, 4.0, 0xb6c2d1, 0.44, 0.12, 0);
  k.B(a.root, 0.22, 0.06, 4.0, 0xd7e0ea, 0.42, 0.25, 0, 0, 0, 0.18);
  for (let i = 0; i < 5; i++) k.B(a.root, 0.2, 0.26, 0.04, 0x94a3b8, 0.44, 0.13, -1.6 + i * 0.8);
  // slab trotoar 4 panel + sambungan + tekstur sapu
  for (let i = 0; i < 4; i++) {
    const z = -1.5 + i * 1.0;
    k.B(a.root, 0.95, 0.14, 0.96, i % 2 ? CONC : 0xc2cedd, -0.12, 0.2, z, 0, 0, 0,
      { jitter: 0.005, shadeVariance: 0.045 });
    for (let sLine = 0; sLine < 4; sLine++) {
      k.B(a.root, 0.88, 0.012, 0.025, 0xb6c2d1, -0.12, 0.275, z - 0.36 + sLine * 0.24);
    }
  }
  for (let i = 0; i < 3; i++) k.B(a.root, 0.97, 0.03, 0.045, 0x64748b, -0.12, 0.27, -1.0 + i * 1.0);
  // retak slab
  k.polyline(a.root, [[-0.45, 0.278, 0.25], [-0.18, 0.278, 0.5], [0.08, 0.278, 0.42]],
    0.025, 0x64748b, false);
  // tactile paving kuning berbintik di ujung
  k.B(a.root, 0.8, 0.035, 0.55, 0xfacc15, -0.12, 0.285, 1.62);
  for (let ix = 0; ix < 6; ix++) for (let iz = 0; iz < 4; iz++) {
    k.C(a.root, 0.032, 0.04, 0.03, 7, 0xeab308, -0.42 + ix * 0.12, 0.31, 1.44 + iz * 0.12);
  }
  // ramp curb menurun di ujung tactile
  k.B(a.root, 0.5, 0.07, 0.6, 0xb6c2d1, 0.5, 0.14, 1.62, 0, 0, -0.42);
  // strip rumput sisi dalam + bunga
  k.B(a.root, 0.34, 0.16, 4.0, 0x4c7a34, -0.72, 0.14, 0, 0, 0, 0, { jitter: 0.014 });
  for (let i = 0; i < 7; i++) grassTuft(k, a.root, -0.72 + (k.rng() - 0.5) * 0.16, -1.8 + i * 0.58, 0.95, 0.22);
  flowerPatch(k, a.root, -0.72, 0.9, 0xffffff, 0.22);
  // daun gugur di trotoar
  for (let i = 0; i < 10; i++) {
    k.B(a.root, 0.09, 0.015, 0.07, i % 2 ? 0xd97706 : 0xb45309,
      -0.5 + k.rng() * 0.8, 0.285, -1.9 + k.rng() * 3.6, 0, k.rng() * 3, 0);
  }
  return a;
}

// =====================================================================
// 11. CROSSWALK MARKING — zebra cross aus di atas aspal, stop line,
//     reflektor. Native 3.8x0.02x1.8, marka 0xf8fafc. Statis jujur.
// =====================================================================
function buildCrosswalk() {
  const a = wrapper('crosswalk_marking', 'municipal');
  const k = kit(a.id);
  // alas aspal
  k.B(a.root, 3.8, 0.07, 1.95, 0x334155, 0, 0.035, 0, 0, 0, 0, { jitter: 0.006, shadeVariance: 0.05 });
  for (let i = 0; i < 36; i++) {
    k.B(a.root, 0.035, 0.015, 0.035, 0x475569, -1.85 + k.rng() * 3.7, 0.075, -0.92 + k.rng() * 1.84,
      0, k.rng() * 1.2, 0);
  }
  // garis zebra memanjang arah menyeberang (z), berjajar di x
  for (let i = 0; i < 6; i++) {
    const x = -1.55 + i * 0.62;
    k.B(a.root, 0.42, 0.025, 1.55, 0xf8fafc, x, 0.082, 0, 0, 0, 0, { shadeVariance: 0.05 });
    // keausan: bercak aspal menembus marka
    for (let wI = 0; wI < 3; wI++) {
      k.B(a.root, 0.16 + k.rng() * 0.14, 0.028, 0.12 + k.rng() * 0.2, 0x3d4c61,
        x + (k.rng() - 0.5) * 0.2, 0.084, -0.6 + k.rng() * 1.2, 0, k.rng() * 0.8, 0);
    }
  }
  // garis batas + stop line
  k.B(a.root, 3.8, 0.025, 0.12, 0xf8fafc, 0, 0.082, 0.88);
  k.B(a.root, 3.8, 0.025, 0.12, 0xf8fafc, 0, 0.082, -0.88);
  k.B(a.root, 1.7, 0.03, 0.2, 0xfacc15, -0.95, 0.084, 1.18);
  k.B(a.root, 3.8, 0.05, 0.5, 0x2e3a4a, 0, 0.025, 1.2, 0, 0, 0, { jitter: 0.006 });
  // reflektor mata kucing di antara zebra
  for (let i = 0; i < 5; i++) {
    const x = -1.24 + i * 0.62;
    k.C(a.root, 0.05, 0.06, 0.04, 8, 0x475569, x, 0.09, 0.62);
    k.sphere(a.root, 0.032, 0xfde68a, x, 0.12, 0.62,
      { emissive: 0xf59e0b, emissiveIntensity: 0.9, sy: 0.7 });
    k.C(a.root, 0.05, 0.06, 0.04, 8, 0x475569, x, 0.09, -0.62);
    k.sphere(a.root, 0.032, 0xfde68a, x, 0.12, -0.62,
      { emissive: 0xf59e0b, emissiveIntensity: 0.9, sy: 0.7 });
  }
  // retak melintasi marka
  k.polyline(a.root, [[-1.8, 0.098, 0.45], [-1.1, 0.098, 0.3], [-0.45, 0.098, 0.52], [0.3, 0.098, 0.35]],
    0.03, 0x141a21, false);
  return a;
}

// =====================================================================
// 12. UTILITY POLE TRANSFORMER — tiang kayu, crossarm, isolator, trafo
//     berfin + bushing, kabel stub melengkung berayun, guy wire.
//     Native 0.45x4.4x0.45, 0x78350f.
// =====================================================================
function insulator(k, parent, x, y, z, s = 1) {
  k.C(parent, 0.03 * s, 0.03 * s, 0.07 * s, 6, 0x475569, x, y + 0.035 * s, z);
  for (let i = 0; i < 3; i++) {
    k.C(parent, (0.055 - i * 0.008) * s, (0.065 - i * 0.008) * s, 0.045 * s, 8, 0x2dd4bf,
      x, y + (0.09 + i * 0.05) * s, z, 0, 0, 0, { roughness: 0.3, shadeVariance: 0.04 });
  }
  k.sphere(parent, 0.032 * s, 0x99f6e4, x, y + 0.26 * s, z, { roughness: 0.3 });
}
function buildUtilityPole() {
  const a = wrapper('utility_pole_transformer', 'municipal');
  const k = kit(a.id);
  const POLE = 0x78350f;
  // tiang meruncing bertekstur cincin + alas tanah/kerikil
  k.C(a.root, 0.11, 0.17, 4.4, 9, POLE, 0, 2.2, 0, 0, 0, 0, { jitter: 0.008, shadeVariance: 0.08 });
  for (let i = 0; i < 7; i++) {
    k.torus(a.root, 0.155 - i * 0.008, 0.016, 0x5f2a0c, 0, 0.5 + i * 0.58, 0, Math.PI / 2, 0, 0);
  }
  k.C(a.root, 0.42, 0.5, 0.14, 10, 0x8a7f6d, 0, 0.07, 0, 0, 0, 0, { jitter: 0.02 });
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * TAU;
    k.rock(a.root, 0.07, 0x9a8f7d, Math.cos(ang) * 0.4, 0.12, Math.sin(ang) * 0.4, { scaleY: 0.6 });
  }
  grassTuft(k, a.root, 0.45, 0.3, 1.0);
  grassTuft(k, a.root, -0.4, -0.35, 0.9);
  // crossarm atas + brace + isolator 3 fasa
  k.B(a.root, 1.7, 0.13, 0.13, POLE, 0, 4.18, 0);
  k.B(a.root, 1.74, 0.05, 0.17, 0x5f2a0c, 0, 4.27, 0);
  for (const sx of [-1, 1]) {
    k.bar(a.root, [sx * 0.72, 4.14, 0], [0, 3.72, 0], 0.055, 0x475569, true);
    k.C(a.root, 0.035, 0.035, 0.2, 6, DARK, sx * 0.72, 4.18, 0, Math.PI / 2, 0, 0);
  }
  const wireGroup = k.group(a.root, 0, 4.18, 0);
  for (const ix of [-0.72, 0, 0.72]) {
    insulator(k, a.root, ix, 4.3, 0);
    // kabel stub melengkung ke dua arah (berayun halus bersama grup)
    k.sagWire(wireGroup, [ix, 0.38, 0], [ix - 1.05, 0.52, -0.12], 0.16, 0.032, DARK, 8);
    k.sagWire(wireGroup, [ix, 0.38, 0], [ix + 1.05, 0.52, 0.12], 0.16, 0.032, DARK, 8);
  }
  // crossarm bawah (kabel layanan) + isolator kecil
  k.B(a.root, 1.15, 0.1, 0.1, POLE, 0, 3.62, 0.1);
  for (const ix of [-0.45, 0.45]) {
    insulator(k, a.root, ix, 3.68, 0.1, 0.75);
    k.sagWire(wireGroup, [ix, -0.36, 0.1], [ix + 0.95, -0.75, 0.75], 0.2, 0.026, 0x334155, 8);
  }
  // trafo tabung: badan, fin pendingin, tutup, bushing, label, lampu status
  const trafo = k.group(a.root, 0, 2.72, 0.48);
  k.C(trafo, 0.34, 0.36, 0.92, 13, 0x8fa3b5, 0, 0, 0, 0, 0, 0, { shadeVariance: 0.05, metalness: 0.25, roughness: 0.55 });
  k.C(trafo, 0.37, 0.37, 0.09, 13, 0x64748b, 0, 0.5, 0);
  k.C(trafo, 0.37, 0.34, 0.09, 13, 0x64748b, 0, -0.5, 0);
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * TAU;
    if (Math.sin(ang) < -0.55) continue; // sisi menempel tiang kosong
    k.B(trafo, 0.05, 0.78, 0.13, 0x7d92a8, Math.cos(ang) * 0.38, 0, Math.sin(ang) * 0.38, 0, -ang, 0);
  }
  for (const bx of [-0.18, 0, 0.18]) insulator(k, trafo, bx, 0.55, 0, 0.85);
  k.B(trafo, 0.3, 0.36, 0.03, 0xfacc15, 0, 0.05, 0.38);
  k.B(trafo, 0.2, 0.05, 0.035, DARK, 0, 0.14, 0.39);
  k.B(trafo, 0.2, 0.05, 0.035, DARK, 0, 0.02, 0.39);
  const trafoLight = k.sphere(trafo, 0.04, 0xf87171, 0.24, -0.34, 0.3,
    { emissive: 0xef4444, emissiveIntensity: 1.2 });
  // braket trafo ke tiang + kabel jumper ke crossarm
  k.B(a.root, 0.1, 0.1, 0.55, STEEL, 0, 3.05, 0.22);
  k.B(a.root, 0.1, 0.1, 0.55, STEEL, 0, 2.4, 0.22);
  for (const bx of [-0.18, 0.18]) {
    k.sagWire(a.root, [bx, 3.52, 0.48], [bx * 2.4, 4.35, 0.05], 0.1, 0.028, DARK, 7);
  }
  // fuse cutout miring + arrester
  k.bar(a.root, [0.3, 3.95, 0.18], [0.48, 3.6, 0.3], 0.07, 0xe2e8f0, true);
  k.C(a.root, 0.055, 0.055, 0.3, 8, 0x94a3b8, -0.32, 3.78, 0.2);
  // guy wire ke angkur tanah + pelindung kuning
  k.bar(a.root, [0, 3.95, -0.08], [-1.15, 0.12, -0.85], 0.032, 0x475569, true);
  k.bar(a.root, [-0.88, 0.95, -0.65], [-1.08, 0.35, -0.8], 0.07, 0xfacc15, true);
  k.B(a.root, 0.3, 0.18, 0.3, 0x94a3b8, -1.18, 0.09, -0.88);
  // paku panjat + papan peringatan + kawat grounding
  for (let i = 0; i < 6; i++) {
    k.C(a.root, 0.022, 0.022, 0.22, 5, STEEL, 0.16, 0.85 + i * 0.42, 0, 0, 0, Math.PI / 2);
  }
  k.B(a.root, 0.34, 0.44, 0.04, 0xfacc15, 0, 1.75, 0.17);
  k.prismXY(a.root, [[-0.1, 1.66], [0.1, 1.66], [0, 1.88]], 0.03, DARK);
  const signTri = a.root.children[a.root.children.length - 1];
  signTri.position.z = 0.2;
  k.bar(a.root, [0.14, 3.4, -0.1], [0.2, 0.1, -0.16], 0.025, 0xb45309, true);

  a.seekTo = (t) => {
    wireGroup.rotation.z = 0.012 * Math.sin(t * 1.15);
    wireGroup.rotation.x = 0.008 * Math.sin(t * 0.9 + 1.3);
    trafoLight.material.emissiveIntensity = (Math.sin(t * 2.8) > 0.6) ? 2.2 : 0.35;
  };
  a.seekTo(0);
  return a;
}

// =====================================================================
// 13. OVERHEAD POWER LINES — bentang 3 kabel melengkung antar crossarm,
//     isolator ujung, 2 burung bertengger berayun. Native 4.5 lebar, 0x1e293b.
//     (Aset FLOATING di core/scale.js; alas lokal y=0 di titik sag terendah.)
// =====================================================================
function buildOverheadLines() {
  const a = wrapper('overhead_power_lines', 'municipal');
  const k = kit(a.id);
  const sway = k.group(a.root, 0, 0, 0);
  const endY = 0.58;
  // crossarm ujung + stub tiang pendek + isolator
  for (const sx of [-1, 1]) {
    k.B(a.root, 0.12, 0.12, 0.95, 0x78350f, sx * 2.22, endY - 0.16, 0);
    k.C(a.root, 0.09, 0.11, 0.56, 8, 0x78350f, sx * 2.22, 0.28, 0);
    k.bar(a.root, [sx * 2.22, endY - 0.22, 0.34], [sx * 2.22, endY - 0.55, 0], 0.045, STEEL, true);
    k.bar(a.root, [sx * 2.22, endY - 0.22, -0.34], [sx * 2.22, endY - 0.55, 0], 0.045, STEEL, true);
  }
  const birds = [];
  for (const wz of [-0.34, 0, 0.34]) {
    for (const sx of [-1, 1]) insulator(k, a.root, sx * 2.22, endY - 0.1, wz, 0.8);
    const pts = k.sagWire(sway, [-2.22, endY + 0.12, wz], [2.22, endY + 0.12, wz], 0.34, 0.034, DARK, 16);
    void pts;
  }
  // kabel layanan lebih tipis di bawah
  k.sagWire(sway, [-2.22, endY - 0.16, 0.14], [2.22, endY - 0.16, 0.14], 0.3, 0.024, 0x334155, 16);
  // burung bertengger di kabel tengah (y kabel di x: endY+0.12-sag*4u(1-u))
  function bird(x, color, phase) {
    const u = (x + 2.22) / 4.44;
    const y = endY + 0.12 - 0.34 * 4 * u * (1 - u);
    const g = k.group(sway, x, y + 0.02, 0);
    k.sphere(g, 0.085, color, 0, 0.09, 0, { sx: 1.25, sy: 0.95, sz: 0.85 });
    k.sphere(g, 0.055, color, 0.1, 0.17, 0);
    k.cone(g, 0.025, 0.07, 6, 0xf59e0b, 0.17, 0.16, 0, 0, 0, -Math.PI / 2);
    k.B(g, 0.16, 0.025, 0.07, color, -0.13, 0.06, 0, 0, 0, 0.5);
    k.sphere(g, 0.016, DARK, 0.13, 0.19, 0.045);
    k.sphere(g, 0.016, DARK, 0.13, 0.19, -0.045);
    for (const sz of [-1, 1]) k.C(g, 0.01, 0.01, 0.06, 5, 0xf59e0b, 0.01, 0.02, sz * 0.035);
    birds.push({ g, baseY: y + 0.02, phase });
    return g;
  }
  bird(-0.55, 0x334155, 0);
  bird(0.35, 0x7c4a21, 2.2);
  bird(0.62, 0x475569, 4.1);

  a.seekTo = (t) => {
    sway.rotation.x = 0.02 * Math.sin(t * 0.85);
    sway.position.y = 0.015 * Math.sin(t * 1.3 + 0.6);
    for (const b of birds) {
      b.g.position.y = b.baseY + 0.012 * Math.sin(t * 2.4 + b.phase);
      b.g.rotation.z = 0.07 * Math.sin(t * 1.8 + b.phase);
      b.g.rotation.y = 0.35 * Math.sin(t * 0.55 + b.phase * 1.7);
    }
  };
  a.seekTo(0);
  return a;
}

// =====================================================================
// 14. STREET LAMP POST — tiang meruncing, lengan melengkung, kepala lampu
//     menyala berdenyut + halo + kerucut cahaya. Native 3.8 tinggi, 0x475569.
// =====================================================================
function buildStreetLamp() {
  const a = wrapper('street_lamp_post', 'municipal');
  const k = kit(a.id);
  const POLE = 0x475569;
  // alas flange + baut + panel akses
  k.C(a.root, 0.3, 0.36, 0.16, 12, 0x64748b, 0, 0.08, 0);
  k.C(a.root, 0.2, 0.27, 0.34, 11, POLE, 0, 0.32, 0);
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * TAU;
    k.C(a.root, 0.032, 0.032, 0.09, 6, DARK, Math.cos(ang) * 0.28, 0.19, Math.sin(ang) * 0.28);
  }
  k.B(a.root, 0.2, 0.34, 0.05, 0x3d4c61, 0, 0.62, 0.16);
  k.C(a.root, 0.03, 0.03, 0.05, 6, 0xd9a441, 0.06, 0.62, 0.19, Math.PI / 2, 0, 0, { metalness: 0.5, roughness: 0.4 });
  // tiang meruncing + cincin dekoratif
  k.C(a.root, 0.065, 0.13, 3.15, 10, POLE, 0, 0.45 + 1.575, 0, 0, 0, 0, { shadeVariance: 0.05 });
  k.torus(a.root, 0.115, 0.028, 0x64748b, 0, 1.05, 0, Math.PI / 2, 0, 0);
  k.torus(a.root, 0.085, 0.024, 0x64748b, 0, 2.55, 0, Math.PI / 2, 0, 0);
  // lengan melengkung ke +z (segmen busur)
  const armPts = [];
  for (let i = 0; i <= 8; i++) {
    const u = i / 8;
    armPts.push([0, 3.55 + 0.34 * Math.sin(u * Math.PI * 0.62), 0.95 * u]);
  }
  k.polyline(a.root, armPts, 0.11, POLE, true);
  k.sphere(a.root, 0.09, POLE, 0, 3.58, 0.02);
  // kepala lampu: rumah, sirip pendingin, lensa menyala, photocell
  const head = k.group(a.root, 0, 3.82, 1.02);
  k.B(head, 0.34, 0.13, 0.72, 0x334155, 0, 0.05, 0);
  k.B(head, 0.38, 0.06, 0.78, 0x475569, 0, 0.13, 0);
  for (let i = 0; i < 5; i++) k.B(head, 0.3, 0.07, 0.045, 0x3d4c61, 0, 0.17, -0.26 + i * 0.13);
  const lens = k.B(head, 0.26, 0.05, 0.56, 0xfff3c4, 0, -0.03, 0.02, 0, 0, 0,
    { emissive: 0xffd27a, emissiveIntensity: 2.0, roughness: 0.35 });
  for (let i = 0; i < 4; i++) {
    k.B(head, 0.2, 0.02, 0.09, 0xffe9b0, 0, -0.06, -0.18 + i * 0.13, 0, 0, 0,
      { emissive: 0xffc65c, emissiveIntensity: 1.6 });
  }
  k.C(head, 0.045, 0.055, 0.09, 8, 0x38bdf8, 0, 0.22, -0.28, 0, 0, 0,
    { emissive: 0x0284c7, emissiveIntensity: 0.4 });
  // halo + kerucut cahaya + genangan cahaya di tanah
  const halo = k.sphere(a.root, 0.34, 0xffe9b0, 0, 3.76, 1.04, {
    transparent: true, opacity: 0.3, emissive: 0xffc65c, emissiveIntensity: 1.2,
    castShadow: false, receiveShadow: false, shadeVariance: 0.02,
  });
  const coneLight = k.cone(a.root, 0.95, 3.6, 14, 0xffdf9e, 0, 1.95, 1.04, Math.PI, 0, 0, {
    transparent: true, opacity: 0.1, emissive: 0xffc65c, emissiveIntensity: 0.7,
    castShadow: false, receiveShadow: false, side: THREE.DoubleSide, shadeVariance: 0.02,
  });
  const pool = k.C(a.root, 1.0, 1.1, 0.025, 16, 0xffe9b0, 0, 0.02, 1.04, 0, 0, 0, {
    transparent: true, opacity: 0.32, emissive: 0xffc65c, emissiveIntensity: 0.55,
    castShadow: false, shadeVariance: 0.02,
  });
  grassTuft(k, a.root, -0.42, -0.25, 1.0);
  flowerPatch(k, a.root, 0.45, -0.3, 0xa78bfa);

  a.seekTo = (t) => {
    // nyala hangat berdenyut halus, sesekali meredup sebentar (deterministik)
    const dip = Math.max(0, Math.sin(t * 0.77 + 1.9)) ** 24;
    const level = 0.88 + 0.12 * Math.sin(t * 2.3) - 0.45 * dip;
    lens.material.emissiveIntensity = 2.0 * level;
    halo.material.opacity = 0.3 * level;
    const hs = 0.92 + 0.14 * level;
    halo.scale.set(hs, hs * 0.8, hs);
    coneLight.material.opacity = 0.1 * level;
    pool.material.opacity = 0.32 * level;
  };
  a.seekTo(0);
  return a;
}

// =====================================================================
// 15. FIRE HYDRANT — badan merah, bonnet, nozzle + tutup berantai, semprotan
//     air sesekali + genangan. Native 0.34x0.68x0.34, 0xdc2626.
// =====================================================================
function buildFireHydrant() {
  const a = wrapper('fire_hydrant', 'municipal');
  const k = kit(a.id);
  const RED = 0xdc2626, RED_D = 0xb91c1c;
  // alas beton + flange + baut
  k.C(a.root, 0.34, 0.4, 0.09, 11, 0xb6c2d1, 0, 0.045, 0, 0, 0, 0, { jitter: 0.01 });
  k.C(a.root, 0.21, 0.24, 0.09, 11, RED_D, 0, 0.13, 0);
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * TAU + 0.26;
    k.C(a.root, 0.028, 0.028, 0.07, 6, 0x475569, Math.cos(ang) * 0.19, 0.19, Math.sin(ang) * 0.19);
  }
  // badan bawah + flange tengah + badan atas
  k.C(a.root, 0.155, 0.175, 0.3, 12, RED, 0, 0.32, 0, 0, 0, 0, { shadeVariance: 0.06 });
  k.C(a.root, 0.2, 0.2, 0.07, 12, RED_D, 0, 0.5, 0);
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * TAU;
    k.C(a.root, 0.024, 0.024, 0.1, 6, 0x7f1d1d, Math.cos(ang) * 0.175, 0.5, Math.sin(ang) * 0.175);
  }
  k.C(a.root, 0.14, 0.155, 0.24, 12, RED, 0, 0.65, 0, 0, 0, 0, { shadeVariance: 0.06 });
  // bonnet kubah + mur operasi pentagon + cincin putih
  k.sphere(a.root, 0.155, RED, 0, 0.79, 0, { sy: 0.82 });
  k.C(a.root, 0.16, 0.16, 0.05, 12, 0xf8fafc, 0, 0.755, 0);
  k.C(a.root, 0.055, 0.055, 0.09, 5, 0x94a3b8, 0, 0.94, 0, 0, 0.4, 0, { metalness: 0.4, roughness: 0.4 });
  k.C(a.root, 0.09, 0.11, 0.05, 10, RED_D, 0, 0.885, 0);
  // nozzle samping kiri (tertutup) + tutup bergerigi + rantai
  function nozzle(dirX, dirZ, r, capped) {
    const g = k.group(a.root, dirX * 0.13, 0.62, dirZ * 0.13, 0, Math.atan2(dirX, dirZ), 0);
    k.C(g, r * 1.12, r * 1.25, 0.13, 11, RED_D, 0, 0, 0.05, Math.PI / 2, 0, 0);
    k.C(g, r, r, 0.07, 11, 0x7f1d1d, 0, 0, 0.13, Math.PI / 2, 0, 0);
    if (capped) {
      k.C(g, r * 1.08, r * 1.08, 0.09, 11, 0xd8dee6, 0, 0, 0.2, Math.PI / 2, 0, 0,
        { metalness: 0.35, roughness: 0.4 });
      for (let i = 0; i < 10; i++) {
        const ang = (i / 10) * TAU;
        k.B(g, 0.03, 0.045, 0.09, 0xb6c2d1, Math.cos(ang) * r * 1.08, Math.sin(ang) * r * 1.08, 0.2, 0, 0, ang);
      }
      k.C(g, r * 0.42, r * 0.42, 0.06, 5, 0x94a3b8, 0, 0, 0.27, Math.PI / 2, 0, 0);
    } else {
      k.C(g, r * 0.82, r * 0.82, 0.04, 11, 0x1c1917, 0, 0, 0.17, Math.PI / 2, 0, 0);
      // tutup tergantung rantai di samping
      k.C(g, r * 1.05, r * 1.05, 0.08, 11, 0xd8dee6, 0.16, -0.34, 0.16, 0.5, 0, 0.9,
        { metalness: 0.35, roughness: 0.4 });
    }
    return g;
  }
  nozzle(-1, 0, 0.085, true);
  nozzle(0, -1, 0.085, true);
  nozzle(1, 0, 0.085, false); // nozzle kanan terbuka: sumber semprotan
  // nozzle pumper besar menghadap depan
  const pump = k.group(a.root, 0, 0.4, 0.14);
  k.C(pump, 0.115, 0.13, 0.14, 12, RED_D, 0, 0, 0.05, Math.PI / 2, 0, 0);
  k.C(pump, 0.125, 0.125, 0.09, 12, 0xd8dee6, 0, 0, 0.15, Math.PI / 2, 0, 0, { metalness: 0.35, roughness: 0.4 });
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * TAU;
    k.B(pump, 0.035, 0.05, 0.09, 0xb6c2d1, Math.cos(ang) * 0.125, Math.sin(ang) * 0.125, 0.15, 0, 0, ang);
  }
  k.C(pump, 0.05, 0.05, 0.07, 5, 0x94a3b8, 0, 0, 0.23, Math.PI / 2, 0, 0);
  // rantai tutup ke badan
  chainLinks(k, a.root, [-0.36, 0.58, 0], [-0.15, 0.42, 0.1], 0.1, 7);
  chainLinks(k, a.root, [0.05, 0.42, 0.36], [0.14, 0.3, 0.16], 0.09, 7);
  chainLinks(k, a.root, [0.3, 0.55, 0.12], [0.16, 0.38, 0.08], 0.08, 6);
  grassTuft(k, a.root, -0.42, 0.3, 0.9);
  flowerPatch(k, a.root, -0.45, -0.28, 0xef4444);
  // semprotan: tetesan parabola dari nozzle kanan + genangan membesar
  const drops = [];
  for (let i = 0; i < 26; i++) {
    const m = k.sphere(a.root, 0.032, 0x7dd3fc, 0.3, 0.62, 0, {
      transparent: true, opacity: 0.85, emissive: 0x0284c7, emissiveIntensity: 0.3,
      castShadow: false, shadeVariance: 0.03,
    });
    drops.push({ m, phase: i / 26, spread: (k.rng() - 0.5), spreadZ: (k.rng() - 0.5) });
  }
  const puddle = k.C(a.root, 0.48, 0.55, 0.02, 14, 0x38bdf8, 0.95, 0.015, 0, 0, 0, 0, {
    transparent: true, opacity: 0, emissive: 0x0284c7, emissiveIntensity: 0.25, castShadow: false,
  });
  const jet = k.C(a.root, 0.045, 0.07, 0.55, 8, 0xbae6fd, 0.52, 0.66, 0, 0, 0, Math.PI / 2 - 0.18, {
    transparent: true, opacity: 0, emissive: 0x38bdf8, emissiveIntensity: 0.4, castShadow: false,
  });

  a.seekTo = (t) => {
    const f = fracOf(t, 9);
    // semprot aktif frac 0.5..0.82 dengan envelope halus
    const env = smooth((f - 0.5) / 0.06) * (1 - smooth((f - 0.76) / 0.06));
    jet.material.opacity = 0.75 * env;
    const js = Math.max(0.01, env);
    jet.scale.set(js, js, js);
    puddle.material.opacity = 0.5 * smooth((f - 0.52) / 0.2) * (1 - smooth((f - 0.9) / 0.1));
    const ps = 0.4 + 0.6 * smooth((f - 0.52) / 0.25);
    puddle.scale.set(ps, 1, ps * 0.8);
    for (const d of drops) {
      const tau = fracOf(t * 1.7 + d.phase, 1); // umur tetesan 0..1
      const vx = 1.55, vy = 1.15 + d.spread * 0.35;
      const x = 0.32 + vx * tau * 0.85;
      const y = Math.max(0.04, 0.62 + vy * tau * 0.62 - 1.05 * tau * tau);
      const z = d.spreadZ * 0.34 * tau;
      if (env < 0.01) d.m.position.set(0.32, 0.62, 0);
      else d.m.position.set(x, y, z);
      const s = Math.max(0.01, env) * (0.7 + tau * 0.7);
      d.m.scale.set(s, s * 1.35, s);
      d.m.material.opacity = 0.85 * env;
    }
  };
  a.seekTo(0);
  return a;
}

// =====================================================================
// 16. STORM DRAIN GRATE — apron beton, frame + jeruji, lubang gelap,
//     aliran air masuk bergerak, daun. Native 0.65x0.06x0.48, 0x1e293b.
// =====================================================================
function buildStormDrain() {
  const a = wrapper('storm_drain_grate', 'municipal');
  const k = kit(a.id);
  // apron beton + curb belakang + gutter aspal depan
  k.B(a.root, 1.05, 0.09, 0.85, 0xb6c2d1, 0, 0.045, 0, 0, 0, 0, { jitter: 0.008 });
  k.B(a.root, 1.05, 0.3, 0.16, 0xcbd5e1, 0, 0.15, -0.42);
  k.B(a.root, 1.05, 0.06, 0.2, 0xd7e0ea, 0, 0.32, -0.42);
  k.B(a.root, 1.3, 0.06, 0.55, 0x334155, 0, 0.03, 0.68, 0, 0, 0, { jitter: 0.008 });
  // lubang gelap + dinding pit + air di dasar
  k.B(a.root, 0.68, 0.1, 0.5, 0x0b1017, 0, 0.06, 0);
  const pitWater = k.B(a.root, 0.6, 0.03, 0.42, 0x0284c7, 0, 0.075, 0, 0, 0, 0,
    { transparent: true, opacity: 0.8, emissive: 0x0369a1, emissiveIntensity: 0.35 });
  // frame besi + jeruji memanjang + palang silang + baut
  k.B(a.root, 0.78, 0.07, 0.08, DARK, 0, 0.115, 0.28);
  k.B(a.root, 0.78, 0.07, 0.08, DARK, 0, 0.115, -0.28);
  k.B(a.root, 0.08, 0.07, 0.62, DARK, -0.37, 0.115, 0);
  k.B(a.root, 0.08, 0.07, 0.62, DARK, 0.37, 0.115, 0);
  for (let i = 0; i < 7; i++) {
    k.B(a.root, 0.055, 0.06, 0.52, 0x2b3646, -0.3 + i * 0.1, 0.12, 0, 0, 0, 0,
      { metalness: 0.35, roughness: 0.5, shadeVariance: 0.05 });
  }
  for (const cz of [-0.16, 0.16]) k.B(a.root, 0.66, 0.045, 0.06, 0x232d3b, 0, 0.105, cz);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    k.C(a.root, 0.03, 0.03, 0.05, 6, 0x64748b, sx * 0.37, 0.16, sz * 0.28);
  }
  // noda basah + daun + ranting tersangkut
  k.C(a.root, 0.42, 0.48, 0.015, 12, 0x1f2a38, 0.15, 0.095, 0.45, 0, 0, 0,
    { transparent: true, opacity: 0.65, castShadow: false });
  for (let i = 0; i < 8; i++) {
    k.B(a.root, 0.1, 0.018, 0.08, i % 2 ? 0xd97706 : 0x65a30d,
      -0.45 + k.rng() * 0.9, 0.1 + (i % 3) * 0.012, 0.25 + k.rng() * 0.5, 0, k.rng() * 3, 0);
  }
  k.bar(a.root, [-0.42, 0.14, 0.3], [-0.05, 0.16, 0.12], 0.035, 0x6b4f2a, true);
  k.bar(a.root, [-0.2, 0.15, 0.2], [-0.32, 0.2, 0.02], 0.025, 0x6b4f2a, true);
  // aliran air: dash biru meluncur dari gutter masuk grate
  const dashes = [];
  for (let i = 0; i < 6; i++) {
    const m = k.B(a.root, 0.09, 0.025, 0.2, 0x38bdf8, 0, 0.085, 0.7, 0, 0, 0, {
      transparent: true, opacity: 0.8, emissive: 0x0284c7, emissiveIntensity: 0.4, castShadow: false,
    });
    dashes.push({ m, lane: -0.22 + (i % 3) * 0.22, phase: i / 6 });
  }
  const splash = [];
  for (let i = 0; i < 8; i++) {
    const m = k.sphere(a.root, 0.028, 0xbae6fd, 0, 0.16, 0.1, {
      transparent: true, opacity: 0.85, castShadow: false,
    });
    splash.push({ m, phase: i / 8, x: -0.28 + k.rng() * 0.56 });
  }

  a.seekTo = (t) => {
    for (const d of dashes) {
      const u = fracOf(t * 0.55 + d.phase, 1);
      d.m.position.set(d.lane * (1 - u * 0.4), 0.085 - u * 0.02, lerp(0.88, 0.08, u));
      const s = 0.6 + u * 0.7;
      d.m.scale.set(1, 1, s);
      d.m.material.opacity = 0.85 * Math.sin(Math.PI * Math.min(1, u * 1.1));
    }
    for (const s of splash) {
      const u = fracOf(t * 1.4 + s.phase, 1);
      s.m.position.set(s.x, 0.15 + 0.11 * Math.sin(Math.PI * u), 0.16 - u * 0.14);
      const sc = 0.5 + u * 0.8;
      s.m.scale.set(sc, sc, sc);
      s.m.material.opacity = 0.85 * (1 - u);
    }
    pitWater.position.y = 0.075 + 0.008 * Math.sin(t * 3.2);
  };
  a.seekTo(0);
  return a;
}

// =====================================================================
// 17. MANHOLE COVER OPEN — rim, shaft gelap + tangga, tutup terbuka
//     berengsel bergoyang halus, uap naik, cone pengaman. Native 0.75, 0x334155.
// =====================================================================
function buildManholeOpen() {
  const a = wrapper('manhole_cover_open', 'municipal');
  const k = kit(a.id);
  const IRON = 0x334155;
  // slab aspal/beton sekitar
  k.B(a.root, 1.25, 0.09, 1.25, 0x3d4c61, 0, 0.045, 0, 0, 0, 0, { jitter: 0.008, shadeVariance: 0.05 });
  for (let i = 0; i < 24; i++) {
    k.B(a.root, 0.035, 0.015, 0.035, 0x52637a, -0.58 + k.rng() * 1.16, 0.095, -0.58 + k.rng() * 1.16,
      0, k.rng() * 1.2, 0);
  }
  k.polyline(a.root, [[-0.6, 0.098, 0.5], [-0.3, 0.098, 0.38], [-0.05, 0.098, 0.52]], 0.03, 0x141a21, false);
  // rim cincin + bibir dalam + lubang gelap + air jauh di bawah (permukaan)
  k.C(a.root, 0.44, 0.48, 0.13, 16, IRON, 0, 0.13, 0, 0, 0, 0, { metalness: 0.3, roughness: 0.55 });
  k.torus(a.root, 0.4, 0.035, 0x475569, 0, 0.2, 0, Math.PI / 2, 0, 0);
  k.C(a.root, 0.38, 0.38, 0.05, 16, 0x070b11, 0, 0.16, 0);
  const deepWater = k.C(a.root, 0.3, 0.3, 0.02, 14, 0x0369a1, 0.05, 0.185, 0.05, 0, 0, 0,
    { transparent: true, opacity: 0.75, emissive: 0x0284c7, emissiveIntensity: 0.3 });
  // anak tangga besi di dinding shaft (terlihat dari atas)
  for (let i = 0; i < 3; i++) {
    k.B(a.root, 0.3, 0.035, 0.07, 0x64748b, 0, 0.19 - i * 0.015, -0.3 + i * 0.02);
    k.B(a.root, 0.04, 0.05, 0.1, 0x475569, -0.13, 0.185 - i * 0.015, -0.33 + i * 0.02);
    k.B(a.root, 0.04, 0.05, 0.1, 0x475569, 0.13, 0.185 - i * 0.015, -0.33 + i * 0.02);
  }
  // tutup terbuka berengsel di sisi kiri, underside berusuk terlihat
  const hinge = k.group(a.root, -0.42, 0.2, 0);
  const cover = k.group(hinge, 0.4, 0, 0);
  k.C(cover, 0.4, 0.4, 0.06, 18, IRON, 0, 0, 0, 0, 0, 0, { metalness: 0.3, roughness: 0.55, shadeVariance: 0.05 });
  k.torus(cover, 0.31, 0.028, 0x475569, 0, 0.035, 0, Math.PI / 2, 0, 0);
  k.torus(cover, 0.2, 0.024, 0x475569, 0, 0.035, 0, Math.PI / 2, 0, 0);
  k.C(cover, 0.09, 0.09, 0.05, 10, 0x475569, 0, 0.04, 0);
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * TAU;
    k.B(cover, 0.3, 0.045, 0.06, 0x2b3646, Math.cos(ang) * 0.2, -0.05, Math.sin(ang) * 0.2, 0, -ang, 0);
    k.C(cover, 0.035, 0.035, 0.075, 7, 0x141a21, Math.cos(ang + 0.39) * 0.34, 0, Math.sin(ang + 0.39) * 0.34);
  }
  // lubang angkat
  k.B(cover, 0.16, 0.08, 0.05, 0x0b1017, 0.24, 0, 0);
  k.B(cover, 0.16, 0.08, 0.05, 0x0b1017, -0.24, 0, 0);
  // engsel barrel
  for (const hz of [-0.22, 0, 0.22]) {
    k.C(a.root, 0.05, 0.05, 0.16, 8, 0x475569, -0.44, 0.2, hz, Math.PI / 2, 0, 0);
  }
  // cone pengaman kecil + lampu kedip
  const coneG = k.group(a.root, 0.72, 0, 0.55);
  k.B(coneG, 0.34, 0.05, 0.34, 0xea580c, 0, 0.025, 0);
  k.cone(coneG, 0.17, 0.52, 11, 0xf97316, 0, 0.31, 0);
  k.C(coneG, 0.105, 0.13, 0.13, 11, 0xf8fafc, 0, 0.32, 0);
  const coneLight = k.sphere(coneG, 0.045, 0xfbbf24, 0, 0.62, 0,
    { emissive: 0xf59e0b, emissiveIntensity: 1.4 });
  // uap naik dari lubang
  const steam = smokeSystem(k, a.root, 0.05, 0.26, 0.02,
    { rise: 0.85, drift: 0.22, r: 0.13, period: 4.6, color: 0xdfe7ee, count: 6 });

  a.seekTo = (t) => {
    hinge.rotation.z = 1.82 + 0.045 * Math.sin(t * 0.9);
    steam.seek(t);
    coneLight.material.emissiveIntensity = (Math.sin(t * 4.2) > 0.2) ? 2.2 : 0.25;
    deepWater.material.opacity = 0.65 + 0.15 * Math.sin(t * 2.1);
  };
  a.seekTo(0);
  return a;
}

// =====================================================================
// 18. BUS STOP SHELTER — rangka biru, kaca, bangku, panel iklan, papan
//     rute berayun, lampu strip. Native 2.6x2.25x1.25, 0x0284c7.
// =====================================================================
function buildBusStop() {
  const a = wrapper('bus_stop_shelter', 'municipal');
  const k = kit(a.id);
  const BLUE = 0x0284c7, BLUE_D = 0x0369a1;
  // pad beton + garis tepi
  k.B(a.root, 2.85, 0.09, 1.5, 0xb6c2d1, 0, 0.045, 0, 0, 0, 0, { jitter: 0.006 });
  k.B(a.root, 2.85, 0.03, 0.12, 0xfacc15, 0, 0.1, 0.66);
  // tiang rangka 4 + kaki flange
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    k.C(a.root, 0.05, 0.06, 2.12, 9, BLUE_D, sx * 1.22, 1.15, sz * 0.52);
    k.C(a.root, 0.11, 0.13, 0.07, 9, 0x475569, sx * 1.22, 0.12, sz * 0.52);
  }
  // atap melengkung ringan (3 slab) + fascia biru + talang belakang
  k.B(a.root, 2.78, 0.07, 0.52, BLUE, 0, 2.3, 0.42, 0.16, 0, 0, { shadeVariance: 0.05 });
  k.B(a.root, 2.78, 0.07, 0.55, 0x0ea5e9, 0, 2.38, 0, 0, 0, 0, { shadeVariance: 0.05 });
  k.B(a.root, 2.78, 0.07, 0.52, BLUE, 0, 2.3, -0.42, -0.16, 0, 0, { shadeVariance: 0.05 });
  k.B(a.root, 2.82, 0.18, 0.07, BLUE_D, 0, 2.24, 0.68);
  k.C(a.root, 0.045, 0.045, 2.78, 7, 0x94a3b8, 0, 2.18, -0.68, 0, 0, Math.PI / 2);
  // balok rangka atas
  k.B(a.root, 2.5, 0.09, 0.09, BLUE_D, 0, 2.16, 0.52);
  k.B(a.root, 2.5, 0.09, 0.09, BLUE_D, 0, 2.16, -0.52);
  for (const sx of [-1, 1]) k.B(a.root, 0.09, 0.09, 1.12, BLUE_D, sx * 1.22, 2.16, 0);
  // kaca belakang 3 panel + mullion + rel bawah
  for (let i = 0; i < 3; i++) {
    k.B(a.root, 0.78, 1.55, 0.035, 0xbfe6f5, -0.82 + i * 0.82, 1.28, -0.52, 0, 0, 0, GLASS);
    k.B(a.root, 0.7, 0.16, 0.045, 0xffffff, -0.82 + i * 0.82, 0.85, -0.51, 0, 0, 0,
      { transparent: true, opacity: 0.55 });
  }
  for (let i = 0; i < 4; i++) k.B(a.root, 0.07, 1.62, 0.07, BLUE_D, -1.22 + i * 0.815, 1.28, -0.52);
  k.B(a.root, 2.5, 0.09, 0.08, BLUE_D, 0, 0.48, -0.52);
  k.B(a.root, 2.5, 0.09, 0.08, BLUE_D, 0, 2.08, -0.52);
  // kaca samping kiri
  k.B(a.root, 0.035, 1.55, 0.95, 0xbfe6f5, -1.22, 1.28, 0, 0, 0, 0, GLASS);
  k.B(a.root, 0.07, 0.09, 1.05, BLUE_D, -1.22, 0.48, 0);
  // panel iklan kanan: kotak lampu + poster gunung/matahari prosedural
  const ad = k.group(a.root, 1.22, 1.25, 0);
  k.B(ad, 0.12, 1.7, 1.05, BLUE_D, 0, 0, 0);
  const poster = k.B(ad, 0.05, 1.5, 0.88, 0xfdf6e3, 0.05, 0, 0, 0, 0, 0,
    { emissive: 0xfff2cc, emissiveIntensity: 0.35 });
  k.sphere(ad, 0.14, 0xf59e0b, 0.09, 0.42, -0.22, { sx: 0.35, emissive: 0xf59e0b, emissiveIntensity: 0.5 });
  k.prismYZ(ad, [[-0.4, -0.55], [-0.05, 0.05], [0.3, -0.55]], 0.05, 0x386641).position.x = 0.09;
  k.prismYZ(ad, [[-0.05, -0.55], [0.28, -0.08], [0.42, -0.55]], 0.05, 0x5da244).position.x = 0.1;
  k.B(ad, 0.04, 0.14, 0.7, BLUE, 0.09, 0.62, 0);
  k.B(ad, 0.04, 0.07, 0.55, 0x94a3b8, 0.09, -0.66, 0);
  // bangku slat + sandaran + kaki besi
  for (let i = 0; i < 3; i++) {
    k.B(a.root, 2.05, 0.055, 0.13, WOOD_L, -0.1, 0.62, -0.32 + i * 0.16);
  }
  for (let i = 0; i < 2; i++) {
    k.B(a.root, 2.05, 0.13, 0.05, WOOD_L, -0.1, 0.88 + i * 0.22, -0.45 - i * 0.03, -0.12, 0, 0);
  }
  for (const sx of [-0.95, 0.05, 0.85]) {
    k.B(a.root, 0.09, 0.55, 0.09, 0x334155, sx, 0.36, -0.08);
    k.B(a.root, 0.09, 0.55, 0.09, 0x334155, sx, 0.36, -0.4);
    k.B(a.root, 0.12, 0.06, 0.5, 0x334155, sx, 0.12, -0.24);
    k.bar(a.root, [sx, 0.6, -0.42], [sx, 1.05, -0.5], 0.06, 0x334155, true);
  }
  // papan jadwal di kaca + tempat sampah kecil
  k.B(a.root, 0.42, 0.58, 0.04, 0xf8fafc, -0.82, 1.5, -0.47);
  k.B(a.root, 0.42, 0.12, 0.045, BLUE, -0.82, 1.72, -0.47);
  for (let i = 0; i < 5; i++) k.B(a.root, 0.34, 0.035, 0.045, 0x94a3b8, -0.82, 1.56 - i * 0.09, -0.47);
  k.C(a.root, 0.17, 0.14, 0.48, 10, 0x15803d, 0.98, 0.33, 0.42);
  k.C(a.root, 0.18, 0.18, 0.06, 10, 0x166534, 0.98, 0.6, 0.42);
  k.B(a.root, 0.2, 0.05, 0.05, 0xf8fafc, 0.98, 0.45, 0.58);
  // lampu strip bawah atap
  const strip = k.B(a.root, 2.2, 0.045, 0.12, 0xfff3c4, 0, 2.14, 0.1, 0, 0, 0,
    { emissive: 0xffd27a, emissiveIntensity: 1.5 });
  // papan rute gantung berayun di fascia
  const signPivot = k.group(a.root, -0.95, 2.16, 0.72);
  k.C(signPivot, 0.018, 0.018, 0.22, 5, STEEL, -0.14, -0.11, 0);
  k.C(signPivot, 0.018, 0.018, 0.22, 5, STEEL, 0.14, -0.11, 0);
  k.B(signPivot, 0.52, 0.4, 0.05, 0xf8fafc, 0, -0.42, 0);
  k.B(signPivot, 0.52, 0.13, 0.055, BLUE, 0, -0.28, 0);
  // ikon bus sederhana dari balok
  k.B(signPivot, 0.34, 0.17, 0.06, BLUE_D, 0, -0.5, 0.01);
  k.B(signPivot, 0.3, 0.07, 0.065, 0xbfe6f5, 0, -0.46, 0.01);
  for (const wx of [-0.11, 0.11]) k.C(signPivot, 0.04, 0.04, 0.07, 8, DARK, wx, -0.6, 0.01, Math.PI / 2, 0, 0);

  a.seekTo = (t) => {
    signPivot.rotation.z = 0.09 * Math.sin(t * 1.45);
    signPivot.rotation.x = 0.05 * Math.sin(t * 1.1 + 0.7);
    strip.material.emissiveIntensity = 1.4 + 0.35 * Math.sin(t * 2.0);
    poster.material.emissiveIntensity = 0.32 + 0.14 * Math.sin(t * 1.3 + 1.0);
  };
  a.seekTo(0);
  return a;
}

// =====================================================================
// 19. MAILBOX POST — tiang kayu, kotak biru atap lengkung, pintu depan,
//     bendera merah naik-turun, surat menyembul. Native 0.28x1.05x0.45, 0x2563eb.
// =====================================================================
function buildMailbox() {
  const a = wrapper('mailbox_post', 'municipal');
  const k = kit(a.id);
  const BLUE = 0x2563eb, BLUE_D = 0x1d4ed8;
  // tiang + lengan silang + penyangga diagonal + alas batu
  k.B(a.root, 0.13, 0.72, 0.13, WOOD, 0, 0.36, -0.05);
  k.B(a.root, 0.16, 0.1, 0.62, WOOD, 0, 0.7, 0.02);
  k.bar(a.root, [0, 0.4, -0.05], [0, 0.68, 0.24], 0.07, WOOD);
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * TAU;
    k.rock(a.root, 0.09, 0x9a8f7d, Math.cos(ang) * 0.2, 0.06, -0.05 + Math.sin(ang) * 0.2, { scaleY: 0.6 });
  }
  // tabung koran di bawah kotak
  k.C(a.root, 0.085, 0.085, 0.42, 10, 0xf1f5f9, 0, 0.58, 0.02, Math.PI / 2, 0, 0);
  k.C(a.root, 0.07, 0.07, 0.05, 10, 0xfacc15, 0, 0.58, 0.24, Math.PI / 2, 0, 0);
  // badan kotak: dinding + atap setengah silinder
  const boxG = k.group(a.root, 0, 0.75, 0.02);
  k.B(boxG, 0.34, 0.26, 0.52, BLUE, 0, 0.13, 0, 0, 0, 0, { shadeVariance: 0.05 });
  const roofGeo = new THREE.CylinderGeometry(0.175, 0.175, 0.52, 12, 1, false, 0, Math.PI);
  const roof = makeFacetedMesh(roofGeo, BLUE, { seed: k.seed(), roughness: 0.6, metalness: 0.15, shadeVariance: 0.05 });
  roof.rotation.set(Math.PI / 2, 0, Math.PI / 2);
  roof.position.set(0, 0.26, 0);
  boxG.add(roof);
  k.B(boxG, 0.36, 0.05, 0.54, BLUE_D, 0, 0.015, 0);
  // rusuk penguat samping + plat nomor rumah
  for (const sx of [-1, 1]) {
    k.B(boxG, 0.03, 0.2, 0.44, BLUE_D, sx * 0.175, 0.14, 0);
    k.B(boxG, 0.035, 0.13, 0.3, 0xf8fafc, sx * 0.185, 0.16, 0.02);
    for (let i = 0; i < 3; i++) {
      k.B(boxG, 0.04, 0.07, 0.045, BLUE_D, sx * 0.19, 0.16, -0.07 + i * 0.09);
    }
  }
  // pintu depan lengkung + engsel + gagang + latch
  const door = k.group(boxG, 0, 0.02, 0.27);
  k.B(door, 0.32, 0.26, 0.045, BLUE_D, 0, 0.12, 0.01);
  const doorTopGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.045, 12, 1, false, 0, Math.PI);
  const doorTop = makeFacetedMesh(doorTopGeo, BLUE_D, { seed: k.seed(), roughness: 0.6, metalness: 0.15 });
  doorTop.rotation.set(0, 0, 0);
  doorTop.position.set(0, 0.25, 0.01);
  doorTop.rotation.x = Math.PI / 2;
  doorTop.rotation.z = Math.PI / 2;
  door.add(doorTop);
  k.B(door, 0.2, 0.05, 0.04, 0xd8dee6, 0, 0.3, 0.05, 0, 0, 0, { metalness: 0.4, roughness: 0.4 });
  k.torus(door, 0.045, 0.013, 0x94a3b8, 0, 0.22, 0.06, 0.4, 0, 0, { metalness: 0.5, roughness: 0.4 });
  for (const hx of [-0.1, 0.1]) k.C(door, 0.025, 0.025, 0.09, 6, STEEL, hx, 0.0, 0.02, 0, 0, Math.PI / 2);
  // surat menyembul dari celah pintu (berayun sangat halus)
  const letter = k.group(boxG, 0.05, 0.3, 0.3);
  k.B(letter, 0.2, 0.13, 0.015, 0xffffff, 0, 0.05, 0.03, -0.35, 0.12, 0);
  k.B(letter, 0.05, 0.05, 0.02, 0xef4444, 0.06, 0.09, 0.045, -0.35, 0.12, 0);
  // bendera sinyal merah di sisi kanan, pivot berputar naik-turun
  k.C(boxG, 0.04, 0.04, 0.05, 8, STEEL, 0.19, 0.18, 0.18, 0, 0, Math.PI / 2);
  const flag = k.group(boxG, 0.21, 0.18, 0.18);
  k.B(flag, 0.03, 0.34, 0.045, 0xdc2626, 0, 0.17, 0);
  k.B(flag, 0.035, 0.16, 0.14, 0xef4444, 0, 0.36, 0.045);
  k.sphere(flag, 0.035, 0xb91c1c, 0, 0.0, 0);
  grassTuft(k, a.root, 0.32, 0.28, 1.0);
  flowerPatch(k, a.root, -0.34, 0.22, 0xa78bfa);

  const keys = [[0, [1.45]], [0.18, [1.45]], [0.34, [0.08]], [0.68, [0.08]], [0.84, [1.45]], [1, [1.45]]];
  a.seekTo = (t) => {
    const [ang] = keyLerp(keys, fracOf(t, 7.5));
    flag.rotation.x = ang; // 1.45 = turun ke depan, 0.08 = tegak naik
    letter.rotation.z = 0.04 * Math.sin(t * 1.9);
    letter.position.y = 0.3 + 0.008 * Math.sin(t * 1.9 + 0.8);
  };
  a.seekTo(0);
  return a;
}

// =====================================================================
// 20. PARK BENCH — slat kayu dudukan+sandaran, rangka besi cor berscroll,
//     baut. Native 1.55x0.78x0.58, 0xb45309. Statis jujur.
// =====================================================================
function buildParkBench() {
  const a = wrapper('park_bench', 'municipal');
  const k = kit(a.id);
  const SLAT = 0xb45309;
  // hamparan kerikil taman
  k.B(a.root, 1.85, 0.05, 0.95, 0xa99a80, 0, 0.025, 0, 0, 0, 0, { jitter: 0.012 });
  for (let i = 0; i < 18; i++) {
    k.rock(a.root, 0.035 + k.rng() * 0.03, 0xbfb096, -0.85 + k.rng() * 1.7, 0.055, -0.42 + k.rng() * 0.84,
      { scaleY: 0.55 });
  }
  // rangka besi cor dua sisi: kaki, sandaran tangan melengkung, scroll
  for (const sx of [-1, 1]) {
    const x = sx * 0.7;
    k.B(a.root, 0.09, 0.48, 0.1, 0x2f3a2e, x, 0.29, 0.22);
    k.B(a.root, 0.09, 0.85, 0.1, 0x2f3a2e, x, 0.47, -0.24, -0.1, 0, 0);
    k.B(a.root, 0.13, 0.06, 0.62, 0x2f3a2e, x, 0.08, 0);
    // sandaran tangan busur segmen
    const armPts = [];
    for (let i = 0; i <= 6; i++) {
      const u = i / 6;
      armPts.push([x, 0.68 + 0.07 * Math.sin(u * Math.PI), lerp(-0.26, 0.3, u)]);
    }
    k.polyline(a.root, armPts, 0.075, 0x37452f, true);
    k.sphere(a.root, 0.055, 0x37452f, x, 0.7, 0.31);
    k.bar(a.root, [x, 0.66, 0.24], [x, 0.46, 0.22], 0.055, 0x2f3a2e, true);
    // scroll lingkaran di bawah sandaran tangan
    k.torus(a.root, 0.11, 0.028, 0x37452f, x, 0.42, 0.02, 0, Math.PI / 2, 0);
    k.torus(a.root, 0.06, 0.022, 0x37452f, x, 0.42, 0.02, 0, Math.PI / 2, 0);
    k.bar(a.root, [x, 0.48, -0.2], [x, 0.42, -0.08], 0.045, 0x2f3a2e, true);
  }
  // palang penghubung antar rangka
  k.C(a.root, 0.03, 0.03, 1.4, 7, 0x2f3a2e, 0, 0.22, 0.2, 0, 0, Math.PI / 2);
  // slat dudukan 4 + slat sandaran 3 melengkung mengikuti punggung
  for (let i = 0; i < 4; i++) {
    k.B(a.root, 1.52, 0.05, 0.115, i % 2 ? SLAT : 0xa34d0c, 0, 0.5, -0.17 + i * 0.14, 0, 0, 0,
      { shadeVariance: 0.07 });
  }
  for (let i = 0; i < 3; i++) {
    k.B(a.root, 1.52, 0.13, 0.045, i % 2 ? 0xa34d0c : SLAT, 0, 0.68 + i * 0.145, -0.27 - i * 0.035,
      -0.14, 0, 0, { shadeVariance: 0.07 });
  }
  // baut slat ke rangka
  for (const sx of [-0.7, 0.7]) {
    for (let i = 0; i < 4; i++) {
      k.C(a.root, 0.022, 0.022, 0.03, 6, 0x1e293b, sx, 0.535, -0.17 + i * 0.14);
    }
    for (let i = 0; i < 3; i++) {
      k.C(a.root, 0.022, 0.022, 0.03, 6, 0x1e293b, sx, 0.68 + i * 0.145, -0.245 - i * 0.035, Math.PI / 2, 0, 0);
    }
  }
  grassTuft(k, a.root, -0.95, 0.42, 1.0);
  flowerPatch(k, a.root, 0.95, -0.4, 0xf472b6);
  return a;
}

// =====================================================================
// 21. WOODEN FENCE SEGMENT — picket berujung runcing, rel, tiang bertopi,
//     paku, rumput/bunga alas. Native 2.2x1.35x0.14, 0xd97706. Statis.
// =====================================================================
function buildWoodenFence() {
  const a = wrapper('wooden_fence_segment', 'municipal');
  const k = kit(a.id);
  const PICKET = 0xd97706;
  // rel horizontal belakang
  for (const ry of [0.38, 0.98]) {
    k.B(a.root, 2.24, 0.13, 0.05, WOOD, 0, ry, -0.055);
  }
  // picket: papan + ujung runcing prisma, tinggi/condong bervariasi halus
  const n = 11;
  for (let i = 0; i < n; i++) {
    const x = -1.02 + i * 0.204;
    const hVar = 1.18 + ((i * 37) % 5) * 0.022;
    const lean = i === 7 ? 0.045 : (k.rng() - 0.5) * 0.016;
    const g = k.group(a.root, x, 0, 0, 0, 0, lean);
    k.B(g, 0.155, hVar, 0.045, i % 3 ? PICKET : 0xc2700a, 0, hVar / 2 + 0.04, 0, 0, 0, 0,
      { shadeVariance: 0.08, jitter: 0.004 });
    k.prismXY(g, [[-0.078, hVar + 0.04], [0.078, hVar + 0.04], [0, hVar + 0.19]], 0.045,
      i % 3 ? PICKET : 0xc2700a);
    // serat kayu + mata kayu + paku ke rel
    k.B(g, 0.025, hVar * 0.8, 0.02, 0xb45309, -0.035, hVar / 2 + 0.04, 0.028);
    if (i % 3 === 1) k.C(g, 0.028, 0.028, 0.025, 7, 0x7c4a12, 0.03, 0.55 + (i % 4) * 0.14, 0.03, Math.PI / 2, 0, 0);
    for (const ry of [0.38, 0.98]) {
      k.C(g, 0.016, 0.016, 0.03, 6, 0x475569, 0, ry, 0.035, Math.PI / 2, 0, 0);
    }
  }
  // tiang ujung + tengah bertopi piramida
  for (const px of [-1.14, 1.14]) {
    k.B(a.root, 0.16, 1.3, 0.16, WOOD, px, 0.65, -0.02, 0, 0, 0, { jitter: 0.006 });
    k.B(a.root, 0.22, 0.07, 0.22, WOOD_L, px, 1.33, -0.02);
    k.cone(a.root, 0.17, 0.16, 4, WOOD, px, 1.44, -0.02, 0, Math.PI / 4, 0);
    k.sphere(a.root, 0.045, WOOD_L, px, 1.55, -0.02);
  }
  // tanah + rumput + bunga sepanjang alas
  k.B(a.root, 2.5, 0.07, 0.42, 0x6b4f2a, 0, 0.035, 0.05, 0, 0, 0, { jitter: 0.015 });
  for (let i = 0; i < 6; i++) grassTuft(k, a.root, -1.05 + i * 0.42, 0.24, 0.95);
  flowerPatch(k, a.root, -0.62, 0.3, 0xef4444);
  flowerPatch(k, a.root, 0.55, 0.3, 0xfacc15);
  return a;
}

// =====================================================================
// 22. STONE GARDEN WALL — batu susun berlapis, capstone, lumut, pilar
//     ujung, tanaman di atas. Native 2.2x0.75x0.42, 0x78716c. Statis.
// =====================================================================
function buildStoneWall() {
  const a = wrapper('stone_garden_wall', 'municipal');
  const k = kit(a.id);
  const STONES = [0x78716c, 0x8a8178, 0x6e655c, 0x948a7d, 0x7d7469];
  // inti mortar gelap di belakang batu muka
  k.B(a.root, 2.2, 0.72, 0.3, 0x57504a, 0, 0.36, -0.04, 0, 0, 0, { jitter: 0.01 });
  // batu muka berlapis selang-seling (rock pipih)
  const rows = 4;
  for (let r = 0; r < rows; r++) {
    const y = 0.13 + r * 0.175;
    const offset = (r % 2) * 0.19;
    for (let i = 0; i < 6; i++) {
      const x = -0.95 + i * 0.38 + offset;
      if (x > 1.05) continue;
      const rad = 0.17 + k.rng() * 0.045;
      const st = k.rock(a.root, rad, STONES[(r * 3 + i) % STONES.length], x, y, 0.13,
        { scaleX: 1.25, scaleY: 0.62, scaleZ: 0.55, jitter: rad * 0.12 });
      st.rotation.z = (k.rng() - 0.5) * 0.14;
      // batu belakang lebih jarang terlihat dari atas
      if (i % 2 === 0) {
        k.rock(a.root, rad * 0.92, STONES[(r + i + 2) % STONES.length], x + 0.1, y, -0.2,
          { scaleX: 1.2, scaleY: 0.6, scaleZ: 0.5, jitter: rad * 0.12 });
      }
    }
  }
  // lumut di celah batu
  for (let i = 0; i < 12; i++) {
    k.rock(a.root, 0.05 + k.rng() * 0.04, i % 2 ? 0x4c7a34 : 0x65a30d,
      -1.05 + k.rng() * 2.1, 0.1 + k.rng() * 0.55, 0.24, { scaleY: 0.45, scaleZ: 0.4 });
  }
  // capstone slab rata berderet
  for (let i = 0; i < 5; i++) {
    k.B(a.root, 0.46, 0.09, 0.52, i % 2 ? 0x948a7d : 0x8a8178, -0.88 + i * 0.45, 0.79, 0,
      0, (k.rng() - 0.5) * 0.05, (k.rng() - 0.5) * 0.03, { jitter: 0.008 });
  }
  // pilar ujung kanan + bola batu
  k.B(a.root, 0.4, 0.85, 0.46, 0x6e655c, 1.28, 0.425, 0, 0, 0, 0, { jitter: 0.012 });
  for (let r = 0; r < 4; r++) {
    k.rock(a.root, 0.16, STONES[r % STONES.length], 1.28, 0.16 + r * 0.22, 0.24,
      { scaleX: 1.15, scaleY: 0.65, scaleZ: 0.5 });
  }
  k.B(a.root, 0.5, 0.09, 0.56, 0x948a7d, 1.28, 0.89, 0);
  k.sphere(a.root, 0.15, 0x8a8178, 1.28, 1.07, 0, { sy: 0.92 });
  // tanah + tanaman di belakang atas dinding
  k.B(a.root, 2.3, 0.5, 0.3, 0x6b4f2a, 0, 0.55, -0.42, 0, 0, 0, { jitter: 0.015 });
  for (const [px, pr] of [[-0.8, 0.3], [-0.15, 0.38], [0.55, 0.3]]) {
    k.rock(a.root, pr, LEAF, px, 0.92, -0.42, { scaleY: 0.75 });
    k.rock(a.root, pr * 0.6, LEAF_L, px + pr * 0.5, 1.04, -0.36, { scaleY: 0.8 });
  }
  flowerPatch(k, a.root, -0.45, 0.38, 0xa78bfa);
  grassTuft(k, a.root, 0.75, 0.4, 1.05);
  grassTuft(k, a.root, -1.15, 0.35, 0.95);
  return a;
}

// =====================================================================
// 23. WATER TOWER TANK — tangki biru berpanel, catwalk + railing, kaki
//     lattice bersilang, tangga berkandang, beacon berkedip, gauge level,
//     tetesan overflow. Native 2.4x5.2x2.4, 0x38bdf8.
// =====================================================================
function buildWaterTower() {
  const a = wrapper('water_tower_tank', 'municipal');
  const k = kit(a.id);
  const TANK = 0x38bdf8, TANK_D = 0x0284c7, FRAME = 0x64748b;
  const legTop = 3.05, legBotR = 1.02, legTopR = 0.78;
  const legPt = (sx, sz, y) => {
    const u = y / legTop;
    const r = lerp(legBotR, legTopR, u);
    return [sx * r * 0.7071, y, sz * r * 0.7071];
  };
  // footing beton + kaki lattice + brace silang antar kaki
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (const [sx, sz] of corners) {
    const foot = legPt(sx, sz, 0);
    k.B(a.root, 0.42, 0.3, 0.42, 0xb6c2d1, foot[0], 0.15, foot[2]);
    k.bar(a.root, legPt(sx, sz, 0.22), legPt(sx, sz, legTop), 0.13, FRAME);
    k.bar(a.root, legPt(sx, sz, 0.22), [0, 0.35, 0], 0.06, FRAME, true);
  }
  for (let side = 0; side < 4; side++) {
    const [ax, az] = corners[side];
    const [bx, bz] = corners[(side + 1) % 4];
    for (const [y0, y1] of [[0.35, 1.55], [1.55, 2.9]]) {
      k.bar(a.root, legPt(ax, az, y0), legPt(bx, bz, y1), 0.055, FRAME, true);
      k.bar(a.root, legPt(bx, bz, y0), legPt(ax, az, y1), 0.055, FRAME, true);
      k.bar(a.root, legPt(ax, az, y1), legPt(bx, bz, y1), 0.06, FRAME, true);
    }
  }
  // pipa riser tengah + katup + pipa overflow samping
  k.C(a.root, 0.14, 0.16, 3.3, 11, 0x94a3b8, 0, 1.65, 0, 0, 0, 0, { metalness: 0.3, roughness: 0.5 });
  k.torus(a.root, 0.17, 0.04, 0x64748b, 0, 0.7, 0, Math.PI / 2, 0, 0);
  k.torus(a.root, 0.17, 0.04, 0x64748b, 0, 1.9, 0, Math.PI / 2, 0, 0);
  const valve = k.group(a.root, 0.24, 0.85, 0);
  k.C(valve, 0.05, 0.05, 0.18, 7, STEEL, 0, 0, 0, 0, 0, Math.PI / 2);
  k.torus(valve, 0.13, 0.03, 0xdc2626, 0.14, 0, 0, 0, Math.PI / 2, 0);
  for (let i = 0; i < 3; i++) {
    k.bar(valve, [0.14, 0, 0], [0.14, Math.cos(i * 2.1) * 0.13, Math.sin(i * 2.1) * 0.13], 0.035, 0xdc2626, true);
  }
  k.bar(a.root, [0.85, 4.35, 0.35], [0.95, 1.1, 0.45], 0.09, 0x94a3b8, true);
  k.bar(a.root, [0.95, 1.1, 0.45], [1.05, 0.95, 0.5], 0.09, 0x94a3b8, true);
  // tangki: hopper bawah, badan berpanel, cincin rivet, atap kerucut
  k.cone(a.root, 1.02, 0.62, 14, TANK_D, 0, 3.32, 0, Math.PI, 0, 0, { shadeVariance: 0.05 });
  k.C(a.root, 1.04, 1.04, 1.28, 16, TANK, 0, 4.27, 0, 0, 0, 0, { shadeVariance: 0.05, roughness: 0.55, metalness: 0.15 });
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * TAU;
    k.B(a.root, 0.045, 1.24, 0.045, TANK_D, Math.cos(ang) * 1.045, 4.27, Math.sin(ang) * 1.045, 0, -ang, 0);
  }
  for (const ry of [3.72, 4.27, 4.82]) {
    k.torus(a.root, 1.05, 0.03, TANK_D, 0, ry, 0, Math.PI / 2, 0, 0);
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * TAU + ry;
      k.sphere(a.root, 0.026, 0xe0f2fe, Math.cos(ang) * 1.06, ry, Math.sin(ang) * 1.06);
    }
  }
  // logo lingkaran putih + garis gelombang (tanpa teks)
  k.C(a.root, 0.34, 0.34, 0.05, 16, 0xf8fafc, 0, 4.38, 1.03, Math.PI / 2, 0, 0);
  k.torus(a.root, 0.24, 0.045, TANK_D, 0, 4.38, 1.06, 0, 0, 0);
  k.sphere(a.root, 0.1, TANK, 0, 4.42, 1.07, { sz: 0.4, sy: 1.25 });
  k.cone(a.root, 1.14, 0.55, 16, TANK_D, 0, 5.18, 0, 0, 0, 0, { shadeVariance: 0.06 });
  k.C(a.root, 0.16, 0.2, 0.18, 10, 0x64748b, 0, 5.5, 0);
  const beacon = k.sphere(a.root, 0.075, 0xf87171, 0, 5.66, 0,
    { emissive: 0xef4444, emissiveIntensity: 1.5 });
  k.C(a.root, 0.02, 0.02, 0.3, 5, STEEL, 0.3, 5.55, 0);
  // catwalk melingkar + railing dua rel + tiang
  k.C(a.root, 1.28, 1.28, 0.07, 20, 0x475569, 0, 3.62, 0);
  k.C(a.root, 1.3, 1.3, 0.04, 20, 0x334155, 0, 3.57, 0);
  for (let i = 0; i < 14; i++) {
    const ang = (i / 14) * TAU;
    k.C(a.root, 0.024, 0.024, 0.62, 6, FRAME, Math.cos(ang) * 1.24, 3.97, Math.sin(ang) * 1.24);
    k.bar(a.root, [Math.cos(ang) * 0.8, 3.15, Math.sin(ang) * 0.8],
      [Math.cos(ang) * 1.24, 3.58, Math.sin(ang) * 1.24], 0.045, FRAME, true);
  }
  k.torus(a.root, 1.24, 0.028, FRAME, 0, 4.28, 0, Math.PI / 2, 0, 0);
  k.torus(a.root, 1.24, 0.022, FRAME, 0, 3.97, 0, Math.PI / 2, 0, 0);
  // tangga berkandang di sisi depan-kanan
  const ladder = k.group(a.root, 0.78, 0, 0.62, 0, Math.PI / 4, 0);
  for (const sx of [-1, 1]) k.B(ladder, 0.055, 3.65, 0.055, FRAME, sx * 0.19, 1.95, 0);
  for (let i = 0; i < 12; i++) {
    k.C(ladder, 0.024, 0.024, 0.38, 6, 0x94a3b8, 0, 0.35 + i * 0.3, 0, 0, 0, Math.PI / 2);
  }
  for (let i = 0; i < 5; i++) {
    k.torus(ladder, 0.34, 0.025, 0xf59e0b, 0, 1.15 + i * 0.62, 0.14, 0, 0, 0);
  }
  for (const sx of [-1, 1]) k.bar(ladder, [sx * 0.34, 1.15, 0.14], [sx * 0.34, 3.65, 0.14], 0.04, 0xf59e0b, true);
  // papan gauge level + indikator pelampung bergerak
  k.B(a.root, 0.2, 1.5, 0.06, 0xf8fafc, -0.62, 1.55, 0.72, 0, Math.PI / 4, 0);
  for (let i = 0; i < 6; i++) {
    k.B(a.root, 0.13, 0.035, 0.07, i % 2 ? 0x94a3b8 : TANK_D, -0.62, 0.95 + i * 0.24, 0.72, 0, Math.PI / 4, 0);
  }
  const gaugeFloat = k.B(a.root, 0.24, 0.09, 0.1, 0xef4444, -0.62, 1.5, 0.74, 0, Math.PI / 4, 0,
    { emissive: 0xdc2626, emissiveIntensity: 0.35 });
  // tetesan overflow + genangan kecil
  const drip = k.sphere(a.root, 0.04, 0x7dd3fc, 1.05, 0.9, 0.5,
    { transparent: true, opacity: 0.9, sy: 1.5, castShadow: false });
  k.C(a.root, 0.34, 0.4, 0.02, 12, 0x38bdf8, 1.08, 0.015, 0.52, 0, 0, 0,
    { transparent: true, opacity: 0.45, emissive: 0x0284c7, emissiveIntensity: 0.2, castShadow: false });
  grassTuft(k, a.root, -1.25, 0.85, 1.1);
  flowerPatch(k, a.root, 1.3, -0.7, 0x38bdf8);

  a.seekTo = (t) => {
    beacon.material.emissiveIntensity = (Math.sin(t * 2.6) > 0.35) ? 2.4 : 0.3;
    const bs = (Math.sin(t * 2.6) > 0.35) ? 1.25 : 0.9;
    beacon.scale.set(bs, bs, bs);
    gaugeFloat.position.y = 1.5 + 0.42 * Math.sin(t * 0.45);
    const u = fracOf(t, 3.4);
    drip.position.y = 0.92 - 0.86 * u * u;
    const ds = u > 0.94 ? 0.01 : 1;
    drip.scale.set(ds, ds * 1.5, ds);
  };
  a.seekTo(0);
  return a;
}

// =====================================================================
// 24. COMMUNITY SUBSTATION BOX — kabinet padmount hijau, pintu berengsel,
//     louver, kipas pendingin berputar, tanda bahaya, conduit.
//     Native 1.35x1.15x1.15, 0x15803d.
// =====================================================================
function buildSubstationBox() {
  const a = wrapper('community_substation_box', 'municipal');
  const k = kit(a.id);
  const GREEN = 0x15803d, GREEN_D = 0x166534;
  const body = k.group(a.root, 0, 0, 0);
  // plinth beton + badan kabinet berpanel
  k.B(body, 1.5, 0.16, 1.3, 0xb6c2d1, 0, 0.08, 0, 0, 0, 0, { jitter: 0.008 });
  k.B(body, 1.35, 1.02, 1.15, GREEN, 0, 0.67, 0, 0, 0, 0, { shadeVariance: 0.05 });
  k.B(body, 1.42, 0.07, 1.22, GREEN_D, 0, 1.21, 0);
  k.B(body, 1.3, 0.06, 1.1, 0x14532d, 0, 1.27, 0, 0.04, 0, 0);
  // pintu depan dua daun: frame timbul, engsel, gagang, kunci
  for (const sx of [-1, 1]) {
    k.B(body, 0.6, 0.88, 0.05, GREEN_D, sx * 0.325, 0.67, 0.59);
    k.B(body, 0.48, 0.74, 0.04, GREEN, sx * 0.325, 0.67, 0.615, 0, 0, 0, { shadeVariance: 0.06 });
    for (const hy of [0.38, 0.96]) {
      k.C(body, 0.032, 0.032, 0.13, 7, 0x334155, sx * 0.65, hy, 0.6);
    }
    k.B(body, 0.05, 0.2, 0.06, 0xd8dee6, sx * 0.09, 0.67, 0.65, 0, 0, 0, { metalness: 0.45, roughness: 0.35 });
    k.C(body, 0.04, 0.04, 0.05, 8, 0xd9a441, sx * 0.09, 0.5, 0.64, Math.PI / 2, 0, 0,
      { metalness: 0.5, roughness: 0.35 });
  }
  // tanda bahaya kuning segitiga + plat label
  k.B(body, 0.34, 0.4, 0.03, 0xfacc15, -0.325, 0.88, 0.645);
  const tri = k.prismXY(body, [[-0.1, -0.09], [0.1, -0.09], [0, 0.11]], 0.03, DARK);
  tri.position.set(-0.325, 0.9, 0.66);
  k.B(body, 0.3, 0.16, 0.03, 0xf8fafc, 0.325, 0.92, 0.645);
  for (let i = 0; i < 3; i++) k.B(body, 0.24, 0.03, 0.035, 0x94a3b8, 0.325, 0.97 - i * 0.05, 0.645);
  const statusLight = k.sphere(body, 0.04, 0x4ade80, 0.52, 1.08, 0.62,
    { emissive: 0x22c55e, emissiveIntensity: 1.3 });
  // louver ventilasi sisi kiri + belakang
  for (let i = 0; i < 6; i++) {
    k.B(body, 0.04, 0.055, 0.8, GREEN_D, -0.69, 0.42 + i * 0.11, 0, 0, 0, 0.5);
    k.B(body, 0.8, 0.055, 0.04, GREEN_D, 0, 0.42 + i * 0.11, -0.59, 0.5, 0, 0);
  }
  // kipas pendingin sisi kanan: ring, bilah berputar, grille jeruji
  const fanG = k.group(body, 0.69, 0.72, 0);
  k.torus(fanG, 0.3, 0.045, GREEN_D, 0, 0, 0, 0, Math.PI / 2, 0);
  k.C(fanG, 0.29, 0.29, 0.04, 16, 0x0f2e1a, -0.02, 0, 0, 0, 0, Math.PI / 2);
  const blades = k.group(fanG, 0.02, 0, 0);
  k.sphere(blades, 0.09, 0x475569, 0, 0, 0, { sx: 0.6 });
  for (let i = 0; i < 5; i++) {
    const bg = k.group(blades, 0, 0, 0, (i / 5) * TAU, 0, 0);
    k.B(bg, 0.03, 0.24, 0.13, 0x94a3b8, 0, 0.17, 0, 0.5, 0, 0, { metalness: 0.3, roughness: 0.5 });
  }
  for (let i = 0; i < 5; i++) {
    k.B(fanG, 0.03, 0.62, 0.035, 0x334155, 0.07, 0, -0.24 + i * 0.12);
    k.B(fanG, 0.03, 0.035, 0.62, 0x334155, 0.07, -0.24 + i * 0.12, 0);
  }
  // conduit kabel masuk tanah depan + ground rod + kabel tanah
  for (const cx of [-0.42, -0.14, 0.14, 0.42]) {
    k.bar(body, [cx, 0.3, 0.58], [cx, 0.05, 0.82], 0.09, 0x475569, true);
    k.C(body, 0.06, 0.07, 0.1, 8, 0x334155, cx, 0.32, 0.57);
  }
  k.C(body, 0.025, 0.025, 0.4, 6, 0xb45309, 0.82, 0.2, 0.5, 0, 0, 0.12, { metalness: 0.5, roughness: 0.4 });
  k.bar(body, [0.68, 0.45, 0.45], [0.84, 0.38, 0.5], 0.03, 0xb45309, true);
  // kerikil alas + rumput
  for (let i = 0; i < 14; i++) {
    k.rock(a.root, 0.04 + k.rng() * 0.035, 0xa99a80,
      -0.85 + k.rng() * 1.7, 0.04, 0.72 + k.rng() * 0.3, { scaleY: 0.55 });
  }
  grassTuft(k, a.root, -0.9, -0.55, 1.0);
  grassTuft(k, a.root, 0.95, -0.4, 0.9);

  a.seekTo = (t) => {
    blades.rotation.x = (t * 6.5) % TAU;
    body.position.x = 0.0022 * Math.sin(t * 47); // dengung trafo sangat halus
    statusLight.material.emissiveIntensity = (Math.sin(t * 3.4) > 0.5) ? 2.0 : 0.5;
  };
  a.seekTo(0);
  return a;
}

// =====================================================================
// 25. KITCHEN SINK CABINET — kabinet putih, countertop, basin baja,
//     keran gooseneck berair sesekali, pintu membuka menampakkan pipa.
//     Native 1.1x0.92x0.62, 0xf8fafc.
// =====================================================================
function buildKitchenSink() {
  const a = wrapper('kitchen_sink_cabinet', 'appliance_cutaway');
  const k = kit(a.id);
  const WHITE = 0xf8fafc, CAB = 0xeef2f6;
  // toe-kick + carcass + panel samping
  k.B(a.root, 0.98, 0.12, 0.5, 0x94a3b8, 0, 0.06, -0.03);
  k.B(a.root, 1.1, 0.72, 0.62, CAB, 0, 0.48, 0, 0, 0, 0, { shadeVariance: 0.04 });
  for (const sx of [-1, 1]) {
    k.B(a.root, 0.04, 0.6, 0.5, 0xe2e8f0, sx * 0.56, 0.48, 0);
  }
  // interior gelap + pipa di balik pintu kiri (terlihat saat pintu membuka)
  k.B(a.root, 0.48, 0.58, 0.04, 0x334155, -0.27, 0.44, -0.24);
  k.C(a.root, 0.035, 0.035, 0.42, 8, 0xf1f5f9, -0.18, 0.52, -0.12);
  k.torus(a.root, 0.09, 0.035, 0xe2e8f0, -0.18, 0.3, -0.12, 0, Math.PI / 2, 0);
  k.bar(a.root, [-0.18, 0.3, -0.12], [-0.18, 0.3, -0.3], 0.07, 0xf1f5f9, true);
  k.C(a.root, 0.025, 0.025, 0.5, 7, 0x2563eb, -0.34, 0.45, -0.18);
  k.C(a.root, 0.025, 0.025, 0.5, 7, 0xdc2626, -0.42, 0.45, -0.18);
  k.C(a.root, 0.045, 0.045, 0.06, 8, 0x94a3b8, -0.34, 0.24, -0.18, Math.PI / 2, 0, 0);
  k.B(a.root, 0.3, 0.34, 0.3, 0xfacc15, -0.3, 0.3, 0.08); // kotak deterjen
  k.B(a.root, 0.24, 0.1, 0.24, 0x2563eb, -0.3, 0.42, 0.08);
  // laci atas + gagang
  k.B(a.root, 1.02, 0.16, 0.045, WHITE, 0, 0.76, 0.325);
  k.B(a.root, 0.9, 0.09, 0.03, 0xe2e8f0, 0, 0.76, 0.35);
  k.C(a.root, 0.018, 0.018, 0.34, 6, 0x94a3b8, 0, 0.76, 0.39, 0, 0, Math.PI / 2, { metalness: 0.5, roughness: 0.35 });
  // pintu kanan tetap + pintu kiri berengsel membuka
  function cabinetDoor(parent, x) {
    k.B(parent, 0.5, 0.52, 0.045, WHITE, x, 0, 0);
    k.B(parent, 0.38, 0.4, 0.03, 0xe8eef4, x, 0, 0.03);
    k.sphere(parent, 0.032, 0x94a3b8, x + (x > 0 ? -0.18 : 0.18), 0.16, 0.06,
      { metalness: 0.5, roughness: 0.35 });
  }
  const doorR = k.group(a.root, 0, 0.42, 0.325);
  cabinetDoor(doorR, 0.27);
  const doorPivot = k.group(a.root, -0.52, 0.42, 0.325);
  cabinetDoor(doorPivot, 0.25);
  for (const hy of [0.24, 0.6]) k.C(a.root, 0.022, 0.022, 0.09, 6, STEEL, -0.53, hy, 0.33);
  // countertop batu mengelilingi lubang sink
  const TOP = 0x8a8178;
  k.B(a.root, 1.18, 0.06, 0.16, TOP, 0, 0.87, -0.26, 0, 0, 0, { shadeVariance: 0.06 });
  k.B(a.root, 1.18, 0.06, 0.14, TOP, 0, 0.87, 0.29, 0, 0, 0, { shadeVariance: 0.06 });
  k.B(a.root, 0.24, 0.06, 0.42, TOP, -0.47, 0.87, 0.01, 0, 0, 0, { shadeVariance: 0.06 });
  k.B(a.root, 0.24, 0.06, 0.42, TOP, 0.47, 0.87, 0.01, 0, 0, 0, { shadeVariance: 0.06 });
  for (let i = 0; i < 16; i++) {
    k.B(a.root, 0.03, 0.012, 0.03, i % 2 ? 0xa89c8c : 0x6e655c,
      -0.55 + k.rng() * 1.1, 0.905, (k.rng() > 0.5 ? 0.29 : -0.26) + (k.rng() - 0.5) * 0.08,
      0, k.rng() * 1.5, 0);
  }
  // backsplash ubin
  k.B(a.root, 1.18, 0.34, 0.05, 0xbfe6f5, 0, 1.06, -0.33, 0, 0, 0, { shadeVariance: 0.04, roughness: 0.35 });
  for (let i = 0; i < 6; i++) k.B(a.root, 0.03, 0.32, 0.055, 0xf1f5f9, -0.5 + i * 0.2, 1.06, -0.33);
  k.B(a.root, 1.18, 0.03, 0.055, 0xf1f5f9, 0, 1.06, -0.33);
  // basin baja: dinding dalam, dasar, drain + lubang saringan
  const STEEL_B = 0xb9c6d4;
  k.B(a.root, 0.72, 0.04, 0.44, STEEL_B, 0, 0.9, 0.01, 0, 0, 0, { metalness: 0.45, roughness: 0.35 });
  k.B(a.root, 0.64, 0.03, 0.36, 0x8fa3b5, 0, 0.885, 0.01, 0, 0, 0, { metalness: 0.45, roughness: 0.4 });
  for (const sx of [-1, 1]) {
    k.B(a.root, 0.04, 0.2, 0.4, STEEL_B, sx * 0.32, 0.79, 0.01, 0, 0, sx * 0.12, { metalness: 0.45, roughness: 0.35 });
  }
  k.B(a.root, 0.64, 0.2, 0.04, STEEL_B, 0, 0.79, 0.2, 0.12, 0, 0, { metalness: 0.45, roughness: 0.35 });
  k.B(a.root, 0.64, 0.2, 0.04, STEEL_B, 0, 0.79, -0.18, -0.12, 0, 0, { metalness: 0.45, roughness: 0.35 });
  k.B(a.root, 0.6, 0.035, 0.36, 0xa7b8c9, 0, 0.7, 0.01, 0, 0, 0, { metalness: 0.45, roughness: 0.35 });
  k.C(a.root, 0.07, 0.07, 0.025, 12, 0x64748b, 0, 0.725, 0.01, 0, 0, 0, { metalness: 0.5, roughness: 0.3 });
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * TAU;
    k.C(a.root, 0.012, 0.012, 0.03, 6, 0x1e293b, Math.cos(ang) * 0.04, 0.73, 0.01 + Math.sin(ang) * 0.04);
  }
  // piring + spons + botol sabun
  k.C(a.root, 0.13, 0.09, 0.035, 13, 0xffffff, -0.16, 0.75, 0.06, 0.15, 0, 0.1);
  k.C(a.root, 0.09, 0.07, 0.03, 12, 0x7dd3fc, -0.16, 0.775, 0.06, 0.15, 0, 0.1);
  k.B(a.root, 0.14, 0.05, 0.09, 0xfacc15, 0.44, 0.93, -0.24, 0, 0.3, 0, { jitter: 0.01 });
  k.C(a.root, 0.045, 0.05, 0.17, 9, 0x22c55e, -0.46, 0.99, -0.24);
  k.C(a.root, 0.02, 0.02, 0.07, 7, 0x15803d, -0.46, 1.11, -0.24);
  k.B(a.root, 0.07, 0.09, 0.02, 0xffffff, -0.46, 0.99, -0.19);
  // keran gooseneck: base, leher lengkung segmen, spout, tuas
  const CHROME = { metalness: 0.65, roughness: 0.28, shadeVariance: 0.03 };
  k.C(a.root, 0.055, 0.07, 0.09, 10, 0xd8dee6, 0, 0.945, -0.26, 0, 0, 0, CHROME);
  const neckPts = [];
  for (let i = 0; i <= 9; i++) {
    const u = i / 9;
    const ang = u * Math.PI * 0.92;
    neckPts.push([0, 0.98 + 0.34 * Math.sin(ang) + 0.1 * u, -0.26 + 0.3 * (1 - Math.cos(ang)) * 0.62]);
  }
  k.polyline(a.root, neckPts, 0.055, 0xd8dee6, true, CHROME);
  const spoutY = neckPts[9][1], spoutZ = neckPts[9][2];
  k.C(a.root, 0.042, 0.05, 0.11, 10, 0xc3cedb, 0, spoutY - 0.04, spoutZ, 0, 0, 0, CHROME);
  k.C(a.root, 0.036, 0.036, 0.025, 10, 0x475569, 0, spoutY - 0.1, spoutZ);
  const lever = k.group(a.root, 0.09, 1.0, -0.26);
  k.C(lever, 0.035, 0.035, 0.07, 8, 0xc3cedb, 0, 0, 0, 0, 0, Math.PI / 2, CHROME);
  k.B(lever, 0.2, 0.035, 0.055, 0xd8dee6, 0.12, 0.02, 0, 0, 0, 0, CHROME);
  // aliran air + percikan + riak basin
  const stream = k.C(a.root, 0.026, 0.034, 1, 9, 0x7dd3fc, 0, 1, spoutZ, 0, 0, 0, {
    transparent: true, opacity: 0, emissive: 0x38bdf8, emissiveIntensity: 0.45, castShadow: false,
  });
  const streamTop = spoutY - 0.11, streamBot = 0.74;
  const ripples = [];
  for (let i = 0; i < 3; i++) {
    const m = k.torus(a.root, 0.09, 0.012, 0xbae6fd, 0, 0.745, spoutZ, Math.PI / 2, 0, 0, {
      transparent: true, opacity: 0, emissive: 0x38bdf8, emissiveIntensity: 0.4, castShadow: false,
    });
    ripples.push(m);
  }
  const splashes = [];
  for (let i = 0; i < 10; i++) {
    const m = k.sphere(a.root, 0.02, 0xbae6fd, 0, 0.76, spoutZ, {
      transparent: true, opacity: 0, castShadow: false,
    });
    splashes.push({ m, phase: i / 10, ang: (i / 10) * TAU });
  }

  const doorKeys = [[0, [0]], [0.58, [0]], [0.72, [0.85]], [0.88, [0.85]], [1, [0]]];
  a.seekTo = (t) => {
    const f = fracOf(t, 8.5);
    // air mengalir frac 0.1..0.5, tuas terangkat saat mengalir
    const flow = smooth((f - 0.1) / 0.05) * (1 - smooth((f - 0.45) / 0.05));
    const len = Math.max(0.01, (streamTop - streamBot) * flow);
    stream.scale.set(0.4 + 0.6 * flow, len, 0.4 + 0.6 * flow);
    stream.position.y = streamTop - len / 2;
    stream.material.opacity = 0.8 * flow;
    lever.rotation.z = 0.55 * flow;
    for (let i = 0; i < ripples.length; i++) {
      const u = fracOf(t * 0.9 + i / 3, 1);
      const s = 0.5 + u * 1.9;
      ripples[i].scale.set(s, s, 1);
      ripples[i].material.opacity = 0.65 * flow * (1 - u);
    }
    for (const s of splashes) {
      const u = fracOf(t * 2.2 + s.phase, 1);
      s.m.position.set(
        Math.cos(s.ang) * 0.09 * u,
        0.75 + 0.09 * Math.sin(Math.PI * u),
        spoutZ + Math.sin(s.ang) * 0.09 * u,
      );
      const sc = Math.max(0.01, flow) * (0.6 + u * 0.7);
      s.m.scale.set(sc, sc, sc);
      s.m.material.opacity = 0.85 * flow * (1 - u * 0.6);
    }
    const [doorU] = keyLerp(doorKeys, f);
    doorPivot.rotation.y = -doorU;
  };
  a.seekTo(0);
  return a;
}

// =====================================================================
export const DETAIL_VILLAGE_A = {
  suburban_house_exterior: buildSuburbanHouse,
  house_cross_section_shell: buildHouseCrossSection,
  pitched_roof_assembly: buildPitchedRoof,
  foundation_basement_cutaway: buildFoundationBasement,
  chimney_flue_stack: buildChimneyFlue,
  solar_roof_array: buildSolarArray,
  garage_door_unit: buildGarageDoor,
  porch_steps_railing: buildPorchSteps,
  asphalt_road_segment: buildAsphaltRoad,
  sidewalk_curb_segment: buildSidewalkCurb,
  crosswalk_marking: buildCrosswalk,
  utility_pole_transformer: buildUtilityPole,
  overhead_power_lines: buildOverheadLines,
  street_lamp_post: buildStreetLamp,
  fire_hydrant: buildFireHydrant,
  storm_drain_grate: buildStormDrain,
  manhole_cover_open: buildManholeOpen,
  bus_stop_shelter: buildBusStop,
  mailbox_post: buildMailbox,
  park_bench: buildParkBench,
  wooden_fence_segment: buildWoodenFence,
  stone_garden_wall: buildStoneWall,
  water_tower_tank: buildWaterTower,
  community_substation_box: buildSubstationBox,
  kitchen_sink_cabinet: buildKitchenSink,
};
