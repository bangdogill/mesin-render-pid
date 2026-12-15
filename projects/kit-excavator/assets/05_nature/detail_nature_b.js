// 05_nature/detail_nature_b.js
// Builder pengganti detail+animasi kelompok ALAM-B (Tahap C kit final): 23 aset
// geologi/air/terrain. Orisinal prosedural, gaya 3D low-poly terrain faceted.
// Ukuran native + warna identitas dipertahankan kurang lebih sama dengan builder
// lama di index.js (core/scale.js mengalikan faktor tetap + menempelkan min.y ke 0).
// seekTo(t) fungsi murni deterministik dari t detik, loop mulus, tanpa state
// akumulatif. Aset geologi yang memang diam memakai NOOP_SEEK jujur.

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
const frac = (v) => ((v % 1) + 1) % 1;

// ---- helper pembangun per-aset (seed deterministik dari id, pola detail_machinery) ----
function kit(id) {
  let n = 0;
  const s0 = hashString(id);
  const seed = () => s0 + (++n) * 7;
  const rng = mulberry32(s0 ^ 0x9e3779b9);
  const rand = (a, b) => a + rng() * (b - a);

  function B(parent, w, h, d, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, opts = {}) {
    const m = facetedBox(w, h, d, color, { seed: seed(), ...opts });
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    parent.add(m);
    return m;
  }
  function C(parent, rT, rB, h, seg, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, opts = {}) {
    const m = facetedCylinder(rT, rB, h, seg, color, { seed: seed(), ...opts });
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    parent.add(m);
    return m;
  }
  function K(parent, r, h, seg, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, opts = {}) {
    const m = facetedCone(r, h, seg, color, { seed: seed(), ...opts });
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    parent.add(m);
    return m;
  }
  // batu faceted; pusat y harus >= ~0.92*r*scaleY/0.78 agar tidak tembus tanah
  function R(parent, r, color, x = 0, y = 0, z = 0, opts = {}) {
    const { ry = 0, rx = 0, rz = 0, ...rest } = opts;
    if (rest.jitter === undefined) rest.jitter = r * 0.07;
    const m = facetedRock(r, rest.detail ?? 1, color, { seed: seed(), ...rest });
    // lift kecil: extent bawah batu = r*(scaleY+jitter), penempatan y di builder
    // dihitung longgar; lift ini menjaga min.y bbox >= -0.02 tanpa terlihat melayang
    m.position.set(x, y + r * 0.17, z);
    m.rotation.set(rx, ry, rz);
    parent.add(m);
    return m;
  }
  function S(parent, r, color, x = 0, y = 0, z = 0, opts = {}) {
    const { sx = 1, sy = 1, sz = 1, ...rest } = opts;
    const m = makeFacetedMesh(new THREE.SphereGeometry(r, 7, 5), color, { seed: seed(), ...rest });
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    parent.add(m);
    return m;
  }
  // batang antara dua titik (ruang parent yang sama)
  function bar(parent, p1, p2, th, color, round = false, opts = {}) {
    const a = new THREE.Vector3(...p1);
    const b = new THREE.Vector3(...p2);
    const dir = b.clone().sub(a);
    const len = dir.length();
    const m = round
      ? facetedCylinder(th / 2, th / 2, len, 6, color, { seed: seed(), ...opts })
      : facetedBox(th, len, th, color, { seed: seed(), ...opts });
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    parent.add(m);
    return m;
  }
  // prisma profil (z,y) diekstrusi selebar w di sumbu x, berpusat di x=0
  function prismYZ(parent, profile, w, color, opts = {}) {
    const pts = profile;
    const pos = [];
    const tri = (a, b, c) => pos.push(...a, ...b, ...c);
    const L = pts.map(([z, y]) => [-w / 2, y, z]);
    const Rr = pts.map(([z, y]) => [w / 2, y, z]);
    for (let i = 1; i < pts.length - 1; i++) {
      tri(L[0], L[i + 1], L[i]);
      tri(Rr[0], Rr[i], Rr[i + 1]);
    }
    for (let i = 0; i < pts.length; i++) {
      const j = (i + 1) % pts.length;
      tri(L[i], Rr[j], Rr[i]);
      tri(L[i], L[j], Rr[j]);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const m = makeFacetedMesh(geo, color, { seed: seed(), ...opts });
    parent.add(m);
    return m;
  }
  // permukaan terrain faceted: bidang tersegmentasi didisplace heightFn(x,z) >= 0
  function terrain(parent, w, d, seg, color, heightFn, x = 0, z = 0, opts = {}) {
    const geo = new THREE.PlaneGeometry(w, d, seg, seg);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      pos.setY(i, Math.max(0.02, heightFn(pos.getX(i), pos.getZ(i))));
    }
    const m = makeFacetedMesh(geo, color, { seed: seed(), jitter: 0.012, ...opts });
    m.position.set(x, 0, z);
    parent.add(m);
    return m;
  }
  // puncak gunung/bukit kerucut faceted bergerigi, alas di yBase
  function peak(parent, w, h, d, color, x, yBase, z, opts = {}) {
    const m = K(parent, 1, h, opts.seg ?? 8, color, x, yBase + h / 2, z, 0, opts.ry ?? rand(0, TAU), 0,
      { jitter: opts.jitter ?? 0.07, shadeVariance: 0.09, ...(opts.mat || {}) });
    m.scale.set(w / 2, 1, d / 2);
    return m;
  }
  // tumpukan lapisan cutaway dari bawah; layers=[[h,color],...]; tab legenda warna di muka depan-kiri
  function strata(parent, w, d, layers, x = 0, z = 0, legend = true) {
    let y = 0;
    const tops = [];
    for (const [h, color, o = {}] of layers) {
      B(parent, w, h, d, color, x + (o.dx || 0), y + h / 2, z + (o.dz || 0), 0, 0, 0,
        { segW: 4, segH: 1, segD: 2, jitter: 0.018, lockAxes: 'y', ...o.mat });
      if (legend) {
        B(parent, 0.3, Math.min(0.16, h * 0.62), 0.05, color, x - w / 2 + 0.24, y + h / 2, z + d / 2 + 0.03,
          0, 0, 0, { shadeVariance: 0.02 });
        B(parent, 0.16, 0.035, 0.055, 0xf8fafc, x - w / 2 + 0.24, y + h / 2, z + d / 2 + 0.035);
      }
      y += h;
      tops.push(y);
    }
    return { top: y, tops };
  }
  // pinus kecil terrain
  function pine(parent, x, y, z, s = 1, leaf = 0x2d6a4f) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    parent.add(g);
    C(g, 0.035 * s, 0.055 * s, 0.34 * s, 6, 0x5c3a21, 0, 0.17 * s, 0, 0, 0, rand(-0.04, 0.04));
    K(g, 0.3 * s, 0.55 * s, 7, leaf, 0, 0.55 * s, 0, 0, rand(0, TAU), 0, { jitter: 0.03 });
    K(g, 0.22 * s, 0.48 * s, 7, leaf, 0, 0.88 * s, 0, 0, rand(0, TAU), 0, { jitter: 0.03 });
    K(g, 0.13 * s, 0.4 * s, 6, leaf, 0, 1.18 * s, 0, 0, rand(0, TAU), 0, { jitter: 0.025 });
    return g;
  }
  // rumpun rumput + bunga kecil tersebar deterministik di kotak
  function scatterGrass(parent, n, x0, x1, z0, z1, yFn, flower = true) {
    for (let i = 0; i < n; i++) {
      const x = rand(x0, x1);
      const z = rand(z0, z1);
      const y = yFn(x, z);
      K(parent, rand(0.05, 0.09), rand(0.14, 0.26), 5, i % 3 ? 0x4d8f3f : 0x65a30d,
        x, y + 0.08, z, rand(-0.15, 0.15), rand(0, TAU), rand(-0.15, 0.15), { jitter: 0.015 });
      if (flower && i % 4 === 0) {
        S(parent, 0.035, [0xfacc15, 0xf8fafc, 0xf472b6][i % 3], x + 0.05, y + 0.16, z + 0.03, { castShadow: false });
      }
    }
  }
  function pebbles(parent, n, x0, x1, z0, z1, y, rMax = 0.09) {
    const cols = [0x94a3b8, 0x78716c, 0xa8a29e, 0x64748b, 0xb6a48c];
    for (let i = 0; i < n; i++) {
      const r = rand(0.04, rMax);
      R(parent, r, cols[i % cols.length], rand(x0, x1), y + r * 0.55, rand(z0, z1),
        { detail: 0, scaleY: 0.55, ry: rand(0, TAU), jitter: r * 0.1 });
    }
  }
  // kepulan asap/uap/kabut: naik, membesar, memudar — murni dari t
  function puffs(parent, n, o) {
    const items = [];
    for (let i = 0; i < n; i++) {
      const m = R(parent, o.r, o.color, o.x, -10, o.z, {
        detail: 0, scaleY: 0.7, jitter: 0.02, transparent: true, opacity: 0,
        castShadow: false, receiveShadow: false, shadeVariance: 0.03,
        emissive: o.emissive || 0x000000, emissiveIntensity: o.ei || 0,
      });
      items.push({ m, ph: i / n, dx: rand(-1, 1) * (o.spread ?? 0.12), dz: rand(-1, 1) * (o.spread ?? 0.12), spin: rand(0.1, 0.35) });
    }
    return (t) => {
      for (const it of items) {
        const u = frac(t / o.period + it.ph);
        it.m.position.set(
          o.x + it.dx * u + Math.sin(t * 0.6 + it.ph * TAU) * 0.04,
          o.y + u * o.rise,
          o.z + it.dz * u,
        );
        const s = (o.s0 ?? 0.55) + u * (o.s1 ?? 1.25);
        it.m.scale.set(s, s * 0.72, s);
        it.m.rotation.y = it.ph * TAU + t * it.spin;
        it.m.material.opacity = Math.sin(Math.PI * Math.min(1, u * 1.12)) * o.op;
      }
    };
  }
  // cincin riak air: membesar + memudar berulang
  function ripples(parent, n, o) {
    const items = [];
    for (let i = 0; i < n; i++) {
      const geo = new THREE.TorusGeometry(1, 0.035, 5, 22);
      geo.rotateX(Math.PI / 2);
      const m = makeFacetedMesh(geo, o.color ?? 0xe0f2fe, {
        seed: seed(), transparent: true, opacity: 0, castShadow: false, receiveShadow: false,
        emissive: 0x38bdf8, emissiveIntensity: 0.25,
      });
      m.position.set(o.x, o.y, o.z);
      parent.add(m);
      items.push({ m, ph: i / n });
    }
    return (t) => {
      for (const it of items) {
        const u = frac(t / o.period + it.ph);
        const r = 0.12 + u * o.rMax;
        it.m.scale.set(r, 1, r * (o.ellipse ?? 0.72));
        it.m.material.opacity = (1 - u) * 0.75;
      }
    };
  }
  return { B, C, K, R, S, bar, prismYZ, terrain, peak, strata, pine, scatterGrass, pebbles, puffs, ripples, rand, seed };
}

function wrapper(id, category) {
  const root = new THREE.Group();
  root.name = id;
  root.userData = { assetId: id, module: '05_nature', category };
  return { id, module: '05_nature', category, root, seekTo: NOOP_SEEK };
}

const WATER = { transparent: true, opacity: 0.88, roughness: 0.32, metalness: 0.05, castShadow: false };
const FOAM = { roughness: 0.9, shadeVariance: 0.04 };

