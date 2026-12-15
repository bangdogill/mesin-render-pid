// 05_nature/detail_nature_a.js
// Builder pengganti detail+animasi kelompok ALAM-A Tahap C (22 aset tumbuhan/alam).
// Gaya terrain ACC: faceted flat-shaded, gumpalan dedaunan multi-warna, batang
// bertekstur. Orisinal prosedural. Ukuran native ~sama builder lama di index.js
// (core/scale.js mengalikan faktor tetap; pine_tree_tall native ±3,85 x 2,6 = ±10 m).
// seekTo(t) murni deterministik: goyang angin di pangkal (tidak menembus tanah),
// awan melayang, lily mengapung, matahari berdenyut, pita angin mengalir.
// Aset yang memang diam (log, tunggul, trail, topsoil, dune) statis NOOP_SEEK.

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

// ---- helper pembangun per-aset (pola detail_machinery.js) ----
function kit(id) {
  let n = 0;
  const s0 = hashString(id);
  const seed = () => s0 + (++n) * 7;
  const rnd = mulberry32(s0 ^ 0x9e3779b9);
  const rr = (a, b) => a + rnd() * (b - a);
  const pick = (arr) => arr[Math.floor(rnd() * arr.length) % arr.length];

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
  // gumpalan faceted (icosahedron): dedaunan, awan, lumut, batu
  function R(parent, r, color, x = 0, y = 0, z = 0, opts = {}) {
    const m = facetedRock(r, opts.detail ?? 1, color, { seed: seed(), ...opts });
    m.position.set(x, y, z);
    if (opts.ry) m.rotation.y = opts.ry;
    parent.add(m);
    return m;
  }
  // batang/cabang antara dua titik (ruang parent yang sama)
  function bar(parent, p1, p2, th, color, round = true) {
    const a = new THREE.Vector3(...p1);
    const b = new THREE.Vector3(...p2);
    const dir = b.clone().sub(a);
    const len = Math.max(0.01, dir.length());
    const m = round
      ? facetedCylinder(th * 0.36, th * 0.5, len, 6, color, { seed: seed() })
      : facetedBox(th, len, th, color, { seed: seed() });
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    parent.add(m);
    return m;
  }
  return { B, C, K, R, bar, seed, rnd, rr, pick };
}

function wrapper(id, category) {
  const root = new THREE.Group();
  root.name = id;
  root.userData = { assetId: id, module: '05_nature', category };
  return { id, module: '05_nature', category, root, seekTo: NOOP_SEEK };
}

// Kolektor goyangan angin: rotasi kecil di pangkal grup, fase beda per bagian.
function makeSway() {
  const entries = [];
  return {
    add(obj, amp, freq, phase) {
      entries.push({ obj, amp, freq, phase, rx: obj.rotation.x, rz: obj.rotation.z });
    },
    seek(t) {
      for (const e of entries) {
        e.obj.rotation.z = e.rz + Math.sin(t * e.freq + e.phase) * e.amp;
        e.obj.rotation.x = e.rx + Math.sin(t * e.freq * 0.83 + e.phase * 1.7) * e.amp * 0.6;
      }
    },
  };
}

// Bilah rumput/daun melengkung: grup pangkal di tanah, dua segmen kerucut ramping.
function blade(k, parent, x, z, h, color, bend = 0.35, thick = 0.022) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = k.rr(0, TAU);
  parent.add(g);
  const lean = k.rr(-0.12, 0.12);
  const lower = k.K(g, thick, h * 0.62, 5, color, 0, h * 0.31, 0, 0, 0, lean);
  lower.scale.z = 0.45;
  const tipG = new THREE.Group();
  tipG.position.set(-Math.sin(lean) * h * 0.55, h * 0.58, 0);
  tipG.rotation.z = lean - bend * k.rr(0.7, 1.25);
  g.add(tipG);
  const upper = k.K(tipG, thick * 0.72, h * 0.5, 5, color, 0, h * 0.24, 0);
  upper.scale.z = 0.45;
  return g;
}

// Tekstur kulit batang: rusuk vertikal tipis mengelilingi batang + akar menjalar.
function barkAndRoots(k, parent, rBase, h, color, dark, nRidge = 7, nRoot = 5) {
  for (let i = 0; i < nRidge; i++) {
    const a = (i / nRidge) * TAU + k.rr(-0.15, 0.15);
    const r = rBase * k.rr(0.82, 0.98);
    const ridgeH = h * k.rr(0.5, 0.82);
    k.B(parent, 0.035, ridgeH, 0.03, i % 2 ? dark : color,
      Math.cos(a) * r, ridgeH / 2 + 0.03, Math.sin(a) * r, k.rr(-0.04, 0.04), -a, k.rr(-0.05, 0.05));
  }
  for (let i = 0; i < nRoot; i++) {
    const a = (i / nRoot) * TAU + k.rr(-0.3, 0.3);
    const reach = rBase * k.rr(1.35, 1.85);
    k.bar(parent, [Math.cos(a) * rBase * 0.5, 0.17, Math.sin(a) * rBase * 0.5],
      [Math.cos(a) * reach, 0.085, Math.sin(a) * reach], rBase * 0.42, dark);
  }
}

const GREENS = [0x2d6a4f, 0x35795a, 0x40916c, 0x52b788, 0x1e5c3f];
const BARK = 0x5c3a21;
const BARK_D = 0x45301e;

// =====================================================================
// PINE TREE TALL — batang kulit berusuk + akar, 4 tingkat kerucut faceted
// variasi hijau, cabang stub + buah pinus menggantung. Native h ±3,85.
// =====================================================================
function buildPineTall() {
  const a = wrapper('pine_tree_tall', 'foliage');
  const k = kit(a.id);
  const sway = makeSway();
  const tree = new THREE.Group();
  a.root.add(tree);
  sway.add(tree, 0.011, 0.9, 0.4);

  k.C(tree, 0.13, 0.23, 1.55, 7, BARK, 0, 0.775, 0, 0, 0, 0, { jitter: 0.012 });
  barkAndRoots(k, tree, 0.21, 1.5, 0x6b4423, BARK_D, 8, 5);
  // gundukan tanah + batu kecil + rumput di pangkal (statis, di luar grup goyang)
  k.C(a.root, 0.52, 0.62, 0.09, 9, 0x4d7c3f, 0, 0.045, 0, 0, 0, 0, { jitter: 0.008 });
  for (let i = 0; i < 4; i++) {
    const ang = k.rr(0, TAU);
    k.R(a.root, k.rr(0.07, 0.12), 0x78716c, Math.cos(ang) * 0.48, 0.06, Math.sin(ang) * 0.48,
      { detail: 0, scaleY: 0.6 });
  }

  const canopy = new THREE.Group();
  canopy.position.y = 1.15;
  tree.add(canopy);
  sway.add(canopy, 0.02, 1.15, 1.3);
  const tiers = [
    [1.02, 1.15, 0.3, 0x1e5c3f],
    [0.84, 1.05, 0.96, 0x2d6a4f],
    [0.64, 0.95, 1.58, 0x35795a],
    [0.42, 0.82, 2.14, 0x40916c],
  ];
  tiers.forEach(([r, h, y, col], ti) => {
    k.K(canopy, r, h, 8, col, 0, y, 0, 0, ti * 0.4, 0, { jitter: 0.05, shadeVariance: 0.1 });
    // rok jarum menggantung di tepi tingkat: kerucut kecil terbalik miring keluar
    const nSkirt = 8 - ti;
    for (let i = 0; i < nSkirt; i++) {
      const ang = (i / nSkirt) * TAU + ti * 0.5;
      const sx = Math.cos(ang) * r * 0.8;
      const sz = Math.sin(ang) * r * 0.8;
      k.bar(canopy, [0, y - h * 0.28, 0], [sx, y - h * 0.42, sz], 0.045, BARK_D);
      k.K(canopy, r * 0.3, h * 0.42, 6, ti % 2 ? 0x2d6a4f : 0x35795a,
        sx, y - h * 0.5, sz, Math.sin(ang) * 0.5, 0, -Math.cos(ang) * 0.5, { jitter: 0.03 });
    }
    // buah pinus cokelat menggantung di bawah tingkat
    for (let i = 0; i < 3; i++) {
      const ang = k.rr(0, TAU);
      const px = Math.cos(ang) * r * 0.62;
      const pz = Math.sin(ang) * r * 0.62;
      k.C(canopy, 0.012, 0.012, 0.09, 4, BARK_D, px, y - h * 0.42, pz);
      const cone = k.K(canopy, 0.055, 0.16, 6, 0x8a5a30, px, y - h * 0.42 - 0.11, pz, Math.PI);
      cone.scale.z = 0.8;
    }
  });
  // pucuk muda terang
  k.K(canopy, 0.13, 0.3, 6, 0x74c69d, 0, 2.6, 0, 0, 0.3, 0.04);
  a.seekTo = (t) => sway.seek(t);
  a.seekTo(0);
  return a;
}