// =====================================================================
// AIR TERJUN — tebing bergerigi, 3 lembaran air + streak jatuh, kolam
// berbuih, kabut naik, sungai kecil di puncak tebing.
// =====================================================================
function buildWaterfall() {
  const a = wrapper('waterfall_cascade_sheets', 'geology_water');
  const k = kit(a.id);
  const { B, C, R, S, bar, pine, scatterGrass, pebbles, puffs, ripples, rand } = k;

  // tebing utama + kolom batu samping bergerigi
  B(a.root, 2.4, 3.2, 1.0, 0x64748b, 0, 1.62, -0.42, 0, 0, 0, { segW: 4, segH: 6, segD: 2, jitter: 0.09, lockAxes: 'y' });
  for (const sx of [-1, 1]) {
    R(a.root, 0.56, 0x5b6b7d, sx * 0.95, 0.52, 0.02, { scaleY: 0.95, ry: rand(0, TAU) });
    R(a.root, 0.46, 0x6b7f8c, sx * 1.0, 1.5, -0.12, { scaleY: 1.05, ry: rand(0, TAU) });
    R(a.root, 0.42, 0x64748b, sx * 1.0, 2.42, -0.2, { scaleY: 1.0, ry: rand(0, TAU) });
    // lumut di muka tebing
    R(a.root, 0.3, 0x4d7c3f, sx * 0.88, 1.15, 0.14, { detail: 0, scaleY: 0.6, scaleZ: 0.45, jitter: 0.03 });
    R(a.root, 0.24, 0x5c8d47, sx * 0.95, 2.15, 0.05, { detail: 0, scaleY: 0.55, scaleZ: 0.4, jitter: 0.03 });
  }
  // strata tipis muka tebing
  for (let i = 0; i < 4; i++) {
    B(a.root, 2.3, 0.09, 0.06, i % 2 ? 0x7c8da0 : 0x52657a, 0, 0.75 + i * 0.72, 0.1, 0, 0, (i % 2 ? 1 : -1) * 0.02, { jitter: 0.02 });
  }
  // plateau puncak: rumput + sungai menuju bibir + pinus
  B(a.root, 2.5, 0.16, 1.15, 0x5c8d47, 0, 3.28, -0.42, 0, 0, 0, { segW: 4, jitter: 0.03, lockAxes: 'y' });
  B(a.root, 1.15, 0.07, 1.05, 0x38bdf8, 0, 3.38, -0.45, 0, 0, 0,
    { segW: 3, segD: 4, jitter: 0.015, emissive: 0x0284c7, emissiveIntensity: 0.25, ...WATER });
  pine(a.root, -1.0, 3.34, -0.75, 0.55);
  pine(a.root, 1.02, 3.34, -0.7, 0.45);
  scatterGrass(a.root, 8, -1.15, 1.15, -0.9, -0.05, () => 3.36, false);

  // 3 lembaran air jatuh
  const sheets = [];
  const streaks = [];
  const sheetDefs = [[-0.52, 0.52, 0.16], [0, 0.66, 0.26], [0.52, 0.52, 0.16]];
  for (const [sx, w, sz] of sheetDefs) {
    const sh = B(a.root, w, 3.05, 0.14, 0x38bdf8, sx, 1.78, sz, 0.045, 0, 0,
      { segW: 3, segH: 9, jitter: 0.028, emissive: 0x0284c7, emissiveIntensity: 0.3, ...WATER });
    sheets.push(sh);
    for (let i = 0; i < 5; i++) {
      const st = B(a.root, 0.07, rand(0.4, 0.75), 0.045, i % 2 ? 0xe0f2fe : 0x7dd3fc,
        sx + rand(-w / 2 + 0.08, w / 2 - 0.08), 2, sz + 0.1, 0.045, 0, 0,
        { emissive: 0xbae6fd, emissiveIntensity: 0.5, castShadow: false, shadeVariance: 0.02 });
      streaks.push({ m: st, ph: rand(0, 1), speed: rand(0.32, 0.45) });
    }
  }
  // bibir air melengkung di puncak lembaran
  C(a.root, 0.17, 0.17, 1.5, 9, 0x7dd3fc, 0, 3.32, 0.14, 0, 0, Math.PI / 2,
    { emissive: 0x0284c7, emissiveIntensity: 0.3, ...WATER });

  // kolam di kaki + buih + batu
  const pool = C(a.root, 1.05, 1.12, 0.16, 14, 0x0ea5e9, 0, 0.08, 0.62, 0, 0, 0,
    { jitter: 0.02, lockAxes: 'y', emissive: 0x0369a1, emissiveIntensity: 0.25, ...WATER });
  pool.scale.z = 0.72;
  B(a.root, 2.5, 0.1, 1.15, 0x8a7a5c, 0, 0.05, 0.62, 0, 0, 0, { jitter: 0.03, lockAxes: 'y' });
  const foam = [];
  for (let i = 0; i < 11; i++) {
    const ang = (i / 11) * TAU;
    const f = R(a.root, rand(0.13, 0.22), 0xf0f9ff, Math.cos(ang) * rand(0.45, 0.85), 0.17,
      0.5 + Math.sin(ang) * rand(0.18, 0.4), { detail: 0, scaleY: 0.45, jitter: 0.03, ...FOAM });
    foam.push({ m: f, ph: rand(0, TAU), s: rand(0.85, 1.2) });
  }
  R(a.root, 0.34, 0x64748b, -0.95, 0.3, 0.85, { scaleY: 0.8, ry: 1.2 });
  R(a.root, 0.27, 0x78716c, 1.0, 0.24, 0.78, { scaleY: 0.8, ry: 2.4 });
  pebbles(a.root, 14, -1.15, 1.15, 0.85, 1.12, 0.02, 0.08);
  const mist = puffs(a.root, 7, { x: 0, y: 0.3, z: 0.42, r: 0.3, color: 0xe8f4fc, rise: 1.15, period: 3.4, op: 0.34, spread: 0.55, s0: 0.6, s1: 1.5 });
  const ripple = ripples(a.root, 3, { x: 0, y: 0.18, z: 0.62, rMax: 0.95, period: 2.6 });
  // percikan tetes di kaki lembaran
  const drops = [];
  for (let i = 0; i < 10; i++) {
    const d = S(a.root, 0.04, 0xe0f2fe, rand(-0.7, 0.7), 0.3, 0.35, { castShadow: false, emissive: 0x7dd3fc, emissiveIntensity: 0.4 });
    drops.push({ m: d, x: d.position.x, ph: rand(0, 1) });
  }

  a.seekTo = (t) => {
    for (const st of streaks) {
      const u = frac(t * st.speed + st.ph);
      st.m.position.y = 3.22 - u * 2.5;
      st.m.scale.y = 0.7 + u * 0.5;
    }
    sheets.forEach((sh, i) => { sh.position.z = sheetDefs[i][2] + Math.sin(t * 2.2 + i * 2.1) * 0.012; });
    for (const f of foam) {
      const s = f.s * (1 + Math.sin(t * 3.1 + f.ph) * 0.16);
      f.m.scale.set(s, s, s);
    }
    for (const d of drops) {
      const u = frac(t * 0.9 + d.ph);
      d.m.position.y = 0.22 + Math.sin(u * Math.PI) * 0.5;
      d.m.position.x = d.x + (u - 0.5) * 0.35;
    }
    mist(t);
    ripple(t);
  };
  a.seekTo(0);
  return a;
}

// =====================================================================
// SUNGAI — permukaan beriak mengalir, tepi batu + rumput + alang-alang.
// =====================================================================
function buildRiverSurface() {
  const a = wrapper('flowing_river_surface', 'geology_water');
  const k = kit(a.id);
  const { B, K, R, C, scatterGrass, pebbles, rand } = k;

  B(a.root, 2.65, 0.1, 4.25, 0x8a7a5c, 0, 0.05, 0, 0, 0, 0, { segD: 6, jitter: 0.03, lockAxes: 'y' });
  const surf = B(a.root, 2.4, 0.14, 4.2, 0x0ea5e9, 0, 0.13, 0, 0, 0, 0,
    { segW: 6, segD: 14, jitter: 0.025, emissive: 0x0369a1, emissiveIntensity: 0.22, ...WATER });
  // jalur arus lebih terang di tengah
  B(a.root, 1.1, 0.05, 4.2, 0x38bdf8, 0, 0.2, 0, 0, 0, 0,
    { segW: 3, segD: 12, jitter: 0.02, emissive: 0x0284c7, emissiveIntensity: 0.3, ...WATER, opacity: 0.75 });

  // tepi: batu berderet + strip rumput
  for (const sx of [-1, 1]) {
    B(a.root, 0.4, 0.16, 4.25, 0x5c8d47, sx * 1.32, 0.12, 0, 0, 0, 0, { segD: 8, jitter: 0.04, lockAxes: 'y' });
    for (let i = 0; i < 9; i++) {
      const r = rand(0.13, 0.24);
      R(a.root, r, i % 2 ? 0x78716c : 0x64748b, sx * rand(1.06, 1.2), r * 0.66, -1.95 + i * 0.49 + rand(-0.08, 0.08),
        { scaleY: 0.72, ry: rand(0, TAU) });
    }
    scatterGrass(a.root, 10, sx * 1.2, sx * 1.46, -2.0, 2.0, () => 0.2, false);
    // alang-alang tepi air
    for (let i = 0; i < 5; i++) {
      const z = rand(-1.9, 1.9);
      const x = sx * rand(0.98, 1.08);
      k.bar(a.root, [x, 0.1, z], [x + sx * 0.06, rand(0.55, 0.8), z + rand(-0.05, 0.05)], 0.03, 0x4d7c0f, true);
      C(a.root, 0.035, 0.045, 0.16, 6, 0x78350f, x + sx * 0.06, 0.72, z);
    }
  }
  // batu tengah + buih di hilirnya
  const foam = [];
  for (const [x, z, r] of [[-0.55, -0.9, 0.3], [0.45, 0.35, 0.24], [-0.2, 1.45, 0.2]]) {
    R(a.root, r, 0x64748b, x, r * 0.66, z, { scaleY: 0.78, ry: rand(0, TAU) });
    R(a.root, r * 0.55, 0x4d7c3f, x + r * 0.3, r * 1.12, z, { detail: 0, scaleY: 0.4, jitter: 0.02 });
    for (let i = 0; i < 4; i++) {
      const f = R(a.root, rand(0.09, 0.15), 0xf0f9ff, x + rand(-r, r), 0.2, z + r + i * 0.17,
        { detail: 0, scaleY: 0.4, jitter: 0.025, ...FOAM });
      foam.push({ m: f, ph: rand(0, TAU) });
    }
  }
  pebbles(a.root, 16, -1.05, 1.05, -2.0, 2.0, 0.14, 0.07);
  // streak riak mengalir ke +z
  const streaks = [];
  for (let i = 0; i < 16; i++) {
    const st = B(a.root, rand(0.06, 0.11), 0.03, rand(0.4, 0.85), i % 3 ? 0xbae6fd : 0xe0f2fe,
      rand(-1.0, 1.0), 0.225, 0, 0, rand(-0.06, 0.06), 0,
      { emissive: 0x7dd3fc, emissiveIntensity: 0.45, castShadow: false, shadeVariance: 0.02 });
    streaks.push({ m: st, ph: rand(0, 1), speed: rand(0.14, 0.22) });
  }
  a.seekTo = (t) => {
    for (const st of streaks) {
      const u = frac(t * st.speed + st.ph);
      st.m.position.z = -2.05 + u * 4.1;
      st.m.position.y = 0.225 + Math.sin(t * 2.4 + st.ph * TAU) * 0.008;
    }
    surf.position.y = 0.13 + Math.sin(t * 1.6) * 0.006;
    for (const f of foam) {
      const s = 1 + Math.sin(t * 3.4 + f.ph) * 0.18;
      f.m.scale.set(s, s, s * 1.25);
    }
  };
  a.seekTo(0);
  return a;
}

// =====================================================================
// AKUIFER — cutaway lapisan berlabel warna, air tanah mengalir di muka
// potongan, sumur bor + pompa tangan, pohon di permukaan.
// =====================================================================
function buildAquifer() {
  const a = wrapper('aquifer_groundwater_cutaway', 'terrain');
  const k = kit(a.id);
  const { B, C, R, S, pine, scatterGrass, rand } = k;

  const { tops } = k.strata(a.root, 3.6, 2.2, [
    [0.55, 0x475569],                    // bedrock
    [0.6, 0xb6a48c],                     // akuifer: pasir/kerikil jenuh air
    [0.3, 0x9a5b33],                     // lempung kedap
    [0.32, 0x6b4423],                    // tanah atas
    [0.14, 0x4d7c3f],                    // rumput permukaan
  ]);
  const aqBot = tops[0];
  const aqTop = tops[1];
  // band air tanah biru di muka potongan akuifer + garis muka air
  B(a.root, 3.55, 0.42, 0.07, 0x0284c7, 0, aqBot + 0.24, 1.12, 0, 0, 0,
    { segW: 6, jitter: 0.015, emissive: 0x0369a1, emissiveIntensity: 0.35, ...WATER });
  B(a.root, 3.55, 0.045, 0.08, 0x7dd3fc, 0, aqBot + 0.47, 1.13, 0, 0, 0,
    { emissive: 0x38bdf8, emissiveIntensity: 0.6, castShadow: false });
  // kerikil terlihat di muka akuifer
  for (let i = 0; i < 18; i++) {
    const r = rand(0.045, 0.085);
    R(a.root, r, i % 2 ? 0x94a3b8 : 0xa8a29e, rand(-1.65, 1.65), rand(aqBot + 0.08, aqTop - 0.06), 1.13,
      { detail: 0, scaleY: 0.7, scaleZ: 0.5, jitter: 0.01 });
  }
  // retakan bedrock muka depan
  for (let i = 0; i < 5; i++) {
    k.bar(a.root, [rand(-1.6, 1.2), rand(0.08, 0.3), 1.12], [rand(-1.2, 1.6), rand(0.35, 0.52), 1.12], 0.035, 0x2e3742);
  }
  // titik aliran air tanah bergerak +x di muka potongan
  const dots = [];
  for (let i = 0; i < 14; i++) {
    const d = S(a.root, 0.045, 0xbae6fd, 0, rand(aqBot + 0.1, aqBot + 0.42), 1.19,
      { castShadow: false, emissive: 0x38bdf8, emissiveIntensity: 0.8 });
    dots.push({ m: d, ph: rand(0, 1), y: d.position.y, speed: rand(0.05, 0.085) });
  }
  // panah arah aliran kecil di muka akuifer
  for (const ax of [-1.1, 0, 1.1]) {
    k.K(a.root, 0.09, 0.22, 4, 0xe0f2fe, ax, aqBot + 0.26, 1.2, 0, 0, -Math.PI / 2,
      { emissive: 0x7dd3fc, emissiveIntensity: 0.5, castShadow: false });
  }
  // sumur bor: casing menembus lapisan ke akuifer + pompa tangan di permukaan
  const topY = tops[4];
  C(a.root, 0.09, 0.09, topY - aqBot + 0.1, 9, 0x94a3b8, 1.05, (topY + aqBot) / 2 + 0.05, 0.55, 0, 0, 0,
    { roughness: 0.45, metalness: 0.35 });
  C(a.root, 0.13, 0.15, 0.3, 9, 0x475569, 1.05, topY + 0.15, 0.55);
  const spout = k.bar(a.root, [1.05, topY + 0.26, 0.55], [1.32, topY + 0.18, 0.55], 0.07, 0x64748b, true);
  const handle = new THREE.Group();
  handle.position.set(1.05, topY + 0.32, 0.55);
  a.root.add(handle);
  k.bar(handle, [0, 0, 0], [-0.42, 0.2, 0], 0.045, 0xb91c1c, true);
  S(handle, 0.055, 0x7f1d1d, -0.44, 0.21, 0);
  // tetes air dari cerat + ember
  C(a.root, 0.16, 0.12, 0.24, 9, 0x2563eb, 1.34, topY + 0.12, 0.55, 0, 0, 0, { roughness: 0.6 });
  C(a.root, 0.145, 0.145, 0.04, 9, 0x38bdf8, 1.34, topY + 0.23, 0.55, 0, 0, 0, { ...WATER });
  const drip = S(a.root, 0.035, 0xbae6fd, 1.33, topY, 0.55, { castShadow: false, emissive: 0x38bdf8, emissiveIntensity: 0.6 });
  // permukaan: pohon, rumput, pagar kecil
  pine(a.root, -1.25, topY, -0.45, 0.72);
  pine(a.root, -0.55, topY, 0.55, 0.52, 0x40916c);
  scatterGrass(a.root, 16, -1.7, 1.7, -1.0, 1.0, () => topY, true);
  for (let i = 0; i < 4; i++) {
    B(a.root, 0.07, 0.42, 0.07, 0x92400e, -0.1 + i * 0.42, topY + 0.21, -0.92);
  }
  k.bar(a.root, [-0.16, topY + 0.36, -0.92], [1.22, topY + 0.36, -0.92], 0.05, 0xb45309);

  a.seekTo = (t) => {
    for (const d of dots) {
      const u = frac(t * d.speed + d.ph);
      d.m.position.x = -1.7 + u * 3.4;
      d.m.position.y = d.y + Math.sin(t * 1.8 + d.ph * TAU) * 0.02;
    }
    handle.rotation.z = Math.sin(t * 2.1) * 0.16;
    const du = frac(t * 0.55);
    drip.position.y = topY + 0.16 - du * 0.14;
    drip.scale.setScalar(du < 0.85 ? 1 : 0.2);
    spout.rotation.z = 0;
  };
  a.seekTo(0);
  return a;
}

// =====================================================================
// KRISTAL BIJIH — gugus prisma kristal berkilau di batuan induk gelap.
// =====================================================================
function buildCrystalVein() {
  const a = wrapper('crystal_ore_vein', 'geology_water');
  const k = kit(a.id);
  const { B, C, K, R, S, pebbles, rand } = k;

  C(a.root, 0.88, 0.98, 0.14, 12, 0x3f4756, 0, 0.07, 0, 0, 0, 0, { jitter: 0.03, lockAxes: 'y' });
  R(a.root, 0.78, 0x334155, 0, 0.64, -0.08, { scaleY: 0.88, ry: 0.7 });
  R(a.root, 0.5, 0x3f4c63, -0.68, 0.44, 0.28, { scaleY: 0.85, ry: 2.1 });
  R(a.root, 0.44, 0x2b3648, 0.7, 0.38, 0.3, { scaleY: 0.82, ry: 4.0 });
  R(a.root, 0.36, 0x475569, 0.25, 0.3, 0.62, { scaleY: 0.75, ry: 1.3 });
  // urat kuarsa putih + bintik emas di batuan induk
  k.bar(a.root, [-0.75, 0.35, 0.55], [-0.1, 0.95, 0.62], 0.07, 0xe2e8f0);
  k.bar(a.root, [0.15, 0.3, 0.7], [0.72, 0.8, 0.5], 0.06, 0xcbd5e1);
  for (let i = 0; i < 12; i++) {
    S(a.root, rand(0.025, 0.045), 0xfbbf24, rand(-0.8, 0.8), rand(0.25, 1.05), rand(0.35, 0.68),
      { castShadow: false, emissive: 0xd97706, emissiveIntensity: 0.35, roughness: 0.35, metalness: 0.5 });
  }
  // gugus kristal: batang prisma 6 sisi + ujung kerucut, miring menyebar
  const crystals = [];
  const cols = [0x22d3ee, 0x2dd4bf, 0xa78bfa, 0x38bdf8, 0x67e8f9];
  const defs = [
    [0, 0.98, 0.12, 0.16, 0.72, 0, 0], [-0.34, 0.92, 0.3, 0.13, 0.62, 0.1, 0.42],
    [0.36, 0.95, 0.28, 0.14, 0.68, -0.08, -0.4], [-0.58, 0.66, 0.48, 0.1, 0.44, 0.25, 0.65],
    [0.6, 0.62, 0.5, 0.1, 0.4, 0.2, -0.62], [0.08, 0.78, 0.52, 0.11, 0.5, 0.38, 0.12],
    [-0.18, 0.6, 0.66, 0.08, 0.34, 0.5, 0.3], [0.42, 0.5, 0.66, 0.075, 0.3, 0.45, -0.35],
  ];
  defs.forEach(([x, y, z, r, h, rx, rz], i) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.set(rx, rand(0, TAU), rz);
    a.root.add(g);
    const col = cols[i % cols.length];
    const mat = { emissive: col, emissiveIntensity: 0.45, roughness: 0.25, metalness: 0.1, shadeVariance: 0.05 };
    const shaft = C(g, r * 0.82, r, h * 0.68, 6, col, 0, h * 0.34, 0, 0, 0, 0, { jitter: 0.008, ...mat });
    const tip = K(g, r * 0.82, h * 0.42, 6, col, 0, h * 0.68 + h * 0.21, 0, 0, 0, 0, { jitter: 0.006, ...mat });
    crystals.push({ mats: [shaft.material, tip.material], ph: i * 0.83 });
  });
  // serpihan kristal kecil di alas
  for (let i = 0; i < 8; i++) {
    const ang = rand(0, TAU);
    K(a.root, rand(0.04, 0.07), rand(0.14, 0.26), 5, cols[i % cols.length],
      Math.cos(ang) * rand(0.7, 0.95), 0.2, Math.sin(ang) * rand(0.55, 0.85) + 0.15,
      rand(-0.5, 0.5), rand(0, TAU), rand(-0.5, 0.5),
      { emissive: cols[i % cols.length], emissiveIntensity: 0.4, roughness: 0.3 });
  }
  pebbles(a.root, 12, -0.85, 0.85, 0.45, 0.82, 0.1, 0.07);
  // kilau bintang 4 titik di ujung kristal utama
  const sparks = [];
  for (const [x, y, z] of [[0, 1.8, 0.12], [-0.55, 1.42, 0.42], [0.58, 1.48, 0.4]]) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    a.root.add(g);
    const m1 = B(g, 0.3, 0.045, 0.045, 0xecfeff, 0, 0, 0, 0, 0, 0,
      { transparent: true, opacity: 0, emissive: 0xa5f3fc, emissiveIntensity: 1.2, castShadow: false });
    const m2 = B(g, 0.045, 0.3, 0.045, 0xecfeff, 0, 0, 0, 0, 0, 0,
      { transparent: true, opacity: 0, emissive: 0xa5f3fc, emissiveIntensity: 1.2, castShadow: false });
    sparks.push({ g, mats: [m1.material, m2.material], ph: rand(0, TAU) });
  }
  a.seekTo = (t) => {
    for (const c of crystals) {
      const e = 0.42 + Math.sin(t * 1.7 + c.ph) * 0.2;
      for (const m of c.mats) m.emissiveIntensity = e;
    }
    for (const s of sparks) {
      const u = Math.max(0, Math.sin(t * 1.3 + s.ph));
      const sc = 0.25 + u * 0.95;
      s.g.scale.set(sc, sc, sc);
      s.g.rotation.z = t * 0.7 + s.ph;
      for (const m of s.mats) m.opacity = u * 0.9;
    }
  };
  a.seekTo(0);
  return a;
}

// =====================================================================
// BUKIT — petak terrain faceted bergelombang, pinus kecil, jalan tanah.
// =====================================================================
function buildRollingHill() {
  const a = wrapper('rolling_hill_terrain_patch', 'terrain');
  const k = kit(a.id);
  const { B, R, pine, scatterGrass, rand } = k;

  const hFn = (x, z) => {
    const dome = 0.92 * Math.exp(-((x + 0.5) ** 2 + (z + 0.4) ** 2) / 3.4);
    const shoulder = 0.42 * Math.exp(-((x - 1.5) ** 2 + (z - 1.2) ** 2) / 2.2);
    const ripple = 0.07 * Math.sin(x * 2.1 + z * 1.3) + 0.05 * Math.cos(z * 2.7 - x);
    return 0.14 + dome + shoulder + ripple;
  };
  // alas tanah petak (sisi potongan terlihat)
  B(a.root, 4.4, 0.34, 4.4, 0x7c4a2d, 0, 0.17, 0, 0, 0, 0, { segW: 5, segD: 5, jitter: 0.03, lockAxes: 'y' });
  B(a.root, 4.44, 0.12, 4.44, 0x9a5b33, 0, 0.36, 0, 0, 0, 0, { segW: 5, segD: 5, jitter: 0.025, lockAxes: 'y' });
  k.terrain(a.root, 4.4, 4.4, 15, 0x5c8d47, (x, z) => 0.3 + hFn(x, z));
  // bercak padang warna lain mengikuti lereng
  k.terrain(a.root, 2.0, 1.7, 7, 0x74a856, (x, z) => 0.325 + hFn(x + 1.1, z - 1.15), 1.1, -1.15);
  k.terrain(a.root, 1.7, 1.5, 7, 0x4d7c3f, (x, z) => 0.325 + hFn(x - 1.25, z + 1.3), -1.25, 1.3);
  const gy = (x, z) => 0.3 + hFn(x, z);
  // jalan tanah menanjak (papan tanah mengikuti tinggi lereng)
  for (let i = 0; i < 9; i++) {
    const u = i / 8;
    const x = 1.85 - u * 2.5;
    const z = 1.9 - u * 2.6 + Math.sin(u * 5.2) * 0.28;
    B(a.root, 0.52, 0.07, 0.46, 0xb6a48c, x, gy(x, z) + 0.015, z, 0, Math.atan2(-2.6, -2.5) + Math.PI / 2, 0,
      { jitter: 0.02, lockAxes: 'y' });
  }
  pine(a.root, -0.75, gy(-0.75, -0.65) - 0.04, -0.65, 0.78);
  pine(a.root, -1.45, gy(-1.45, 0.35) - 0.04, 0.35, 0.62, 0x40916c);
  pine(a.root, 0.35, gy(0.35, -1.5) - 0.04, -1.5, 0.58);
  pine(a.root, 1.55, gy(1.55, -0.4) - 0.04, -0.4, 0.5, 0x2d6a4f);
  pine(a.root, -0.15, gy(-0.15, 1.55) - 0.04, 1.55, 0.46, 0x40916c);
  for (let i = 0; i < 6; i++) {
    const x = rand(-1.9, 1.9);
    const z = rand(-1.9, 1.9);
    const r = rand(0.14, 0.3);
    R(a.root, r, i % 2 ? 0x78716c : 0x94a3b8, x, gy(x, z) + r * 0.4, z, { scaleY: 0.7, ry: rand(0, TAU) });
  }
  scatterGrass(a.root, 42, -2.05, 2.05, -2.05, 2.05, (x, z) => gy(x, z) + 0.02, true);
  // pagar kayu pendek di kaki bukit
  for (let i = 0; i < 5; i++) {
    const x = -1.9 + i * 0.55;
    B(a.root, 0.07, 0.44, 0.07, 0x92400e, x, gy(x, 2.02) + 0.2, 2.02);
  }
  k.bar(a.root, [-1.95, gy(-1.9, 2.02) + 0.36, 2.02], [0.35, gy(0.3, 2.02) + 0.36, 2.02], 0.05, 0xb45309);
  return a; // terrain diam
}

// =====================================================================
// SALURAN SUNGAI CUTAWAY — tebing berlapis dua sisi, air mengalir di
// tengah, muka potongan memperlihatkan profil U + lapisan berlabel.
// =====================================================================
function buildRiverChannel() {
  const a = wrapper('river_channel_cutaway', 'terrain');
  const k = kit(a.id);
  const { B, R, C, pine, scatterGrass, pebbles, rand } = k;

  // dasar blok penuh
  B(a.root, 3.4, 0.3, 2.6, 0x64748b, 0, 0.15, 0, 0, 0, 0, { segW: 4, jitter: 0.025, lockAxes: 'y' });
  // dua tebing berlapis (kiri/kanan), muka depan = potongan
  for (const sx of [-1, 1]) {
    const cx = sx * 1.18;
    k.strata(a.root, 1.05, 2.6, [
      [0.28, 0x9a5b33, { dx: 0 }],
      [0.3, 0x7c4a2d],
      [0.16, 0x4d7c3f],
    ], cx, 0, sx < 0);
    // anak tangga tebing menuju air
    B(a.root, 0.34, 0.34, 2.6, 0xb6a48c, sx * 0.72, 0.47, 0, 0, 0, 0, { segD: 4, jitter: 0.03, lockAxes: 'y' });
    B(a.root, 0.3, 0.2, 2.6, 0x8a7a5c, sx * 0.52, 0.4, 0, 0, 0, 0, { segD: 4, jitter: 0.03, lockAxes: 'y' });
    // batu + rumput di bibir tebing
    for (let i = 0; i < 5; i++) {
      const r = rand(0.11, 0.2);
      R(a.root, r, i % 2 ? 0x78716c : 0x94a3b8, sx * rand(0.85, 1.5), 1.04 + r * 0.45, rand(-1.15, 1.15),
        { scaleY: 0.7, ry: rand(0, TAU) });
    }
    scatterGrass(a.root, 9, sx * 0.85, sx * 1.6, -1.2, 1.2, () => 1.05, sx > 0);
    // alang-alang di tangga air
    for (let i = 0; i < 4; i++) {
      const z = rand(-1.15, 1.15);
      k.bar(a.root, [sx * 0.6, 0.45, z], [sx * 0.66, rand(0.85, 1.05), z + rand(-0.04, 0.04)], 0.028, 0x4d7c0f, true);
      C(a.root, 0.032, 0.04, 0.15, 6, 0x78350f, sx * 0.66, 0.98, z);
    }
  }
  // dasar saluran kerikil + air mengalir
  B(a.root, 1.15, 0.16, 2.6, 0xa8a29e, 0, 0.36, 0, 0, 0, 0, { segW: 3, segD: 6, jitter: 0.035, lockAxes: 'y' });
  pebbles(a.root, 20, -0.5, 0.5, -1.2, 1.2, 0.42, 0.08);
  const water = B(a.root, 1.08, 0.12, 2.6, 0x0ea5e9, 0, 0.52, 0, 0, 0, 0,
    { segW: 4, segD: 10, jitter: 0.02, emissive: 0x0369a1, emissiveIntensity: 0.25, ...WATER });
  // muka potongan depan: profil air + kerikil terlihat
  B(a.root, 1.08, 0.34, 0.06, 0x0284c7, 0, 0.45, 1.32, 0, 0, 0,
    { emissive: 0x0369a1, emissiveIntensity: 0.3, ...WATER });
  pine(a.root, -1.3, 1.02, -0.85, 0.68);
  pine(a.root, 1.42, 1.02, 0.75, 0.52, 0x40916c);
  // streak arus + buih
  const streaks = [];
  for (let i = 0; i < 11; i++) {
    const st = B(a.root, rand(0.05, 0.09), 0.028, rand(0.35, 0.7), i % 3 ? 0xbae6fd : 0xe0f2fe,
      rand(-0.42, 0.42), 0.6, 0, 0, rand(-0.05, 0.05), 0,
      { emissive: 0x7dd3fc, emissiveIntensity: 0.45, castShadow: false });
    streaks.push({ m: st, ph: rand(0, 1), speed: rand(0.16, 0.24) });
  }
  a.seekTo = (t) => {
    for (const st of streaks) {
      st.m.position.z = -1.25 + frac(t * st.speed + st.ph) * 2.5;
      st.m.position.y = 0.6 + Math.sin(t * 2.6 + st.ph * TAU) * 0.007;
    }
    water.position.y = 0.52 + Math.sin(t * 1.7) * 0.005;
  };
  a.seekTo(0);
  return a;
}