// =====================================================================
// OAK TREE BROAD — batang besar bercabang, tajuk gumpalan faceted
// multi-warna lebar, biji ek menggantung.
// =====================================================================
function buildOak() {
  const a = wrapper('oak_tree_broad', 'foliage');
  const k = kit(a.id);
  const sway = makeSway();
  const tree = new THREE.Group();
  a.root.add(tree);
  sway.add(tree, 0.009, 0.8, 2.1);

  k.C(tree, 0.23, 0.37, 1.7, 8, 0x6b4423, 0, 0.88, 0, 0, 0, 0.02, { jitter: 0.008 });
  barkAndRoots(k, tree, 0.34, 1.65, 0x7c5230, 0x54381f, 9, 6);
  k.C(a.root, 0.72, 0.85, 0.09, 10, 0x55803f, 0, 0.045, 0, 0, 0, 0, { jitter: 0.008 });

  const canopy = new THREE.Group();
  canopy.position.y = 1.55;
  tree.add(canopy);
  sway.add(canopy, 0.018, 1.0, 0.7);
  const blobs = [
    [0, 1.0, 0, 0.88, 0x40916c], [-0.78, 0.68, 0.22, 0.62, 0x2d6a4f],
    [0.78, 0.74, -0.18, 0.66, 0x52b788], [0.32, 0.58, 0.64, 0.55, 0x35795a],
    [-0.4, 0.58, -0.7, 0.62, 0x40916c], [0.05, 1.42, 0.15, 0.62, 0x74c69d],
    [-0.86, 0.95, -0.4, 0.46, 0x65a30d], [0.9, 1.02, 0.4, 0.48, 0x40916c],
  ];
  for (const [x, y, z, r, col] of blobs) {
    // cabang dari puncak batang ke tiap gumpalan
    k.bar(canopy, [0, 0, 0], [x * 0.82, y - r * 0.35, z * 0.82], 0.13, 0x6b4423);
    k.R(canopy, r, col, x, y, z, { scaleY: 0.8, shadeVariance: 0.11, ry: k.rr(0, TAU) });
  }
  // biji ek: cangkir + badan lonjong menggantung di tepi tajuk
  for (let i = 0; i < 14; i++) {
    const ang = k.rr(0, TAU);
    const rad = k.rr(0.7, 1.35);
    const px = Math.cos(ang) * rad;
    const pz = Math.sin(ang) * rad * 0.85;
    const py = k.rr(0.25, 0.75);
    k.C(canopy, 0.01, 0.01, 0.1, 4, 0x54381f, px, py + 0.08, pz);
    k.C(canopy, 0.045, 0.03, 0.04, 6, 0x8a5a30, px, py + 0.02, pz);
    const nut = k.R(canopy, 0.045, 0xa9743f, px, py - 0.045, pz, { detail: 0, scaleY: 1.25 });
    nut.scale.x = 0.85;
  }
  a.seekTo = (t) => sway.seek(t);
  a.seekTo(0);
  return a;
}

// =====================================================================
// PINE TREE CLUSTER — tiga pinus beda tinggi di gundukan bersama.
// =====================================================================
function miniPine(k, sway, parent, x, z, h, phase) {
  const tree = new THREE.Group();
  tree.position.set(x, 0, z);
  parent.add(tree);
  sway.add(tree, 0.013, 0.95, phase);
  const trunkH = h * 0.34;
  k.C(tree, 0.07, 0.12, trunkH, 6, BARK, 0, trunkH / 2, 0, 0, 0, k.rr(-0.03, 0.03));
  barkAndRoots(k, tree, 0.11, trunkH, 0x6b4423, BARK_D, 5, 4);
  const canopy = new THREE.Group();
  canopy.position.y = trunkH * 0.8;
  tree.add(canopy);
  sway.add(canopy, 0.022, 1.2, phase + 0.9);
  const span = h - trunkH * 0.8;
  const cols = [0x1e5c3f, 0x2d6a4f, 0x40916c];
  for (let i = 0; i < 3; i++) {
    const r = (0.52 - i * 0.13) * (h / 3.2 + 0.35);
    const th = span * 0.48;
    const y = span * (0.24 + i * 0.27);
    k.K(canopy, r, th, 7, cols[i], 0, y, 0, 0, i * 0.45 + phase, 0, { jitter: 0.035 });
    for (let j = 0; j < 5 - i; j++) {
      const ang = (j / (5 - i)) * TAU + i;
      k.K(canopy, r * 0.32, th * 0.4, 5, cols[(i + 1) % 3],
        Math.cos(ang) * r * 0.85, y - th * 0.42, Math.sin(ang) * r * 0.85,
        Math.sin(ang) * 0.45, 0, -Math.cos(ang) * 0.45);
    }
  }
  return tree;
}

function buildPineCluster() {
  const a = wrapper('pine_tree_cluster', 'foliage');
  const k = kit(a.id);
  const sway = makeSway();
  k.C(a.root, 0.95, 1.08, 0.1, 10, 0x4d7c3f, 0, 0.05, 0, 0, 0, 0, { jitter: 0.01 });
  k.R(a.root, 0.3, 0x55803f, -0.55, 0.16, 0.5, { scaleY: 0.35 });
  k.R(a.root, 0.26, 0x5c8d47, 0.6, 0.15, -0.45, { scaleY: 0.35 });
  miniPine(k, sway, a.root, -0.32, -0.28, 3.2, 0.2);
  miniPine(k, sway, a.root, 0.52, 0.3, 2.45, 2.4);
  miniPine(k, sway, a.root, -0.62, 0.48, 1.85, 4.1);
  for (let i = 0; i < 8; i++) {
    const ang = k.rr(0, TAU);
    const rad = k.rr(0.55, 0.95);
    const b = blade(k, a.root, Math.cos(ang) * rad, Math.sin(ang) * rad, k.rr(0.22, 0.36),
      k.pick(GREENS), 0.4, 0.03);
    sway.add(b, 0.06, 1.7, k.rr(0, TAU));
  }
  for (let i = 0; i < 3; i++) {
    k.R(a.root, k.rr(0.09, 0.15), 0x78716c, k.rr(-0.9, 0.9), 0.07, k.rr(-0.8, 0.8),
      { detail: 0, scaleY: 0.62 });
  }
  a.seekTo = (t) => sway.seek(t);
  a.seekTo(0);
  return a;
}

// =====================================================================
// BIRCH TREE SLENDER — kulit putih belang hitam, cabang ramping,
// tajuk ringan hijau muda + catkin menggantung.
// =====================================================================
function buildBirch() {
  const a = wrapper('birch_tree_slender', 'foliage');
  const k = kit(a.id);
  const sway = makeSway();
  const tree = new THREE.Group();
  a.root.add(tree);
  sway.add(tree, 0.014, 1.0, 1.1);

  // batang putih sedikit miring, meruncing
  k.C(tree, 0.055, 0.13, 2.35, 7, 0xf1f0e8, 0.03, 1.175, 0, 0, 0, -0.025, { shadeVariance: 0.03 });
  // belang hitam kulit birch: pita tipis + bercak
  for (let i = 0; i < 9; i++) {
    const y = 0.25 + i * 0.24 + k.rr(-0.05, 0.05);
    const r = 0.13 - (y / 2.35) * 0.07;
    k.C(tree, r + 0.006, r + 0.008, k.rr(0.03, 0.07), 7, 0x2b2b2b,
      0.03 + y * 0.025, y, 0, 0, k.rr(0, TAU), -0.025, { shadeVariance: 0.02 });
  }
  for (let i = 0; i < 7; i++) {
    const a2 = k.rr(0, TAU);
    const y = k.rr(0.3, 2.1);
    const r = 0.13 - (y / 2.35) * 0.07;
    k.B(tree, 0.09, 0.035, 0.02, 0x3a3a3a,
      0.03 + y * 0.025 + Math.cos(a2) * r, y, Math.sin(a2) * r, 0, -a2 + Math.PI / 2, 0);
  }
  barkAndRoots(k, tree, 0.12, 0.5, 0xe8e6da, 0x8a8578, 0, 4);
  k.C(a.root, 0.42, 0.52, 0.08, 9, 0x65a30d, 0, 0.04, 0, 0, 0, 0, { jitter: 0.008 });

  const canopy = new THREE.Group();
  canopy.position.set(0.09, 1.95, 0);
  tree.add(canopy);
  sway.add(canopy, 0.026, 1.25, 2.6);
  const blobs = [
    [0, 0.58, 0, 0.44, 0x84cc16], [-0.26, 0.32, 0.12, 0.34, 0xa3c14a],
    [0.28, 0.38, -0.08, 0.35, 0x74b72e], [0.04, 0.88, 0.04, 0.32, 0x9acd32],
    [-0.1, 0.12, -0.24, 0.29, 0x84cc16], [0.18, 0.08, 0.24, 0.27, 0xb5cc18],
  ];
  for (const [x, y, z, r, col] of blobs) {
    k.bar(canopy, [0, -0.25, 0], [x * 0.85, y - r * 0.3, z * 0.85], 0.05, 0xd8d5c8);
    k.R(canopy, r, col, x, y, z, { scaleY: 0.92, shadeVariance: 0.12, ry: k.rr(0, TAU) });
  }
  // catkin kuning-cokelat menggantung
  for (let i = 0; i < 10; i++) {
    const ang = k.rr(0, TAU);
    const px = Math.cos(ang) * k.rr(0.25, 0.55);
    const pz = Math.sin(ang) * k.rr(0.25, 0.5);
    const py = k.rr(-0.05, 0.45);
    k.C(canopy, 0.016, 0.022, 0.14, 5, 0xc9a227, px, py, pz, k.rr(-0.2, 0.2), 0, k.rr(-0.2, 0.2));
  }
  a.seekTo = (t) => sway.seek(t);
  a.seekTo(0);
  return a;
}