// =====================================================================
// TEBING BATU — muka strata bergerigi, langkan berumput, scree di kaki.
// =====================================================================
function buildRockCliff() {
  const a = wrapper('rock_cliff_face', 'terrain');
  const k = kit(a.id);
  const { B, R, pine, scatterGrass, pebbles, rand } = k;

  // badan tebing: tumpukan strata miring tak beraturan
  const bands = [
    [0.55, 0x5b6b7d], [0.44, 0x7c6a55], [0.58, 0x64748b], [0.39, 0x8a7a5c],
    [0.53, 0x52657a], [0.42, 0x6b7f8c], [0.3, 0x7c8da0],
  ];
  let y = 0;
  bands.forEach(([h, col], i) => {
    const w = 3.2 - i * 0.14;
    const d = 1.5 - i * 0.09;
    B(a.root, w, h, d, col, (i % 2 ? 1 : -1) * 0.07, y + h / 2 + 0.02, -0.1 - i * 0.03, 0, (i % 2 ? 1 : -1) * 0.02, (i % 3 - 1) * 0.015,
      { segW: 5, segH: 2, segD: 2, jitter: 0.075, lockAxes: 'y' });
    y += h;
  });
  // tonjolan batu muka tebing + retakan gelap
  for (let i = 0; i < 9; i++) {
    const r = rand(0.24, 0.48);
    R(a.root, r, [0x64748b, 0x5b6b7d, 0x78716c][i % 3], rand(-1.35, 1.35), rand(0.5, 2.75), rand(0.42, 0.62),
      { scaleY: rand(0.85, 1.25), scaleZ: 0.72, ry: rand(0, TAU) });
  }
  for (let i = 0; i < 6; i++) {
    const x = rand(-1.4, 1.2);
    k.bar(a.root, [x, rand(2.0, 3.0), 0.66], [x + rand(-0.3, 0.45), rand(0.6, 1.5), 0.7], 0.045, 0x2e3742);
  }
  // langkan berumput + lumut
  for (const [x, ly, z, w] of [[-0.95, 1.6, 0.52, 1.05], [0.85, 2.3, 0.42, 0.95], [-0.3, 2.95, 0.3, 1.3]]) {
    B(a.root, w, 0.13, 0.55, 0x5c8d47, x, ly, z, 0, 0, 0, { segW: 3, jitter: 0.035, lockAxes: 'y' });
    scatterGrass(a.root, 6, x - w / 2 + 0.1, x + w / 2 - 0.1, z - 0.18, z + 0.2, () => ly + 0.07, false);
  }
  for (let i = 0; i < 6; i++) {
    R(a.root, rand(0.16, 0.3), i % 2 ? 0x4d7c3f : 0x5c8d47, rand(-1.4, 1.4), rand(0.5, 2.6), 0.62,
      { detail: 0, scaleY: 0.55, scaleZ: 0.35, jitter: 0.03 });
  }
  // puncak: rumput + pinus miring diterpa angin
  B(a.root, 2.45, 0.15, 1.05, 0x5c8d47, 0, y + 0.1, -0.28, 0, 0, 0, { segW: 4, jitter: 0.035, lockAxes: 'y' });
  const p1 = pine(a.root, -0.85, y + 0.15, -0.4, 0.68);
  p1.rotation.z = 0.09;
  pine(a.root, 0.75, y + 0.15, -0.5, 0.52, 0x40916c);
  pine(a.root, -1.05, 1.64, 0.5, 0.42);
  // scree: reruntuhan batu di kaki tebing
  B(a.root, 3.3, 0.12, 1.15, 0x8a7a5c, 0, 0.06, 0.85, 0, 0, 0, { segW: 5, jitter: 0.04, lockAxes: 'y' });
  for (let i = 0; i < 11; i++) {
    const r = rand(0.14, 0.38);
    R(a.root, r, [0x64748b, 0x78716c, 0x94a3b8][i % 3], rand(-1.55, 1.55), r * 0.68, rand(0.62, 1.18),
      { scaleY: 0.75, ry: rand(0, TAU) });
  }
  pebbles(a.root, 18, -1.6, 1.6, 0.7, 1.4, 0.1, 0.09);
  return a; // geologi diam
}

// =====================================================================
// PUNGGUNG GUNUNG — 3 puncak tajam salju tipis, kaki bukit berpinus.
// =====================================================================
function buildMountainRidge() {
  const a = wrapper('mountain_ridge_horizon', 'terrain');
  const k = kit(a.id);
  const { B, K, R, pine, scatterGrass, rand } = k;

  B(a.root, 6.5, 0.3, 3.4, 0x5c6e5a, 0, 0.15, 0, 0, 0, 0, { segW: 6, segD: 3, jitter: 0.04, lockAxes: 'y' });
  const peaks = [
    [0, 4.2, 3.4, 2.6, -0.45, 0x6b7f8c], [-2.0, 2.95, 2.7, 2.2, -0.3, 0x5f7384],
    [2.05, 3.3, 2.8, 2.3, -0.35, 0x74889a], [-2.72, 1.9, 1.8, 1.7, 0.15, 0x66798a],
    [2.75, 2.15, 1.85, 1.8, 0.1, 0x5f7384],
  ];
  for (const [x, h, w, d, z, col] of peaks) {
    k.peak(a.root, w, h, d, col, x, 0.22, z, { seg: 8, jitter: 0.09 });
    // salju tipis di puncak (kerucut kecil mengikuti lereng)
    const snowH = h * 0.34;
    const snow = K(a.root, 1, snowH, 8, 0xf1f5f9, x, 0.22 + h - snowH / 2 + 0.015, z, 0, rand(0, TAU), 0,
      { jitter: 0.05, shadeVariance: 0.03 });
    snow.scale.set((w / 2) * 0.37, 1, (d / 2) * 0.37);
    // jalur salju memanjang lereng depan
    B(a.root, 0.22, h * 0.42, 0.07, 0xe8eef4, x + rand(-0.25, 0.25), 0.22 + h * 0.62, z + d * 0.24,
      0.62, 0, rand(-0.12, 0.12), { jitter: 0.03, shadeVariance: 0.03 });
    // singkapan batu lereng
    for (let i = 0; i < 3; i++) {
      const r = rand(0.2, 0.42);
      R(a.root, r, 0x52657a, x + rand(-w * 0.3, w * 0.3), rand(0.5, h * 0.45), z + d * rand(0.22, 0.36),
        { scaleY: 0.9, ry: rand(0, TAU) });
    }
  }
  // punggung penghubung antar puncak (saddle berbatu)
  for (const [x, y] of [[-1.15, 1.85], [1.15, 2.05]]) {
    R(a.root, 0.85, 0x66798a, x, y, -0.42, { scaleX: 1.5, scaleY: 0.62, scaleZ: 0.9, ry: rand(0, TAU) });
  }
  // kaki bukit hijau + hutan pinus depan
  k.terrain(a.root, 6.5, 1.5, 13, 0x5c8d47,
    (x, z) => 0.3 + 0.34 * Math.exp(-((z + 0.55) ** 2) / 0.5) + 0.06 * Math.sin(x * 1.7), 0, 1.05);
  for (let i = 0; i < 13; i++) {
    const x = -3.0 + i * 0.5 + rand(-0.14, 0.14);
    const z = rand(0.75, 1.45);
    pine(a.root, x, 0.34 + 0.3 * Math.exp(-((z - 0.5) ** 2) / 0.5), z, rand(0.55, 0.95), i % 3 ? 0x2d6a4f : 0x40916c);
  }
  scatterGrass(a.root, 20, -3.1, 3.1, 0.55, 1.65, () => 0.42, false);
  return a; // geologi diam
}

// =====================================================================
// CANYON CUTAWAY — dua mesa strata warna-warni, sungai kecil di dasar.
// =====================================================================
function buildCanyon() {
  const a = wrapper('canyon_strata_cutaway', 'terrain');
  const k = kit(a.id);
  const { B, R, C, scatterGrass, pebbles, rand } = k;

  const layerCols = [0x8c4a2f, 0xb45309, 0xd97706, 0xe8b06a, 0xc2693a, 0xa8552f, 0xd99a55];
  for (const sx of [-1, 1]) {
    // mesa berundak: lapisan menyempit ke atas, muka depan = potongan strata
    let y = 0;
    const heights = [0.42, 0.36, 0.4, 0.32, 0.38, 0.3, 0.34];
    heights.forEach((h, i) => {
      const w = 1.55 - i * 0.075;
      B(a.root, w, h, 1.8, layerCols[i], sx * (1.8 - w / 2), y + h / 2, 0, 0, 0, 0,
        { segW: 3, segD: 3, jitter: 0.035, lockAxes: 'y' });
      y += h;
    });
    // tab legenda warna di muka potongan mesa kiri
    if (sx < 0) {
      let ly = 0;
      heights.forEach((h, i) => {
        B(a.root, 0.26, Math.min(0.15, h * 0.6), 0.05, layerCols[i], -1.55, ly + h / 2, 0.93, 0, 0, 0, { shadeVariance: 0.02 });
        B(a.root, 0.14, 0.032, 0.055, 0xf8fafc, -1.55, ly + h / 2, 0.935);
        ly += h;
      });
    }
    // talus reruntuhan di kaki dinding canyon
    for (let i = 0; i < 7; i++) {
      const r = rand(0.12, 0.3);
      R(a.root, r, layerCols[i % layerCols.length], sx * rand(0.42, 0.78), r * 0.62, rand(-0.68, 0.68),
        { scaleY: 0.72, ry: rand(0, TAU) });
    }
    // semak kering + kaktus kecil di puncak mesa
    scatterGrass(a.root, 7, sx * 0.75, sx * 1.65, -0.8, 0.8, () => 2.53, false);
    const cx = sx * 1.35;
    C(a.root, 0.09, 0.11, 0.55, 7, 0x3f7d44, cx, 2.8, -0.45, 0, 0, 0, { jitter: 0.015 });
    k.bar(a.root, [cx, 2.82, -0.45], [cx + sx * 0.2, 2.82, -0.45], 0.09, 0x3f7d44, true);
    k.bar(a.root, [cx + sx * 0.2, 2.82, -0.45], [cx + sx * 0.2, 3.02, -0.45], 0.085, 0x4d8f4e, true);
  }
  // dasar canyon: pasir + sungai pita mengalir
  B(a.root, 1.05, 0.14, 1.85, 0xe8c98f, 0, 0.07, 0, 0, 0, 0, { segD: 4, jitter: 0.03, lockAxes: 'y' });
  const river = B(a.root, 0.5, 0.09, 1.85, 0x0ea5e9, 0.02, 0.16, 0, 0, 0.04, 0,
    { segW: 2, segD: 8, jitter: 0.018, emissive: 0x0369a1, emissiveIntensity: 0.28, ...WATER });
  pebbles(a.root, 14, -0.48, 0.48, -0.85, 0.85, 0.13, 0.08);
  const streaks = [];
  for (let i = 0; i < 7; i++) {
    const st = B(a.root, 0.055, 0.025, rand(0.3, 0.55), 0xbae6fd, rand(-0.14, 0.18), 0.215, 0, 0, 0, 0,
      { emissive: 0x7dd3fc, emissiveIntensity: 0.45, castShadow: false });
    streaks.push({ m: st, ph: rand(0, 1), speed: rand(0.18, 0.26) });
  }
  a.seekTo = (t) => {
    for (const st of streaks) st.m.position.z = -0.88 + frac(t * st.speed + st.ph) * 1.76;
    river.position.y = 0.16 + Math.sin(t * 1.9) * 0.004;
  };
  a.seekTo(0);
  return a;
}

// =====================================================================
// PANTAI — pasir melandai, ombak berbusa maju-mundur, gundukan rumput.
// =====================================================================
function buildCoastal() {
  const a = wrapper('coastal_shoreline_edge', 'terrain');
  const k = kit(a.id);
  const { B, K, R, S, scatterGrass, pebbles, rand } = k;

  // alas + pasir melandai dari belakang (z-) ke air (z+)
  B(a.root, 3.8, 0.16, 3.2, 0xd9b96a, 0, 0.08, 0, 0, 0, 0, { segW: 5, segD: 4, jitter: 0.025, lockAxes: 'y' });
  const sandH = (x, z) => 0.16 + 0.3 * Math.max(0, (-z + 0.4) / 2.0) + 0.035 * Math.sin(x * 2.3 + z);
  k.terrain(a.root, 3.8, 2.1, 12, 0xf2d98c, (x, z) => sandH(x, z - 0.55), 0, -0.55);
  // pasir basah dekat garis air
  B(a.root, 3.8, 0.05, 0.85, 0xd9b96a, 0, 0.17, 0.62, 0, 0, 0, { segW: 6, jitter: 0.015, lockAxes: 'y' });
  // laut
  const sea = B(a.root, 3.8, 0.12, 1.55, 0x0ea5e9, 0, 0.13, 1.28, 0, 0, 0,
    { segW: 7, segD: 4, jitter: 0.02, emissive: 0x0369a1, emissiveIntensity: 0.25, ...WATER });
  B(a.root, 3.8, 0.05, 0.7, 0x38bdf8, 0, 0.19, 1.55, 0, 0, 0,
    { segW: 6, jitter: 0.015, emissive: 0x0284c7, emissiveIntensity: 0.3, ...WATER, opacity: 0.7 });
  // garis ombak berbusa: strip melengkung bergerak ke pantai lalu surut
  const waves = [];
  for (let i = 0; i < 3; i++) {
    const g = new THREE.Group();
    a.root.add(g);
    for (let j = 0; j < 9; j++) {
      const x = -1.72 + j * 0.43;
      const f = R(g, rand(0.13, 0.19), 0xf0f9ff, x, 0, Math.sin(j * 1.15 + i) * 0.07,
        { detail: 0, scaleY: 0.32, scaleX: 1.5, jitter: 0.03, ...FOAM });
      f.material.transparent = true;
    }
    waves.push({ g, ph: i / 3 });
  }
  // gundukan rumput pantai + batu + kerang/bintang laut
  scatterGrass(a.root, 18, -1.8, 1.8, -1.55, -0.85, (x, z) => sandH(x, z) + 0.02, false);
  R(a.root, 0.34, 0x78716c, -1.55, 0.34, 0.35, { scaleY: 0.78, ry: 0.8 });
  R(a.root, 0.24, 0x94a3b8, 1.6, 0.26, 0.1, { scaleY: 0.75, ry: 2.2 });
  pebbles(a.root, 12, -1.7, 1.7, -0.2, 0.55, 0.2, 0.06);
  for (let i = 0; i < 7; i++) {
    S(a.root, 0.055, i % 2 ? 0xfbcfe8 : 0xfde68a, rand(-1.6, 1.6), 0.24, rand(-0.35, 0.45),
      { sy: 0.45, castShadow: false });
  }
  const star = new THREE.Group();
  star.position.set(0.85, 0.23, 0.28);
  a.root.add(star);
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * TAU;
    K(star, 0.055, 0.24, 5, 0xf97316, Math.cos(ang) * 0.1, 0.02, Math.sin(ang) * 0.1,
      Math.sin(ang) * 1.35, 0, -Math.cos(ang) * 1.35, { jitter: 0.01 });
  }
  S(star, 0.07, 0xfb923c, 0, 0.035, 0, { sy: 0.55 });
  a.seekTo = (t) => {
    for (const w of waves) {
      const u = frac(t / 4.2 + w.ph);
      // maju ke pantai (z mengecil) lalu memudar saat surut
      w.g.position.set(0, 0.21, 1.62 - u * 1.05);
      const op = Math.sin(Math.PI * Math.min(1, u * 1.08)) * 0.95;
      w.g.children.forEach((c) => { c.material.opacity = op; });
      const s = 0.85 + u * 0.3;
      w.g.scale.set(1, s, s);
    }
    sea.position.y = 0.13 + Math.sin(t * 1.5) * 0.008;
  };
  a.seekTo(0);
  return a;
}