// =====================================================================
// PALM TREE CURVED — batang melengkung beruas, pelepah melengkung
// beranak-daun, kelapa di bawah mahkota.
// =====================================================================
function buildPalm() {
  const a = wrapper('palm_tree_curved', 'foliage');
  const k = kit(a.id);
  const sway = makeSway();
  const tree = new THREE.Group();
  a.root.add(tree);
  sway.add(tree, 0.01, 0.85, 3.3);

  // batang melengkung: segmen mengikuti busur kuadrat
  const N = 8;
  const ptAt = (u) => [0.52 * u * u, 2.72 * u, 0];
  for (let i = 0; i < N; i++) {
    const u0 = i / N;
    const u1 = (i + 1) / N;
    const p0 = ptAt(u0);
    const p1 = ptAt(u1);
    const r = 0.15 - u0 * 0.055;
    k.bar(tree, [p0[0], p0[1] + (i === 0 ? 0.05 : -0.02), 0], [p1[0], p1[1] + 0.02, 0], r * 2.1,
      i % 2 ? 0x8a6a42 : 0x7c5a36);
    // ruas cincin di sambungan segmen
    const ring = k.C(tree, r + 0.018, r + 0.018, 0.045, 8, 0x5f452a, p1[0], p1[1], 0);
    ring.rotation.z = -Math.atan2(1.04 * u1, 2.72);
  }
  barkAndRoots(k, tree, 0.16, 0.4, 0x8a6a42, 0x5f452a, 0, 5);
  k.C(a.root, 0.55, 0.68, 0.09, 9, 0xd9b36c, 0.05, 0.045, 0, 0, 0, 0, { jitter: 0.008 });

  const crown = new THREE.Group();
  crown.position.set(0.52, 2.74, 0);
  tree.add(crown);
  sway.add(crown, 0.03, 1.1, 0.9);
  // bonggol mahkota + kelapa
  k.R(crown, 0.17, 0x6b8f3e, 0, 0.02, 0, { detail: 0, scaleY: 0.85 });
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * TAU + 0.4;
    k.R(crown, 0.095, i % 2 ? 0x7a5a2e : 0x8f6b35,
      Math.cos(ang) * 0.17, -0.13 - (i % 2) * 0.05, Math.sin(ang) * 0.17,
      { detail: 0, scaleY: 1.12 });
  }
  // pelepah: tulang melengkung + anak daun miring dua sisi
  const frondCols = [0x16a34a, 0x22c55e, 0x15803d, 0x4caf50];
  for (let f = 0; f < 9; f++) {
    const frond = new THREE.Group();
    frond.rotation.y = (f / 9) * TAU + k.rr(-0.15, 0.15);
    frond.rotation.z = k.rr(0.12, 0.5); // sudut angkat awal beda-beda
    crown.add(frond);
    sway.add(frond, 0.035, 1.35, f * 0.85);
    const col = frondCols[f % frondCols.length];
    const len = k.rr(0.8, 0.96);
    let px = 0;
    let py = 0.06;
    let ang = 0.55; // arah segmen terhadap horizontal, menurun jadi melengkung
    const segs = 5;
    for (let sIdx = 0; sIdx < segs; sIdx++) {
      const segLen = len / segs;
      const nx = px + Math.cos(ang) * segLen;
      const ny = py + Math.sin(ang) * segLen;
      k.bar(frond, [px, py, 0], [nx, ny, 0], 0.045 - sIdx * 0.006, 0x4a7c2f);
      // anak daun: bilah tipis miring keluar-maju di dua sisi tulang
      if (sIdx > 0) {
        for (const sz of [-1, 1]) {
          const leafLen = 0.34 * (1 - sIdx / (segs + 1));
          const leaf = k.K(frond, 0.035, leafLen, 4, col,
            (px + nx) / 2 + leafLen * 0.18, (py + ny) / 2 - 0.02, sz * leafLen * 0.42,
            sz * 1.15, 0, -1.15);
          leaf.scale.z = 0.35;
        }
      }
      px = nx;
      py = ny;
      ang -= 0.34;
    }
    // ujung pelepah menjuntai
    const tip = k.K(frond, 0.03, 0.3, 4, col, px + 0.05, py - 0.1, 0, 0, 0, -2.4);
    tip.scale.z = 0.35;
  }
  a.seekTo = (t) => sway.seek(t);
  a.seekTo(0);
  return a;
}

// =====================================================================
// ACACIA TREE FLAT — batang bercabang menyebar, tajuk payung datar,
// polong biji menggantung, rumput kering di pangkal.
// =====================================================================
function buildAcacia() {
  const a = wrapper('acacia_tree_flat', 'foliage');
  const k = kit(a.id);
  const sway = makeSway();
  const tree = new THREE.Group();
  a.root.add(tree);
  sway.add(tree, 0.009, 0.75, 5.0);

  k.C(tree, 0.14, 0.24, 1.35, 7, 0x6e4a2a, 0, 0.71, 0, 0, 0, -0.035, { jitter: 0.01 });
  barkAndRoots(k, tree, 0.22, 1.3, 0x7c5636, 0x54381f, 7, 5);
  k.C(a.root, 0.8, 0.95, 0.08, 10, 0xc2a15c, 0, 0.04, 0, 0, 0, 0, { jitter: 0.008 });

  const canopy = new THREE.Group();
  canopy.position.set(0.07, 1.3, 0);
  tree.add(canopy);
  sway.add(canopy, 0.016, 0.95, 1.8);
  // payung datar: gumpalan gepeng tersusun cakram
  const blobs = [
    [0, 1.08, 0, 0.7, 0x65a30d], [-0.66, 0.98, 0.26, 0.5, 0x4d7c0f],
    [0.68, 1.0, -0.22, 0.52, 0x77b255], [0.26, 0.94, 0.62, 0.45, 0x5c8d2e],
    [-0.3, 0.92, -0.6, 0.47, 0x65a30d], [0.8, 0.9, 0.46, 0.38, 0x84cc16],
    [-0.84, 0.88, -0.34, 0.39, 0x55803f], [0.04, 1.2, -0.08, 0.48, 0x77b255],
  ];
  for (const [x, y, z, r, col] of blobs) {
    k.bar(canopy, [0, 0, 0], [x * 0.8, y - 0.16, z * 0.8], 0.1, 0x6e4a2a);
    k.R(canopy, r, col, x, y, z, { scaleY: 0.3, scaleX: 1.25, shadeVariance: 0.1, ry: k.rr(0, TAU) });
  }
  // polong biji cokelat menggantung di bawah payung
  for (let i = 0; i < 12; i++) {
    const ang = k.rr(0, TAU);
    const rad = k.rr(0.5, 1.25);
    const px = Math.cos(ang) * rad;
    const pz = Math.sin(ang) * rad * 0.85;
    const pod = k.C(canopy, 0.022, 0.03, 0.22, 5, 0x9a6a35, px, 0.78, pz,
      k.rr(-0.25, 0.25), 0, k.rr(-0.25, 0.25));
    pod.scale.z = 0.55;
  }
  // rumput kering savana di pangkal
  for (let i = 0; i < 10; i++) {
    const ang = k.rr(0, TAU);
    const rad = k.rr(0.45, 0.9);
    const b = blade(k, a.root, Math.cos(ang) * rad, Math.sin(ang) * rad,
      k.rr(0.28, 0.45), k.pick([0xc2a15c, 0xd9b36c, 0xa8a04a]), 0.5, 0.026);
    sway.add(b, 0.07, 1.8, k.rr(0, TAU));
  }
  a.seekTo = (t) => sway.seek(t);
  a.seekTo(0);
  return a;
}

// =====================================================================
// BUSH ROUND CLUSTER — gumpalan semak berlapis + buah beri + daun muda.
// =====================================================================
function buildBush() {
  const a = wrapper('bush_round_cluster', 'foliage');
  const k = kit(a.id);
  const sway = makeSway();
  k.C(a.root, 0.46, 0.55, 0.07, 9, 0x4d7c3f, 0, 0.035, 0, 0, 0, 0, { jitter: 0.008 });
  // ranting pangkal terlihat di bawah gumpalan
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * TAU + 0.3;
    k.bar(a.root, [0, 0.03, 0], [Math.cos(ang) * 0.3, 0.3, Math.sin(ang) * 0.28], 0.045, 0x54381f);
  }
  const top = new THREE.Group();
  top.position.y = 0.14;
  a.root.add(top);
  sway.add(top, 0.022, 1.3, 0.6);
  const blobs = [
    [0, 0.32, 0, 0.36, 0x3f8f4e], [-0.28, 0.23, 0.12, 0.26, 0x2d6a4f],
    [0.3, 0.25, -0.09, 0.27, 0x52b788], [0.09, 0.19, 0.28, 0.24, 0x40916c],
    [-0.12, 0.18, -0.27, 0.24, 0x35795a], [0.02, 0.48, 0.04, 0.27, 0x65b06a],
  ];
  for (const [x, y, z, r, col] of blobs) {
    k.R(top, r, col, x, y, z, { scaleY: 0.85, shadeVariance: 0.12, ry: k.rr(0, TAU) });
  }
  // daun muda terang menempel di permukaan + buah beri merah/ungu
  for (let i = 0; i < 22; i++) {
    const ang = k.rr(0, TAU);
    const rad = k.rr(0.26, 0.44);
    const leaf = k.K(top, 0.045, 0.13, 4, k.pick([0x74c69d, 0x95d5b2, 0x52b788]),
      Math.cos(ang) * rad, k.rr(0.18, 0.58), Math.sin(ang) * rad * 0.9,
      Math.sin(ang) * 0.9, 0, -Math.cos(ang) * 0.9);
    leaf.scale.z = 0.4;
  }
  for (let i = 0; i < 18; i++) {
    const ang = k.rr(0, TAU);
    const rad = k.rr(0.28, 0.46);
    k.R(top, 0.035, i % 3 ? 0xdc2626 : 0x7c3aed,
      Math.cos(ang) * rad, k.rr(0.16, 0.56), Math.sin(ang) * rad * 0.9,
      { detail: 0, scaleY: 0.95 });
  }
  a.seekTo = (t) => sway.seek(t);
  a.seekTo(0);
  return a;
}

// =====================================================================
// FERN FROND PATCH — pelepah pakis melengkung beranak-daun dua sisi.
// =====================================================================
function buildFern() {
  const a = wrapper('fern_frond_patch', 'foliage');
  const k = kit(a.id);
  const sway = makeSway();
  k.C(a.root, 0.34, 0.42, 0.07, 9, 0x3f5a2e, 0, 0.035, 0, 0, 0, 0, { jitter: 0.008 });
  k.R(a.root, 0.16, 0x4d7c3f, 0, 0.07, 0, { detail: 0, scaleY: 0.45 });
  const nFrond = 9;
  for (let f = 0; f < nFrond; f++) {
    const frond = new THREE.Group();
    frond.position.y = 0.06;
    frond.rotation.y = (f / nFrond) * TAU + k.rr(-0.2, 0.2);
    a.root.add(frond);
    sway.add(frond, 0.045, 1.45, f * 0.9);
    const col = k.pick([0x22c55e, 0x16a34a, 0x4caf50, 0x2e9e4f]);
    const len = k.rr(0.42, 0.55);
    let px = 0.02;
    let py = 0.02;
    let ang = k.rr(0.85, 1.05);
    const segs = 5;
    for (let sIdx = 0; sIdx < segs; sIdx++) {
      const segLen = len / segs;
      const nx = px + Math.cos(ang) * segLen;
      const ny = py + Math.sin(ang) * segLen;
      k.bar(frond, [px, py, 0], [nx, ny, 0], 0.028 - sIdx * 0.004, 0x2e7d32);
      for (const sz of [-1, 1]) {
        const leafLen = 0.17 * (1 - sIdx / (segs + 1.5));
        const leaf = k.K(frond, 0.028, leafLen, 4, col,
          (px + nx) / 2 + leafLen * 0.15, (py + ny) / 2, sz * leafLen * 0.44,
          sz * 1.2, 0, -1.05);
        leaf.scale.z = 0.35;
      }
      px = nx;
      py = ny;
      ang -= 0.36;
    }
  }
  // tunas pakis menggulung (fiddlehead) di tengah
  for (let i = 0; i < 3; i++) {
    const ang = i * 2.2 + 0.5;
    const x = Math.cos(ang) * 0.09;
    const z = Math.sin(ang) * 0.09;
    k.bar(a.root, [x, 0.06, z], [x * 1.6, 0.3, z * 1.6], 0.03, 0x4caf50);
    const curl = makeFacetedMesh(new THREE.TorusGeometry(0.045, 0.02, 5, 9, Math.PI * 1.5),
      0x74c69d, { seed: k.seed() });
    curl.position.set(x * 1.6, 0.33, z * 1.6);
    curl.rotation.y = -ang;
    a.root.add(curl);
  }
  a.seekTo = (t) => sway.seek(t);
  a.seekTo(0);
  return a;
}

// =====================================================================
// TALL GRASS TUFT — rumpun bilah melengkung + malai biji.
// =====================================================================
function buildTallGrass() {
  const a = wrapper('tall_grass_tuft', 'foliage');
  const k = kit(a.id);
  const sway = makeSway();
  k.C(a.root, 0.24, 0.3, 0.06, 8, 0x55803f, 0, 0.03, 0, 0, 0, 0, { jitter: 0.008 });
  const cols = [0x65a30d, 0x84cc16, 0x4d7c0f, 0xa3c14a, 0x77b255];
  for (let i = 0; i < 30; i++) {
    const ang = k.rr(0, TAU);
    const rad = Math.sqrt(k.rnd()) * 0.2;
    const h = k.rr(0.36, 0.58) * (1 - rad * 0.5);
    const b = blade(k, a.root, Math.cos(ang) * rad, Math.sin(ang) * rad, h,
      k.pick(cols), k.rr(0.3, 0.65), 0.026);
    b.position.y = 0.03;
    sway.add(b, 0.075, 1.9, k.rr(0, TAU));
    // malai biji keemasan di sebagian bilah tinggi
    if (i % 4 === 0) {
      const head = k.R(b, 0.045, 0xd9b36c, -0.05, h * 0.92, 0, { detail: 0, scaleY: 1.9 });
      head.scale.x = 0.55;
      head.rotation.z = 0.35;
    }
  }
  a.seekTo = (t) => sway.seek(t);
  a.seekTo(0);
  return a;
}

// =====================================================================
// WILDFLOWER PATCH — petak bunga liar: tangkai + kelopak warna-warni,
// daun pangkal, rumput pengisi, gundukan tanah.
// =====================================================================
function buildWildflower() {
  const a = wrapper('wildflower_patch', 'foliage');
  const k = kit(a.id);
  const sway = makeSway();
  k.C(a.root, 0.44, 0.52, 0.08, 10, 0x55803f, 0, 0.055, 0, 0, 0, 0, { jitter: 0.01 });
  k.R(a.root, 0.3, 0x65a30d, -0.15, 0.11, 0.12, { scaleY: 0.3 });
  k.R(a.root, 0.26, 0x4d7c3f, 0.2, 0.1, -0.14, { scaleY: 0.3 });
  // rumput pengisi pendek
  for (let i = 0; i < 16; i++) {
    const ang = k.rr(0, TAU);
    const rad = Math.sqrt(k.rnd()) * 0.42;
    const b = blade(k, a.root, Math.cos(ang) * rad, Math.sin(ang) * rad,
      k.rr(0.14, 0.24), k.pick([0x65a30d, 0x84cc16, 0x4d7c0f]), 0.45, 0.024);
    b.position.y = 0.04;
    sway.add(b, 0.07, 2.0, k.rr(0, TAU));
  }
  const petalCols = [0xfacc15, 0xf472b6, 0xf8fafc, 0xa78bfa, 0xef4444, 0xfb923c];
  for (let i = 0; i < 15; i++) {
    const ang = k.rr(0, TAU);
    const rad = Math.sqrt(k.rnd()) * 0.38;
    const fx = Math.cos(ang) * rad;
    const fz = Math.sin(ang) * rad;
    const h = k.rr(0.2, 0.32);
    const flower = new THREE.Group();
    flower.position.set(fx, 0.05, fz);
    flower.rotation.y = k.rr(0, TAU);
    a.root.add(flower);
    sway.add(flower, 0.09, 1.8, k.rr(0, TAU));
    k.C(flower, 0.012, 0.016, h, 5, 0x3f7a2e, 0, h / 2, 0, k.rr(-0.08, 0.08), 0, k.rr(-0.08, 0.08));
    // daun tangkai
    const leaf = k.K(flower, 0.035, 0.13, 4, 0x52b788, 0.05, h * 0.45, 0, 0, 0, -1.15);
    leaf.scale.z = 0.4;
    // kepala bunga: kelopak pipih mengelilingi pusat kuning/cokelat
    const head = new THREE.Group();
    head.position.y = h;
    head.rotation.x = k.rr(-0.35, 0.1);
    flower.add(head);
    const pCol = petalCols[i % petalCols.length];
    const nPetal = 6;
    for (let p = 0; p < nPetal; p++) {
      const pa = (p / nPetal) * TAU;
      const petal = k.R(head, 0.042, pCol, Math.cos(pa) * 0.055, 0, Math.sin(pa) * 0.055,
        { detail: 0, scaleY: 0.32 });
      petal.rotation.y = -pa;
      petal.scale.x = 1.35;
    }
    k.R(head, 0.038, i % 2 ? 0xf59e0b : 0x92400e, 0, 0.018, 0, { detail: 0, scaleY: 0.62 });
  }
  a.seekTo = (t) => sway.seek(t);
  a.seekTo(0);
  return a;
}

// =====================================================================
// FALLEN LOG MOSSY — batang tumbang berusuk kulit, ujung potong bercincin,
// lumut + jamur. Statis jujur.
// =====================================================================
function buildFallenLog() {
  const a = wrapper('fallen_log_mossy', 'foliage');
  const k = kit(a.id);
  const log = new THREE.Group();
  log.position.y = 0.2;
  log.rotation.y = 0.06;
  a.root.add(log);
  // badan batang sepanjang z, sedikit meruncing
  k.C(log, 0.17, 0.2, 2.05, 9, BARK, 0, 0, 0, Math.PI / 2, 0, 0, { jitter: 0.012 });
  // rusuk kulit memanjang
  for (let i = 0; i < 9; i++) {
    const ang = (i / 9) * TAU;
    if (Math.sin(ang) < -0.75) continue; // sisi bawah menempel tanah
    k.B(log, 0.04, 0.035, k.rr(1.5, 1.95), i % 2 ? BARK_D : 0x6b4423,
      Math.cos(ang) * 0.185, Math.sin(ang) * 0.185, k.rr(-0.1, 0.1), 0, 0, ang);
  }
  // ujung potong: cakram terang + cincin tahun
  for (const sz of [-1, 1]) {
    const rEnd = sz > 0 ? 0.17 : 0.2;
    k.C(log, rEnd * 0.96, rEnd * 0.96, 0.03, 10, 0xd9b98a, 0, 0, sz * 1.03, Math.PI / 2);
    for (let ring = 1; ring <= 3; ring++) {
      const torus = makeFacetedMesh(
        new THREE.TorusGeometry(rEnd * 0.26 * ring, 0.011, 4, 14), 0xa9743f, { seed: k.seed() });
      torus.position.z = sz * 1.05;
      log.add(torus);
    }
    k.C(log, 0.025, 0.025, 0.035, 6, 0x8a5a30, 0, 0, sz * 1.05, Math.PI / 2);
  }
  // tunggul cabang patah
  k.bar(log, [0.1, 0.12, -0.45], [0.3, 0.34, -0.55], 0.11, BARK);
  k.C(log, 0.045, 0.045, 0.025, 7, 0xd9b98a, 0.31, 0.36, -0.56, 0.6, 0, -0.7);
  // lumut gumpalan hijau di punggung batang
  for (let i = 0; i < 11; i++) {
    const z = k.rr(-0.95, 0.95);
    const x = k.rr(-0.11, 0.11);
    k.R(log, k.rr(0.07, 0.13), k.pick([0x4d7c3f, 0x65a30d, 0x55803f]),
      x, 0.17 - Math.abs(x) * 0.5, z, { detail: 0, scaleY: 0.42 });
  }
  // jamur: tangkai + tudung merah/cokelat bergerombol
  const mushroom = (x, y, z, s, capCol) => {
    k.C(a.root, 0.022 * s, 0.03 * s, 0.11 * s, 6, 0xf1e8d8, x, y + 0.055 * s, z);
    const cap = k.K(a.root, 0.075 * s, 0.07 * s, 8, capCol, x, y + 0.14 * s, z);
    cap.scale.y = 0.85;
    if (capCol === 0xdc2626) {
      for (let d = 0; d < 3; d++) {
        k.R(a.root, 0.014 * s, 0xf8fafc, x + k.rr(-0.04, 0.04) * s,
          y + 0.165 * s, z + k.rr(-0.04, 0.04) * s, { detail: 0, scaleY: 0.4 });
      }
    }
  };
  mushroom(0.2, 0.02, 0.55, 1.1, 0xdc2626);
  mushroom(0.24, 0.02, 0.38, 0.75, 0xdc2626);
  mushroom(-0.22, 0.02, -0.6, 0.9, 0xb45309);
  mushroom(0.12, 0.3, -0.15, 0.7, 0xd97706);
  mushroom(-0.14, 0.28, 0.72, 0.6, 0xb45309);
  // rumput + daun gugur di sekeliling
  for (let i = 0; i < 7; i++) {
    blade(k, a.root, k.rr(-0.35, 0.35), k.rr(-1.0, 1.0), k.rr(0.16, 0.26),
      k.pick(GREENS), 0.45, 0.026);
  }
  for (let i = 0; i < 6; i++) {
    const leaf = k.R(a.root, 0.06, k.pick([0xd97706, 0xb45309, 0xca8a04]),
      k.rr(-0.32, 0.32), 0.025, k.rr(-1.0, 1.0), { detail: 0, scaleY: 0.16 });
    leaf.rotation.y = k.rr(0, TAU);
  }
  return a; // NOOP_SEEK
}