// =====================================================================
// BOULDER BESAR — batu sudut faceted berlumut, retakan, batu pendamping.
// =====================================================================
function buildBoulder() {
  const a = wrapper('boulder_angular_large', 'geology_water');
  const k = kit(a.id);
  const { C, R, scatterGrass, pebbles, rand } = k;

  C(a.root, 0.88, 0.98, 0.13, 12, 0x8a7a5c, 0, 0.065, 0, 0, 0, 0, { jitter: 0.03, lockAxes: 'y' });
  R(a.root, 0.74, 0x64748b, 0, 0.64, 0, { scaleX: 1.12, scaleY: 0.86, scaleZ: 0.98, ry: 0.55 });
  R(a.root, 0.4, 0x5b6b7d, -0.56, 0.36, 0.38, { scaleY: 0.82, ry: 2.0 });
  R(a.root, 0.33, 0x78716c, 0.6, 0.3, 0.36, { scaleY: 0.78, ry: 4.1 });
  R(a.root, 0.26, 0x94a3b8, 0.45, 0.24, -0.55, { scaleY: 0.75, ry: 1.1 });
  // lumut di puncak + sisi teduh
  R(a.root, 0.42, 0x4d7c3f, -0.12, 1.24, -0.05, { detail: 0, scaleY: 0.38, jitter: 0.035 });
  R(a.root, 0.3, 0x5c8d47, 0.34, 1.08, 0.3, { detail: 0, scaleY: 0.4, scaleZ: 0.6, jitter: 0.03 });
  R(a.root, 0.34, 0x3f6d34, -0.66, 0.78, 0.34, { detail: 0, scaleY: 0.62, scaleZ: 0.45, jitter: 0.03 });
  // retakan gelap muka depan + urat kuarsa
  k.bar(a.root, [-0.28, 1.18, 0.62], [0.05, 0.55, 0.74], 0.05, 0x2e3742);
  k.bar(a.root, [0.05, 0.55, 0.74], [0.42, 0.38, 0.62], 0.04, 0x2e3742);
  k.bar(a.root, [-0.62, 0.42, 0.66], [0.18, 0.92, 0.66], 0.045, 0xe2e8f0);
  scatterGrass(a.root, 12, -0.85, 0.85, -0.78, 0.82, () => 0.13, true);
  pebbles(a.root, 14, -0.88, 0.88, 0.5, 0.88, 0.1, 0.08);
  return a; // geologi diam
}

// =====================================================================
// GUGUS BATU SEDANG — lima batu beda ukuran/warna + lumut + kerikil.
// =====================================================================
function buildRockCluster() {
  const a = wrapper('rock_cluster_medium', 'geology_water');
  const k = kit(a.id);
  const { C, R, scatterGrass, pebbles, rand } = k;

  C(a.root, 0.68, 0.76, 0.12, 11, 0x8a7a5c, 0, 0.06, 0, 0, 0, 0, { jitter: 0.03, lockAxes: 'y' });
  const rocks = [
    [0, 0.4, 0x78716c, -0.05], [-0.48, 0.3, 0x64748b, 0.22], [0.46, 0.33, 0x8a7a5c, 0.18],
    [-0.3, 0.22, 0x94a3b8, -0.38], [0.34, 0.24, 0x6b6259, -0.34], [0.05, 0.18, 0xa8a29e, 0.48],
  ];
  for (const [x, r, col, z] of rocks) {
    R(a.root, r, col, x, 0.1 + r * 0.72, z, { scaleY: 0.8, ry: rand(0, TAU) });
  }
  R(a.root, 0.26, 0x4d7c3f, -0.08, 0.66, -0.02, { detail: 0, scaleY: 0.36, jitter: 0.03 });
  R(a.root, 0.18, 0x5c8d47, 0.44, 0.52, 0.2, { detail: 0, scaleY: 0.38, jitter: 0.025 });
  k.bar(a.root, [-0.3, 0.62, 0.3], [0.16, 0.34, 0.42], 0.035, 0x44403c);
  scatterGrass(a.root, 10, -0.68, 0.68, -0.6, 0.65, () => 0.12, true);
  pebbles(a.root, 16, -0.72, 0.72, 0.3, 0.72, 0.09, 0.07);
  return a; // geologi diam
}

// =====================================================================
// DASAR KERIKIL SUNGAI — puluhan kerikil warna-warni di air dangkal.
// =====================================================================
function buildPebbleBed() {
  const a = wrapper('river_pebble_bed', 'geology_water');
  const k = kit(a.id);
  const { B, C, R, rand } = k;

  C(a.root, 0.72, 0.8, 0.14, 13, 0x8a7a5c, 0, 0.07, 0, 0, 0, 0, { jitter: 0.03, lockAxes: 'y' });
  const cols = [0x94a3b8, 0x78716c, 0xa8a29e, 0x64748b, 0xb6a48c, 0x8c7a68, 0xcbd5e1];
  for (let i = 0; i < 46; i++) {
    const ang = rand(0, TAU);
    const rad = Math.sqrt(rand(0, 1)) * 0.56;
    const r = rand(0.07, 0.15);
    R(a.root, r, cols[i % cols.length], Math.cos(ang) * rad, 0.13 + r * 0.42, Math.sin(ang) * rad * 0.92,
      { detail: 0, scaleY: 0.52, ry: rand(0, TAU), jitter: r * 0.12 });
  }
  // batu besar penanda + lumut
  R(a.root, 0.24, 0x64748b, -0.48, 0.3, -0.32, { scaleY: 0.72, ry: 1.4 });
  R(a.root, 0.15, 0x4d7c3f, -0.48, 0.46, -0.32, { detail: 0, scaleY: 0.38, jitter: 0.025 });
  R(a.root, 0.19, 0x78716c, 0.55, 0.26, 0.38, { scaleY: 0.7, ry: 3.2 });
  // lembaran air dangkal + riak mengalir
  const water = C(a.root, 0.68, 0.72, 0.07, 13, 0x38bdf8, 0, 0.22, 0, 0, 0, 0,
    { jitter: 0.015, emissive: 0x0284c7, emissiveIntensity: 0.22, ...WATER, opacity: 0.55 });
  const streaks = [];
  for (let i = 0; i < 8; i++) {
    const st = B(a.root, rand(0.04, 0.07), 0.02, rand(0.28, 0.5), 0xe0f2fe,
      rand(-0.55, 0.55), 0.265, 0, 0, rand(-0.08, 0.08), 0,
      { emissive: 0x7dd3fc, emissiveIntensity: 0.5, castShadow: false });
    streaks.push({ m: st, ph: rand(0, 1), speed: rand(0.2, 0.3) });
  }
  const ripple = k.ripples(a.root, 2, { x: -0.48, y: 0.27, z: -0.32, rMax: 0.42, period: 2.2 });
  a.seekTo = (t) => {
    for (const st of streaks) st.m.position.z = -0.6 + frac(t * st.speed + st.ph) * 1.2;
    water.position.y = 0.22 + Math.sin(t * 2.0) * 0.005;
    ripple(t);
  };
  a.seekTo(0);
  return a;
}

// =====================================================================
// LAPISAN BATUBARA CUTAWAY — seam hitam mengkilap di antara batupasir,
// penyangga kayu tambang, tumpukan batubara di muka potongan.
// =====================================================================
function buildCoalSeam() {
  const a = wrapper('coal_seam_cutaway', 'geology_water');
  const k = kit(a.id);
  const { B, R, scatterGrass, pebbles, rand } = k;

  k.strata(a.root, 2.8, 1.6, [
    [0.34, 0x8a7a5c],                    // batupasir bawah
    [0.2, 0x57534e],                     // shale
    [0.34, 0x1e293b, { mat: { roughness: 0.32, metalness: 0.18, shadeVariance: 0.1 } }], // seam batubara
    [0.18, 0x44403c],                    // shale atas
    [0.32, 0xb6a48c],                    // batupasir atas
    [0.13, 0x4d7c3f],                    // rumput
  ]);
  // gumpalan batubara menonjol di muka seam + kilau facet
  for (let i = 0; i < 13; i++) {
    const r = rand(0.09, 0.17);
    R(a.root, r, i % 3 ? 0x111827 : 0x273449, rand(-1.28, 1.28), rand(0.62, 0.82), 0.82,
      { detail: 0, scaleY: 0.78, scaleZ: 0.55, ry: rand(0, TAU), jitter: 0.02, roughness: 0.3, metalness: 0.2 });
  }
  // penyangga kayu tambang di muka potongan (dua tiang + balok atas)
  for (const px of [-0.85, 0.85]) {
    B(a.root, 0.13, 0.95, 0.13, 0x78350f, px, 0.48, 0.98, 0, 0, px < 0 ? 0.03 : -0.03, { jitter: 0.012 });
  }
  B(a.root, 2.0, 0.14, 0.15, 0x92400e, 0, 1.0, 0.98, 0, 0, 0, { jitter: 0.012 });
  k.bar(a.root, [-0.85, 0.12, 0.98], [-0.25, 0.95, 0.98], 0.07, 0x92400e);
  k.bar(a.root, [0.85, 0.12, 0.98], [0.25, 0.95, 0.98], 0.07, 0x92400e);
  // tumpukan batubara + gerobak kecil di depan
  for (let i = 0; i < 10; i++) {
    const r = rand(0.1, 0.19);
    R(a.root, r, 0x111827, -1.05 + rand(-0.28, 0.28), r * 0.62 + (i > 6 ? 0.16 : 0), 1.08 + rand(-0.14, 0.14),
      { detail: 0, scaleY: 0.72, ry: rand(0, TAU), roughness: 0.32, metalness: 0.18 });
  }
  const cart = new THREE.Group();
  cart.position.set(0.95, 0, 1.12);
  cart.rotation.y = -0.25;
  a.root.add(cart);
  B(cart, 0.62, 0.3, 0.44, 0x57534e, 0, 0.34, 0, 0, 0, 0, { jitter: 0.015, roughness: 0.55, metalness: 0.3 });
  B(cart, 0.68, 0.06, 0.5, 0x44403c, 0, 0.5, 0);
  for (let i = 0; i < 5; i++) {
    R(cart, rand(0.09, 0.14), 0x111827, rand(-0.2, 0.2), 0.56, rand(-0.13, 0.13),
      { detail: 0, scaleY: 0.7, roughness: 0.32, metalness: 0.18 });
  }
  for (const [wx, wz] of [[-0.22, 0.24], [0.22, 0.24], [-0.22, -0.24], [0.22, -0.24]]) {
    k.C(cart, 0.11, 0.11, 0.06, 10, 0x292524, wx, 0.11, wz, Math.PI / 2, 0, 0, { roughness: 0.5, metalness: 0.35 });
  }
  B(a.root, 2.9, 0.08, 0.72, 0x6b6259, 0, 0.04, 1.1, 0, 0, 0, { jitter: 0.03, lockAxes: 'y' });
  scatterGrass(a.root, 10, -1.35, 1.35, -0.75, 0.75, () => 1.52, false);
  pebbles(a.root, 10, -1.35, 1.35, 0.88, 1.32, 0.07, 0.07);
  return a; // geologi diam
}

// =====================================================================
// DINDING TAMBANG KAPUR — bench berundak pucat, blok potongan, ramp.
// =====================================================================
function buildLimestoneQuarry() {
  const a = wrapper('limestone_quarry_wall', 'geology_water');
  const k = kit(a.id);
  const { B, R, scatterGrass, pebbles, rand } = k;

  // tiga bench berundak mundur ke belakang
  const benchCols = [0xd6d3d1, 0xe7e2d9, 0xcfc9bd];
  for (let i = 0; i < 3; i++) {
    const h = 0.85;
    const d = 1.8 - i * 0.52;
    B(a.root, 3.4 - i * 0.25, h, d, benchCols[i], (i % 2 ? 1 : -1) * 0.06, i * h + h / 2, -0.9 + d / 2, 0, 0, 0,
      { segW: 5, segH: 2, segD: 2, jitter: 0.045, lockAxes: 'y' });
    // garis strata + lubang bor di muka bench
    B(a.root, 3.3 - i * 0.25, 0.06, 0.05, 0xb8b0a0, 0, i * h + 0.42, -0.9 + d + 0.02, 0, 0, 0, { jitter: 0.015 });
    for (let j = 0; j < 6; j++) {
      k.C(a.root, 0.035, 0.035, 0.06, 6, 0x78716c, -1.35 + j * 0.54, i * h + 0.66, -0.9 + d + 0.02, Math.PI / 2, 0, 0);
    }
    // rubble di lantai bench
    for (let j = 0; j < 5; j++) {
      const r = rand(0.09, 0.2);
      R(a.root, r, benchCols[(i + j) % 3], rand(-1.5, 1.5), (i + 1) * h + r * 0.4, -0.9 + d - rand(0.05, 0.3),
        { detail: 0, scaleY: 0.65, ry: rand(0, TAU) });
    }
  }
  // ramp tanah menanjak sisi kanan
  B(a.root, 0.8, 0.14, 2.3, 0xb6a48c, 1.38, 0.82, 0.05, -0.62, 0, 0, { segD: 5, jitter: 0.03 });
  // blok kapur potongan tersusun rapi di depan kiri
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3 - (row === 2 ? 1 : 0); col++) {
      B(a.root, 0.52, 0.3, 0.4, row % 2 ? 0xe7e2d9 : 0xd6d3d1,
        -1.25 + col * 0.58 + (row % 2) * 0.12, 0.15 + row * 0.31, 1.08, 0, rand(-0.04, 0.04), 0,
        { jitter: 0.012, shadeVariance: 0.04 });
    }
  }
  // lantai tambang + genangan kecil + kerikil kapur
  B(a.root, 3.5, 0.1, 0.95, 0xcac2b2, 0, 0.05, 1.12, 0, 0, 0, { segW: 5, jitter: 0.03, lockAxes: 'y' });
  const puddle = k.C(a.root, 0.42, 0.46, 0.05, 11, 0x7dd3fc, 0.75, 0.12, 1.22, 0, 0, 0,
    { emissive: 0x0284c7, emissiveIntensity: 0.2, ...WATER, opacity: 0.8 });
  puddle.scale.z = 0.65;
  pebbles(a.root, 18, -1.65, 1.65, 0.82, 1.45, 0.09, 0.09);
  scatterGrass(a.root, 8, -1.5, 1.5, -0.85, -0.55, () => 2.57, false);
  return a; // geologi diam
}