// =====================================================================
// TREE STUMP RINGS — tunggul berusuk, permukaan cincin tahun + retak,
// akar menjalar, lumut, jamur, tunas baru. Statis jujur.
// =====================================================================
function buildStump() {
  const a = wrapper('tree_stump_rings', 'foliage');
  const k = kit(a.id);
  k.C(a.root, 0.28, 0.37, 0.44, 9, 0x78350f, 0, 0.22, 0, 0, 0, 0, { jitter: 0.012 });
  barkAndRoots(k, a.root, 0.34, 0.44, 0x8a4b1d, 0x5c2e0e, 9, 6);
  // permukaan atas terang + cincin tahun konsentris
  k.C(a.root, 0.275, 0.275, 0.035, 11, 0xe3c493, 0, 0.45, 0);
  for (let ring = 1; ring <= 4; ring++) {
    const torus = makeFacetedMesh(
      new THREE.TorusGeometry(0.055 * ring, 0.012, 4, 16),
      ring % 2 ? 0xa9743f : 0xc19a5e, { seed: k.seed() });
    torus.position.y = 0.47;
    torus.rotation.x = Math.PI / 2;
    a.root.add(torus);
  }
  k.C(a.root, 0.03, 0.03, 0.04, 6, 0x8a5a30, 0, 0.465, 0);
  // retak radial di permukaan
  for (let i = 0; i < 3; i++) {
    const ang = i * 2.2 + 0.6;
    k.B(a.root, 0.2, 0.014, 0.028, 0x5c2e0e,
      Math.cos(ang) * 0.14, 0.472, Math.sin(ang) * 0.14, 0, -ang, 0);
  }
  // lumut di sisi teduh + jamur rak (bracket fungi) bertingkat
  for (let i = 0; i < 5; i++) {
    const ang = k.rr(2.2, 3.8);
    k.R(a.root, k.rr(0.06, 0.1), k.pick([0x4d7c3f, 0x65a30d]),
      Math.cos(ang) * 0.33, k.rr(0.08, 0.3), Math.sin(ang) * 0.33, { detail: 0, scaleY: 0.55 });
  }
  for (let i = 0; i < 3; i++) {
    const shelf = k.C(a.root, 0.09 - i * 0.018, 0.09 - i * 0.018, 0.03, 8,
      i % 2 ? 0xd9b98a : 0xb45309, 0.3, 0.14 + i * 0.09, 0.14, 0.25, 0, -0.35);
    shelf.scale.z = 0.75;
  }
  // tunas hijau tumbuh dari tepi tunggul
  const sprout = new THREE.Group();
  sprout.position.set(-0.2, 0.44, 0.16);
  a.root.add(sprout);
  k.bar(sprout, [0, 0, 0], [0.03, 0.16, 0], 0.028, 0x4a7c2f);
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * TAU + 0.4;
    const leaf = k.K(sprout, 0.04, 0.14, 4, 0x74c69d,
      0.03 + Math.cos(ang) * 0.06, 0.2, Math.sin(ang) * 0.06,
      Math.sin(ang) * 0.8, 0, -Math.cos(ang) * 0.8);
    leaf.scale.z = 0.4;
  }
  k.C(a.root, 0.46, 0.55, 0.06, 9, 0x55803f, 0, 0.03, 0, 0, 0, 0, { jitter: 0.008 });
  return a; // NOOP_SEEK
}

// =====================================================================
// HEDGE ROW SEGMENT — pagar tanaman rapat terpangkas: inti gelap,
// gumpalan daun berlapis, bunga kecil sesekali.
// =====================================================================
function buildHedge() {
  const a = wrapper('hedge_row_segment', 'foliage');
  const k = kit(a.id);
  const sway = makeSway();
  k.B(a.root, 2.15, 0.16, 0.6, 0x5c4326, 0, 0.08, 0, 0, 0, 0, { jitter: 0.015 }); // bedengan tanah
  k.B(a.root, 2.05, 0.62, 0.46, 0x1e4d33, 0, 0.47, 0, 0, 0, 0, { jitter: 0.03 }); // inti gelap
  const top = new THREE.Group();
  top.position.y = 0.42;
  a.root.add(top);
  sway.add(top, 0.011, 1.15, 1.4);
  const cols = [0x2d6a4f, 0x35795a, 0x40916c, 0x2e7d4f];
  for (let i = 0; i < 9; i++) {
    const x = -0.88 + i * 0.22;
    k.R(top, 0.27, cols[i % cols.length], x, 0.3 + (i % 2) * 0.05, k.rr(-0.05, 0.05),
      { scaleY: 0.95, shadeVariance: 0.12, ry: k.rr(0, TAU) });
    k.R(top, 0.21, cols[(i + 2) % cols.length], x + 0.1, 0.08, 0.16,
      { detail: 0, scaleY: 0.9 });
    k.R(top, 0.21, cols[(i + 1) % cols.length], x - 0.08, 0.06, -0.17,
      { detail: 0, scaleY: 0.9 });
  }
  // daun muda + bunga putih/merah muda di permukaan
  for (let i = 0; i < 30; i++) {
    const x = k.rr(-0.98, 0.98);
    const side = k.rnd() > 0.5 ? 1 : -1;
    const leaf = k.K(top, 0.04, 0.11, 4, k.pick([0x74c69d, 0x95d5b2, 0x52b788]),
      x, k.rr(0.05, 0.5), side * k.rr(0.2, 0.3), side * 1.1, 0, k.rr(-0.4, 0.4));
    leaf.scale.z = 0.4;
  }
  for (let i = 0; i < 12; i++) {
    const side = k.rnd() > 0.5 ? 1 : -1;
    k.R(top, 0.032, i % 2 ? 0xf8fafc : 0xf9a8d4,
      k.rr(-0.98, 0.98), k.rr(0.15, 0.52), side * k.rr(0.24, 0.3), { detail: 0, scaleY: 0.8 });
  }
  a.seekTo = (t) => sway.seek(t);
  a.seekTo(0);
  return a;
}

// =====================================================================
// REED CATTAIL CLUSTER — bilah alang-alang + cattail cokelat berujung
// runcing di lumpur tepi air.
// =====================================================================
function buildReed() {
  const a = wrapper('reed_cattail_cluster', 'geology_water');
  const k = kit(a.id);
  const sway = makeSway();
  k.C(a.root, 0.3, 0.36, 0.07, 9, 0x5c4326, 0, 0.035, 0, 0, 0, 0, { jitter: 0.008 });
  k.C(a.root, 0.36, 0.4, 0.035, 10, 0x38bdf8, 0, 0.018, 0, 0, 0, 0,
    { transparent: true, opacity: 0.75, shadeVariance: 0.03 });
  const cols = [0x4d7c0f, 0x65a30d, 0x55803f, 0x77b255];
  for (let i = 0; i < 22; i++) {
    const ang = k.rr(0, TAU);
    const rad = Math.sqrt(k.rnd()) * 0.24;
    const b = blade(k, a.root, Math.cos(ang) * rad, Math.sin(ang) * rad,
      k.rr(0.55, 0.92), k.pick(cols), k.rr(0.18, 0.42), 0.03);
    b.position.y = 0.04;
    sway.add(b, 0.06, 1.6, k.rr(0, TAU));
  }
  // cattail: tangkai tegak + kapsul cokelat beludru + ujung runcing
  for (let i = 0; i < 6; i++) {
    const ang = k.rr(0, TAU);
    const rad = Math.sqrt(k.rnd()) * 0.18;
    const stem = new THREE.Group();
    stem.position.set(Math.cos(ang) * rad, 0.04, Math.sin(ang) * rad);
    a.root.add(stem);
    sway.add(stem, 0.045, 1.5, k.rr(0, TAU));
    const h = k.rr(0.64, 0.84);
    k.C(stem, 0.014, 0.02, h, 5, 0x4d7c0f, 0, h / 2, 0);
    k.C(stem, 0.042, 0.046, 0.24, 7, 0x6b3a1f, 0, h - 0.16, 0, 0, 0, 0, { shadeVariance: 0.05 });
    k.R(stem, 0.044, 0x7c4a2d, 0, h - 0.04, 0, { detail: 0, scaleY: 0.7 });
    k.K(stem, 0.012, 0.16, 4, 0xc9a86a, 0, h + 0.06, 0);
  }
  a.seekTo = (t) => sway.seek(t);
  a.seekTo(0);
  return a;
}

// =====================================================================
// LILY PAD GROUP — daun teratai berlekuk berurat + bunga lotus + kuncup,
// mengapung naik-turun halus.
// =====================================================================
function buildLily() {
  const a = wrapper('lily_pad_group', 'geology_water');
  const k = kit(a.id);
  // permukaan air tipis
  k.C(a.root, 0.5, 0.52, 0.03, 12, 0x0ea5e9, 0, 0.015, 0, 0, 0, 0,
    { transparent: true, opacity: 0.8, emissive: 0x0369a1, emissiveIntensity: 0.15 });
  const pads = [];
  const padDefs = [
    [0, 0.02, 0.04, 0.27, 0x16a34a], [-0.27, 0.03, -0.19, 0.19, 0x22c55e],
    [0.29, 0.025, -0.17, 0.17, 0x15803d], [0.24, 0.035, 0.26, 0.15, 0x4caf50],
    [-0.26, 0.02, 0.26, 0.14, 0x2e9e4f],
  ];
  padDefs.forEach(([x, y, z, r, col], idx) => {
    const pad = new THREE.Group();
    pad.position.set(x, y + 0.025, z);
    pad.rotation.y = k.rr(0, TAU);
    a.root.add(pad);
    pads.push({ pad, baseY: y + 0.025, phase: idx * 1.35 });
    // daun berlekuk: silinder dengan celah sudut
    const geo = new THREE.CylinderGeometry(r, r * 0.94, 0.035, 11, 1, false, 0.35, TAU - 0.7);
    pad.add(makeFacetedMesh(geo, col, { seed: k.seed(), shadeVariance: 0.08 }));
    // urat daun menyebar dari pusat
    for (let v = 0; v < 6; v++) {
      const va = 0.6 + (v / 6) * (TAU - 1.0);
      k.B(pad, r * 0.82, 0.008, 0.016, 0x74c69d,
        Math.cos(va) * r * 0.42, 0.021, -Math.sin(va) * r * 0.42, 0, va, 0);
    }
    k.C(pad, 0.03, 0.035, 0.025, 6, 0x95d5b2, 0, 0.02, 0);
    // tetes air di sebagian daun
    if (idx % 2 === 0) {
      k.R(pad, 0.028, 0xbae6fd, r * 0.45, 0.03, r * 0.2,
        { detail: 0, scaleY: 0.55, transparent: true, opacity: 0.85 });
    }
  });
  // bunga lotus di daun terbesar: kelopak berlapis + pusat kuning
  const lotus = new THREE.Group();
  lotus.position.set(0.08, 0.075, -0.06);
  a.root.add(lotus);
  pads.push({ pad: lotus, baseY: 0.075, phase: 0.7 });
  for (let layer = 0; layer < 2; layer++) {
    const n = layer === 0 ? 8 : 6;
    for (let p = 0; p < n; p++) {
      const pa = (p / n) * TAU + layer * 0.4;
      const petal = k.K(lotus, 0.05 - layer * 0.012, 0.17 - layer * 0.04, 5,
        layer === 0 ? 0xf9a8d4 : 0xfbcfe8,
        Math.cos(pa) * (0.075 - layer * 0.03), 0.06 + layer * 0.035,
        Math.sin(pa) * (0.075 - layer * 0.03),
        Math.sin(pa) * (0.85 - layer * 0.35), 0, -Math.cos(pa) * (0.85 - layer * 0.35));
      petal.scale.z = 0.55;
    }
  }
  k.R(lotus, 0.045, 0xfacc15, 0, 0.075, 0, { detail: 0, scaleY: 0.85 });
  for (let sIdx = 0; sIdx < 7; sIdx++) {
    const sa = (sIdx / 7) * TAU;
    k.R(lotus, 0.014, 0xf59e0b, Math.cos(sa) * 0.05, 0.1, Math.sin(sa) * 0.05, { detail: 0 });
  }
  // kuncup lotus bertangkai
  const bud = new THREE.Group();
  bud.position.set(-0.31, 0.03, 0.15);
  a.root.add(bud);
  pads.push({ pad: bud, baseY: 0.03, phase: 2.9 });
  k.C(bud, 0.014, 0.018, 0.16, 5, 0x2e7d32, 0, 0.08, 0, 0, 0, 0.12);
  const budHead = k.K(bud, 0.055, 0.17, 7, 0xf472b6, 0.02, 0.23, 0, 0, 0, -0.12);
  budHead.scale.z = 0.8;
  k.K(bud, 0.04, 0.1, 6, 0x4caf50, 0.015, 0.16, 0, Math.PI, 0, 0.1);

  a.seekTo = (t) => {
    for (const { pad, baseY, phase } of pads) {
      pad.position.y = baseY + (Math.sin(t * 1.15 + phase) * 0.5 + 0.5) * 0.035;
      pad.rotation.x = Math.sin(t * 0.9 + phase * 1.4) * 0.028;
      pad.rotation.z = Math.cos(t * 0.8 + phase) * 0.028;
    }
  };
  a.seekTo(0);
  return a;
}

// =====================================================================
// CLOUD CUMULUS CLUSTER — gumpalan icosahedron faceted putih, dasar
// lebih rata & kelabu, melayang pelan.
// =====================================================================
function buildCloudCumulus() {
  const a = wrapper('cloud_cumulus_cluster', 'geology_water');
  const k = kit(a.id);
  const cloud = new THREE.Group();
  a.root.add(cloud);
  const blobs = [
    [0, 0.52, 0, 0.55, 0xffffff], [-0.62, 0.42, 0.12, 0.42, 0xf8fafc],
    [0.64, 0.44, -0.08, 0.44, 0xf1f5f9], [-0.25, 0.68, -0.18, 0.4, 0xffffff],
    [0.32, 0.66, 0.22, 0.38, 0xf8fafc], [-0.82, 0.34, -0.13, 0.27, 0xe2e8f0],
    [0.84, 0.36, 0.16, 0.28, 0xe8eef4], [0.05, 0.34, 0.42, 0.34, 0xf1f5f9],
    [-0.1, 0.32, -0.45, 0.33, 0xe2e8f0],
  ];
  for (const [x, y, z, r, col] of blobs) {
    k.R(cloud, r, col, x, y, z, { scaleY: 0.68, shadeVariance: 0.045, ry: k.rr(0, TAU) });
  }
  // dasar awan rata kelabu-biru
  k.R(cloud, 0.62, 0xcbd5e1, 0, 0.2, 0, { scaleY: 0.32, scaleX: 1.7, scaleZ: 1.15, shadeVariance: 0.04 });
  k.R(cloud, 0.4, 0xdbe4ee, -0.7, 0.18, 0.1, { scaleY: 0.3, scaleX: 1.4, shadeVariance: 0.04 });
  k.R(cloud, 0.42, 0xdbe4ee, 0.72, 0.18, -0.05, { scaleY: 0.3, scaleX: 1.4, shadeVariance: 0.04 });
  a.seekTo = (t) => {
    cloud.position.x = Math.sin(t * 0.14) * 0.2;
    cloud.position.y = 0.06 + (Math.sin(t * 0.32 + 1.0) * 0.5 + 0.5) * 0.07;
    cloud.position.z = Math.cos(t * 0.11) * 0.08;
    const breathe = 1 + Math.sin(t * 0.45) * 0.018;
    cloud.scale.set(breathe, 1, 1);
  };
  a.seekTo(0);
  return a;
}

// =====================================================================
// CLOUD STRATUS LAYER — lapisan awan pipih memanjang berlapis,
// ujung menipis, melayang lebih lambat berlawanan arah.
// =====================================================================
function buildCloudStratus() {
  const a = wrapper('cloud_stratus_layer', 'geology_water');
  const k = kit(a.id);
  const cloud = new THREE.Group();
  a.root.add(cloud);
  const cols = [0xe2e8f0, 0xf1f5f9, 0xdbe4ee, 0xf8fafc];
  for (let i = 0; i < 8; i++) {
    const x = -1.38 + i * 0.395;
    const taper = 1 - Math.abs(i - 3.5) / 5.2;
    k.R(cloud, 0.42 * taper + 0.14, cols[i % cols.length], x,
      0.24 + (i % 2) * 0.05, k.rr(-0.14, 0.14),
      { scaleY: 0.36, scaleX: 1.55, scaleZ: 1.5, shadeVariance: 0.04, ry: k.rr(0, TAU) });
  }
  // lapisan atas lebih terang & tipis, bergeser dari lapisan bawah
  for (let i = 0; i < 6; i++) {
    const x = -1.12 + i * 0.45;
    k.R(cloud, 0.34, i % 2 ? 0xffffff : 0xf1f5f9, x, 0.4, k.rr(-0.2, 0.2),
      { scaleY: 0.3, scaleX: 1.7, scaleZ: 1.35, shadeVariance: 0.035, ry: k.rr(0, TAU) });
  }
  // ekor tipis menipis di kedua ujung
  for (const sx of [-1, 1]) {
    const tail = k.K(cloud, 0.16, 0.85, 7, 0xe8eef4, sx * 1.72, 0.22, sx * 0.08, 0, 0, sx * -Math.PI / 2);
    tail.scale.set(1, 1, 2.6);
    tail.scale.y = 1;
    tail.rotation.x = 0;
    tail.scale.z = 0.45;
  }
  a.seekTo = (t) => {
    cloud.position.x = Math.sin(t * 0.09 + 2.0) * 0.26;
    cloud.position.y = 0.05 + (Math.sin(t * 0.22) * 0.5 + 0.5) * 0.05;
    cloud.rotation.z = Math.sin(t * 0.16) * 0.008;
  };
  a.seekTo(0);
  return a;
}