// =====================================================================
// JEMBATAN KAYU — papan melengkung, tiang + tali pegangan melendut,
// abutment batu, aliran kecil di bawah.
// =====================================================================
function buildFootbridge() {
  const a = wrapper('wooden_footbridge', 'geology_water');
  const k = kit(a.id);
  const { B, C, R, pebbles, rand } = k;

  const deckY = (z) => 0.3 + 0.26 * Math.cos((z / 1.4) * Math.PI * 0.5) ** 2;
  // aliran di bawah jembatan (mengalir sumbu x)
  B(a.root, 1.45, 0.09, 1.15, 0x0ea5e9, 0, 0.045, 0, 0, 0, 0,
    { segW: 5, segD: 3, jitter: 0.02, lockAxes: 'y', emissive: 0x0369a1, emissiveIntensity: 0.25, ...WATER });
  pebbles(a.root, 12, -0.8, 0.8, -0.5, 0.5, 0.07, 0.07);
  // abutment batu + tanah dua ujung
  for (const sz of [-1, 1]) {
    B(a.root, 1.45, 0.34, 0.58, 0x7c6a55, 0, 0.17, sz * 1.2, 0, 0, 0, { segW: 3, jitter: 0.04, lockAxes: 'y' });
    B(a.root, 1.35, 0.1, 0.5, 0x5c8d47, 0, 0.39, sz * 1.24, 0, 0, 0, { jitter: 0.03, lockAxes: 'y' });
    R(a.root, 0.28, 0x64748b, -0.56, 0.24, sz * 1.0, { scaleY: 0.8, ry: rand(0, TAU) });
    R(a.root, 0.25, 0x78716c, 0.58, 0.21, sz * 1.02, { scaleY: 0.78, ry: rand(0, TAU) });
    // tiang pancang tengah aliran
    if (sz > 0) {
      for (const px of [-0.42, 0.42]) {
        C(a.root, 0.07, 0.085, 0.5, 7, 0x6b4423, px, 0.29, 0, 0, 0, px < 0 ? 0.05 : -0.05, { jitter: 0.012 });
      }
      k.bar(a.root, [-0.42, 0.48, 0], [0.42, 0.48, 0], 0.09, 0x78350f);
    }
  }
  // balok lengkung samping (segmen mengikuti lengkung dek)
  const N = 11;
  for (const sx of [-1, 1]) {
    for (let i = 0; i < N - 1; i++) {
      const z0 = -1.4 + (i / (N - 1)) * 2.8;
      const z1 = -1.4 + ((i + 1) / (N - 1)) * 2.8;
      k.bar(a.root, [sx * 0.52, deckY(z0) - 0.09, z0], [sx * 0.52, deckY(z1) - 0.09, z1], 0.11, 0x78350f);
    }
  }
  // papan dek melintang
  for (let i = 0; i < 15; i++) {
    const z = -1.36 + i * 0.194;
    const slope = (deckY(z + 0.05) - deckY(z - 0.05)) / 0.1;
    B(a.root, 1.18, 0.055, 0.17, i % 2 ? 0x92400e : 0xa85a18, rand(-0.012, 0.012), deckY(z), z,
      Math.atan(slope), rand(-0.015, 0.015), 0, { jitter: 0.01 });
  }
  // tiang pegangan + tali melendut dua tingkat
  for (const sx of [-1, 1]) {
    const postZ = [-1.32, -0.66, 0, 0.66, 1.32];
    const tops = [];
    for (const z of postZ) {
      const y0 = deckY(z);
      C(a.root, 0.04, 0.05, 0.52, 6, 0x6b4423, sx * 0.54, y0 + 0.26, z, 0, 0, sx * 0.03, { jitter: 0.01 });
      k.S(a.root, 0.055, 0x92400e, sx * 0.54, y0 + 0.54, z);
      tops.push([sx * 0.54, y0 + 0.5, z]);
    }
    for (let lvl = 0; lvl < 2; lvl++) {
      const drop = lvl === 0 ? 0 : 0.24;
      for (let i = 0; i < tops.length - 1; i++) {
        const p0 = [tops[i][0], tops[i][1] - drop, tops[i][2]];
        const p1 = [tops[i + 1][0], tops[i + 1][1] - drop, tops[i + 1][2]];
        const mid = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2 - 0.07, (p0[2] + p1[2]) / 2];
        k.bar(a.root, p0, mid, 0.035, 0xc9a86a, true);
        k.bar(a.root, mid, p1, 0.035, 0xc9a86a, true);
      }
    }
  }
  return a; // jembatan diam
}

// =====================================================================
// JEMBATAN BATU LENGKUNG — voussoir + keystone, parapet, lampu lentera,
// aliran di bawah lengkung.
// =====================================================================
function buildStoneArchBridge() {
  const a = wrapper('stone_arch_bridge', 'geology_water');
  const k = kit(a.id);
  const { B, C, R, pebbles, rand } = k;

  // aliran di bawah
  B(a.root, 1.75, 0.09, 1.3, 0x0ea5e9, 0, 0.045, 0, 0, 0, 0,
    { segW: 5, segD: 3, jitter: 0.02, lockAxes: 'y', emissive: 0x0369a1, emissiveIntensity: 0.25, ...WATER });
  pebbles(a.root, 12, -0.9, 0.9, -0.6, 0.6, 0.07, 0.07);
  // abutment batu susun dua ujung
  for (const sz of [-1, 1]) {
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        B(a.root, 0.5, 0.3, 0.52, (row + col) % 2 ? 0x78716c : 0x8a8178,
          -0.52 + col * 0.52, 0.16 + row * 0.31, sz * (1.24 - row * 0.05), 0, rand(-0.02, 0.02), 0,
          { jitter: 0.02, lockAxes: 'y' });
      }
    }
    B(a.root, 1.7, 0.12, 0.58, 0x5c8d47, 0, 0.98, sz * 1.3, 0, 0, 0, { jitter: 0.03, lockAxes: 'y' });
  }
  // lengkung: voussoir radial + keystone tengah lebih besar
  const Rr = 1.18;
  const cy = 0.02;
  const NA = 13;
  for (let i = 0; i < NA; i++) {
    const ang = (0.07 + 0.86 * (i / (NA - 1))) * Math.PI; // ujung lengkung ditopang abutment
    const z = Math.cos(ang) * Rr;
    const y = cy + Math.sin(ang) * Rr;
    const isKey = i === (NA - 1) / 2;
    B(a.root, 1.34, isKey ? 0.4 : 0.3, isKey ? 0.36 : 0.31, isKey ? 0xa8a29e : (i % 2 ? 0x78716c : 0x8a8178),
      0, y, z, Math.PI / 2 - ang, 0, 0, { jitter: 0.015 });
  }
  // spandrel: kolom batu dari lengkung ke dek + dek batu melengkung landai
  const deckY = (z) => 1.06 + 0.14 * Math.max(0, 1 - (z / 1.45) ** 2);
  for (let i = 0; i < 11; i++) {
    const z = -1.3 + i * 0.26;
    const archTop = cy + Math.sqrt(Math.max(0, Rr * Rr - z * z)) + 0.13;
    const dy = deckY(z);
    if (dy - archTop > 0.05) {
      B(a.root, 1.34, dy - archTop, 0.27, i % 2 ? 0x847a6e : 0x78716c, 0, (dy + archTop) / 2, z, 0, 0, 0,
        { jitter: 0.02, lockAxes: 'y' });
    }
    const slope = (deckY(z + 0.05) - deckY(z - 0.05)) / 0.1;
    B(a.root, 1.5, 0.09, 0.28, 0x9c948a, 0, dy + 0.045, z, Math.atan(slope), 0, 0, { jitter: 0.012 });
    // parapet + capstone
    for (const sx of [-1, 1]) {
      B(a.root, 0.14, 0.24, 0.27, 0x78716c, sx * 0.68, dy + 0.2, z, Math.atan(slope), 0, 0, { jitter: 0.015 });
      B(a.root, 0.2, 0.07, 0.3, 0xa8a29e, sx * 0.68, dy + 0.35, z, Math.atan(slope), 0, 0, { jitter: 0.01 });
    }
  }
  // lampu lentera di tengah jembatan
  for (const sx of [-1, 1]) {
    C(a.root, 0.045, 0.06, 0.46, 7, 0x292524, sx * 0.68, deckY(0) + 0.52, 0, 0, 0, 0,
      { roughness: 0.5, metalness: 0.4 });
    B(a.root, 0.2, 0.26, 0.2, 0xfbbf24, sx * 0.68, deckY(0) + 0.86, 0, 0, Math.PI / 4, 0,
      { emissive: 0xf59e0b, emissiveIntensity: 0.85, roughness: 0.4 });
    k.K(a.root, 0.19, 0.16, 4, 0x292524, sx * 0.68, deckY(0) + 1.06, 0, 0, Math.PI / 4, 0);
  }
  R(a.root, 0.3, 0x64748b, -0.85, 0.24, 0.75, { scaleY: 0.78, ry: 1.0 });
  R(a.root, 0.26, 0x78716c, 0.88, 0.21, -0.8, { scaleY: 0.76, ry: 2.6 });
  return a; // jembatan diam
}

// =====================================================================
// API UNGGUN — lingkar batu, kayu teepee, api faceted berkedip, asap,
// percik bara naik, bangku kayu gelondongan.
// =====================================================================
function buildCampfire() {
  const a = wrapper('campfire_ring', 'geology_water');
  const k = kit(a.id);
  const { B, C, K, R, S, pebbles, puffs, rand } = k;

  C(a.root, 0.78, 0.88, 0.1, 12, 0x6b5a43, 0, 0.05, 0, 0, 0, 0, { jitter: 0.03, lockAxes: 'y' });
  C(a.root, 0.42, 0.48, 0.09, 11, 0x44403c, 0, 0.11, 0, 0, 0, 0, { jitter: 0.03, lockAxes: 'y' }); // abu
  // lingkar batu
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * TAU + 0.15;
    const r = rand(0.13, 0.19);
    R(a.root, r, [0x78716c, 0x64748b, 0x8a8178][i % 3], Math.cos(ang) * 0.52, r * 0.68, Math.sin(ang) * 0.52,
      { scaleY: 0.78, ry: rand(0, TAU) });
  }
  // kayu bakar teepee + gelondongan silang, ujung potongan pucat
  const logs = [];
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * TAU + 0.4;
    const p0 = [Math.cos(ang) * 0.34, 0.13, Math.sin(ang) * 0.34];
    const p1 = [Math.cos(ang) * 0.05, 0.52, Math.sin(ang) * 0.05];
    logs.push(k.bar(a.root, p0, p1, 0.095, i % 2 ? 0x6b4423 : 0x5c3a21, true, { jitter: 0.012 }));
    S(a.root, 0.05, 0xd9b98a, p0[0], p0[1] + 0.01, p0[2], { sy: 0.8 });
  }
  k.bar(a.root, [-0.36, 0.16, 0.12], [0.34, 0.2, -0.08], 0.11, 0x4a2e18, true, { jitter: 0.012 });
  k.bar(a.root, [-0.3, 0.2, -0.2], [0.36, 0.15, 0.16], 0.1, 0x5c3a21, true, { jitter: 0.012 });
  // bara menyala
  const embers = [];
  for (let i = 0; i < 9; i++) {
    const e = S(a.root, rand(0.035, 0.06), 0xf97316, rand(-0.22, 0.22), 0.17, rand(-0.22, 0.22),
      { sy: 0.6, castShadow: false, emissive: 0xea580c, emissiveIntensity: 0.9 });
    embers.push({ m: e, ph: rand(0, TAU) });
  }
  // lidah api faceted berlapis: oranye luar, kuning, inti pucat
  const flames = [];
  const flameDefs = [
    [0, 0.3, 0, 0.3, 0.72, 0xf97316, 0xea580c, 0.85],
    [0.13, 0.3, 0.08, 0.2, 0.55, 0xfb923c, 0xf97316, 0.95],
    [-0.14, 0.3, -0.05, 0.19, 0.5, 0xf97316, 0xea580c, 0.9],
    [0.02, 0.32, 0.02, 0.17, 0.52, 0xfbbf24, 0xf59e0b, 1.05],
    [0, 0.34, 0, 0.1, 0.36, 0xfde68a, 0xfbbf24, 1.2],
  ];
  flameDefs.forEach(([x, y, z, r, h, col, em, ei], i) => {
    const f = K(a.root, r, h, 7, col, x, y + h / 2, z, 0, rand(0, TAU), 0,
      { jitter: 0.035, emissive: em, emissiveIntensity: ei, roughness: 0.6, castShadow: false });
    flames.push({ m: f, x, y, z, h, ph: i * 1.37 });
  });
  // asap + percik
  const smoke = puffs(a.root, 7, { x: 0, y: 0.95, z: 0, r: 0.17, color: 0x9aa5b1, rise: 1.25, period: 3.8, op: 0.4, spread: 0.22, s0: 0.5, s1: 1.6 });
  const sparks = [];
  for (let i = 0; i < 9; i++) {
    const s = S(a.root, 0.022, 0xfbbf24, 0, 0.6, 0,
      { castShadow: false, emissive: 0xf59e0b, emissiveIntensity: 1.4 });
    sparks.push({ m: s, ph: rand(0, 1), ang: rand(0, TAU), rad: rand(0.05, 0.2) });
  }
  // bangku gelondongan + tumpukan kayu cadangan
  for (const [x, z, ry] of [[-0.8, 0.5, 0.7], [0.8, 0.46, -0.65]]) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    a.root.add(g);
    C(g, 0.16, 0.16, 0.88, 9, 0x6b4423, 0, 0.24, 0, 0, 0, Math.PI / 2, { jitter: 0.02 });
    C(g, 0.155, 0.155, 0.04, 9, 0xd9b98a, -0.45, 0.24, 0, 0, 0, Math.PI / 2);
    C(g, 0.155, 0.155, 0.04, 9, 0xd9b98a, 0.45, 0.24, 0, 0, 0, Math.PI / 2);
    B(g, 0.12, 0.14, 0.24, 0x5c3a21, -0.38, 0.07, 0);
    B(g, 0.12, 0.14, 0.24, 0x5c3a21, 0.38, 0.07, 0);
  }
  for (let i = 0; i < 4; i++) {
    k.bar(a.root, [-0.98, 0.1 + (i > 1 ? 0.15 : 0), -0.55 + (i % 2) * 0.17],
      [-0.45, 0.1 + (i > 1 ? 0.15 : 0), -0.55 + (i % 2) * 0.17], 0.13, 0x5c3a21, true, { jitter: 0.012 });
  }
  pebbles(a.root, 10, -0.8, 0.8, 0.62, 0.95, 0.07, 0.06);

  a.seekTo = (t) => {
    for (const f of flames) {
      const flick = 1 + Math.sin(t * 7.3 + f.ph) * 0.13 + Math.sin(t * 11.7 + f.ph * 2.1) * 0.07;
      f.m.scale.set(2 - flick > 0 ? 1 / Math.sqrt(flick) : 1, flick, 1 / Math.sqrt(flick));
      f.m.position.y = f.y + (f.h * flick) / 2;
      f.m.position.x = f.x + Math.sin(t * 3.1 + f.ph) * 0.025;
      f.m.rotation.z = Math.sin(t * 4.3 + f.ph) * 0.07;
      f.m.rotation.y = f.ph + t * 0.6;
      f.m.material.emissiveIntensity = 0.85 + Math.sin(t * 9.1 + f.ph) * 0.22;
    }
    for (const e of embers) {
      e.m.material.emissiveIntensity = 0.75 + Math.sin(t * 2.6 + e.ph) * 0.4;
    }
    for (const s of sparks) {
      const u = frac(t * 0.42 + s.ph);
      s.m.position.set(
        Math.cos(s.ang + u * 2.2) * s.rad * (0.4 + u),
        0.62 + u * 1.15,
        Math.sin(s.ang + u * 2.2) * s.rad * (0.4 + u),
      );
      s.m.scale.setScalar(1 - u * 0.65);
    }
    smoke(t);
  };
  a.seekTo(0);
  return a;
}