// =====================================================================
// SUN DISC GLOW — cakram matahari berpendar + cincin glow + sinar
// segitiga berdenyut halus dan berayun pelan.
// =====================================================================
function buildSun() {
  const a = wrapper('sun_disc_glow', 'geology_water');
  const k = kit(a.id);
  const sun = new THREE.Group();
  sun.position.y = 0.77;
  a.root.add(sun);
  // cincin glow transparan di belakang cakram
  const glow = makeFacetedMesh(new THREE.TorusGeometry(0.52, 0.09, 6, 20), 0xfde68a,
    { seed: k.seed(), transparent: true, opacity: 0.45, emissive: 0xf59e0b, emissiveIntensity: 0.55, shadeVariance: 0.03 });
  glow.position.z = -0.05;
  sun.add(glow);
  const halo = makeFacetedMesh(new THREE.CylinderGeometry(0.6, 0.6, 0.05, 18), 0xfef3c7,
    { seed: k.seed(), transparent: true, opacity: 0.35, emissive: 0xfbbf24, emissiveIntensity: 0.4, shadeVariance: 0.02 });
  halo.rotation.x = Math.PI / 2;
  halo.position.z = -0.09;
  sun.add(halo);
  // sinar segitiga berselang panjang-pendek
  const rays = new THREE.Group();
  sun.add(rays);
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * TAU;
    const long = i % 2 === 0;
    const len = long ? 0.34 : 0.22;
    const ray = k.K(rays, long ? 0.085 : 0.065, len, 4, long ? 0xfbbf24 : 0xf59e0b,
      Math.cos(ang) * (0.44 + len / 2), Math.sin(ang) * (0.44 + len / 2), -0.02,
      0, 0, ang - Math.PI / 2,
      { emissive: 0xd97706, emissiveIntensity: 0.35, shadeVariance: 0.04 });
    ray.scale.z = 0.4;
  }
  // cakram utama + inti terang + bintik permukaan halus
  k.C(sun, 0.44, 0.44, 0.16, 18, 0xfef08a, 0, 0, 0, Math.PI / 2, 0, 0,
    { emissive: 0xfacc15, emissiveIntensity: 0.5, shadeVariance: 0.035 });
  k.C(sun, 0.34, 0.34, 0.05, 16, 0xfde047, 0, 0, 0.09, Math.PI / 2, 0, 0,
    { emissive: 0xeab308, emissiveIntensity: 0.45, shadeVariance: 0.03 });
  k.C(sun, 0.2, 0.2, 0.04, 13, 0xfef9c3, -0.06, 0.08, 0.12, Math.PI / 2, 0, 0,
    { emissive: 0xfde68a, emissiveIntensity: 0.5, shadeVariance: 0.02 });
  for (let i = 0; i < 5; i++) {
    const ang = k.rr(0, TAU);
    const rad = k.rr(0.1, 0.3);
    k.R(sun, k.rr(0.035, 0.06), 0xf59e0b, Math.cos(ang) * rad, Math.sin(ang) * rad, 0.11,
      { detail: 0, scaleY: 0.85, emissive: 0xd97706, emissiveIntensity: 0.3 });
  }
  a.seekTo = (t) => {
    const pulse = 1 + Math.sin(t * 1.5) * 0.04;
    rays.scale.set(pulse, pulse, 1);
    rays.rotation.z = Math.sin(t * 0.3) * 0.07;
    glow.scale.setScalar(1 + Math.sin(t * 1.5 + 0.8) * 0.06);
    halo.scale.set(1 + Math.sin(t * 1.5 + 1.6) * 0.05, 1 + Math.sin(t * 1.5 + 1.6) * 0.05, 1);
    sun.position.y = 0.77 + Math.sin(t * 0.5) * 0.012;
  };
  a.seekTo(0);
  return a;
}

// =====================================================================
// WIND GUST RIBBONS — tiga pita angin melengkung berombak mengalir,
// pusaran di ujung, daun kecil terbawa arus.
// =====================================================================
function buildWind() {
  const a = wrapper('wind_gust_ribbons', 'geology_water');
  const k = kit(a.id);
  const ribbons = [];
  const ribbonDefs = [
    { y: 0.34, z: 0.02, col: 0xbae6fd, op: 0.9, amp: 0.07, speed: 2.6, phase: 0 },
    { y: 0.2, z: -0.1, col: 0xe0f2fe, op: 0.8, amp: 0.055, speed: 3.1, phase: 2.1 },
    { y: 0.44, z: 0.1, col: 0xffffff, op: 0.7, amp: 0.06, speed: 2.2, phase: 4.0 },
  ];
  for (const def of ribbonDefs) {
    const segs = [];
    const N = 14;
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1);
      const taper = Math.sin(Math.min(1, u * 1.15) * Math.PI * 0.5) * (1 - u * 0.35);
      const seg = k.B(a.root, 0.17, 0.045 * taper + 0.012, 0.02, def.col,
        -1.02 + u * 2.04, def.y, def.z,
        0, 0, 0, { transparent: true, opacity: def.op, shadeVariance: 0.03 });
      segs.push({ seg, u, baseY: def.y, baseZ: def.z });
    }
    // pusaran spiral di ujung kanan pita utama
    let swirl = null;
    if (def.phase === 0) {
      swirl = makeFacetedMesh(new THREE.TorusGeometry(0.11, 0.026, 5, 12, Math.PI * 1.6),
        0xbae6fd, { seed: k.seed(), transparent: true, opacity: 0.9, shadeVariance: 0.03 });
      swirl.position.set(1.08, def.y + 0.05, def.z);
      a.root.add(swirl);
    }
    ribbons.push({ ...def, segs, swirl });
  }
  // daun terbawa angin: posisi dihitung murni dari t (mengalir kiri->kanan, berputar)
  const leaves = [];
  for (let i = 0; i < 7; i++) {
    const leaf = k.K(a.root, 0.04, 0.13, 4, k.pick([0x74c69d, 0xa3c14a, 0xfacc15, 0x95d5b2]), 0, 0.3, 0);
    leaf.scale.z = 0.35;
    leaves.push({ leaf, phase: i / 7, speed: k.rr(0.1, 0.15), yBase: k.rr(0.14, 0.42), zBase: k.rr(-0.12, 0.14) });
  }
  a.seekTo = (t) => {
    for (const rib of ribbons) {
      for (const { seg, u, baseY, baseZ } of rib.segs) {
        const wave = Math.sin(u * 7.5 - t * rib.speed + rib.phase);
        seg.position.y = baseY + wave * rib.amp * (0.35 + u * 0.85);
        seg.position.z = baseZ + Math.cos(u * 5.5 - t * rib.speed * 0.8 + rib.phase) * 0.035;
        seg.rotation.z = Math.cos(u * 7.5 - t * rib.speed + rib.phase) * 0.38 * (0.4 + u * 0.7);
      }
      if (rib.swirl) {
        rib.swirl.rotation.z = -t * 2.4;
        rib.swirl.position.y = rib.y + 0.05 + Math.sin(7.5 - t * rib.speed) * rib.amp;
      }
    }
    for (const { leaf, phase, speed, yBase, zBase } of leaves) {
      const u = ((t * speed + phase) % 1 + 1) % 1;
      leaf.position.set(-1.05 + u * 2.2,
        yBase + Math.sin(u * 9 + phase * TAU) * 0.06,
        zBase + Math.cos(u * 7 + phase * TAU) * 0.05);
      leaf.rotation.set(t * 3 + phase * 9, t * 2.2 + phase * 5, t * 3.7);
      const s = Math.sin(Math.min(1, u * 6) * Math.PI * 0.5) * Math.sin(Math.min(1, (1 - u) * 6) * Math.PI * 0.5);
      leaf.scale.set(Math.max(0.05, s), Math.max(0.05, s), 0.35);
    }
  };
  a.seekTo(0);
  return a;
}

// =====================================================================
// FOREST TRAIL STRIP — jalur tanah melengkung di strip rumput, batu
// tepi, kerikil, jejak kaki, rumput + jamur kecil. Statis jujur.
// =====================================================================
function buildTrail() {
  const a = wrapper('forest_trail_strip', 'geology_water');
  const k = kit(a.id);
  // strip tanah hutan dasar
  k.B(a.root, 1.35, 0.07, 3.4, 0x4d7c3f, 0, 0.035, 0, 0, 0, 0, { jitter: 0.012, segD: 6 });
  k.B(a.root, 1.42, 0.045, 3.46, 0x5c4326, 0, 0.022, 0, 0, 0, 0, { jitter: 0.01 });
  // jalur tanah melengkung: segmen mengikuti kurva S
  const dirtCols = [0x92400e, 0xa05a2c, 0x8a5a30, 0x9c6b3f];
  const pathX = (z) => Math.sin(z * 1.15) * 0.22;
  for (let i = 0; i < 13; i++) {
    const z = -1.56 + i * 0.26;
    const x = pathX(z);
    const slope = Math.cos(z * 1.15) * 0.25;
    k.B(a.root, 0.62, 0.035, 0.3, dirtCols[i % dirtCols.length], x, 0.075, z,
      0, -Math.atan(slope), 0, { jitter: 0.008 });
    // tanah padat terang di tengah jalur
    k.B(a.root, 0.4, 0.02, 0.26, 0xb98a56, x, 0.09, z, 0, -Math.atan(slope), 0, { jitter: 0.006 });
  }
  // jejak kaki bergantian kiri-kanan di jalur
  for (let i = 0; i < 7; i++) {
    const z = -1.35 + i * 0.45;
    const side = i % 2 ? 1 : -1;
    const print = k.R(a.root, 0.07, 0x6e4a2a, pathX(z) + side * 0.13, 0.095, z,
      { detail: 0, scaleY: 0.18, scaleX: 0.75, scaleZ: 1.5 });
    print.rotation.y = -Math.atan(Math.cos(z * 1.15) * 0.25);
  }
  // batu tepi jalur + kerikil
  for (let i = 0; i < 16; i++) {
    const z = k.rr(-1.65, 1.65);
    const side = k.rnd() > 0.5 ? 1 : -1;
    k.R(a.root, k.rr(0.05, 0.1), k.pick([0x78716c, 0x94a3b8, 0x8a8578]),
      pathX(z) + side * k.rr(0.36, 0.5), 0.07, z, { detail: 0, scaleY: 0.62 });
  }
  for (let i = 0; i < 14; i++) {
    const z = k.rr(-1.6, 1.6);
    k.R(a.root, k.rr(0.025, 0.045), 0xa8a29e, pathX(z) + k.rr(-0.26, 0.26), 0.095, z,
      { detail: 0, scaleY: 0.55 });
  }
  // rumput + pakis kecil + bunga di tepi strip
  for (let i = 0; i < 18; i++) {
    const z = k.rr(-1.65, 1.65);
    const side = k.rnd() > 0.5 ? 1 : -1;
    const b = blade(k, a.root, pathX(z) + side * k.rr(0.4, 0.52), z,
      k.rr(0.14, 0.24), k.pick(GREENS), 0.45, 0.028);
    b.position.y = 0.05;
  }
  for (let i = 0; i < 5; i++) {
    const z = k.rr(-1.5, 1.5);
    const side = i % 2 ? 1 : -1;
    const x = pathX(z) + side * 0.48;
    k.C(a.root, 0.012, 0.015, 0.14, 5, 0x3f7a2e, x, 0.12, z);
    k.R(a.root, 0.04, k.pick([0xfacc15, 0xf8fafc, 0xf9a8d4]), x, 0.21, z, { detail: 0, scaleY: 0.7 });
  }
  return a; // NOOP_SEEK
}

// =====================================================================
// TOPSOIL GRASS STRIP — potongan lapisan tanah: rumput + topsoil gelap
// + subsoil + batuan, akar menjalar, batu, cacing. Statis jujur.
// =====================================================================
function buildTopsoil() {
  const a = wrapper('topsoil_grass_strip', 'terrain');
  const k = kit(a.id);
  // lapisan dari bawah: batuan dasar, subsoil, topsoil, rumput (total h ±0,85)
  k.B(a.root, 2.8, 0.2, 1.6, 0x64748b, 0, 0.1, 0, 0, 0, 0, { jitter: 0.02, segW: 5 });
  k.B(a.root, 2.8, 0.26, 1.6, 0xa05a2c, 0, 0.33, 0, 0, 0, 0, { jitter: 0.018, segW: 5 });
  k.B(a.root, 2.8, 0.24, 1.6, 0x4a3220, 0, 0.58, 0, 0, 0, 0, { jitter: 0.015, segW: 5 });
  k.B(a.root, 2.84, 0.13, 1.64, 0x4d7c3f, 0, 0.765, 0, 0, 0, 0, { jitter: 0.015, segW: 6, segD: 3 });
  // garis batas lapisan terang di muka depan (z+)
  k.B(a.root, 2.8, 0.03, 0.02, 0xc19a5e, 0, 0.46, 0.81);
  k.B(a.root, 2.8, 0.03, 0.02, 0x8a9aa8, 0, 0.2, 0.81);
  // kerikil/batu tertanam di muka lapisan
  for (let i = 0; i < 16; i++) {
    const y = k.rr(0.08, 0.62);
    k.R(a.root, k.rr(0.04, 0.09), k.pick([0x94a3b8, 0x78716c, 0xa8a29e]),
      k.rr(-1.3, 1.3), y, 0.79, { detail: 0, scaleY: 0.8, scaleZ: 0.5 });
  }
  // akar menjalar dari rumput turun ke topsoil/subsoil di muka depan
  for (let i = 0; i < 7; i++) {
    const x0 = -1.15 + i * 0.38 + k.rr(-0.08, 0.08);
    let px = x0;
    let py = 0.72;
    const depth = k.rr(0.3, 0.5);
    const segs = 3;
    for (let sIdx = 0; sIdx < segs; sIdx++) {
      const nx = px + k.rr(-0.09, 0.09);
      const ny = py - depth / segs;
      k.bar(a.root, [px, py, 0.82], [nx, ny, 0.82], 0.032 - sIdx * 0.008, 0xd9c9a8);
      // cabang akar halus
      k.bar(a.root, [nx, ny, 0.82], [nx + k.rr(-0.14, 0.14), ny - 0.07, 0.82], 0.016, 0xcbb98f);
      px = nx;
      py = ny;
    }
  }
  // rumput + bunga kecil di permukaan
  for (let i = 0; i < 34; i++) {
    const b = blade(k, a.root, k.rr(-1.32, 1.32), k.rr(-0.72, 0.72),
      k.rr(0.16, 0.3), k.pick([0x65a30d, 0x84cc16, 0x4d7c3f, 0x77b255]), 0.45, 0.026);
    b.position.y = 0.82;
  }
  for (let i = 0; i < 6; i++) {
    const x = k.rr(-1.25, 1.25);
    const z = k.rr(-0.65, 0.65);
    k.C(a.root, 0.011, 0.014, 0.16, 5, 0x3f7a2e, x, 0.9, z);
    k.R(a.root, 0.04, k.pick([0xfacc15, 0xf8fafc, 0xf9a8d4]), x, 1.0, z, { detail: 0, scaleY: 0.7 });
  }
  // cacing tanah merah muda di muka topsoil
  for (let i = 0; i < 6; i++) {
    const u = i / 5;
    k.R(a.root, 0.032, 0xe88ca0, 0.75 + u * 0.34, 0.55 + Math.sin(u * Math.PI) * 0.05, 0.83,
      { detail: 0, scaleY: 0.8, scaleZ: 0.6 });
  }
  // biji/bibit berkecambah di permukaan
  for (const x of [-0.9, 0.35]) {
    k.bar(a.root, [x, 0.82, -0.3], [x + 0.02, 0.97, -0.3], 0.024, 0x74c69d);
    for (const sx of [-1, 1]) {
      const leaf = k.K(a.root, 0.04, 0.13, 4, 0x95d5b2, x + 0.02 + sx * 0.055, 1.0, -0.3, 0, 0, sx * -1.0);
      leaf.scale.z = 0.4;
    }
  }
  return a; // NOOP_SEEK
}

// =====================================================================
// SAND DUNE RIDGE — punggung bukit pasir heightfield faceted beriak,
// garis crest tajam, rumput kering + kerang. Statis jujur.
// =====================================================================
function buildDune() {
  const a = wrapper('sand_dune_ridge', 'terrain');
  const k = kit(a.id);
  const W = 3.8;
  const D = 2.4;
  const H = 1.15;
  const NX = 16;
  const NZ = 10;
  // tinggi: punggung diagonal melengkung, sisi angin landai, sisi lee curam
  const heightAt = (x, z) => {
    const u = (x / W) + 0.5; // 0..1
    const v = (z / D) + 0.5;
    const crestZ = 0.42 + Math.sin(u * Math.PI * 1.15) * 0.14; // garis crest melengkung
    const d = v - crestZ;
    const ridge = d < 0
      ? Math.exp(-(d * d) / 0.09) // landai di sisi angin (belakang)
      : Math.exp(-(d * d) / 0.028); // curam di sisi lee (depan)
    const ends = Math.sin(Math.min(1, Math.max(0.02, u)) * Math.PI);
    const ripple = Math.sin(x * 7.5 + z * 3.0) * 0.016 * ridge;
    return Math.max(0.012, H * ridge * (0.25 + 0.75 * Math.pow(ends, 0.6)) + ripple);
  };
  const pos = [];
  const pt = (i, j) => {
    const x = -W / 2 + (i / NX) * W;
    const z = -D / 2 + (j / NZ) * D;
    return [x, heightAt(x, z), z];
  };
  const tri = (p, q, r) => pos.push(...p, ...q, ...r);
  for (let i = 0; i < NX; i++) {
    for (let j = 0; j < NZ; j++) {
      const p00 = pt(i, j);
      const p10 = pt(i + 1, j);
      const p01 = pt(i, j + 1);
      const p11 = pt(i + 1, j + 1);
      tri(p00, p01, p11);
      tri(p00, p11, p10);
    }
  }
  // dinding sisi keliling turun ke y=0 (blok pasir padat)
  const edge = (p, q) => {
    tri(p, [p[0], 0, p[2]], [q[0], 0, q[2]]);
    tri(p, [q[0], 0, q[2]], q);
  };
  for (let i = 0; i < NX; i++) { edge(pt(i + 1, 0), pt(i, 0)); edge(pt(i, NZ), pt(i + 1, NZ)); }
  for (let j = 0; j < NZ; j++) { edge(pt(0, j), pt(0, j + 1)); edge(pt(NX, j + 1), pt(NX, j)); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  a.root.add(makeFacetedMesh(geo, 0xeab308, { seed: k.seed(), shadeVariance: 0.07 }));
  // garis crest terang mengikuti punggung
  let prev = null;
  for (let i = 0; i <= 14; i++) {
    const u = i / 14;
    const x = -W / 2 + u * W;
    const crestZ = (0.42 + Math.sin(u * Math.PI * 1.15) * 0.14 - 0.5) * D;
    const p = [x, heightAt(x, crestZ) + 0.012, crestZ];
    if (prev) k.bar(a.root, prev, p, 0.045, 0xfde047, false);
    prev = p;
  }
  // riak angin: garis pasir terang/gelap mengikuti lereng landai
  for (let rIdx = 0; rIdx < 7; rIdx++) {
    const zBase = -0.95 + rIdx * 0.17;
    let prevR = null;
    for (let i = 0; i <= 10; i++) {
      const x = -1.55 + (i / 10) * 3.1;
      const z = zBase + Math.sin(x * 2.2 + rIdx) * 0.05;
      const p = [x, heightAt(x, z) + 0.01, z];
      if (prevR) k.bar(a.root, prevR, p, 0.028, rIdx % 2 ? 0xd9a406 : 0xfacc15, false);
      prevR = p;
    }
  }
  // rumput kering pantai di kaki dune + kerang/kerikil
  for (let i = 0; i < 12; i++) {
    const x = k.rr(-1.7, 1.7);
    const z = k.rr(0.75, 1.1);
    const b = blade(k, a.root, x, z, k.rr(0.22, 0.38),
      k.pick([0xc2a15c, 0xa8a04a, 0xd9b36c]), 0.55, 0.026);
    b.position.y = heightAt(x, z) - 0.02;
  }
  for (let i = 0; i < 8; i++) {
    const x = k.rr(-1.7, 1.7);
    const z = k.rr(0.6, 1.12);
    k.R(a.root, k.rr(0.035, 0.06), k.pick([0xf8fafc, 0xfbcfe8, 0xe7e5e4]),
      x, heightAt(x, z) + 0.015, z, { detail: 0, scaleY: 0.4 });
  }
  return a; // NOOP_SEEK
}

export const DETAIL_NATURE_A = {
  pine_tree_tall: buildPineTall,
  oak_tree_broad: buildOak,
  pine_tree_cluster: buildPineCluster,
  birch_tree_slender: buildBirch,
  palm_tree_curved: buildPalm,
  acacia_tree_flat: buildAcacia,
  bush_round_cluster: buildBush,
  fern_frond_patch: buildFern,
  tall_grass_tuft: buildTallGrass,
  wildflower_patch: buildWildflower,
  fallen_log_mossy: buildFallenLog,
  tree_stump_rings: buildStump,
  hedge_row_segment: buildHedge,
  reed_cattail_cluster: buildReed,
  lily_pad_group: buildLily,
  cloud_cumulus_cluster: buildCloudCumulus,
  cloud_stratus_layer: buildCloudStratus,
  sun_disc_glow: buildSun,
  wind_gust_ribbons: buildWind,
  forest_trail_strip: buildTrail,
  topsoil_grass_strip: buildTopsoil,
  sand_dune_ridge: buildDune,
};