// =====================================================================
// DERMAGA KAYU — papan + tiang pancang, peti/barrel/lentera, perahu
// kecil menempel bergoyang di air.
// =====================================================================
function buildDockPier() {
  const a = wrapper('wooden_dock_pier', 'geology_water');
  const k = kit(a.id);
  const { B, C, R, S, pebbles, rand } = k;

  // air di sekeliling dermaga
  const water = B(a.root, 2.9, 0.1, 3.35, 0x0ea5e9, 0.25, 0.05, 0, 0, 0, 0,
    { segW: 6, segD: 8, jitter: 0.02, lockAxes: 'y', emissive: 0x0369a1, emissiveIntensity: 0.22, ...WATER });
  // dek papan melintang di atas balok memanjang
  for (const sx of [-1, 1]) {
    B(a.root, 0.13, 0.14, 3.2, 0x6b4423, sx * 0.52, 0.5, 0, 0, 0, 0, { jitter: 0.012 });
  }
  for (let i = 0; i < 15; i++) {
    const z = -1.52 + i * 0.217;
    B(a.root, 1.4, 0.07, 0.19, i % 2 ? 0x92400e : 0xa85a18, rand(-0.015, 0.015), 0.6, z,
      0, rand(-0.012, 0.012), 0, { jitter: 0.012 });
  }
  // tiang pancang berpasangan + penyangga silang + tali lilit
  for (let i = 0; i < 4; i++) {
    const z = -1.35 + i * 0.9;
    for (const sx of [-1, 1]) {
      C(a.root, 0.075, 0.09, 0.88, 7, 0x5c3a21, sx * 0.58, 0.47, z, 0, 0, sx * 0.04, { jitter: 0.015 });
      C(a.root, 0.095, 0.095, 0.09, 7, 0xc9a86a, sx * 0.6, 0.78, z, 0, 0, sx * 0.04);
    }
    k.bar(a.root, [-0.58, 0.18, z], [0.58, 0.48, z], 0.06, 0x6b4423);
    k.bar(a.root, [0.58, 0.18, z], [-0.58, 0.48, z], 0.06, 0x6b4423);
  }
  // peti, barrel, gulungan tali, lentera ujung dermaga
  B(a.root, 0.44, 0.4, 0.44, 0xb45309, -0.38, 0.84, -1.25, 0, 0.18, 0, { jitter: 0.015 });
  B(a.root, 0.46, 0.07, 0.46, 0x92400e, -0.38, 1.06, -1.25, 0, 0.18, 0);
  B(a.root, 0.36, 0.32, 0.36, 0xd97706, -0.34, 1.25, -1.22, 0, -0.12, 0, { jitter: 0.015 });
  C(a.root, 0.19, 0.16, 0.46, 10, 0x78350f, 0.42, 0.87, -1.3, 0, 0, 0, { jitter: 0.015 });
  for (const hy of [0.72, 0.88, 1.04]) {
    const hoop = makeFacetedMesh(new THREE.TorusGeometry(0.185, 0.02, 5, 14), 0x44403c, { seed: k.seed() });
    hoop.rotation.x = Math.PI / 2;
    hoop.position.set(0.42, hy, -1.3);
    a.root.add(hoop);
  }
  const coil = makeFacetedMesh(new THREE.TorusGeometry(0.17, 0.05, 6, 14), 0xc9a86a, { seed: k.seed(), jitter: 0.01 });
  coil.rotation.x = Math.PI / 2;
  coil.position.set(-0.42, 0.67, 0.55);
  a.root.add(coil);
  C(a.root, 0.045, 0.06, 0.85, 7, 0x5c3a21, -0.55, 1.05, 1.45);
  const lantern = new THREE.Group();
  lantern.position.set(-0.55, 1.52, 1.45);
  a.root.add(lantern);
  B(lantern, 0.19, 0.24, 0.19, 0xfbbf24, 0, 0, 0, 0, Math.PI / 4, 0,
    { emissive: 0xf59e0b, emissiveIntensity: 0.85, castShadow: false });
  k.K(lantern, 0.18, 0.15, 4, 0x292524, 0, 0.2, 0, 0, Math.PI / 4, 0);
  // perahu kecil menempel sisi kanan dermaga
  const boat = new THREE.Group();
  boat.position.set(1.28, 0.1, 0.35);
  a.root.add(boat);
  k.prismYZ(boat, [[-0.88, 0.4], [-0.66, 0.06], [0.52, 0.03], [0.95, 0.44], [0.32, 0.47], [-0.42, 0.47]],
    0.62, 0x9a3412, { jitter: 0.015 });
  B(boat, 0.5, 0.06, 1.5, 0x5c3a21, 0, 0.44, -0.05, 0, 0, 0, { jitter: 0.01 }); // lantai dalam
  for (const bz of [-0.5, 0.05, 0.55]) {
    B(boat, 0.56, 0.05, 0.2, 0xb45309, 0, 0.5, bz, 0, 0, 0, { jitter: 0.01 });
  }
  for (const sx of [-1, 1]) {
    k.bar(boat, [sx * 0.31, 0.47, -0.82], [sx * 0.31, 0.5, 0.86], 0.055, 0x78350f);
  }
  // dayung bersandar + keranjang ikan
  k.bar(boat, [0.18, 0.52, -0.7], [0.34, 0.78, 0.25], 0.04, 0xc9a86a, true);
  B(boat, 0.16, 0.03, 0.34, 0xb45309, 0.36, 0.82, 0.36, 0.5, 0, 0);
  C(boat, 0.17, 0.13, 0.24, 9, 0xc9a86a, -0.08, 0.58, -0.62, 0, 0, 0, { jitter: 0.015 });
  S(boat, 0.11, 0x94a3b8, -0.08, 0.72, -0.62, { sy: 0.45, sz: 1.5 });
  // tali tambat dermaga -> perahu
  k.bar(a.root, [0.62, 0.66, 1.05], [1.12, 0.58, 1.12], 0.032, 0xc9a86a, true);
  k.bar(a.root, [0.62, 0.66, -0.35], [1.05, 0.55, -0.42], 0.032, 0xc9a86a, true);
  // riak air + buih tiang
  const streaks = [];
  for (let i = 0; i < 10; i++) {
    const st = B(a.root, rand(0.35, 0.7), 0.025, 0.055, 0xbae6fd, 0, 0.115, rand(-1.6, 1.6), 0, 0, 0,
      { emissive: 0x7dd3fc, emissiveIntensity: 0.4, castShadow: false });
    streaks.push({ m: st, ph: rand(0, 1), speed: rand(0.05, 0.09), z: st.position.z });
  }
  const ripple = k.ripples(a.root, 2, { x: 1.28, y: 0.12, z: 0.35, rMax: 0.85, period: 3.0, ellipse: 1.5 });
  pebbles(a.root, 8, -0.9, -0.7, -1.6, 1.6, 0.06, 0.08);

  a.seekTo = (t) => {
    boat.position.y = 0.1 + Math.sin(t * 1.35) * 0.035;
    boat.rotation.z = Math.sin(t * 1.1 + 0.6) * 0.045;
    boat.rotation.x = Math.sin(t * 0.9) * 0.03;
    lantern.rotation.z = Math.sin(t * 1.6) * 0.06;
    lantern.rotation.x = Math.sin(t * 1.25 + 1.2) * 0.045;
    water.position.y = 0.05 + Math.sin(t * 1.4) * 0.006;
    for (const st of streaks) {
      st.m.position.x = -1.05 + frac(t * st.speed + st.ph) * 2.7;
      st.m.position.z = st.z + Math.sin(t * 0.8 + st.ph * TAU) * 0.05;
    }
    ripple(t);
  };
  a.seekTo(0);
  return a;
}

// =====================================================================
// SINGKAPAN BIJIH BESI — batuan karat berlapis pita hematit gelap
// metalik + bintik oker.
// =====================================================================
function buildIronOre() {
  const a = wrapper('iron_ore_outcrop', 'geology_water');
  const k = kit(a.id);
  const { C, R, S, scatterGrass, pebbles, rand } = k;

  C(a.root, 0.78, 0.86, 0.13, 12, 0x8a6a52, 0, 0.065, 0, 0, 0, 0, { jitter: 0.03, lockAxes: 'y' });
  R(a.root, 0.62, 0x9a3412, 0, 0.6, -0.05, { scaleX: 1.1, scaleY: 0.85, ry: 0.6 });
  R(a.root, 0.42, 0x7c2d12, -0.55, 0.4, 0.3, { scaleY: 0.82, ry: 2.2 });
  R(a.root, 0.38, 0xb45309, 0.56, 0.36, 0.28, { scaleY: 0.8, ry: 4.3 });
  R(a.root, 0.3, 0x8c4a2f, 0.18, 0.28, 0.58, { scaleY: 0.75, ry: 1.5 });
  // pita hematit gelap metalik melintasi muka batuan
  const bandCols = [0x3f2a2a, 0x57534e, 0x292524];
  for (let i = 0; i < 4; i++) {
    const y0 = 0.34 + i * 0.21;
    k.bar(a.root, [-0.62 + i * 0.06, y0, 0.52 - i * 0.05], [0.58 - i * 0.05, y0 + 0.17, 0.5 - i * 0.06],
      0.085, bandCols[i % 3], false, { roughness: 0.38, metalness: 0.45 });
  }
  // gumpalan hematit + bintik oker/kuning
  for (let i = 0; i < 14; i++) {
    const r = rand(0.05, 0.11);
    R(a.root, r, i % 2 ? 0x3f2a2a : 0x6b3a2a, rand(-0.75, 0.75), rand(0.2, 0.95), rand(0.3, 0.62),
      { detail: 0, scaleY: 0.75, scaleZ: 0.55, jitter: 0.015, roughness: 0.4, metalness: 0.4 });
  }
  for (let i = 0; i < 12; i++) {
    S(a.root, rand(0.025, 0.045), i % 2 ? 0xd97706 : 0xfbbf24, rand(-0.8, 0.8), rand(0.18, 1.0), rand(0.35, 0.66),
      { castShadow: false, roughness: 0.55 });
  }
  // pecahan bijih di alas
  for (let i = 0; i < 8; i++) {
    const r = rand(0.08, 0.15);
    R(a.root, r, i % 2 ? 0x9a3412 : 0x3f2a2a, rand(-0.82, 0.82), r * 0.62, rand(0.5, 0.8),
      { detail: 0, scaleY: 0.7, ry: rand(0, TAU), roughness: 0.45, metalness: 0.3 });
  }
  scatterGrass(a.root, 8, -0.8, 0.8, -0.68, 0.35, () => 0.13, false);
  pebbles(a.root, 10, -0.85, 0.85, 0.52, 0.85, 0.1, 0.07);
  return a; // geologi diam
}

// =====================================================================
// URAT TEMBAGA CUTAWAY — urat malakit teal bercabang di muka potongan,
// bintik tembaga native oranye metalik + azurit biru.
// =====================================================================
function buildCopperVein() {
  const a = wrapper('copper_vein_cutaway', 'geology_water');
  const k = kit(a.id);
  const { B, R, S, scatterGrass, pebbles, rand } = k;

  k.strata(a.root, 2.2, 1.4, [
    [0.36, 0x57534e],
    [0.42, 0x78716c],
    [0.3, 0x8a7a5c],
    [0.14, 0x4d7c3f],
  ]);
  // urat utama teal miring + cabang-cabang di muka potongan (z depan)
  const vein = (p0, p1, th, col) => k.bar(a.root, [p0[0], p0[1], 0.72], [p1[0], p1[1], 0.72], th, col,
    false, { emissive: 0x0d9488, emissiveIntensity: 0.22, roughness: 0.45 });
  vein([-0.95, 0.12], [-0.35, 0.62], 0.15, 0x0d9488);
  vein([-0.35, 0.62], [0.3, 1.02], 0.13, 0x14b8a6);
  vein([0.3, 1.02], [0.88, 1.18], 0.09, 0x0d9488);
  vein([-0.35, 0.62], [-0.85, 0.95], 0.07, 0x2dd4bf);
  vein([-0.05, 0.82], [0.05, 0.3], 0.065, 0x0f766e);
  vein([0.3, 1.02], [0.72, 0.62], 0.06, 0x2dd4bf);
  vein([-0.68, 0.34], [-0.2, 0.18], 0.055, 0x14b8a6);
  // gumpalan malakit + azurit + tembaga native di sepanjang urat
  const veinPts = [[-0.8, 0.25], [-0.5, 0.5], [-0.2, 0.72], [0.12, 0.92], [0.45, 1.08], [0.75, 1.15], [-0.6, 0.82], [0.55, 0.78]];
  for (const [x, y] of veinPts) {
    const r = rand(0.09, 0.15);
    R(a.root, r, 0x0d9488, x, y, 0.74, { detail: 0, scaleY: 0.8, scaleZ: 0.5, jitter: 0.02, emissive: 0x0d9488, emissiveIntensity: 0.25, roughness: 0.4 });
  }
  for (let i = 0; i < 12; i++) {
    S(a.root, rand(0.028, 0.05), i % 2 ? 0x2563eb : 0x1d4ed8, rand(-0.95, 0.95), rand(0.15, 1.15), 0.74,
      { castShadow: false, emissive: 0x1e40af, emissiveIntensity: 0.3, roughness: 0.4 });
  }
  for (let i = 0; i < 12; i++) {
    S(a.root, rand(0.025, 0.045), 0xea7a3c, rand(-0.95, 0.95), rand(0.12, 1.18), 0.75,
      { castShadow: false, emissive: 0xc2410c, emissiveIntensity: 0.35, roughness: 0.3, metalness: 0.65 });
  }
  // rubble berurat teal di depan + permukaan rumput/batu
  B(a.root, 2.3, 0.09, 0.58, 0x8a7a5c, 0, 0.045, 0.95, 0, 0, 0, { jitter: 0.03, lockAxes: 'y' });
  for (let i = 0; i < 9; i++) {
    const r = rand(0.09, 0.18);
    R(a.root, r, i % 3 ? 0x78716c : 0x0f766e, rand(-1.0, 1.0), r * 0.62, rand(0.8, 1.12),
      { detail: 0, scaleY: 0.72, ry: rand(0, TAU) });
  }
  scatterGrass(a.root, 9, -1.05, 1.05, -0.65, 0.65, () => 1.23, false);
  pebbles(a.root, 8, -1.05, 1.05, 0.82, 1.15, 0.08, 0.06);
  return a; // geologi diam
}

// =====================================================================
// VENT GEOTERMAL CUTAWAY — dapur magma menyala, saluran panas, kolam
// mineral toska berbusa belerang, uap naik.
// =====================================================================
function buildGeothermal() {
  const a = wrapper('geothermal_vent_cutaway', 'geology_water');
  const k = kit(a.id);
  const { B, C, K, R, S, pebbles, puffs, ripples, rand } = k;

  k.strata(a.root, 2.6, 1.6, [
    [0.42, 0x44403c],
    [0.36, 0x78716c],
    [0.3, 0xb6a48c],
    [0.16, 0xe7e2d9],                    // kerak sinter putih
  ]);
  const topY = 1.24;
  // dapur magma di muka potongan bawah + saluran naik ke kolam
  const magma = S(a.root, 0.42, 0xea580c, 0, 0.34, 0.72,
    { sx: 1.7, sy: 0.72, sz: 0.4, emissive: 0xc2410c, emissiveIntensity: 0.95, roughness: 0.5, castShadow: false });
  S(a.root, 0.26, 0xfbbf24, -0.18, 0.36, 0.78,
    { sx: 1.5, sy: 0.65, sz: 0.35, emissive: 0xf59e0b, emissiveIntensity: 1.1, castShadow: false });
  const conduit = B(a.root, 0.2, 0.95, 0.1, 0xf97316, 0.08, 0.85, 0.74, 0, 0, -0.1,
    { segH: 4, jitter: 0.02, emissive: 0xea580c, emissiveIntensity: 0.8, castShadow: false });
  k.bar(a.root, [-0.12, 0.42, 0.74], [-0.62, 0.95, 0.74], 0.07, 0xf97316, false,
    { emissive: 0xea580c, emissiveIntensity: 0.6, castShadow: false });
  k.bar(a.root, [0.2, 0.4, 0.74], [0.78, 0.9, 0.74], 0.06, 0xfb923c, false,
    { emissive: 0xea580c, emissiveIntensity: 0.55, castShadow: false });
  // retakan panas menyebar di muka potongan
  for (let i = 0; i < 5; i++) {
    k.bar(a.root, [rand(-1.1, 0.4), rand(0.15, 0.5), 0.82], [rand(-0.4, 1.15), rand(0.55, 1.0), 0.82], 0.035, 0x292524);
  }
  // kolam mineral di permukaan: kerak putih-kuning + air toska
  const crust = C(a.root, 0.95, 1.05, 0.14, 13, 0xf5eeda, -0.15, topY + 0.07, 0.05, 0, 0, 0, { jitter: 0.035, lockAxes: 'y' });
  crust.scale.z = 0.78;
  const pool = C(a.root, 0.74, 0.8, 0.1, 13, 0x2dd4bf, -0.15, topY + 0.15, 0.05, 0, 0, 0,
    { jitter: 0.02, emissive: 0x0d9488, emissiveIntensity: 0.35, ...WATER, opacity: 0.92 });
  pool.scale.z = 0.76;
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * TAU;
    R(a.root, rand(0.1, 0.17), i % 2 ? 0xfacc15 : 0xf5eeda,
      -0.15 + Math.cos(ang) * 0.88, topY + 0.16, 0.05 + Math.sin(ang) * 0.64,
      { detail: 0, scaleY: 0.5, jitter: 0.025 });
  }
  // kerucut vent sinter + fumarol kecil
  K(a.root, 0.34, 0.42, 9, 0xe7e2d9, 0.85, topY + 0.21, -0.35, 0, 0, 0, { jitter: 0.04 });
  C(a.root, 0.13, 0.17, 0.1, 8, 0xfacc15, 0.85, topY + 0.44, -0.35, 0, 0, 0,
    { emissive: 0xd97706, emissiveIntensity: 0.4 });
  K(a.root, 0.2, 0.26, 8, 0xd6d3d1, -1.0, topY + 0.13, -0.5, 0, 0, 0, { jitter: 0.035 });
  // gelembung kolam + riak + uap dua sumber
  const bubbles = [];
  for (let i = 0; i < 9; i++) {
    const b = S(a.root, rand(0.04, 0.075), 0xccfbf1, -0.15 + rand(-0.5, 0.5), topY + 0.2, 0.05 + rand(-0.32, 0.32),
      { sy: 0.65, castShadow: false, emissive: 0x5eead4, emissiveIntensity: 0.5, transparent: true, opacity: 0.9 });
    bubbles.push({ m: b, ph: rand(0, 1) });
  }
  const ripple = ripples(a.root, 2, { x: -0.15, y: topY + 0.21, z: 0.05, rMax: 0.62, period: 2.8, color: 0x99f6e4 });
  const steam1 = puffs(a.root, 7, { x: -0.15, y: topY + 0.3, z: 0.05, r: 0.24, color: 0xf4f8fa, rise: 1.3, period: 3.6, op: 0.42, spread: 0.3, s0: 0.55, s1: 1.55 });
  const steam2 = puffs(a.root, 5, { x: 0.85, y: topY + 0.52, z: -0.35, r: 0.15, color: 0xf4f8fa, rise: 1.0, period: 2.7, op: 0.45, spread: 0.14, s0: 0.45, s1: 1.3 });
  pebbles(a.root, 10, -1.2, 1.2, 0.82, 1.02, 0.04, 0.07);

  a.seekTo = (t) => {
    steam1(t);
    steam2(t);
    ripple(t);
    for (const b of bubbles) {
      const u = frac(t * 0.5 + b.ph);
      const s = 0.45 + u * 0.85;
      b.m.scale.set(s, s * 0.65, s);
      b.m.material.opacity = u < 0.82 ? 0.9 : (1 - u) * 5;
    }
    const pulse = 0.9 + Math.sin(t * 1.9) * 0.22;
    magma.material.emissiveIntensity = pulse;
    conduit.material.emissiveIntensity = 0.7 + Math.sin(t * 2.6 + 1) * 0.25;
    pool.position.y = topY + 0.15 + Math.sin(t * 1.7) * 0.006;
  };
  a.seekTo(0);
  return a;
}

// =====================================================================
// LEMPENG ES GLETSER — strata es biru pucat, retakan crevasse, kolam
// lelehan, tetes air jatuh ke laut + bongkahan es mengapung.
// =====================================================================
function buildGlacialShelf() {
  const a = wrapper('glacial_ice_shelf', 'geology_water');
  const k = kit(a.id);
  const { B, C, R, S, puffs, ripples, rand } = k;

  // badan lempeng: strata es bertumpuk, muka depan (z+) dinding calving
  const iceCols = [0x7dd3fc, 0xbae6fd, 0x93c5fd, 0xdbeafe, 0xa5d8f5, 0xe8f4fc];
  let y = 0;
  const heights = [0.34, 0.3, 0.36, 0.3, 0.34, 0.3];
  heights.forEach((h, i) => {
    B(a.root, 3.2 - i * 0.07, h, 1.8 - i * 0.05, iceCols[i], (i % 2 ? 1 : -1) * 0.05, y + h / 2, -0.12 - i * 0.02,
      0, 0, i === 0 ? 0 : (i % 3 - 1) * 0.01, { segW: 5, segH: 1, segD: 2, jitter: 0.045, lockAxes: 'y', roughness: 0.42 });
    y += h;
  });
  const topY = y;
  // salju permukaan bergelombang + serac (menara es) belakang
  k.terrain(a.root, 3.05, 1.65, 11, 0xf4f9fd, (x, z) => topY + 0.05 + 0.09 * Math.sin(x * 1.9 + z * 2.4) + 0.05 * Math.cos(x * 3.1), 0, -0.18,
    { roughness: 0.55 });
  for (const [x, z, r, h] of [[-1.15, -0.72, 0.42, 0.6], [0.95, -0.78, 0.36, 0.5], [0.1, -0.85, 0.3, 0.4]]) {
    k.peak(a.root, r * 2, h, r * 1.7, 0xdbeafe, x, topY + 0.02, z, { seg: 7, jitter: 0.08 });
  }
  // crevasse biru gelap di permukaan + muka dinding
  for (let i = 0; i < 5; i++) {
    const x = rand(-1.35, 1.0);
    const z = rand(-0.75, 0.35);
    k.bar(a.root, [x, topY + 0.13, z], [x + rand(0.35, 0.7), topY + 0.12, z + rand(-0.2, 0.25)], 0.07, 0x0369a1,
      false, { emissive: 0x075985, emissiveIntensity: 0.35 });
  }
  for (let i = 0; i < 6; i++) {
    const x = rand(-1.45, 1.25);
    k.bar(a.root, [x, rand(1.3, 1.85), 0.8], [x + rand(-0.25, 0.4), rand(0.35, 0.9), 0.84], 0.055, 0x0284c7,
      false, { emissive: 0x0369a1, emissiveIntensity: 0.3 });
  }
  // tonjolan es muka dinding calving
  for (let i = 0; i < 8; i++) {
    const r = rand(0.18, 0.36);
    R(a.root, r, iceCols[i % iceCols.length], rand(-1.45, 1.45), rand(0.4, 1.7), 0.78,
      { scaleY: rand(0.85, 1.2), scaleZ: 0.66, ry: rand(0, TAU), roughness: 0.42 });
  }
  // kolam lelehan toska di permukaan + aliran ke bibir dinding
  const melt = C(a.root, 0.55, 0.62, 0.08, 12, 0x22d3ee, -0.55, topY + 0.13, 0.18, 0, 0, 0,
    { jitter: 0.02, emissive: 0x0891b2, emissiveIntensity: 0.35, ...WATER, opacity: 0.92 });
  melt.scale.z = 0.72;
  B(a.root, 0.3, 0.05, 0.75, 0x38bdf8, 0.25, topY + 0.1, 0.45, 0.06, -0.35, 0,
    { segD: 4, jitter: 0.015, emissive: 0x0284c7, emissiveIntensity: 0.3, ...WATER });
  const ripple = ripples(a.root, 2, { x: -0.55, y: topY + 0.18, z: 0.18, rMax: 0.42, period: 2.6, color: 0xa5f3fc });
  // laut di kaki dinding + bongkahan es mengapung bergoyang
  const sea = B(a.root, 3.3, 0.12, 0.9, 0x0369a1, 0, 0.06, 1.12, 0, 0, 0,
    { segW: 6, segD: 3, jitter: 0.02, lockAxes: 'y', emissive: 0x075985, emissiveIntensity: 0.25, ...WATER });
  const bergs = [];
  for (const [x, z, r] of [[-1.1, 1.22, 0.3], [0.55, 1.34, 0.24], [1.3, 1.1, 0.19], [-0.25, 1.42, 0.16]]) {
    const b = R(a.root, r, 0xdbeafe, x, r * 0.72 + 0.03, z, { scaleY: 0.72, ry: rand(0, TAU), roughness: 0.45 });
    bergs.push({ m: b, y: r * 0.72 + 0.03 + r * 0.17, ph: rand(0, TAU) });
  }
  // tetes lelehan jatuh dari bibir dinding + kabut dingin tipis
  const drips = [];
  for (let i = 0; i < 7; i++) {
    const d = S(a.root, 0.04, 0xa5f3fc, rand(-1.3, 1.3), 1.5, 0.92,
      { sy: 1.5, castShadow: false, emissive: 0x22d3ee, emissiveIntensity: 0.55 });
    drips.push({ m: d, ph: rand(0, 1), speed: rand(0.35, 0.55) });
  }
  const coldMist = puffs(a.root, 5, { x: 0, y: 0.3, z: 1.0, r: 0.34, color: 0xeaf4fb, rise: 0.55, period: 4.6, op: 0.26, spread: 0.9, s0: 0.7, s1: 1.7 });
  const splash = ripples(a.root, 3, { x: 0.2, y: 0.14, z: 0.98, rMax: 0.7, period: 2.4, color: 0xbae6fd });

  a.seekTo = (t) => {
    for (const d of drips) {
      const u = frac(t * d.speed + d.ph);
      d.m.position.y = topY - 0.05 - u * u * (topY - 0.18);
      d.m.scale.set(1, 1.3 + u * 0.9, 1);
    }
    for (const b of bergs) {
      b.m.position.y = b.y + Math.sin(t * 1.15 + b.ph) * 0.03;
      b.m.rotation.z = Math.sin(t * 0.85 + b.ph) * 0.05;
      b.m.rotation.x = Math.cos(t * 0.7 + b.ph) * 0.04;
    }
    sea.position.y = 0.06 + Math.sin(t * 1.3) * 0.007;
    melt.position.y = topY + 0.13 + Math.sin(t * 1.8) * 0.005;
    ripple(t);
    splash(t);
    coldMist(t);
  };
  a.seekTo(0);
  return a;
}

export const DETAIL_NATURE_B = {
  waterfall_cascade_sheets: buildWaterfall,
  flowing_river_surface: buildRiverSurface,
  aquifer_groundwater_cutaway: buildAquifer,
  crystal_ore_vein: buildCrystalVein,
  rolling_hill_terrain_patch: buildRollingHill,
  river_channel_cutaway: buildRiverChannel,
  rock_cliff_face: buildRockCliff,
  mountain_ridge_horizon: buildMountainRidge,
  canyon_strata_cutaway: buildCanyon,
  coastal_shoreline_edge: buildCoastal,
  boulder_angular_large: buildBoulder,
  rock_cluster_medium: buildRockCluster,
  river_pebble_bed: buildPebbleBed,
  coal_seam_cutaway: buildCoalSeam,
  limestone_quarry_wall: buildLimestoneQuarry,
  wooden_footbridge: buildFootbridge,
  stone_arch_bridge: buildStoneArchBridge,
  campfire_ring: buildCampfire,
  wooden_dock_pier: buildDockPier,
  iron_ore_outcrop: buildIronOre,
  copper_vein_cutaway: buildCopperVein,
  geothermal_vent_cutaway: buildGeothermal,
  glacial_ice_shelf: buildGlacialShelf,
};
