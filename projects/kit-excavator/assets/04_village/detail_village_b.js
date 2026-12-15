// 04_village/detail_village_b.js
// Builder pengganti detail+animasi kelompok DESA-B (Tahap C kit final):
// peralatan rumah (cutaway), kendaraan parkir, sepeda, kipas langit-langit.
// Orisinal prosedural faceted flat-shaded. Ukuran native + warna identitas
// dipertahankan kurang lebih sama dengan builder lama di index.js
// (core/scale.js mengalikan faktor tetap). Alas di y=0.
// seekTo(t) fungsi murni deterministik dari t detik, loop mulus, tanpa state.
// Aset parkir/statis jujur memakai NOOP_SEEK.

import * as THREE from 'three';
import {
  facetedBox,
  facetedCylinder,
  facetedCone,
  makeFacetedMesh,
  hashString,
} from '../../core/compat/faceted_builder.js';
import { NOOP_SEEK } from '../../core/animate.js';

const TAU = Math.PI * 2;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smooth = (v) => { const u = clamp01(v); return u * u * (3 - 2 * u); };
const lerp = (a, b, u) => a + (b - a) * u;
const frac = (v) => ((v % 1) + 1) % 1;

// ---- helper pembangun per-aset (seed deterministik dari id) ----
function kit(id) {
  let n = 0;
  const s0 = hashString(id);
  const seed = () => s0 + (++n) * 7;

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
  function S(parent, r, color, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, opts = {}) {
    const m = makeFacetedMesh(new THREE.SphereGeometry(r, 9, 7), color, { seed: seed(), ...opts });
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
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
  // torus: bidang XY (menghadap +z) secara default
  function Tor(parent, R, tube, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, arc = TAU, opts = {}) {
    const m = makeFacetedMesh(new THREE.TorusGeometry(R, tube, 6, 18, arc), color, { seed: seed(), ...opts });
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    parent.add(m);
    return m;
  }
  // batang kotak/silinder antara dua titik (ruang parent yang sama)
  function bar(parent, p1, p2, th, color, round = false) {
    const a = new THREE.Vector3(...p1);
    const b = new THREE.Vector3(...p2);
    const dir = b.clone().sub(a);
    const len = Math.max(0.001, dir.length());
    const m = round
      ? facetedCylinder(th / 2, th / 2, len, 7, color, { seed: seed() })
      : facetedBox(th, len, th, color, { seed: seed() });
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    parent.add(m);
    return m;
  }
  // pipa/selang mengikuti deretan titik, sambungan bola di tiap belokan
  function tube(parent, pts, r, color) {
    for (let i = 0; i < pts.length - 1; i++) bar(parent, pts[i], pts[i + 1], r * 2, color, true);
    for (let i = 1; i < pts.length - 1; i++) S(parent, r * 1.02, color, ...pts[i]);
  }
  // prisma profil (z,y) diekstrusi selebar w di sumbu x, berpusat di x=0.
  // profil harus cembung / star-shaped terhadap titik pertama.
  function prismYZ(parent, profile, w, color, opts = {}) {
    const pts = profile;
    const pos = [];
    const tri = (a, b, c) => pos.push(...a, ...b, ...c);
    const L = pts.map(([z, y]) => [-w / 2, y, z]);
    const R = pts.map(([z, y]) => [w / 2, y, z]);
    for (let i = 1; i < pts.length - 1; i++) {
      tri(L[0], L[i + 1], L[i]);
      tri(R[0], R[i], R[i + 1]);
    }
    for (let i = 0; i < pts.length; i++) {
      const j = (i + 1) % pts.length;
      tri(L[i], R[j], R[i]);
      tri(L[i], L[j], R[j]);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const m = makeFacetedMesh(geo, color, { seed: seed(), ...opts });
    parent.add(m);
    return m;
  }
  // roda kendaraan berban + velg + hub + baut, sumbu x
  function wheel(parent, r, w, x, y, z, rimColor = 0xd8dee6) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    parent.add(g);
    C(g, r, r, w, 16, 0x14181d, 0, 0, 0, 0, 0, Math.PI / 2);
    C(g, r * 0.96, r * 0.96, w * 1.02, 16, 0x1e242c, 0, 0, 0, 0, 0, Math.PI / 2, { shadeVariance: 0.03 });
    const side = Math.sign(x) || 1;
    C(g, r * 0.58, r * 0.58, w * 0.55, 12, rimColor, side * w * 0.3, 0, 0, 0, 0, Math.PI / 2);
    for (let i = 0; i < 5; i++) { // palang velg
      const a = (i / 5) * TAU;
      B(g, w * 0.2, r * 0.5, r * 0.17, 0x9aa7b5,
        side * w * 0.55, Math.cos(a) * r * 0.3, Math.sin(a) * r * 0.3, -a, 0, 0);
    }
    C(g, r * 0.2, r * 0.2, w * 0.75, 9, 0x475569, side * w * 0.34, 0, 0, 0, 0, Math.PI / 2);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + 0.3;
      C(g, r * 0.06, r * 0.06, w * 0.22, 5, 0x334155,
        side * w * 0.62, Math.cos(a) * r * 0.34, Math.sin(a) * r * 0.34, 0, 0, Math.PI / 2);
    }
    for (let i = 0; i < 14; i++) { // alur tapak ban
      const a = (i / 14) * TAU;
      B(g, w * 0.96, r * 0.09, r * 0.26, 0x232a33, 0, Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95, -a, 0, 0);
    }
    return g;
  }
  return { B, C, S, K, Tor, bar, tube, prismYZ, wheel, seed };
}

function wrapper(id) {
  const root = new THREE.Group();
  root.name = id;
  root.userData = { assetId: id, module: '04_village', category: 'appliance_cutaway' };
  return { id, module: '04_village', category: 'appliance_cutaway', root, seekTo: NOOP_SEEK };
}

const GLASS = { transparent: true, opacity: 0.45, shadeVariance: 0.02, roughness: 0.35 };
const WATER = { transparent: true, opacity: 0.62, shadeVariance: 0.03, roughness: 0.3 };
const STEEL = 0x64748b;
const DARK = 0x1e293b;
const CHROME = 0xe8eef4;
const COPPER = 0xb45309;

// =====================================================================
// WATER HEATER TANK 0.58 x 1.45 x 0.58, putih keabuan
// Tangki silinder, pipa panas/dingin, jendela cutaway elemen pemanas
// berpendar + gelembung naik, jarum termostat berayun.
// =====================================================================
function buildWaterHeater() {
  const a = wrapper('water_heater_tank');
  const { B, C, S, Tor, tube } = kit(a.id);
  const BODY = 0xe2e8f0;

  for (let i = 0; i < 3; i++) { // kaki
    const ang = (i / 3) * TAU + 0.5;
    B(a.root, 0.05, 0.14, 0.05, STEEL, Math.cos(ang) * 0.2, 0.07, Math.sin(ang) * 0.2);
  }
  C(a.root, 0.27, 0.28, 1.08, 16, BODY, 0, 0.68, 0);              // tangki
  S(a.root, 0.27, BODY, 0, 1.22, 0, 1, 0.42, 1);                  // kubah atas
  C(a.root, 0.285, 0.285, 0.05, 16, 0xcbd5e1, 0, 0.16, 0);        // cincin bawah
  Tor(a.root, 0.272, 0.012, 0x94a3b8, 0, 0.95, 0, Math.PI / 2);   // garis las
  Tor(a.root, 0.272, 0.012, 0x94a3b8, 0, 0.42, 0, Math.PI / 2);
  // pipa atas: dingin biru masuk, panas merah keluar
  tube(a.root, [[-0.13, 1.28, 0], [-0.13, 1.42, 0], [-0.13, 1.42, -0.16]], 0.028, 0x2563eb);
  tube(a.root, [[0.13, 1.28, 0], [0.13, 1.42, 0], [0.13, 1.42, -0.16]], 0.028, 0xdc2626);
  C(a.root, 0.045, 0.045, 0.05, 6, COPPER, -0.13, 1.3, 0);
  C(a.root, 0.045, 0.045, 0.05, 6, COPPER, 0.13, 1.3, 0);
  // katup TPR samping + pipa buang turun
  tube(a.root, [[0.26, 1.05, 0.08], [0.34, 1.05, 0.08], [0.34, 0.3, 0.08]], 0.02, COPPER);
  C(a.root, 0.035, 0.035, 0.07, 8, 0xd97706, 0.3, 1.1, 0.08);
  // keran kuras depan bawah
  C(a.root, 0.025, 0.025, 0.09, 8, COPPER, 0.12, 0.24, 0.28, Math.PI / 2);
  Tor(a.root, 0.04, 0.012, 0xdc2626, 0.12, 0.3, 0.31);
  // kotak kontrol + dial termostat
  B(a.root, 0.2, 0.26, 0.05, 0xf8fafc, -0.1, 0.82, 0.26);
  C(a.root, 0.055, 0.055, 0.03, 14, DARK, -0.1, 0.87, 0.29, Math.PI / 2);
  const needle = B(a.root, 0.012, 0.045, 0.012, 0xdc2626, -0.1, 0.885, 0.31);
  needle.geometry.translate(0, -0.012, 0);
  B(a.root, 0.13, 0.03, 0.012, 0x38bdf8, -0.1, 0.74, 0.29, 0, 0, 0,
    { emissive: 0x0284c7, emissiveIntensity: 0.7 });
  // jendela cutaway: rongga gelap + elemen koil berpendar + air
  B(a.root, 0.24, 0.42, 0.04, 0x0f2a3d, 0.11, 0.52, 0.245);
  B(a.root, 0.2, 0.36, 0.02, 0x38bdf8, 0.11, 0.5, 0.262, 0, 0, 0, WATER);
  const coils = [];
  for (let i = 0; i < 4; i++) {
    coils.push(Tor(a.root, 0.055, 0.011, 0xf97316, 0.11, 0.4 + i * 0.075, 0.272, Math.PI / 2, 0, 0, TAU,
      { emissive: 0xea580c, emissiveIntensity: 1.2 }));
  }
  B(a.root, 0.26, 0.44, 0.015, 0xbae6fd, 0.11, 0.52, 0.278, 0, 0, 0, GLASS);
  const bubbles = [];
  for (let i = 0; i < 7; i++) {
    bubbles.push(S(a.root, 0.012 + (i % 3) * 0.004, 0xe0f2fe, 0.06 + (i % 4) * 0.035, 0.36, 0.27, 1, 1, 0.6, WATER));
  }
  B(a.root, 0.16, 0.1, 0.012, 0xfacc15, -0.14, 1.05, 0.245, 0, -0.35); // label peringatan

  a.seekTo = (t) => {
    needle.rotation.z = -0.7 + 0.55 * (0.5 + 0.5 * Math.sin(t * 0.45));
    const glow = 0.9 + 0.7 * (0.5 + 0.5 * Math.sin(t * 2.1));
    for (const c of coils) c.material.emissiveIntensity = glow;
    bubbles.forEach((b, i) => {
      const f = frac(t * 0.22 + i / 7);
      b.position.y = 0.35 + f * 0.32;
      b.position.x = 0.06 + (i % 4) * 0.035 + Math.sin(t * 3 + i * 2) * 0.006;
      const s = 0.7 + f * 0.7;
      b.scale.set(s, s, 0.6);
    });
  };
  a.seekTo(0);
  return a;
}

// =====================================================================
// HVAC OUTDOOR UNIT 0.88 x 0.72 x 0.38, abu muda
// Kipas depan berputar di balik grille, sirip koil samping, pipa refrigeran.
// =====================================================================
function buildHvac() {
  const a = wrapper('hvac_outdoor_unit');
  const { B, C, Tor, tube } = kit(a.id);
  const BODY = 0xcbd5e1;

  B(a.root, 0.88, 0.62, 0.36, BODY, 0, 0.4, 0);
  B(a.root, 0.9, 0.05, 0.38, 0x94a3b8, 0, 0.72, 0);               // tutup atas
  for (let i = 0; i < 6; i++) B(a.root, 0.8, 0.015, 0.035, 0x64748b, 0, 0.75, -0.14 + i * 0.056);
  for (const sx of [-1, 1]) B(a.root, 0.1, 0.1, 0.34, STEEL, sx * 0.34, 0.05, 0); // kaki rel
  // rongga kipas depan
  C(a.root, 0.27, 0.27, 0.03, 20, 0x1e293b, -0.14, 0.42, 0.18, Math.PI / 2);
  const fan = new THREE.Group();
  fan.position.set(-0.14, 0.42, 0.2);
  a.root.add(fan);
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * TAU;
    const blade = B(fan, 0.11, 0.2, 0.015, 0x475569, Math.sin(ang) * 0.15, Math.cos(ang) * 0.15, 0, 0.5, 0, -ang);
    blade.rotation.order = 'ZXY';
  }
  C(fan, 0.07, 0.07, 0.06, 12, 0x334155, 0, 0, 0, Math.PI / 2);
  // grille pelindung: cincin konsentris + jari-jari
  for (const r of [0.1, 0.17, 0.24, 0.285]) Tor(a.root, r, 0.007, 0x94a3b8, -0.14, 0.42, 0.215);
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * TAU;
    B(a.root, 0.012, 0.56, 0.012, 0x94a3b8, -0.14, 0.42, 0.215, 0, 0, ang);
  }
  // panel kanan: sirip koil + label + sekrup
  for (let i = 0; i < 9; i++) B(a.root, 0.2, 0.018, 0.02, 0x7d8ea3, 0.3, 0.18 + i * 0.055, 0.185);
  B(a.root, 0.16, 0.09, 0.012, 0x0284c7, 0.3, 0.64, 0.19);
  for (const [x, y] of [[-0.4, 0.66], [0.4, 0.66], [-0.4, 0.14], [0.4, 0.14]]) {
    C(a.root, 0.014, 0.014, 0.02, 6, DARK, x, y, 0.19, Math.PI / 2);
  }
  // katup servis + pipa tembaga berinsulasi keluar samping bawah
  tube(a.root, [[0.44, 0.22, 0.08], [0.52, 0.22, 0.08], [0.52, 0.06, 0.08]], 0.024, COPPER);
  tube(a.root, [[0.44, 0.32, -0.04], [0.5, 0.32, -0.04], [0.5, 0.06, -0.04]], 0.032, 0x334155);
  C(a.root, 0.04, 0.04, 0.06, 6, 0xd97706, 0.45, 0.22, 0.08, 0, 0, Math.PI / 2);
  C(a.root, 0.04, 0.04, 0.06, 6, 0xd97706, 0.45, 0.32, -0.04, 0, 0, Math.PI / 2);

  a.seekTo = (t) => { fan.rotation.z = -t * 9.5; };
  a.seekTo(0);
  return a;
}

// =====================================================================
// WASHING MACHINE CUTAWAY 0.64 x 0.85 x 0.62, putih
// Drum berputar + pakaian + air berombak di balik pintu kaca,
// panel tombol/dial/display, selang masuk & buang.
// =====================================================================
function buildWashingMachine() {
  const a = wrapper('washing_machine_cutaway');
  const { B, C, S, Tor, tube } = kit(a.id);
  const BODY = 0xf8fafc;

  B(a.root, 0.64, 0.8, 0.6, BODY, 0, 0.45, 0);
  B(a.root, 0.66, 0.04, 0.62, 0xe2e8f0, 0, 0.86, 0);              // tutup atas
  for (const [x, z] of [[-0.26, 0.24], [0.26, 0.24], [-0.26, -0.24], [0.26, -0.24]]) {
    C(a.root, 0.035, 0.04, 0.06, 8, DARK, x, 0.03, z);
  }
  // panel kontrol depan atas
  B(a.root, 0.64, 0.15, 0.03, 0xe8eef4, 0, 0.755, 0.305);
  B(a.root, 0.18, 0.1, 0.02, 0xcbd5e1, -0.2, 0.755, 0.32);        // laci deterjen
  B(a.root, 0.12, 0.02, 0.015, STEEL, -0.2, 0.72, 0.325);
  C(a.root, 0.045, 0.05, 0.045, 14, 0x334155, 0.02, 0.76, 0.33, Math.PI / 2); // dial program
  B(a.root, 0.012, 0.03, 0.012, 0x38bdf8, 0.02, 0.795, 0.355);
  const disp = B(a.root, 0.13, 0.05, 0.015, 0x0f2a3d, 0.2, 0.78, 0.325);
  for (let i = 0; i < 4; i++) {
    B(a.root, 0.018, 0.032, 0.008, 0x38bdf8, 0.155 + i * 0.03, 0.78, 0.335, 0, 0, 0,
      { emissive: 0x0284c7, emissiveIntensity: 1.1 });
  }
  for (let i = 0; i < 4; i++) {
    C(a.root, 0.016, 0.016, 0.02, 10, i === 3 ? 0x22c55e : 0x94a3b8, 0.12 + i * 0.055, 0.715, 0.325, Math.PI / 2);
  }
  // pintu: cincin + kaca cembung
  Tor(a.root, 0.235, 0.035, 0x334155, 0, 0.42, 0.3);
  Tor(a.root, 0.2, 0.018, CHROME, 0, 0.42, 0.315);
  S(a.root, 0.21, 0xbae6fd, 0, 0.42, 0.26, 1, 1, 0.45, GLASS);
  B(a.root, 0.05, 0.12, 0.04, STEEL, -0.29, 0.42, 0.3);           // engsel
  // drum berputar: dinding belakang berlubang + pengangkat pakaian
  const drum = new THREE.Group();
  drum.position.set(0, 0.42, 0.16);
  a.root.add(drum);
  C(drum, 0.215, 0.215, 0.03, 20, 0x9fb2c4, 0, 0, -0.1, Math.PI / 2);
  Tor(drum, 0.215, 0.02, 0x7d8ea3, 0, 0, 0.08);
  for (let i = 0; i < 24; i++) {
    const ang = (i / 24) * TAU;
    const rr = i % 2 ? 0.15 : 0.09;
    C(drum, 0.012, 0.012, 0.04, 6, 0x475569, Math.cos(ang) * rr, Math.sin(ang) * rr, -0.1, Math.PI / 2);
  }
  for (let i = 0; i < 3; i++) {
    const ang = (i / 3) * TAU;
    B(drum, 0.05, 0.07, 0.16, 0xc3d2e0, Math.cos(ang) * 0.17, Math.sin(ang) * 0.17, -0.01, 0, 0, ang + Math.PI / 2);
  }
  const clothes = [[0.08, -0.1, 0x3b82f6], [-0.09, -0.07, 0xf472b6], [0.0, 0.1, 0xfacc15], [-0.05, 0.02, 0xffffff]];
  for (const [x, y, c] of clothes) S(drum, 0.075, c, x, y, -0.02, 1.15, 0.85, 0.8);
  // air di dasar drum berombak (tidak ikut drum)
  const water = B(a.root, 0.34, 0.13, 0.2, 0x38bdf8, 0, 0.27, 0.14, 0, 0, 0, WATER);
  const suds = [];
  for (let i = 0; i < 6; i++) suds.push(S(a.root, 0.022, 0xffffff, -0.13 + i * 0.05, 0.345, 0.2, 1, 0.7, 1, WATER));
  // selang: masuk biru belakang atas, buang abu melengkung samping
  tube(a.root, [[-0.2, 0.8, -0.3], [-0.34, 0.82, -0.34], [-0.38, 0.5, -0.34]], 0.022, 0x2563eb);
  tube(a.root, [[0.32, 0.18, -0.15], [0.42, 0.3, -0.2], [0.42, 0.72, -0.24], [0.36, 0.86, -0.28]], 0.026, 0x64748b);
  B(a.root, 0.14, 0.09, 0.02, 0xe2e8f0, 0.2, 0.12, 0.305);        // panel filter pompa
  C(a.root, 0.025, 0.025, 0.025, 10, STEEL, 0.2, 0.12, 0.32, Math.PI / 2);

  a.seekTo = (t) => {
    drum.rotation.z = t * 1.9;
    water.rotation.z = Math.sin(t * 2.6) * 0.07;
    water.position.y = 0.27 + Math.sin(t * 3.1) * 0.006;
    suds.forEach((s, i) => { s.position.y = 0.345 + Math.sin(t * 3.4 + i * 1.3) * 0.008; });
    disp.material.emissive = new THREE.Color(0x0284c7);
    disp.material.emissiveIntensity = 0.25 + 0.15 * Math.sin(t * 2);
  };
  a.seekTo(0);
  return a;
}

// =====================================================================
// REFRIGERATOR CUTAWAY 0.78 x 1.72 x 0.72, putih keabuan
// Pintu terbuka menempel sisi, rak + isi makanan, kipas evaporator
// berputar, kompresor bergetar halus, aliran udara dingin turun.
// =====================================================================
function buildRefrigerator() {
  const a = wrapper('refrigerator_cutaway');
  const { B, C, S, Tor, tube } = kit(a.id);
  const BODY = 0xe2e8f0;
  const INNER = 0xf8fafc;

  // cangkang: sisi, atas, belakang, alas (depan terbuka = cutaway)
  B(a.root, 0.05, 1.72, 0.72, BODY, -0.365, 0.86, 0);
  B(a.root, 0.05, 1.72, 0.72, BODY, 0.365, 0.86, 0);
  B(a.root, 0.78, 0.06, 0.72, BODY, 0, 1.69, 0);
  B(a.root, 0.78, 1.72, 0.05, BODY, 0, 0.86, -0.335);
  B(a.root, 0.78, 0.1, 0.72, 0xcbd5e1, 0, 0.05, 0);
  B(a.root, 0.68, 0.05, 0.62, INNER, 0, 1.18, 0);                 // pemisah freezer
  B(a.root, 0.68, 1.55, 0.02, INNER, 0, 0.9, -0.3);               // dinding dalam belakang
  for (const sx of [-1, 1]) C(a.root, 0.035, 0.04, 0.05, 8, DARK, sx * 0.3, 0.025, 0.28);
  // freezer: rak + kotak es + kantong beku
  B(a.root, 0.64, 0.02, 0.55, 0xbae6fd, 0, 1.42, 0, 0, 0, 0, GLASS);
  B(a.root, 0.2, 0.14, 0.3, 0x38bdf8, -0.18, 1.28, -0.05);
  B(a.root, 0.16, 0.11, 0.24, 0xf472b6, 0.14, 1.27, 0.02, 0, 0.2);
  B(a.root, 0.18, 0.13, 0.26, 0xa78bfa, -0.12, 1.5, -0.02, 0, -0.15);
  for (let i = 0; i < 5; i++) S(a.root, 0.028, 0xe0f2fe, 0.12 + (i % 3) * 0.06, 1.47, 0.08 - Math.floor(i / 3) * 0.07);
  // kipas evaporator belakang freezer
  const fan = new THREE.Group();
  fan.position.set(0.22, 1.52, -0.27);
  a.root.add(fan);
  C(a.root, 0.085, 0.085, 0.02, 16, 0x334155, 0.22, 1.52, -0.285, Math.PI / 2);
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * TAU;
    B(fan, 0.035, 0.065, 0.01, 0x94a3b8, Math.sin(ang) * 0.04, Math.cos(ang) * 0.04, 0, 0.4, 0, -ang);
  }
  C(fan, 0.02, 0.02, 0.03, 8, DARK, 0, 0, 0, Math.PI / 2);
  // rak kaca + isi: botol, toples, kotak, sayur, telur
  const shelfY = [0.92, 0.64];
  for (const y of shelfY) B(a.root, 0.64, 0.018, 0.55, 0xbae6fd, 0, y, 0, 0, 0, 0, GLASS);
  const bottle = (x, y, z, c, h = 0.2) => {
    C(a.root, 0.032, 0.036, h * 0.8, 9, c, x, y + h * 0.4, z);
    C(a.root, 0.014, 0.03, h * 0.25, 8, c, x, y + h * 0.9, z);
    C(a.root, 0.016, 0.016, 0.025, 8, 0xdc2626, x, y + h * 1.02, z);
  };
  bottle(-0.24, 0.93, 0.1, 0xffffff, 0.22);                       // susu
  bottle(-0.13, 0.93, 0.12, 0xf97316, 0.19);                      // jus
  bottle(0.2, 0.93, -0.08, 0x16a34a, 0.24);
  B(a.root, 0.15, 0.17, 0.15, 0xfacc15, 0.02, 1.02, -0.1);        // kotak jus/sereal
  C(a.root, 0.045, 0.045, 0.1, 10, 0xdc2626, 0.24, 0.98, 0.14);   // toples selai
  C(a.root, 0.048, 0.048, 0.02, 10, CHROME, 0.24, 1.04, 0.14);
  bottle(-0.26, 0.65, -0.05, 0x38bdf8, 0.18);
  B(a.root, 0.2, 0.09, 0.16, 0xf8fafc, 0.05, 0.7, 0.08);          // wadah sisa makanan
  B(a.root, 0.21, 0.02, 0.17, 0x22c55e, 0.05, 0.755, 0.08);
  for (let i = 0; i < 4; i++) S(a.root, 0.04, i % 2 ? 0xdc2626 : 0xf97316, 0.2 + (i % 2) * 0.09, 0.69, -0.12 + Math.floor(i / 2) * 0.09);
  // laci sayur transparan + sayuran
  B(a.root, 0.6, 0.24, 0.52, 0xa7f3d0, 0, 0.36, 0.02, 0, 0, 0, { transparent: true, opacity: 0.4 });
  B(a.root, 0.5, 0.03, 0.03, STEEL, 0, 0.47, 0.29);
  for (let i = 0; i < 5; i++) S(a.root, 0.055, i % 2 ? 0x22c55e : 0x84cc16, -0.2 + i * 0.1, 0.42, 0.05, 1, 0.8, 1);
  for (let i = 0; i < 6; i++) S(a.root, 0.026, 0xfff7ed, -0.22 + (i % 3) * 0.06, 0.52, 0.18 - Math.floor(i / 3) * 0.06, 0.85, 1.1, 0.85);
  B(a.root, 0.24, 0.03, 0.16, 0xe2e8f0, -0.16, 0.49, 0.15);       // nampan telur
  // lampu dalam + aliran udara dingin
  const lamp = B(a.root, 0.12, 0.03, 0.06, 0xfef08a, 0, 1.14, 0.2, 0, 0, 0,
    { emissive: 0xfacc15, emissiveIntensity: 1.4 });
  const streams = [];
  for (let i = 0; i < 3; i++) {
    streams.push(B(a.root, 0.07, 0.3, 0.015, 0xbae6fd, -0.2 + i * 0.2, 1.0, 0.24, 0, 0, 0,
      { transparent: true, opacity: 0.35 }));
  }
  // kompresor + koil tembaga di kompartemen bawah depan (cutaway)
  const comp = new THREE.Group();
  comp.position.set(-0.18, 0.16, 0.18);
  a.root.add(comp);
  S(comp, 0.11, 0x1e293b, 0, 0, 0, 1, 0.92, 1);
  C(comp, 0.05, 0.06, 0.07, 9, 0x334155, 0, 0.11, 0);
  for (let i = 0; i < 3; i++) Tor(a.root, 0.09 - i * 0.018, 0.011, COPPER, 0.16, 0.2, 0.16 - i * 0.05, 0, 0.4);
  tube(a.root, [[-0.1, 0.24, 0.14], [0.02, 0.3, 0.05], [0.12, 0.28, 0.12]], 0.014, COPPER);
  for (let i = 0; i < 5; i++) B(a.root, 0.66, 0.018, 0.02, 0x94a3b8, 0, 0.06 + i * 0.035, 0.365); // ventilasi bawah
  // pintu terbuka ~105 derajat menempel sisi kanan, rak pintu + botol
  const hinge = new THREE.Group();
  hinge.position.set(0.39, 0, 0.36);
  hinge.rotation.y = -1.62; // pintu terlipat menempel sisi kanan
  a.root.add(hinge);
  B(hinge, 0.74, 1.66, 0.05, BODY, -0.37, 0.88, 0);
  B(hinge, 0.66, 1.56, 0.02, INNER, -0.37, 0.88, -0.04);
  B(hinge, 0.04, 0.7, 0.04, STEEL, -0.7, 1.05, 0.06);             // gagang
  for (const y of [0.45, 0.85, 1.3]) {
    B(hinge, 0.6, 0.16, 0.09, 0xdbeafe, -0.37, y, -0.09, 0, 0, 0, { transparent: true, opacity: 0.55 });
    B(hinge, 0.6, 0.02, 0.1, INNER, -0.37, y - 0.08, -0.09);
  }
  for (let i = 0; i < 3; i++) C(hinge, 0.032, 0.036, 0.2, 9, [0xdc2626, 0xfacc15, 0xffffff][i], -0.55 + i * 0.18, 0.95, -0.09);
  C(a.root, 0.03, 0.03, 0.08, 8, STEEL, 0.39, 1.7, 0.36);         // engsel atas

  a.seekTo = (t) => {
    fan.rotation.z = t * 14;
    comp.position.y = 0.16 + Math.sin(t * 47) * 0.0016;           // dengung kompresor
    comp.position.x = -0.18 + Math.cos(t * 53) * 0.0012;
    lamp.material.emissiveIntensity = 1.25 + 0.2 * Math.sin(t * 1.7);
    streams.forEach((s, i) => {
      const f = frac(t * 0.28 + i / 3);
      s.position.y = 1.08 - f * 0.55;
      s.material.opacity = 0.4 * Math.sin(f * Math.PI);
    });
  };
  a.seekTo(0);
  return a;
}

// =====================================================================
// BREAKER BOX WALL MOUNT 0.44 x 0.68 x 0.14, abu
// Panel terbuka: busbar tembaga, 2x6 MCB + main breaker, kabel warna,
// titik arus mengalir turun, LED indikator berkedip.
// =====================================================================
function buildBreakerBox() {
  const a = wrapper('breaker_box_wall_mount');
  const { B, C, S, tube } = kit(a.id);
  const BODY = 0x64748b;

  B(a.root, 0.48, 0.68, 0.03, 0x94a3b8, 0, 0.34, -0.055);        // pelat dinding
  B(a.root, 0.44, 0.68, 0.12, BODY, 0, 0.34, 0);
  B(a.root, 0.38, 0.62, 0.02, 0x1e293b, 0, 0.34, 0.055);          // rongga dalam
  B(a.root, 0.4, 0.04, 0.14, 0x475569, 0, 0.69, 0);               // bibir atas
  // busbar tembaga vertikal tengah + rel DIN
  B(a.root, 0.035, 0.5, 0.015, COPPER, 0, 0.32, 0.07);
  B(a.root, 0.34, 0.025, 0.02, CHROME, 0, 0.56, 0.065);
  B(a.root, 0.34, 0.025, 0.02, CHROME, 0, 0.34, 0.065);
  B(a.root, 0.34, 0.025, 0.02, CHROME, 0, 0.12, 0.065);
  // main breaker besar di atas
  B(a.root, 0.16, 0.1, 0.07, 0x334155, 0, 0.6, 0.08);
  B(a.root, 0.04, 0.06, 0.04, 0xdc2626, 0, 0.6, 0.13, 0.35);
  B(a.root, 0.1, 0.025, 0.01, 0xfacc15, 0, 0.645, 0.12);
  // 2 kolom x 6 MCB dengan tuas (satu trip merah)
  const wireColors = [0xdc2626, 0x2563eb, 0xfacc15, 0x22c55e, 0xf97316, 0xa78bfa];
  for (let col = 0; col < 2; col++) {
    for (let row = 0; row < 6; row++) {
      const x = col === 0 ? -0.105 : 0.105;
      const y = 0.485 - row * 0.072;
      B(a.root, 0.085, 0.062, 0.06, row % 2 ? 0xe2e8f0 : 0xcbd5e1, x, y, 0.085);
      const tripped = col === 1 && row === 2;
      B(a.root, 0.022, 0.04, 0.03, tripped ? 0xdc2626 : 0x1e293b, x, y, 0.125, tripped ? -0.5 : 0.35);
      B(a.root, 0.06, 0.014, 0.008, wireColors[row], x, y + 0.02, 0.118);
      tube(a.root, [[x + (col ? 0.05 : -0.05), y, 0.06], [x + (col ? 0.09 : -0.09), y - 0.02, 0.04],
        [x + (col ? 0.09 : -0.09), 0.03, 0.04]], 0.008, wireColors[row]);
    }
  }
  // kabel masuk atas (fasa/netral/ground)
  tube(a.root, [[-0.08, 0.68, 0], [-0.08, 0.73, -0.02]], 0.016, 0xdc2626);
  tube(a.root, [[0, 0.68, 0], [0, 0.75, -0.02]], 0.016, 0x2563eb);
  tube(a.root, [[0.08, 0.68, 0], [0.08, 0.73, -0.02]], 0.016, 0x22c55e);
  B(a.root, 0.3, 0.035, 0.03, 0x475569, 0, 0.045, 0.07);          // terminal netral bawah
  for (let i = 0; i < 6; i++) C(a.root, 0.011, 0.011, 0.02, 6, CHROME, -0.125 + i * 0.05, 0.045, 0.09, Math.PI / 2);
  const led = S(a.root, 0.014, 0x22c55e, 0.16, 0.6, 0.12, 1, 1, 0.6,
    { emissive: 0x16a34a, emissiveIntensity: 1.5 });
  const dots = [];
  for (let i = 0; i < 5; i++) {
    dots.push(S(a.root, 0.011, 0xfde68a, 0, 0.5, 0.085, 1, 1, 0.7,
      { emissive: 0xf59e0b, emissiveIntensity: 1.6 }));
  }

  a.seekTo = (t) => {
    dots.forEach((d, i) => { d.position.y = 0.55 - frac(t * 0.35 + i / 5) * 0.46; });
    led.material.emissiveIntensity = frac(t * 0.8) < 0.75 ? 1.6 : 0.15;
  };
  a.seekTo(0);
  return a;
}

// =====================================================================
// TOILET PLUMBING CUTAWAY 0.46 x 0.76 x 0.68, putih
// Tangki terbuka (air + pelampung + katup isi), mangkuk + dudukan,
// trapway S terlihat, siklus flush: level turun lalu terisi lagi,
// air mangkuk berputar saat flush.
// =====================================================================
function buildToilet() {
  const a = wrapper('toilet_plumbing_cutaway');
  const { B, C, S, Tor, tube } = kit(a.id);
  const PORC = 0xf8fafc;

  // alas + pedestal + mangkuk
  C(a.root, 0.17, 0.2, 0.05, 14, PORC, 0, 0.025, 0.02);
  C(a.root, 0.13, 0.17, 0.3, 14, PORC, 0, 0.2, -0.02);
  S(a.root, 0.21, PORC, 0, 0.36, 0.08, 1.05, 0.72, 1.45);         // mangkuk luar
  S(a.root, 0.17, 0xdbeafe, 0, 0.4, 0.1, 1, 0.55, 1.35);          // rongga dalam
  const bowlWater = C(a.root, 0.13, 0.13, 0.015, 16, 0x38bdf8, 0, 0.4, 0.12, 0, 0, 0, WATER);
  bowlWater.scale.z = 1.35;
  const swirl = new THREE.Group();
  swirl.position.set(0, 0.412, 0.12);
  a.root.add(swirl);
  for (let i = 0; i < 3; i++) {
    const ang = (i / 3) * TAU;
    B(swirl, 0.1, 0.008, 0.03, 0xe0f2fe, Math.cos(ang) * 0.06, 0, Math.sin(ang) * 0.08, 0, -ang + 0.6);
  }
  Tor(a.root, 0.185, 0.028, PORC, 0, 0.45, 0.08, Math.PI / 2).scale.set(1, 1.4, 1); // dudukan
  // tutup terangkat bersandar tangki
  const lid = C(a.root, 0.19, 0.19, 0.025, 18, PORC, 0, 0.57, -0.16, -1.25);
  lid.scale.set(1, 1, 1.35);
  // tangki: dinding belakang/samping, depan cutaway rendah
  B(a.root, 0.44, 0.34, 0.04, PORC, 0, 0.59, -0.3);
  B(a.root, 0.04, 0.34, 0.2, PORC, -0.2, 0.59, -0.2);
  B(a.root, 0.04, 0.34, 0.2, PORC, 0.2, 0.59, -0.2);
  B(a.root, 0.44, 0.05, 0.24, PORC, 0, 0.445, -0.2);
  B(a.root, 0.44, 0.1, 0.03, PORC, 0, 0.47, -0.095);              // bibir depan cutaway
  B(a.root, 0.48, 0.035, 0.28, PORC, 0, 0.775, -0.2);             // tutup tangki
  C(a.root, 0.045, 0.045, 0.025, 12, CHROME, 0, 0.8, -0.2);       // tombol flush
  C(a.root, 0.02, 0.02, 0.03, 10, STEEL, 0.07, 0.8, -0.2);
  // isi tangki: air, menara katup isi, pelampung, flapper, overflow
  const tankWater = B(a.root, 0.36, 0.2, 0.16, 0x38bdf8, 0, 0.57, -0.2, 0, 0, 0, WATER);
  C(a.root, 0.028, 0.032, 0.26, 10, 0x334155, -0.13, 0.6, -0.2);  // katup isi
  C(a.root, 0.045, 0.045, 0.05, 10, 0x64748b, -0.13, 0.75, -0.2);
  C(a.root, 0.02, 0.02, 0.24, 8, 0xe2e8f0, 0.05, 0.6, -0.24);     // pipa overflow
  C(a.root, 0.05, 0.06, 0.04, 12, 0x1e293b, 0.05, 0.49, -0.2);    // dudukan flapper
  const floatArm = new THREE.Group();
  floatArm.position.set(-0.13, 0.72, -0.2);
  a.root.add(floatArm);
  B(floatArm, 0.2, 0.014, 0.014, CHROME, 0.1, 0, 0);
  S(floatArm, 0.05, 0x2563eb, 0.22, -0.02, 0, 1.25, 0.85, 1);     // bola pelampung
  // trapway S terlihat dari samping (pipa air biru di dalam pedestal)
  tube(a.root, [[0.14, 0.38, 0.14], [0.15, 0.3, -0.02], [0.15, 0.38, -0.14], [0.15, 0.16, -0.2], [0.15, 0.04, -0.24]],
    0.038, 0x38bdf8);
  // pipa suplai + keran sudut
  tube(a.root, [[-0.16, 0.44, -0.26], [-0.24, 0.3, -0.3], [-0.24, 0.06, -0.3]], 0.016, CHROME);
  C(a.root, 0.032, 0.032, 0.05, 8, COPPER, -0.24, 0.18, -0.3);
  Tor(a.root, 0.035, 0.01, 0xdc2626, -0.24, 0.24, -0.3, Math.PI / 2);
  for (const sx of [-1, 1]) C(a.root, 0.02, 0.02, 0.04, 6, STEEL, sx * 0.13, 0.06, 0.12); // baut lantai

  a.seekTo = (t) => {
    const f = frac(t / 6);                                        // siklus flush 6 dtk
    let level;
    if (f < 0.14) level = lerp(1, 0.22, smooth(f / 0.14));        // flush: turun cepat
    else if (f < 0.68) level = lerp(0.22, 1, smooth((f - 0.14) / 0.54)); // isi ulang
    else level = 1;
    const h = 0.04 + level * 0.19;
    tankWater.scale.y = h / 0.2;
    tankWater.position.y = 0.47 + h / 2;
    floatArm.rotation.z = lerp(-0.42, 0.02, level);
    const tc = ((t % 6) + 6) % 6;
    swirl.rotation.y = Math.floor(t / 6) * 12.432 + (tc < 1.2 ? tc * 7 : 8.4 + (tc - 1.2) * 0.84);
    bowlWater.position.y = 0.4 - (f < 0.14 ? Math.sin(f / 0.14 * Math.PI) * 0.02 : 0);
  };
  a.seekTo(0);
  return a;
}

// =====================================================================
// RADIATOR HEATER 0.95 x 0.62 x 0.16, putih
// Kolom-kolom sirip + manifold atas/bawah, katup roda, pipa ke lantai,
// gelombang panas halus naik di atasnya.
// =====================================================================
function buildRadiator() {
  const a = wrapper('radiator_heater');
  const { B, C, Tor, tube } = kit(a.id);
  const BODY = 0xf1f5f9;

  const cols = 9;
  for (let i = 0; i < cols; i++) {
    const x = -0.4 + i * 0.1;
    C(a.root, 0.032, 0.032, 0.38, 10, BODY, x, 0.34, 0);
    B(a.root, 0.055, 0.36, 0.1, BODY, x, 0.34, 0);               // sirip kolom
    C(a.root, 0.038, 0.038, 0.05, 10, 0xe2e8f0, x, 0.545, 0);
    C(a.root, 0.038, 0.038, 0.05, 10, 0xe2e8f0, x, 0.135, 0);
  }
  C(a.root, 0.035, 0.035, 0.9, 10, BODY, 0, 0.545, 0, 0, 0, Math.PI / 2); // manifold atas
  C(a.root, 0.035, 0.035, 0.9, 10, BODY, 0, 0.135, 0, 0, 0, Math.PI / 2); // manifold bawah
  for (const sx of [-1, 1]) {                                     // kaki + braket dinding
    B(a.root, 0.06, 0.12, 0.12, 0xcbd5e1, sx * 0.36, 0.06, 0);
    B(a.root, 0.04, 0.05, 0.1, STEEL, sx * 0.3, 0.5, -0.08);
  }
  // katup termostatik kanan + pipa turun; katup buang udara kiri atas
  C(a.root, 0.045, 0.05, 0.09, 10, 0xf8fafc, 0.5, 0.135, 0, 0, 0, Math.PI / 2);
  Tor(a.root, 0.045, 0.013, 0xdc2626, 0.5, 0.22, 0, Math.PI / 2);
  tube(a.root, [[0.47, 0.12, 0], [0.47, 0.02, 0], [0.47, 0.02, -0.12]], 0.018, COPPER);
  tube(a.root, [[-0.47, 0.12, 0], [-0.47, 0.02, 0], [-0.47, 0.02, -0.12]], 0.018, COPPER);
  C(a.root, 0.018, 0.018, 0.05, 6, COPPER, -0.47, 0.56, 0, 0, 0, Math.PI / 2);
  // gelombang panas: pita tembus pandang naik + memudar
  const waves = [];
  for (let i = 0; i < 6; i++) {
    const w = B(a.root, 0.09, 0.1, 0.012, 0xfb923c, -0.36 + i * 0.145, 0.6, 0, 0, 0, 0,
      { transparent: true, opacity: 0.3, emissive: 0xea580c, emissiveIntensity: 0.5 });
    waves.push(w);
  }

  a.seekTo = (t) => {
    waves.forEach((w, i) => {
      const f = frac(t * 0.32 + i / 6);
      w.position.y = 0.56 + f * 0.14;
      w.position.x = -0.36 + i * 0.145 + Math.sin(t * 2.2 + i * 1.7) * 0.02;
      w.rotation.z = Math.sin(t * 2.6 + i * 2.1) * 0.22;
      w.material.opacity = 0.34 * Math.sin(f * Math.PI);
    });
  };
  a.seekTo(0);
  return a;
}

// =====================================================================
// SMART METER BOX 0.28 x 0.42 x 0.22, abu
// Kubah kaca, display digital, cakram ukur berputar, LED berkedip,
// conduit bawah, antena kecil.
// =====================================================================
function buildSmartMeter() {
  const a = wrapper('smart_meter_box');
  const { B, C, S, Tor, tube } = kit(a.id);
  const BODY = 0x94a3b8;

  B(a.root, 0.28, 0.36, 0.18, BODY, 0, 0.24, 0);
  B(a.root, 0.3, 0.04, 0.2, 0x64748b, 0, 0.44, 0);
  B(a.root, 0.24, 0.3, 0.02, 0xe2e8f0, 0, 0.25, 0.095);           // muka meter
  S(a.root, 0.115, 0xbae6fd, 0, 0.27, 0.1, 1, 1.25, 0.55, GLASS); // kubah kaca
  // display digital + batang digit
  B(a.root, 0.16, 0.06, 0.015, 0x0f2a3d, 0, 0.365, 0.11);
  const digits = [];
  for (let i = 0; i < 5; i++) {
    digits.push(B(a.root, 0.02, 0.038, 0.008, 0x4ade80, -0.056 + i * 0.028, 0.365, 0.12, 0, 0, 0,
      { emissive: 0x16a34a, emissiveIntensity: 1.2 }));
  }
  // cakram ukur berputar di celah
  B(a.root, 0.17, 0.045, 0.02, 0x1e293b, 0, 0.27, 0.105);
  const disc = C(a.root, 0.075, 0.075, 0.012, 18, CHROME, 0, 0.27, 0.1);
  const discMark = B(a.root, 0.02, 0.014, 0.014, 0xdc2626, 0.06, 0.27, 0.115);
  Tor(a.root, 0.075, 0.008, STEEL, 0, 0.27, 0.112, Math.PI / 2);
  // label, tombol, LED, segel
  B(a.root, 0.14, 0.05, 0.01, 0xf8fafc, 0, 0.175, 0.11);
  B(a.root, 0.1, 0.012, 0.006, 0x0284c7, 0, 0.185, 0.117);
  B(a.root, 0.08, 0.012, 0.006, 0x64748b, 0, 0.165, 0.117);
  C(a.root, 0.02, 0.02, 0.025, 10, 0x334155, -0.07, 0.11, 0.1, Math.PI / 2);
  const led = S(a.root, 0.013, 0xfacc15, 0.07, 0.11, 0.11, 1, 1, 0.6,
    { emissive: 0xeab308, emissiveIntensity: 1.5 });
  C(a.root, 0.016, 0.016, 0.02, 8, 0xdc2626, 0.11, 0.42, 0.08, Math.PI / 2); // segel
  // conduit masuk/keluar bawah + antena
  tube(a.root, [[-0.07, 0.08, 0], [-0.07, 0.0, 0]], 0.026, 0x475569);
  tube(a.root, [[0.07, 0.08, 0], [0.07, 0.0, 0]], 0.026, 0x475569);
  C(a.root, 0.04, 0.04, 0.035, 6, STEEL, -0.07, 0.07, 0);
  C(a.root, 0.04, 0.04, 0.035, 6, STEEL, 0.07, 0.07, 0);
  C(a.root, 0.008, 0.012, 0.045, 6, DARK, 0.1, 0.475, -0.04);
  S(a.root, 0.016, DARK, 0.1, 0.5, -0.04);

  a.seekTo = (t) => {
    disc.rotation.y = t * 2.4;
    const ang = t * 2.4;
    discMark.position.set(Math.cos(ang) * 0.06, 0.27, 0.1 + Math.sin(ang) * 0.06 + 0.015);
    led.material.emissiveIntensity = frac(t * 1.4) < 0.12 ? 2.2 : 0.25;
    digits.forEach((d, i) => {
      d.scale.y = 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(t * (1.1 + i * 0.37) + i * 2));
    });
  };
  a.seekTo(0);
  return a;
}

// =====================================================================
// ROOFTOP WATER TANK 1.05 x 1.25 x 1.05, biru
// Tangki berusuk di rangka kaki, tutup kerucut + hatch, pipa masuk/
// keluar/overflow menetes, tabung ukur level dengan pelampung bobbing,
// tangga rungs samping.
// =====================================================================
function buildRooftopTank() {
  const a = wrapper('rooftop_water_tank');
  const { B, C, S, K, Tor, tube } = kit(a.id);
  const BODY = 0x0284c7;

  // rangka kaki + platform
  for (const [x, z] of [[-0.38, -0.38], [0.38, -0.38], [-0.38, 0.38], [0.38, 0.38]]) {
    B(a.root, 0.06, 0.2, 0.06, STEEL, x, 0.1, z);
  }
  B(a.root, 0.92, 0.05, 0.92, 0x475569, 0, 0.215, 0);
  for (const sx of [-1, 1]) {
    B(a.root, 0.04, 0.04, 0.8, STEEL, sx * 0.38, 0.08, 0);
    B(a.root, 0.8, 0.04, 0.04, STEEL, 0, 0.08, sx * 0.38);
  }
  // badan tangki + rusuk cincin
  C(a.root, 0.5, 0.52, 0.78, 18, BODY, 0, 0.63, 0);
  for (const y of [0.38, 0.58, 0.78, 0.96]) Tor(a.root, 0.515, 0.018, 0x0369a1, 0, y, 0, Math.PI / 2);
  K(a.root, 0.52, 0.2, 18, 0x0369a1, 0, 1.12, 0);                 // tutup kerucut
  C(a.root, 0.16, 0.16, 0.06, 14, 0x075985, 0, 1.2, 0);           // hatch
  Tor(a.root, 0.07, 0.014, DARK, 0, 1.26, 0);
  // pipa masuk atas, keluar bawah + keran, overflow samping
  tube(a.root, [[0.3, 1.05, -0.3], [0.3, 1.22, -0.3], [0.52, 1.22, -0.3], [0.52, 0.5, -0.3]], 0.032, 0xe2e8f0);
  tube(a.root, [[0, 0.26, 0.45], [0, 0.14, 0.55], [0, 0.03, 0.55]], 0.036, 0xe2e8f0);
  C(a.root, 0.05, 0.05, 0.07, 8, COPPER, 0, 0.2, 0.52, Math.PI / 2);
  Tor(a.root, 0.055, 0.014, 0xdc2626, 0, 0.28, 0.55);
  tube(a.root, [[-0.5, 0.92, 0.15], [-0.58, 0.92, 0.15], [-0.58, 0.35, 0.15]], 0.026, 0xe2e8f0);
  const drip = S(a.root, 0.02, 0x38bdf8, -0.58, 0.32, 0.15, 0.8, 1.2, 0.8, WATER);
  const puddle = C(a.root, 0.09, 0.1, 0.012, 14, 0x38bdf8, -0.58, 0.008, 0.15, 0, 0, 0, WATER);
  // tabung ukur level depan + pelampung
  C(a.root, 0.03, 0.03, 0.62, 10, 0xbae6fd, 0.34, 0.62, 0.44, 0, 0, 0, GLASS);
  const levelCol = C(a.root, 0.022, 0.022, 0.44, 8, 0x38bdf8, 0.34, 0.53, 0.44, 0, 0, 0, WATER);
  const floatBall = S(a.root, 0.032, 0xdc2626, 0.34, 0.76, 0.44);
  tube(a.root, [[0.3, 0.32, 0.4], [0.34, 0.32, 0.44]], 0.016, COPPER);
  tube(a.root, [[0.3, 0.92, 0.4], [0.34, 0.92, 0.44]], 0.016, COPPER);
  for (let i = 0; i < 5; i++) B(a.root, 0.05, 0.01, 0.01, DARK, 0.385, 0.4 + i * 0.12, 0.44);
  // tangga rungs sisi kiri
  for (const sx of [-1, 1]) B(a.root, 0.035, 1.0, 0.035, STEEL, -0.56, 0.55, sx * 0.14);
  for (let i = 0; i < 6; i++) C(a.root, 0.014, 0.014, 0.28, 7, STEEL, -0.56, 0.14 + i * 0.17, 0, Math.PI / 2);

  a.seekTo = (t) => {
    const bob = Math.sin(t * 1.15) * 0.035;
    floatBall.position.y = 0.76 + bob;
    const h = 0.44 + bob;
    levelCol.scale.y = h / 0.44;
    levelCol.position.y = 0.31 + h / 2;
    const f = frac(t * 0.55);
    drip.position.y = 0.33 - f * f * 0.3;
    drip.scale.set(0.8, 0.8 + f * 0.9, 0.8);
    drip.material.opacity = f > 0.92 ? 0 : 0.62;
    const ps = 0.75 + 0.45 * frac(t * 0.55 + 0.92);
    puddle.scale.set(ps, 1, ps);
  };
  a.seekTo(0);
  return a;
}

// =====================================================================
// SEPTIC TANK CUTAWAY 2.1 x 1.15 x 1.25, cokelat tanah
// Blok tanah terbuka depan: tangki 3 ruang (scum/air/sludge), baffle,
// pipa masuk-keluar, riser akses, gelembung gas naik, rumput di atas.
// =====================================================================
function buildSepticTank() {
  const a = wrapper('septic_tank_cutaway');
  const { B, C, S, tube } = kit(a.id);
  const SOIL = 0x78716c;

  // tanah: alas, belakang, samping, lapisan atas berumput
  B(a.root, 2.1, 0.14, 1.25, 0x57534e, 0, 0.07, 0);
  B(a.root, 2.1, 1.15, 0.14, SOIL, 0, 0.575, -0.555);
  B(a.root, 0.14, 1.15, 1.25, SOIL, -0.98, 0.575, 0);
  B(a.root, 0.14, 1.15, 1.25, SOIL, 0.98, 0.575, 0);
  B(a.root, 2.1, 0.1, 1.25, 0x65a30d, 0, 1.12, 0);               // rumput atas
  B(a.root, 2.1, 0.08, 0.1, 0x44403c, 0, 1.03, 0.58);             // tepi potongan depan
  for (let i = 0; i < 14; i++) {                                  // kerikil di tanah depan
    S(a.root, 0.025 + (i % 3) * 0.012, 0xa8a29e, -0.95 + (i % 7) * 0.3, 0.18 + Math.floor(i / 7) * 0.75, 0.6, 1, 0.75, 0.6);
  }
  for (let i = 0; i < 10; i++) {                                  // rumpun rumput
    const x = -0.9 + i * 0.2;
    B(a.root, 0.03, 0.09, 0.03, 0x4d7c0f, x, 1.2, -0.35 + (i % 3) * 0.3, 0.15, 0, 0.12);
    B(a.root, 0.03, 0.07, 0.03, 0x84cc16, x + 0.04, 1.19, -0.3 + (i % 3) * 0.3, -0.12, 0, -0.15);
  }
  // tangki beton: lantai, dinding belakang, sekat 2 ruang
  B(a.root, 1.7, 0.08, 0.95, 0x9ca3af, 0, 0.18, 0);
  B(a.root, 1.7, 0.72, 0.07, 0x9ca3af, 0, 0.55, -0.44);
  B(a.root, 0.07, 0.72, 0.95, 0x9ca3af, -0.82, 0.55, 0);
  B(a.root, 0.07, 0.72, 0.95, 0x9ca3af, 0.82, 0.55, 0);
  B(a.root, 0.06, 0.66, 0.9, 0x8b95a1, -0.2, 0.52, 0);            // sekat 1
  B(a.root, 0.06, 0.66, 0.9, 0x8b95a1, 0.38, 0.52, 0);            // sekat 2
  B(a.root, 1.7, 0.07, 0.95, 0x9ca3af, 0, 0.94, 0);               // tutup tangki
  // isi tiap ruang: sludge bawah, air tengah, scum atas
  const chambers = [[-0.52, 0.56], [0.09, 0.52], [0.61, 0.4]];
  const bubbles = [];
  chambers.forEach(([cx, w], ci) => {
    B(a.root, w, 0.14, 0.84, 0x3f2d20, cx, 0.29, 0);              // sludge
    B(a.root, w, 0.34, 0.84, 0x7c6a4f, cx, 0.53, 0, 0, 0, 0, { transparent: true, opacity: 0.75 });
    B(a.root, w, 0.07, 0.84, 0x57534e, cx, 0.735, 0);             // scum
    for (let i = 0; i < 5; i++) {
      bubbles.push({ m: S(a.root, 0.016 + (i % 3) * 0.007, 0xfde68a,
        cx - w / 3 + (i % 3) * w / 3, 0.4, 0.3, 1, 1, 0.7, WATER), cx, w, i, ci });
    }
  });
  // baffle tee di sekat + pipa masuk kiri / keluar kanan
  for (const x of [-0.2, 0.38]) {
    C(a.root, 0.045, 0.045, 0.4, 9, 0xe2e8f0, x, 0.62, 0.32);
    C(a.root, 0.045, 0.045, 0.16, 9, 0xe2e8f0, x, 0.8, 0.32, Math.PI / 2);
  }
  tube(a.root, [[-1.05, 0.82, 0.1], [-0.82, 0.82, 0.1], [-0.72, 0.66, 0.1]], 0.055, 0xe2e8f0);
  tube(a.root, [[0.72, 0.66, 0.1], [0.82, 0.8, 0.1], [1.05, 0.8, 0.1]], 0.055, 0xe2e8f0);
  // riser akses + tutup di permukaan
  for (const x of [-0.5, 0.45]) {
    C(a.root, 0.17, 0.17, 0.22, 14, 0x6b7280, x, 1.05, -0.15);
    C(a.root, 0.19, 0.19, 0.045, 14, 0x4b5563, x, 1.18, -0.15);
    B(a.root, 0.12, 0.025, 0.04, DARK, x, 1.215, -0.15);
  }

  a.seekTo = (t) => {
    for (const b of bubbles) {
      const f = frac(t * 0.16 + b.i / 5 + b.ci * 0.37);
      b.m.position.y = 0.36 + f * 0.34;
      b.m.position.x = b.cx - b.w / 3 + (b.i % 3) * b.w / 3 + Math.sin(t * 2 + b.i * 2.4) * 0.012;
      const s = 0.7 + f * 0.6;
      b.m.scale.set(s, s, 0.7);
      b.m.material.opacity = 0.62 * Math.sin(Math.min(1, f * 1.15) * Math.PI * 0.5);
    }
  };
  a.seekTo(0);
  return a;
}

// =====================================================================
// GARDEN HOSE REEL 0.42 x 0.45 x 0.36, hijau
// Rangka A, gulungan selang bertumpuk, engkol, ujung selang + nozzle
// kuningan menetes ke genangan kecil.
// =====================================================================
function buildHoseReel() {
  const a = wrapper('garden_hose_reel');
  const { B, C, S, K, Tor, tube, bar } = kit(a.id);
  const FRAME = 0x16a34a;
  const HOSE = 0x15803d;

  for (const sx of [-1, 1]) {                                     // rangka A samping
    bar(a.root, [sx * 0.19, 0, 0.16], [sx * 0.19, 0.34, 0], 0.035, FRAME);
    bar(a.root, [sx * 0.19, 0, -0.16], [sx * 0.19, 0.34, 0], 0.035, FRAME);
    B(a.root, 0.04, 0.03, 0.38, FRAME, sx * 0.19, 0.015, 0);
    B(a.root, 0.035, 0.035, 0.3, FRAME, sx * 0.19, 0.16, 0);
  }
  bar(a.root, [-0.19, 0.42, -0.1], [0.19, 0.42, -0.1], 0.032, FRAME, true); // gagang atas
  bar(a.root, [-0.19, 0.34, 0], [-0.19, 0.42, -0.1], 0.03, FRAME);
  bar(a.root, [0.19, 0.34, 0], [0.19, 0.42, -0.1], 0.03, FRAME);
  // drum: poros + cakram sisi berjari + gulungan selang
  C(a.root, 0.03, 0.03, 0.44, 10, STEEL, 0, 0.34, 0, 0, 0, Math.PI / 2);
  for (const sx of [-1, 1]) {
    Tor(a.root, 0.155, 0.018, FRAME, sx * 0.15, 0.34, 0, 0, Math.PI / 2);
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * TAU + 0.4;
      bar(a.root, [sx * 0.15, 0.34, 0],
        [sx * 0.15, 0.34 + Math.cos(ang) * 0.15, Math.sin(ang) * 0.15], 0.022, FRAME);
    }
    C(a.root, 0.045, 0.045, 0.04, 10, 0x14532d, sx * 0.15, 0.34, 0, 0, 0, Math.PI / 2);
  }
  for (let i = 0; i < 5; i++) {                                   // lilitan selang
    Tor(a.root, 0.125 - (i % 2) * 0.012, 0.026, i % 2 ? HOSE : 0x22c55e,
      -0.1 + i * 0.05, 0.34, 0, 0, Math.PI / 2);
  }
  // engkol kanan
  bar(a.root, [0.21, 0.34, 0], [0.26, 0.34, 0], 0.028, STEEL, true);
  bar(a.root, [0.26, 0.34, 0], [0.26, 0.44, 0.06], 0.024, STEEL);
  C(a.root, 0.022, 0.022, 0.09, 8, DARK, 0.29, 0.44, 0.06, 0, 0, Math.PI / 2);
  // ujung selang turun ke nozzle di tanah + sambungan keran belakang
  tube(a.root, [[0.08, 0.24, 0.1], [0.14, 0.1, 0.18], [0.1, 0.03, 0.24], [0.02, 0.03, 0.3]], 0.024, HOSE);
  K(a.root, 0.035, 0.11, 10, 0xd97706, -0.03, 0.045, 0.34, Math.PI / 2 - 0.25);
  C(a.root, 0.026, 0.026, 0.06, 9, COPPER, 0.01, 0.035, 0.3, Math.PI / 2);
  tube(a.root, [[-0.12, 0.34, -0.1], [-0.2, 0.2, -0.2], [-0.2, 0.04, -0.26]], 0.02, HOSE);
  C(a.root, 0.032, 0.032, 0.05, 8, COPPER, -0.2, 0.05, -0.27, Math.PI / 2);
  const drip = S(a.root, 0.014, 0x38bdf8, -0.045, 0.03, 0.39, 0.8, 1.2, 0.8, WATER);
  const puddle = C(a.root, 0.07, 0.08, 0.01, 14, 0x38bdf8, -0.045, 0.006, 0.39, 0, 0, 0, WATER);

  a.seekTo = (t) => {
    const f = frac(t * 0.7);
    drip.position.y = 0.045 - f * f * 0.035;
    drip.material.opacity = f > 0.9 ? 0 : 0.62;
    const ps = 0.8 + 0.35 * Math.sin(frac(t * 0.7 + 0.9) * Math.PI);
    puddle.scale.set(ps, 1, ps);
  };
  a.seekTo(0);
  return a;
}

// =====================================================================
// TRASH BIN WHEELIE 0.52 x 0.95 x 0.58, gelap — statis jujur (parkir)
// Badan meruncing berusuk, tutup berengsel + gagang, roda belakang.
// =====================================================================
function buildTrashBin() {
  const a = wrapper('trash_bin_wheelie');
  const { B, C, Tor, prismYZ } = kit(a.id);
  const BODY = 0x1e293b;

  prismYZ(a.root, [[-0.24, 0.08], [-0.27, 0.82], [0.27, 0.82], [0.2, 0.08]], 0.48, BODY);
  for (let i = 0; i < 4; i++) {                                   // rusuk depan
    B(a.root, 0.045, 0.62, 0.025, 0x2b3a4f, -0.16 + i * 0.105, 0.45, 0.245 - Math.abs(i - 1.5) * 0.004, 0.06);
  }
  B(a.root, 0.52, 0.06, 0.56, 0x334155, 0, 0.845, 0);             // bibir atas
  const lid = B(a.root, 0.54, 0.05, 0.58, 0x14532d, 0, 0.9, -0.01, 0.03); // tutup hijau
  for (let i = 0; i < 3; i++) B(a.root, 0.46, 0.025, 0.07, 0x166534, 0, 0.93, -0.16 + i * 0.16, 0.03);
  B(a.root, 0.3, 0.035, 0.05, 0x14532d, 0, 0.885, 0.29);          // gagang angkat depan
  C(a.root, 0.025, 0.025, 0.44, 9, STEEL, 0, 0.87, -0.29, 0, 0, Math.PI / 2); // engsel
  B(a.root, 0.34, 0.05, 0.04, 0x334155, 0, 0.78, -0.3);           // gagang tarik belakang
  for (const sx of [-1, 1]) B(a.root, 0.04, 0.14, 0.04, 0x334155, sx * 0.15, 0.72, -0.29);
  // roda belakang + poros + kaki depan
  C(a.root, 0.022, 0.022, 0.5, 8, STEEL, 0, 0.11, -0.24, 0, 0, Math.PI / 2);
  for (const sx of [-1, 1]) {
    C(a.root, 0.11, 0.11, 0.055, 14, 0x0f172a, sx * 0.21, 0.11, -0.24, 0, 0, Math.PI / 2);
    C(a.root, 0.05, 0.05, 0.065, 10, 0x475569, sx * 0.21, 0.11, -0.24, 0, 0, Math.PI / 2);
    B(a.root, 0.07, 0.09, 0.07, BODY, sx * 0.16, 0.045, 0.18);
  }
  B(a.root, 0.2, 0.14, 0.012, 0xf8fafc, 0, 0.62, 0.262, 0.06);    // label
  B(a.root, 0.14, 0.03, 0.008, 0x22c55e, 0, 0.65, 0.27, 0.06);
  B(a.root, 0.14, 0.02, 0.008, 0x94a3b8, 0, 0.6, 0.272, 0.06);
  Tor(a.root, 0.035, 0.01, 0xfacc15, 0.17, 0.8, 0.27);            // gembok kecil
  return a; // NOOP_SEEK: tempat sampah parkir memang diam
}

// =====================================================================
// PORCH LIGHT FIXTURE 0.22 x 0.34 x 0.24, kuning hangat
// Lentera dinding: pelat, lengan lengkung, sangkar + kaca amber,
// sensor gerak; cahaya berkedip halus (sesekali meredup).
// =====================================================================
function buildPorchLight() {
  const a = wrapper('porch_light_fixture');
  const { B, C, S, K, tube } = kit(a.id);
  const FRAME = 0x292524;

  B(a.root, 0.09, 0.3, 0.03, FRAME, 0, 0.17, -0.1);              // pelat dinding
  B(a.root, 0.12, 0.05, 0.04, FRAME, 0, 0.31, -0.09);
  for (const y of [0.06, 0.28]) C(a.root, 0.012, 0.012, 0.02, 6, CHROME, 0, y, -0.08, Math.PI / 2);
  tube(a.root, [[0, 0.3, -0.09], [0, 0.34, -0.02], [0, 0.33, 0.05]], 0.014, FRAME); // lengan
  // lentera menggantung di z=0.05
  K(a.root, 0.105, 0.08, 4, FRAME, 0, 0.3, 0.05, 0, Math.PI / 4); // atap piramida
  S(a.root, 0.02, FRAME, 0, 0.355, 0.05);                         // finial
  B(a.root, 0.15, 0.025, 0.15, FRAME, 0, 0.262, 0.05);
  B(a.root, 0.15, 0.025, 0.15, FRAME, 0, 0.075, 0.05);
  for (const [x, z] of [[-0.068, -0.018], [0.068, -0.018], [-0.068, 0.118], [0.068, 0.118]]) {
    B(a.root, 0.016, 0.19, 0.016, FRAME, x, 0.168, z);           // tiang sangkar
  }
  const glass = B(a.root, 0.125, 0.17, 0.125, 0xfef08a, 0, 0.168, 0.05, 0, 0, 0,
    { transparent: true, opacity: 0.55, emissive: 0xfacc15, emissiveIntensity: 1.1 });
  const bulb = S(a.root, 0.038, 0xfff7cc, 0, 0.175, 0.05, 1, 1.25, 1,
    { emissive: 0xfde68a, emissiveIntensity: 2.2 });
  C(a.root, 0.02, 0.024, 0.035, 8, STEEL, 0, 0.235, 0.05);        // soket
  const halo = S(a.root, 0.13, 0xfde68a, 0, 0.17, 0.05, 1, 1.15, 1,
    { transparent: true, opacity: 0.16, emissive: 0xfacc15, emissiveIntensity: 0.8 });
  halo.castShadow = false;
  S(a.root, 0.028, 0xf8fafc, 0, 0.045, 0.05, 1, 0.8, 1);         // sensor gerak
  B(a.root, 0.05, 0.03, 0.05, FRAME, 0, 0.062, 0.05);

  a.seekTo = (t) => {
    // nyala stabil dengan kedip kecil + redup sesekali (deterministik)
    const dip = Math.pow(0.5 + 0.5 * Math.sin(t * 0.9 + 1.3), 14) * 0.55;
    const flick = 0.06 * Math.sin(t * 23) * Math.sin(t * 7.3);
    const level = Math.max(0.25, 1 - dip + flick);
    bulb.material.emissiveIntensity = 2.2 * level;
    glass.material.emissiveIntensity = 1.15 * level;
    halo.material.opacity = 0.17 * level;
    const hs = 0.92 + 0.14 * level;
    halo.scale.set(hs, hs * 1.15, hs);
  };
  a.seekTo(0);
  return a;
}

// =====================================================================
// SATELLITE DISH 0.75 x 0.82 x 0.65, putih keabuan
// Piringan paraboloid lathe, 3 strut + LNB, tiang tripod, kabel koaks;
// ayunan tracking sangat pelan.
// =====================================================================
function buildSatelliteDish() {
  const a = wrapper('satellite_dish');
  const { B, C, S, Tor, tube, bar, seed } = kit(a.id);
  const BODY = 0xe2e8f0;

  // dudukan tripod + tiang
  for (let i = 0; i < 3; i++) {
    const ang = (i / 3) * TAU + 0.5;
    bar(a.root, [0, 0.22, -0.08], [Math.cos(ang) * 0.26, 0.025, -0.08 + Math.sin(ang) * 0.26], 0.035, STEEL);
    B(a.root, 0.09, 0.025, 0.09, 0x475569, Math.cos(ang) * 0.27, 0.013, -0.08 + Math.sin(ang) * 0.27);
  }
  C(a.root, 0.035, 0.04, 0.42, 10, STEEL, 0, 0.3, -0.08);
  C(a.root, 0.055, 0.055, 0.08, 10, 0x475569, 0, 0.5, -0.08);     // hub azimuth
  B(a.root, 0.05, 0.16, 0.1, 0x475569, 0, 0.56, -0.1, 0.5);       // braket elevasi
  for (const sx of [-1, 1]) C(a.root, 0.02, 0.02, 0.03, 6, DARK, sx * 0.05, 0.52, -0.08, 0, 0, Math.PI / 2);

  const dish = new THREE.Group();
  dish.position.set(0, 0.5, -0.02);
  a.root.add(dish);
  // paraboloid: lathe profil r -> kedalaman, sumbu +y lokal
  const pts = [];
  for (let i = 0; i <= 6; i++) {
    const r = (i / 6) * 0.36;
    pts.push(new THREE.Vector2(Math.max(0.001, r), (r * r) / (4 * 0.34)));
  }
  const dishMesh = makeFacetedMesh(new THREE.LatheGeometry(pts, 16), BODY,
    { seed: seed(), side: THREE.DoubleSide });
  dish.add(dishMesh);
  Tor(dish, 0.36, 0.014, 0xcbd5e1, 0, 0.095, 0, Math.PI / 2);     // bibir piringan
  C(dish, 0.07, 0.09, 0.05, 12, 0x94a3b8, 0, -0.03, 0);           // hub belakang
  for (let i = 0; i < 4; i++) {                                   // rusuk belakang
    const ang = (i / 4) * TAU + 0.4;
    bar(dish, [0, -0.04, 0], [Math.cos(ang) * 0.3, 0.05, Math.sin(ang) * 0.3], 0.02, 0x94a3b8);
  }
  // LNB di titik fokus + 3 strut dari bibir
  const lnbY = 0.36;
  for (let i = 0; i < 3; i++) {
    const ang = (i / 3) * TAU + 0.9;
    bar(dish, [Math.cos(ang) * 0.34, 0.09, Math.sin(ang) * 0.34], [0, lnbY - 0.05, 0], 0.016, STEEL, true);
  }
  C(dish, 0.035, 0.045, 0.13, 10, 0xf8fafc, 0, lnbY, 0);          // badan LNB
  C(dish, 0.05, 0.035, 0.05, 10, 0x334155, 0, lnbY - 0.085, 0);   // feedhorn menghadap piringan
  B(dish, 0.07, 0.09, 0.07, 0xe2e8f0, 0, lnbY + 0.1, 0);
  // kabel koaks turun tiang + gulungan di tanah
  tube(a.root, [[0.03, 0.72, 0.14], [0.08, 0.5, 0.02], [0.06, 0.28, -0.04], [0.14, 0.06, 0.08], [0.24, 0.03, 0.18]],
    0.013, 0x1e293b);
  Tor(a.root, 0.09, 0.016, 0x1e293b, 0.26, 0.02, 0.2, Math.PI / 2);
  Tor(a.root, 0.07, 0.016, 0x334155, 0.26, 0.045, 0.2, Math.PI / 2);

  a.seekTo = (t) => {
    dish.rotation.x = 0.82 + Math.sin(t * 0.21) * 0.045;          // miring ke langit depan
    dish.rotation.y = Math.sin(t * 0.13 + 0.7) * 0.09;            // tracking pelan
  };
  a.seekTo(0);
  return a;
}

// =====================================================================
// DRIVEWAY CAR LOWPOLY 1.65 x 1.28 x 3.4, merah — parkir, statis jujur
// Bodi + kabin prisma, kaca, roda velg palang, lampu, spion, bemper,
// garis pintu, gagang, knalpot, plat nomor, wiper.
// =====================================================================
function buildCar() {
  const a = wrapper('driveway_car_lowpoly');
  const { B, C, S, Tor, prismYZ, wheel, bar } = kit(a.id);
  const BODY = 0xdc2626;
  const GLASS_C = 0x1e3a4c;

  // bodi bawah (profil z,y; depan +z)
  prismYZ(a.root, [[-1.66, 0.3], [-1.7, 0.66], [-1.5, 0.76], [0.95, 0.78],
    [1.5, 0.66], [1.7, 0.48], [1.66, 0.3], [1.2, 0.22], [-1.2, 0.22]], 1.56, BODY);
  B(a.root, 1.5, 0.1, 3.1, 0x7f1d1d, 0, 0.24, 0);                 // kolong/rocker
  // kabin kaca + atap + pilar
  prismYZ(a.root, [[-1.05, 0.76], [-0.72, 1.2], [0.42, 1.22], [0.92, 0.78]], 1.38, GLASS_C,
    { transparent: true, opacity: 0.88, roughness: 0.3 });
  prismYZ(a.root, [[-0.78, 1.18], [-0.66, 1.27], [0.36, 1.28], [0.5, 1.2]], 1.44, BODY);
  for (const sx of [-1, 1]) {
    bar(a.root, [sx * 0.7, 0.78, 0.9], [sx * 0.7, 1.22, 0.44], 0.07, BODY);   // pilar A
    bar(a.root, [sx * 0.7, 0.78, -0.98], [sx * 0.7, 1.2, -0.7], 0.09, BODY);  // pilar C
    B(a.root, 0.05, 0.44, 0.07, BODY, sx * 0.7, 0.99, -0.08);                 // pilar B
    // garis pintu + gagang + garis samping
    B(a.root, 0.02, 0.5, 0.025, 0x991b1b, sx * 0.79, 0.52, 0.55);
    B(a.root, 0.02, 0.5, 0.025, 0x991b1b, sx * 0.79, 0.52, -0.35);
    B(a.root, 0.025, 0.035, 0.16, 0x7f1d1d, sx * 0.8, 0.68, 0.38);
    B(a.root, 0.025, 0.035, 0.16, 0x7f1d1d, sx * 0.8, 0.68, -0.52);
    B(a.root, 0.02, 0.05, 2.6, 0xf8fafc, sx * 0.79, 0.42, -0.05);
    // spion
    bar(a.root, [sx * 0.72, 0.92, 0.72], [sx * 0.86, 0.96, 0.74], 0.035, BODY);
    B(a.root, 0.06, 0.13, 0.2, BODY, sx * 0.88, 0.97, 0.74);
    B(a.root, 0.02, 0.1, 0.16, CHROME, sx * 0.88, 0.97, 0.63);
    // lengkung roda gelap
    C(a.root, 0.36, 0.36, 0.06, 16, 0x11161d, sx * 0.76, 0.36, 1.08, 0, 0, Math.PI / 2);
    C(a.root, 0.36, 0.36, 0.06, 16, 0x11161d, sx * 0.76, 0.36, -1.08, 0, 0, Math.PI / 2);
  }
  for (const [x, z] of [[-0.72, 1.08], [0.72, 1.08], [-0.72, -1.08], [0.72, -1.08]]) {
    wheel(a.root, 0.32, 0.22, x, 0.32, z);
  }
  // depan: lampu, grille, bemper, plat
  for (const sx of [-1, 1]) {
    B(a.root, 0.42, 0.13, 0.06, 0xfef9c3, sx * 0.48, 0.6, 1.66, -0.25, sx * 0.12, 0,
      { emissive: 0xfde68a, emissiveIntensity: 0.35 });
    C(a.root, 0.05, 0.05, 0.04, 10, 0xf8fafc, sx * 0.55, 0.36, 1.7, Math.PI / 2); // fog lamp
    B(a.root, 0.4, 0.12, 0.05, 0x991b1b, sx * 0.48, 0.64, -1.7, 0.15, 0, 0,
      { emissive: 0x7f1d1d, emissiveIntensity: 0.5 });                          // lampu belakang
  }
  B(a.root, 0.62, 0.16, 0.05, 0x1e293b, 0, 0.52, 1.69, -0.2);
  for (let i = 0; i < 4; i++) B(a.root, 0.56, 0.02, 0.02, CHROME, 0, 0.47 + i * 0.04, 1.72 - i * 0.008, -0.2);
  B(a.root, 1.6, 0.18, 0.14, 0xb91c1c, 0, 0.3, 1.66);
  B(a.root, 1.6, 0.18, 0.14, 0xb91c1c, 0, 0.32, -1.68);
  B(a.root, 0.44, 0.13, 0.02, 0xf8fafc, 0, 0.3, 1.74);
  B(a.root, 0.44, 0.13, 0.02, 0xf8fafc, 0, 0.44, -1.73);
  B(a.root, 0.3, 0.05, 0.012, DARK, 0, 0.3, 1.755);
  // wiper, antena sirip, knalpot, spoiler kecil
  bar(a.root, [-0.35, 0.82, 0.88], [-0.05, 1.0, 0.68], 0.022, DARK);
  bar(a.root, [0.1, 0.82, 0.88], [0.42, 0.98, 0.7], 0.022, DARK);
  prismYZ(a.root, [[-0.62, 1.27], [-0.5, 1.36], [-0.38, 1.27]], 0.05, BODY);
  C(a.root, 0.04, 0.045, 0.16, 9, CHROME, 0.52, 0.18, -1.72, Math.PI / 2);
  B(a.root, 1.3, 0.04, 0.22, 0x991b1b, 0, 0.82, -1.62, 0.18);
  return a; // NOOP_SEEK: mobil parkir
}

// =====================================================================
// DELIVERY VAN LOWPOLY 1.85 x 1.95 x 4.1, putih — parkir, statis jujur
// Box kargo berusuk + logo garis, kabin kaca miring, pintu geser,
// roda, lampu, spion besar, bemper, pintu belakang bergaris.
// =====================================================================
function buildVan() {
  const a = wrapper('delivery_van_lowpoly');
  const { B, C, prismYZ, wheel, bar } = kit(a.id);
  const BODY = 0xf8fafc;
  const STRIPE = 0x0d9488;

  // box kargo (belakang) + rusuk atap/samping + garis logo
  B(a.root, 1.82, 1.5, 2.7, BODY, 0, 1.16, -0.68);
  B(a.root, 1.86, 0.08, 2.74, 0xe2e8f0, 0, 1.93, -0.68);
  B(a.root, 1.7, 0.34, 2.6, 0x334155, 0, 0.36, -0.68);            // kolong
  for (let i = 0; i < 6; i++) B(a.root, 1.84, 0.03, 0.06, 0xcbd5e1, 0, 1.99, -1.85 + i * 0.47);
  for (const sx of [-1, 1]) {
    B(a.root, 0.02, 0.3, 2.5, STRIPE, sx * 0.92, 1.05, -0.68);
    B(a.root, 0.02, 0.08, 2.5, 0xf97316, sx * 0.92, 0.84, -0.68);
    B(a.root, 0.02, 0.5, 0.9, 0xe0f2fe, sx * 0.925, 1.5, -0.9);   // panel logo
    B(a.root, 0.025, 0.16, 0.55, STRIPE, sx * 0.93, 1.55, -0.9);
    B(a.root, 0.025, 0.07, 0.4, 0x334155, sx * 0.93, 1.38, -0.9);
    for (let i = 0; i < 5; i++) B(a.root, 0.015, 1.34, 0.04, 0xe2e8f0, sx * 0.915, 1.18, -1.85 + i * 0.58);
    // lengkung roda
    C(a.root, 0.42, 0.42, 0.06, 16, 0x11161d, sx * 0.88, 0.42, 1.32, 0, 0, Math.PI / 2);
    C(a.root, 0.42, 0.42, 0.06, 16, 0x11161d, sx * 0.88, 0.42, -1.35, 0, 0, Math.PI / 2);
  }
  // pintu geser kanan + rel + gagang
  B(a.root, 0.025, 1.25, 0.95, 0xeef2f6, 0.925, 1.08, 0.18);
  B(a.root, 0.03, 0.04, 1.5, STEEL, 0.93, 1.62, -0.15);
  B(a.root, 0.04, 0.05, 0.2, DARK, 0.95, 1.05, 0.55);
  B(a.root, 0.02, 0.42, 0.7, 0x1e3a4c, 0.94, 1.45, 0.18, 0, 0, 0, { roughness: 0.3 });
  // kabin depan: hidung miring + kaca besar
  prismYZ(a.root, [[0.62, 0.32], [0.62, 1.88], [1.05, 1.9], [1.72, 1.05],
    [2.02, 0.92], [2.05, 0.42], [1.9, 0.3]], 1.78, BODY);
  prismYZ(a.root, [[1.08, 1.86], [1.68, 1.12], [1.6, 1.08], [1.02, 1.8]], 1.6, 0x1e3a4c,
    { transparent: true, opacity: 0.9, roughness: 0.3 });
  for (const sx of [-1, 1]) {
    B(a.root, 0.02, 0.52, 0.62, 0x1e3a4c, sx * 0.9, 1.48, 0.95, 0, 0, 0, { roughness: 0.3 }); // kaca samping
    B(a.root, 0.02, 1.1, 0.025, 0xcbd5e1, sx * 0.9, 0.95, 0.66);  // garis pintu kabin
    B(a.root, 0.03, 0.04, 0.18, DARK, sx * 0.91, 1.08, 0.78);
    bar(a.root, [sx * 0.88, 1.62, 1.28], [sx * 1.02, 1.66, 1.3], 0.04, DARK); // spion besar
    B(a.root, 0.07, 0.3, 0.16, DARK, sx * 1.04, 1.52, 1.3);
    B(a.root, 0.02, 0.24, 0.12, CHROME, sx * 1.04, 1.52, 1.21);
    B(a.root, 0.44, 0.16, 0.06, 0xfef9c3, sx * 0.58, 0.82, 2.03, -0.15, sx * 0.1, 0,
      { emissive: 0xfde68a, emissiveIntensity: 0.3 });            // lampu depan
    B(a.root, 0.14, 0.42, 0.05, 0x991b1b, sx * 0.8, 0.95, -2.05, 0, 0, 0,
      { emissive: 0x7f1d1d, emissiveIntensity: 0.5 });            // lampu belakang vertikal
    B(a.root, 0.3, 0.05, 0.5, 0x475569, sx * 0.82, 0.24, 0.85);   // pijakan samping
  }
  B(a.root, 0.9, 0.22, 0.06, 0x1e293b, 0, 0.66, 2.05, -0.1);      // grille
  for (let i = 0; i < 3; i++) B(a.root, 0.84, 0.025, 0.02, CHROME, 0, 0.6 + i * 0.07, 2.09 - i * 0.007, -0.1);
  B(a.root, 1.84, 0.24, 0.16, 0x334155, 0, 0.34, 1.98);           // bemper depan
  B(a.root, 1.84, 0.2, 0.14, 0x334155, 0, 0.36, -2.02);           // bemper belakang
  B(a.root, 0.46, 0.14, 0.02, 0xf8fafc, 0, 0.34, 2.07);
  // pintu belakang dua daun + jendela + gagang
  B(a.root, 0.03, 1.4, 0.02, 0xcbd5e1, 0, 1.18, -2.045);
  for (const sx of [-1, 1]) {
    B(a.root, 0.62, 0.44, 0.02, 0x1e3a4c, sx * 0.44, 1.55, -2.045, 0, 0, 0, { roughness: 0.3 });
    B(a.root, 0.16, 0.04, 0.04, DARK, sx * 0.14, 1.02, -2.06);
  }
  bar(a.root, [-0.4, 1.14, 1.62], [-0.08, 1.42, 1.36], 0.025, DARK); // wiper
  bar(a.root, [0.12, 1.14, 1.62], [0.46, 1.4, 1.38], 0.025, DARK);
  for (const [x, z] of [[-0.82, 1.32], [0.82, 1.32], [-0.82, -1.35], [0.82, -1.35]]) {
    wheel(a.root, 0.37, 0.26, x, 0.37, z, 0x9aa7b5);
  }
  C(a.root, 0.045, 0.05, 0.18, 9, CHROME, -0.6, 0.2, -2.06, Math.PI / 2); // knalpot
  return a; // NOOP_SEEK: van parkir
}

// =====================================================================
// BICYCLE PARKED 0.48 x 0.98 x 1.55, biru langit — parkir, statis jujur
// Frame tabung, roda jari-jari, rantai + chainring, pedal, sadel,
// setang, spatbor, standar samping, keranjang depan.
// =====================================================================
function buildBicycle() {
  const a = wrapper('bicycle_parked');
  const { B, C, S, Tor, bar } = kit(a.id);
  const FRAME = 0x0ea5e9;
  const R = 0.31;
  const rear = [0, R + 0.03, -0.46];
  const front = [0, R + 0.03, 0.46];
  const bb = [0, 0.3, -0.05];                                     // bottom bracket
  const seatTop = [0, 0.82, -0.22];
  const headTop = [0, 0.86, 0.34];
  const headBot = [0, 0.7, 0.4];

  const bikeWheel = (c) => {
    Tor(a.root, R, 0.028, 0x14181d, c[0], c[1], c[2], 0, Math.PI / 2);      // ban
    Tor(a.root, R - 0.035, 0.012, CHROME, c[0], c[1], c[2], 0, Math.PI / 2); // pelek
    C(a.root, 0.028, 0.028, 0.09, 9, STEEL, c[0], c[1], c[2], 0, 0, Math.PI / 2);
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * TAU;
      const xo = (i % 2 ? 0.03 : -0.03);
      bar(a.root, [xo, c[1], c[2]],
        [0, c[1] + Math.cos(ang) * (R - 0.04), c[2] + Math.sin(ang) * (R - 0.04)], 0.006, 0xcbd5e1, true);
    }
  };
  bikeWheel(rear);
  bikeWheel(front);
  // frame tabung utama
  bar(a.root, bb, headBot, 0.045, FRAME, true);                   // down tube
  bar(a.root, seatTop, headTop, 0.042, FRAME, true);              // top tube
  bar(a.root, bb, seatTop, 0.042, FRAME, true);                   // seat tube
  bar(a.root, headBot, headTop, 0.05, FRAME, true);               // head tube
  for (const sx of [-1, 1]) {
    bar(a.root, [sx * 0.035, bb[1], bb[2]], [sx * 0.035, rear[1], rear[2]], 0.026, FRAME, true); // chain stay
    bar(a.root, [sx * 0.035, 0.78, -0.21], [sx * 0.035, rear[1], rear[2]], 0.024, FRAME, true);  // seat stay
    bar(a.root, [sx * 0.04, headBot[1], headBot[2]], [sx * 0.04, front[1], front[2]], 0.028, FRAME, true); // fork
  }
  // sadel + tiang, setang + grip + bel
  bar(a.root, seatTop, [0, 0.9, -0.24], 0.032, STEEL, true);
  B(a.root, 0.15, 0.05, 0.27, 0x78350f, 0, 0.93, -0.26, 0.06);
  S(a.root, 0.07, 0x92400e, 0, 0.925, -0.33, 1.05, 0.45, 1.1);
  bar(a.root, headTop, [0, 0.95, 0.31], 0.032, STEEL, true);
  bar(a.root, [-0.21, 0.96, 0.27], [0.21, 0.96, 0.27], 0.03, CHROME, true);
  bar(a.root, [-0.21, 0.96, 0.27], [-0.23, 0.95, 0.19], 0.03, CHROME, true);
  bar(a.root, [0.21, 0.96, 0.27], [0.23, 0.95, 0.19], 0.03, CHROME, true);
  for (const sx of [-1, 1]) C(a.root, 0.024, 0.024, 0.1, 8, 0x292524, sx * 0.225, 0.955, 0.215, Math.PI / 2 - 0.2);
  S(a.root, 0.028, 0xfacc15, 0.09, 0.985, 0.28, 1, 0.7, 1);       // bel
  // drivetrain: chainring, rantai, cog, crank + pedal
  Tor(a.root, 0.085, 0.014, 0x334155, 0.045, bb[1], bb[2], 0, Math.PI / 2);
  Tor(a.root, 0.04, 0.012, 0x334155, 0.045, rear[1], rear[2], 0, Math.PI / 2);
  bar(a.root, [0.045, bb[1] + 0.085, bb[2]], [0.045, rear[1] + 0.04, rear[2]], 0.016, 0x1e293b);
  bar(a.root, [0.045, bb[1] - 0.085, bb[2]], [0.045, rear[1] - 0.04, rear[2]], 0.016, 0x1e293b);
  C(a.root, 0.03, 0.03, 0.14, 9, STEEL, 0, bb[1], bb[2], 0, 0, Math.PI / 2);
  bar(a.root, [0.08, bb[1], bb[2]], [0.08, bb[1] + 0.13, bb[2] + 0.09], 0.028, 0x475569);
  bar(a.root, [-0.08, bb[1], bb[2]], [-0.08, bb[1] - 0.13, bb[2] - 0.09], 0.028, 0x475569);
  B(a.root, 0.13, 0.025, 0.09, DARK, 0.1, bb[1] + 0.14, bb[2] + 0.1);
  B(a.root, 0.13, 0.025, 0.09, DARK, -0.1, bb[1] - 0.14, bb[2] - 0.1);
  // spatbor lengkung + reflektor + lampu depan
  Tor(a.root, R + 0.035, 0.014, FRAME, 0, rear[1], rear[2], 0, Math.PI / 2, 0, Math.PI * 0.75).rotation.x = 0;
  const fenderF = Tor(a.root, R + 0.035, 0.014, FRAME, 0, front[1], front[2], 0, Math.PI / 2, 0, Math.PI * 0.7);
  fenderF.rotation.set(0, Math.PI / 2, 0.5);
  B(a.root, 0.07, 0.05, 0.02, 0xdc2626, 0, 0.52, -0.76, 0.4,
    0, 0, { emissive: 0x991b1b, emissiveIntensity: 0.6 });
  C(a.root, 0.04, 0.05, 0.07, 10, CHROME, 0, 0.78, 0.47, Math.PI / 2 - 0.3);
  S(a.root, 0.032, 0xfef9c3, 0, 0.79, 0.505, 1, 1, 0.5, { emissive: 0xfde68a, emissiveIntensity: 0.8 });
  // keranjang depan anyaman sederhana
  const basket = new THREE.Group();
  basket.position.set(0, 0.72, 0.58);
  a.root.add(basket);
  for (let i = 0; i < 4; i++) B(basket, 0.34 - i * 0.02, 0.03, 0.26 - i * 0.015, 0xb45309, 0, -0.09 + i * 0.06, 0);
  for (let i = 0; i < 6; i++) B(basket, 0.025, 0.2, 0.025, 0x92400e, -0.15 + i * 0.06, 0, 0.125);
  for (let i = 0; i < 6; i++) B(basket, 0.025, 0.2, 0.025, 0x92400e, -0.15 + i * 0.06, 0, -0.125);
  B(basket, 0.36, 0.03, 0.28, 0x92400e, 0, 0.11, 0);
  S(basket, 0.07, 0xdc2626, -0.08, 0.14, 0.02);                   // belanjaan
  B(basket, 0.12, 0.1, 0.12, 0xfacc15, 0.08, 0.15, -0.02, 0, 0.3);
  bar(a.root, [-0.1, 0.82, 0.42], [-0.12, 0.78, 0.5], 0.02, STEEL);
  bar(a.root, [0.1, 0.82, 0.42], [0.12, 0.78, 0.5], 0.02, STEEL);
  // standar samping menyentuh tanah
  bar(a.root, [-0.05, 0.32, -0.28], [-0.2, 0.01, -0.34], 0.026, STEEL, true);
  B(a.root, 0.08, 0.02, 0.06, STEEL, -0.21, 0.012, -0.35);
  return a; // NOOP_SEEK: sepeda parkir
}

// =====================================================================
// ATTIC INSULATION CUTAWAY 1.8 x 0.42 x 1.4, pink — statis jujur
// Joist lantai, batt insulasi pink bergelombang di antaranya, kasau
// miring + dek atap, duct perak, pipa vent, kotak junction + kabel.
// =====================================================================
function buildAtticInsulation() {
  const a = wrapper('attic_insulation_cutaway');
  const { B, C, Tor, tube, bar } = kit(a.id);
  const PINK = 0xf472b6;
  const WOOD = 0xb45309;

  B(a.root, 1.8, 0.04, 1.4, 0xe7e5e4, 0, 0.02, 0);               // plafon bawah (drywall)
  for (let i = 0; i < 6; i++) {                                   // joist
    B(a.root, 0.07, 0.14, 1.4, WOOD, -0.75 + i * 0.3, 0.11, 0);
  }
  for (let bay = 0; bay < 5; bay++) {                             // batt insulasi bergelombang
    const x = -0.6 + bay * 0.3;
    for (let s = 0; s < 7; s++) {
      const h = 0.13 + ((s + bay) % 3) * 0.022;
      B(a.root, 0.24, h, 0.19, (s + bay) % 2 ? PINK : 0xec4899, x, 0.04 + h / 2, -0.6 + s * 0.2);
    }
  }
  // kasau miring satu sisi + dek atap + sirap tepi
  for (let i = 0; i < 5; i++) {
    bar(a.root, [-0.85 + i * 0.42, 0.42, -0.68], [-0.85 + i * 0.42, 0.2, 0.68], 0.07, WOOD);
  }
  B(a.root, 1.8, 0.035, 1.5, 0x78716c, 0, 0.345, 0, 0.155);       // dek atap miring
  for (let i = 0; i < 5; i++) B(a.root, 1.8, 0.02, 0.16, 0x57534e, 0, 0.255 + i * 0.045, 0.58 - i * 0.29, 0.155);
  B(a.root, 1.8, 0.09, 0.05, WOOD, 0, 0.16, 0.69);                // papan tepi depan
  // duct HVAC perak berusuk melintang di atas insulasi
  C(a.root, 0.11, 0.11, 1.6, 14, 0xcbd5e1, 0, 0.26, -0.42, 0, 0, Math.PI / 2);
  for (let i = 0; i < 9; i++) Tor(a.root, 0.112, 0.012, 0x94a3b8, -0.72 + i * 0.18, 0.26, -0.42, 0, Math.PI / 2);
  B(a.root, 0.3, 0.06, 0.3, 0x94a3b8, 0.55, 0.12, -0.42);         // boot register
  // pipa vent PVC menembus atap + flashing
  C(a.root, 0.045, 0.045, 0.34, 10, 0xf8fafc, -0.55, 0.28, 0.25, 0.1);
  C(a.root, 0.09, 0.11, 0.04, 12, 0x475569, -0.55, 0.37, 0.23, 0.1);
  // kotak junction + kabel kuning menyusuri joist
  B(a.root, 0.14, 0.09, 0.14, STEEL, 0.45, 0.2, 0.3);
  C(a.root, 0.05, 0.05, 0.02, 10, 0x475569, 0.45, 0.255, 0.3);
  tube(a.root, [[-0.85, 0.19, 0.3], [0.38, 0.19, 0.3], [0.45, 0.22, 0.3]], 0.014, 0xfacc15);
  tube(a.root, [[0.52, 0.2, 0.3], [0.85, 0.19, 0.18]], 0.014, 0xfacc15);
  B(a.root, 0.5, 0.03, 0.34, 0xd6a35c, -0.45, 0.2, -0.05, 0, 0.12); // papan jalan (catwalk)
  return a; // NOOP_SEEK: insulasi memang diam
}

// =====================================================================
// GUTTER DOWNSPOUT RUN 2.2 x 2.4 x 0.24, abu muda
// Tepi atap bersirap + fascia, talang kanal + braket, downspout dengan
// siku + shoe, air mengalir di talang dan turun ke splash block.
// =====================================================================
function buildGutter() {
  const a = wrapper('gutter_downspout_run');
  const { B, C, S, tube } = kit(a.id);
  const BODY = 0xcbd5e1;

  // tepi atap miring + sirap + fascia
  B(a.root, 2.2, 0.05, 0.62, 0x78716c, 0, 2.32, -0.18, 0.42);
  for (let i = 0; i < 3; i++) B(a.root, 2.2, 0.025, 0.18, 0x57534e, 0, 2.24 + i * 0.085, -0.02 - i * 0.17, 0.42);
  B(a.root, 2.2, 0.2, 0.04, 0xf8fafc, 0, 2.08, -0.1);             // fascia
  B(a.root, 2.2, 0.05, 0.3, 0xe2e8f0, 0, 1.96, -0.02);            // soffit
  // talang kanal: alas + bibir depan melengkung (silinder parsial diganti strip miring) + belakang
  B(a.root, 2.2, 0.03, 0.2, BODY, 0, 2.0, 0.02);
  B(a.root, 2.2, 0.14, 0.025, BODY, 0, 2.06, 0.125, 0.25);
  B(a.root, 2.2, 0.03, 0.025, 0x94a3b8, 0, 2.135, 0.145);         // bibir gulung depan
  B(a.root, 2.2, 0.16, 0.025, BODY, 0, 2.07, -0.075);
  for (const sx of [-1, 1]) B(a.root, 0.03, 0.15, 0.22, 0x94a3b8, sx * 1.09, 2.06, 0.02); // end cap
  for (let i = 0; i < 6; i++) {                                   // braket gantung
    const x = -0.95 + i * 0.38;
    B(a.root, 0.035, 0.025, 0.24, STEEL, x, 2.14, 0.02);
    B(a.root, 0.035, 0.12, 0.025, STEEL, x, 2.08, 0.13);
  }
  // air di talang: permukaan + garis aliran bergerak ke downspout (kanan)
  B(a.root, 2.12, 0.025, 0.15, 0x38bdf8, 0, 2.045, 0.02, 0, 0, 0, WATER);
  const flowMarks = [];
  for (let i = 0; i < 7; i++) {
    flowMarks.push(B(a.root, 0.16, 0.012, 0.05, 0xe0f2fe, -0.9 + i * 0.3, 2.062, 0.02, 0, 0, 0, WATER));
  }
  // outlet + siku + downspout vertikal + strap dinding
  C(a.root, 0.055, 0.065, 0.1, 10, 0x94a3b8, 0.85, 1.95, 0.02);
  tube(a.root, [[0.85, 1.98, 0.02], [0.85, 1.86, 0.02], [0.85, 1.78, -0.04]], 0.05, BODY);
  C(a.root, 0.05, 0.05, 1.55, 12, BODY, 0.85, 0.98, -0.04);
  for (const y of [0.45, 1.05, 1.62]) {
    C(a.root, 0.058, 0.058, 0.045, 12, 0x94a3b8, 0.85, y, -0.04);
    B(a.root, 0.04, 0.03, 0.1, STEEL, 0.85, y, -0.11);
  }
  tube(a.root, [[0.85, 0.22, -0.04], [0.85, 0.12, 0.02], [0.85, 0.07, 0.14]], 0.05, BODY); // shoe
  B(a.root, 0.34, 0.05, 0.5, 0x9ca3af, 0.85, 0.052, 0.22, 0.1);   // splash block
  B(a.root, 0.26, 0.02, 0.4, 0x38bdf8, 0.85, 0.082, 0.24, 0.1, 0, 0, WATER);
  // tetesan/stream keluar shoe + percikan
  const drops = [];
  for (let i = 0; i < 5; i++) drops.push(S(a.root, 0.018, 0x38bdf8, 0.85, 0.06, 0.16, 0.8, 1.3, 0.8, WATER));
  const splash = C(a.root, 0.08, 0.09, 0.012, 14, 0xbae6fd, 0.85, 0.098, 0.3, 0, 0, 0, WATER);

  a.seekTo = (t) => {
    flowMarks.forEach((m, i) => {
      m.position.x = -1.0 + frac(t * 0.22 + i / 7) * 1.85;
    });
    drops.forEach((d, i) => {
      const f = frac(t * 1.6 + i / 5);
      d.position.set(0.85, 0.1 - f * 0.015, 0.15 + f * 0.17);
      d.material.opacity = 0.62 * (1 - f * 0.6);
    });
    const ss = 0.8 + 0.4 * Math.sin(t * 5.2);
    splash.scale.set(ss, 1, ss * 1.3);
  };
  a.seekTo(0);
  return a;
}

// =====================================================================
// HEAT PUMP INDOOR UNIT 0.86 x 0.3 x 0.24, putih
// Unit dinding split: grille isap atas, panel depan, flap outlet
// berayun, pita udara sejuk mengalir keluar bawah, LED display.
// =====================================================================
function buildHeatPumpIndoor() {
  const a = wrapper('heat_pump_indoor_unit');
  const { B, C, S } = kit(a.id);
  const BODY = 0xf8fafc;

  B(a.root, 0.8, 0.26, 0.03, 0xcbd5e1, 0, 0.17, -0.105);         // pelat dinding
  B(a.root, 0.86, 0.24, 0.22, BODY, 0, 0.18, 0);
  B(a.root, 0.86, 0.05, 0.2, 0xe8eef4, 0, 0.285, -0.01, 0.18);   // bahu atas miring
  for (let i = 0; i < 12; i++) B(a.root, 0.035, 0.015, 0.16, 0x94a3b8, -0.38 + i * 0.069, 0.305, -0.01, 0.18);
  B(a.root, 0.78, 0.13, 0.02, 0xeef4f9, 0, 0.21, 0.115);         // panel depan
  B(a.root, 0.78, 0.015, 0.012, 0x38bdf8, 0, 0.145, 0.12);       // garis aksen
  for (const sx of [-1, 1]) B(a.root, 0.03, 0.22, 0.2, 0xe2e8f0, sx * 0.425, 0.18, 0);
  const disp = B(a.root, 0.14, 0.045, 0.012, 0x0f2a3d, 0.26, 0.22, 0.128);
  for (let i = 0; i < 3; i++) {
    B(a.root, 0.026, 0.03, 0.006, 0x7dd3fc, 0.225 + i * 0.036, 0.22, 0.136, 0, 0, 0,
      { emissive: 0x0284c7, emissiveIntensity: 1.2 });
  }
  const led = S(a.root, 0.011, 0x22c55e, -0.34, 0.22, 0.125, 1, 1, 0.6,
    { emissive: 0x16a34a, emissiveIntensity: 1.6 });
  B(a.root, 0.12, 0.03, 0.01, 0xcbd5e1, -0.22, 0.22, 0.126);     // logo plate
  // mulut outlet gelap + sirip vertikal + flap berayun
  B(a.root, 0.76, 0.07, 0.16, 0x1e293b, 0, 0.085, 0.02);
  for (let i = 0; i < 11; i++) B(a.root, 0.012, 0.055, 0.1, 0x475569, -0.34 + i * 0.068, 0.085, 0.05, 0, 0.3);
  const flapPivot = new THREE.Group();
  flapPivot.position.set(0, 0.115, 0.1);
  a.root.add(flapPivot);
  B(flapPivot, 0.78, 0.015, 0.11, 0xe8eef4, 0, -0.01, 0.045);
  B(flapPivot, 0.78, 0.03, 0.015, 0xcbd5e1, 0, -0.028, 0.095);
  // pita udara sejuk keluar-menyebar ke bawah
  const ribbons = [];
  for (let i = 0; i < 4; i++) {
    ribbons.push(B(a.root, 0.13, 0.07, 0.012, 0xbae6fd, -0.28 + i * 0.19, 0.04, 0.1, 0.5, 0, 0,
      { transparent: true, opacity: 0.35 }));
  }

  a.seekTo = (t) => {
    flapPivot.rotation.x = 0.55 + Math.sin(t * 0.85) * 0.38;      // ayun flap
    ribbons.forEach((r, i) => {
      const f = frac(t * 0.5 + i / 4);
      r.position.y = 0.088 - f * 0.042;
      r.position.z = 0.09 + f * 0.07;
      r.rotation.x = 0.35 + f * 0.5;
      r.material.opacity = 0.38 * Math.sin(f * Math.PI);
    });
    led.material.emissiveIntensity = 1.3 + 0.5 * Math.sin(t * 2.4);
    disp.material.emissive = new THREE.Color(0x0284c7);
    disp.material.emissiveIntensity = 0.2 + 0.1 * Math.sin(t * 1.6);
  };
  a.seekTo(0);
  return a;
}

// =====================================================================
// ELECTRIC EV CHARGER 0.32 x 0.55 x 0.2, hijau
// Wallbox: layar + bar pengisian mengisi berulang, cincin LED
// berdenyut, kabel melingkar di sisi + colokan di holster, conduit.
// =====================================================================
function buildEvCharger() {
  const a = wrapper('electric_ev_charger');
  const { B, C, S, Tor, tube } = kit(a.id);
  const BODY = 0x22c55e;

  B(a.root, 0.3, 0.48, 0.03, 0x475569, 0, 0.29, -0.085);         // pelat dinding
  B(a.root, 0.32, 0.5, 0.17, BODY, 0, 0.3, 0);
  B(a.root, 0.32, 0.06, 0.18, 0x16a34a, 0, 0.56, 0);              // bahu atas
  B(a.root, 0.26, 0.42, 0.02, 0x14532d, 0, 0.31, 0.09);           // muka gelap
  // layar + bar pengisian
  B(a.root, 0.19, 0.13, 0.015, 0x0f2a3d, 0, 0.44, 0.105);
  const bars = [];
  for (let i = 0; i < 5; i++) {
    bars.push(B(a.root, 0.028, 0.055, 0.008, 0x4ade80, -0.064 + i * 0.032, 0.425, 0.115, 0, 0, 0,
      { emissive: 0x16a34a, emissiveIntensity: 0.3 }));
  }
  B(a.root, 0.13, 0.02, 0.008, 0x7dd3fc, 0, 0.485, 0.115, 0, 0, 0,
    { emissive: 0x0284c7, emissiveIntensity: 1.0 });
  // cincin LED + ikon petir sederhana
  const ring = Tor(a.root, 0.062, 0.011, 0xbbf7d0, 0, 0.27, 0.105, 0, 0, 0, TAU,
    { emissive: 0x22c55e, emissiveIntensity: 1.4 });
  B(a.root, 0.03, 0.09, 0.012, 0xfacc15, 0.008, 0.275, 0.11, 0, 0, 0.35,
    { emissive: 0xeab308, emissiveIntensity: 0.9 });
  B(a.root, 0.03, 0.07, 0.012, 0xfacc15, -0.012, 0.245, 0.11, 0, 0, 0.35,
    { emissive: 0xeab308, emissiveIntensity: 0.9 });
  for (let i = 0; i < 4; i++) B(a.root, 0.18, 0.014, 0.012, 0x166534, 0, 0.1 + i * 0.03, 0.1); // ventilasi
  // kabel melingkar di sisi kanan + colokan di holster kiri
  for (let i = 0; i < 3; i++) {
    Tor(a.root, 0.11 - i * 0.012, 0.02, 0x1e293b, 0.2, 0.32, -0.02 + i * 0.035, 0, Math.PI / 2);
  }
  tube(a.root, [[0.16, 0.2, 0.02], [0.22, 0.1, 0.08], [0.1, 0.04, 0.12], [-0.08, 0.05, 0.12], [-0.17, 0.14, 0.08]],
    0.021, 0x1e293b);
  B(a.root, 0.09, 0.16, 0.09, 0x334155, -0.19, 0.24, 0.05);       // holster
  const plug = new THREE.Group();
  plug.position.set(-0.19, 0.3, 0.08);
  plug.rotation.x = 0.35;
  a.root.add(plug);
  B(plug, 0.055, 0.16, 0.07, 0x1e293b, 0, 0, 0);                  // gagang colokan
  C(plug, 0.032, 0.036, 0.07, 10, 0x475569, 0, 0.11, 0);          // kepala konektor
  B(plug, 0.04, 0.03, 0.02, 0x22c55e, 0, 0.03, 0.04);
  tube(a.root, [[-0.06, 0.06, -0.03], [-0.06, 0.0, -0.03]], 0.024, 0x475569); // conduit bawah
  C(a.root, 0.038, 0.038, 0.035, 6, STEEL, -0.06, 0.05, -0.03);
  const led = S(a.root, 0.012, 0x4ade80, 0.11, 0.52, 0.1, 1, 1, 0.6,
    { emissive: 0x16a34a, emissiveIntensity: 1.8 });

  a.seekTo = (t) => {
    const charge = frac(t / 9);                                   // siklus isi 9 dtk
    bars.forEach((b, i) => {
      const on = charge * 5 > i + 0.4;
      b.material.emissiveIntensity = on ? 1.7 : 0.18;
      b.scale.y = on ? 1 : 0.45;
    });
    ring.material.emissiveIntensity = 1.1 + 0.8 * (0.5 + 0.5 * Math.sin(t * 2.6));
    const rs = 1 + 0.07 * Math.sin(t * 2.6);
    ring.scale.set(rs, rs, 1);
    led.material.emissiveIntensity = frac(t * 1.1) < 0.6 ? 1.9 : 0.4;
  };
  a.seekTo(0);
  return a;
}

// =====================================================================
// SUMP PUMP PIT CUTAWAY 0.65 x 0.75 x 0.65, gelap
// Bak terbuka depan: air naik lalu pompa membuang (turun cepat),
// pelampung mengikuti level, aliran masuk + pipa buang berdenyut.
// =====================================================================
function buildSumpPump() {
  const a = wrapper('sump_pump_pit_cutaway');
  const { B, C, S, tube } = kit(a.id);
  const WALL = 0x334155;

  // bak: alas, belakang, samping, bibir atas sebagian (depan terbuka)
  B(a.root, 0.65, 0.07, 0.65, 0x475569, 0, 0.035, 0);
  B(a.root, 0.65, 0.75, 0.07, WALL, 0, 0.375, -0.29);
  B(a.root, 0.07, 0.75, 0.65, WALL, -0.29, 0.375, 0);
  B(a.root, 0.07, 0.75, 0.65, WALL, 0.29, 0.375, 0);
  B(a.root, 0.65, 0.06, 0.2, 0x475569, 0, 0.73, -0.22);           // tutup sebagian belakang
  B(a.root, 0.65, 0.05, 0.06, 0x475569, 0, 0.725, 0.3);           // bibir depan
  for (let i = 0; i < 8; i++) {                                   // kerikil dasar
    S(a.root, 0.03 + (i % 3) * 0.012, 0x78716c, -0.22 + (i % 4) * 0.14, 0.09, -0.15 + Math.floor(i / 4) * 0.3, 1, 0.7, 1);
  }
  // air bak (level dianimasikan)
  const water = B(a.root, 0.5, 0.3, 0.5, 0x2563eb, 0, 0.25, 0, 0, 0, 0,
    { transparent: true, opacity: 0.55 });
  // pompa: badan, motor, saringan masuk, gagang
  const pump = new THREE.Group();
  pump.position.set(-0.08, 0, 0.02);
  a.root.add(pump);
  C(pump, 0.11, 0.13, 0.16, 14, 0x1e293b, 0, 0.17, 0);
  C(pump, 0.085, 0.1, 0.2, 12, 0xb91c1c, 0, 0.35, 0);             // motor merah
  C(pump, 0.05, 0.07, 0.06, 10, 0x334155, 0, 0.48, 0);
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * TAU;
    B(pump, 0.02, 0.1, 0.02, 0x0f172a, Math.cos(ang) * 0.12, 0.14, Math.sin(ang) * 0.12);
  }
  tube(pump, [[-0.07, 0.46, 0], [-0.07, 0.56, 0], [0.07, 0.56, 0], [0.07, 0.46, 0]], 0.014, STEEL);
  // pipa buang naik + siku keluar + check valve
  tube(a.root, [[-0.08, 0.5, 0.02], [-0.08, 0.78, 0.02], [0.12, 0.78, 0.02], [0.12, 0.68, -0.2]], 0.032, 0xe2e8f0);
  C(a.root, 0.05, 0.05, 0.1, 10, 0x64748b, -0.08, 0.62, 0.02);    // check valve
  const flowDots = [];
  for (let i = 0; i < 4; i++) {
    flowDots.push(S(a.root, 0.02, 0x7dd3fc, -0.08, 0.55, 0.02, 1, 1, 1,
      { emissive: 0x0284c7, emissiveIntensity: 1.2, transparent: true, opacity: 0.9 }));
  }
  // pelampung bola di batang pemandu
  C(a.root, 0.012, 0.012, 0.5, 7, CHROME, 0.17, 0.4, 0.12);
  const floatBall = S(a.root, 0.055, 0xf97316, 0.17, 0.35, 0.12, 1, 0.9, 1);
  tube(a.root, [[0.17, 0.62, 0.12], [0.05, 0.55, 0.05]], 0.009, 0x1e293b); // kabel saklar
  // pipa masuk samping + aliran masuk
  tube(a.root, [[-0.36, 0.52, -0.15], [-0.26, 0.52, -0.15], [-0.2, 0.44, -0.15]], 0.04, 0xe2e8f0);
  const inflow = C(a.root, 0.026, 0.02, 0.24, 9, 0x38bdf8, -0.2, 0.32, -0.15, 0, 0, 0, WATER);
  const ripples = [];
  for (let i = 0; i < 3; i++) {
    ripples.push(C(a.root, 0.05, 0.05, 0.008, 14, 0xbae6fd, -0.2, 0.3, -0.15, 0, 0, 0, WATER));
  }

  a.seekTo = (t) => {
    const f = frac(t / 8);                                        // siklus 8 dtk
    let level, pumping;
    if (f < 0.55) { level = lerp(0.25, 1, smooth(f / 0.55)); pumping = 0; }       // air naik
    else if (f < 0.75) { level = lerp(1, 0.25, smooth((f - 0.55) / 0.2)); pumping = 1; } // pompa buang
    else { level = 0.25; pumping = 0; }
    const h = 0.1 + level * 0.34;
    water.scale.y = h / 0.3;
    water.position.y = 0.07 + h / 2;
    floatBall.position.y = 0.1 + h + 0.01;
    pump.position.x = -0.08 + (pumping ? Math.sin(t * 55) * 0.0022 : 0);
    pump.position.y = pumping ? Math.abs(Math.sin(t * 55)) * 0.002 : 0;
    flowDots.forEach((d, i) => {
      const ff = frac(t * 1.5 + i / 4);
      d.position.y = 0.52 + ff * 0.24;
      d.material.opacity = pumping ? 0.95 : 0;
    });
    inflow.material.opacity = pumping ? 0.12 : 0.6;
    inflow.scale.y = pumping ? 0.4 : 1;
    ripples.forEach((r, i) => {
      const ff = frac(t * 0.9 + i / 3);
      const s = 0.6 + ff * 1.8;
      r.scale.set(s, 1, s);
      r.position.y = 0.075 + h;
      r.material.opacity = pumping ? 0 : 0.5 * (1 - ff);
    });
  };
  a.seekTo(0);
  return a;
}

// =====================================================================
// GAS METER MANIFOLD 0.48 x 0.56 x 0.32, abu
// Dua ruang diafragma, manifold pipa atas + katup roda, regulator,
// kotak indeks 4 dial berputar beda kecepatan di balik kaca.
// =====================================================================
function buildGasMeter() {
  const a = wrapper('gas_meter_manifold');
  const { B, C, S, Tor, tube } = kit(a.id);
  const BODY = 0x94a3b8;

  for (const sx of [-1, 1]) {                                     // kaki penyangga
    B(a.root, 0.05, 0.1, 0.24, 0x475569, sx * 0.16, 0.05, 0);
  }
  // badan meter: dua ruang diafragma + jahitan tengah
  B(a.root, 0.44, 0.34, 0.28, BODY, 0, 0.27, 0);
  B(a.root, 0.46, 0.05, 0.3, 0x64748b, 0, 0.455, 0);
  B(a.root, 0.46, 0.05, 0.3, 0x64748b, 0, 0.09, 0);
  B(a.root, 0.02, 0.3, 0.29, 0x7d8ea3, 0, 0.27, 0);
  for (const sx of [-1, 1]) {
    C(a.root, 0.13, 0.13, 0.03, 16, 0xa8b6c4, sx * 0.11, 0.27, 0.145, Math.PI / 2); // tutup ruang
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * TAU;
      C(a.root, 0.011, 0.011, 0.025, 6, DARK, sx * 0.11 + Math.cos(ang) * 0.11, 0.27 + Math.sin(ang) * 0.11, 0.16, Math.PI / 2);
    }
  }
  // kotak indeks + 4 dial
  B(a.root, 0.34, 0.15, 0.07, 0x334155, 0, 0.5, 0.1);
  B(a.root, 0.3, 0.11, 0.015, 0xf8fafc, 0, 0.5, 0.14);
  const needles = [];
  for (let i = 0; i < 4; i++) {
    const x = -0.11 + i * 0.073;
    C(a.root, 0.028, 0.028, 0.012, 14, 0xe2e8f0, x, 0.5, 0.15, Math.PI / 2);
    Tor(a.root, 0.028, 0.005, STEEL, x, 0.5, 0.156);
    const nd = B(a.root, 0.006, 0.024, 0.006, 0xdc2626, x, 0.5, 0.16);
    nd.geometry.translate(0, 0.008, 0);
    needles.push(nd);
    for (let k = 0; k < 4; k++) {
      const ang = (k / 4) * TAU;
      B(a.root, 0.005, 0.01, 0.004, DARK, x + Math.cos(ang) * 0.021, 0.5 + Math.sin(ang) * 0.021, 0.158, 0, 0, ang);
    }
  }
  B(a.root, 0.32, 0.13, 0.01, 0xbae6fd, 0, 0.5, 0.168, 0, 0, 0, GLASS);
  // manifold atas: pipa masuk/keluar + union + katup roda
  for (const sx of [-1, 1]) {
    tube(a.root, [[sx * 0.14, 0.46, -0.06], [sx * 0.14, 0.58, -0.06], [sx * 0.14, 0.58, -0.2]], 0.032, 0x475569);
    C(a.root, 0.05, 0.05, 0.055, 6, COPPER, sx * 0.14, 0.52, -0.06);
    C(a.root, 0.045, 0.045, 0.05, 6, STEEL, sx * 0.14, 0.565, -0.06);
  }
  C(a.root, 0.028, 0.028, 0.07, 9, COPPER, -0.14, 0.58, 0.04, Math.PI / 2);
  Tor(a.root, 0.055, 0.013, 0xdc2626, -0.14, 0.58, 0.1);          // roda katup utama
  for (let i = 0; i < 3; i++) B(a.root, 0.1, 0.014, 0.014, 0x991b1b, -0.14, 0.58, 0.1, 0, 0, (i / 3) * Math.PI);
  // regulator kubah samping kanan + vent
  S(a.root, 0.085, 0x64748b, 0.26, 0.34, -0.04, 0.75, 1, 1);
  C(a.root, 0.03, 0.03, 0.06, 8, COPPER, 0.26, 0.45, -0.04);
  tube(a.root, [[0.26, 0.47, -0.04], [0.3, 0.52, -0.12]], 0.014, COPPER);
  B(a.root, 0.16, 0.07, 0.01, 0xfacc15, 0, 0.14, 0.15);           // label peringatan gas
  B(a.root, 0.12, 0.018, 0.006, DARK, 0, 0.145, 0.157);

  a.seekTo = (t) => {
    const speeds = [2.6, 0.85, 0.28, 0.09];
    needles.forEach((nd, i) => { nd.rotation.z = -t * speeds[i] - i * 1.1; });
  };
  a.seekTo(0);
  return a;
}

// =====================================================================
// CEILING FAN ASSEMBLY 1.15 x 0.36 x 1.15, cokelat kayu
// Kanopi + downrod, motor, 5 bilah berputar, lampu mangkuk menyala,
// rantai tarik berbandul.
// =====================================================================
function buildCeilingFan() {
  const a = wrapper('ceiling_fan_assembly');
  const { B, C, S, Tor, bar } = kit(a.id);
  const WOOD = 0x78350f;

  C(a.root, 0.09, 0.12, 0.07, 14, 0x92400e, 0, 0.325, 0);         // kanopi plafon
  C(a.root, 0.13, 0.13, 0.02, 14, 0x78350f, 0, 0.355, 0);
  C(a.root, 0.02, 0.02, 0.14, 9, 0x475569, 0, 0.24, 0);           // downrod
  S(a.root, 0.045, 0x92400e, 0, 0.285, 0, 1, 0.8, 1);             // bola gantung
  // rotor: motor + bilah
  const rotor = new THREE.Group();
  rotor.position.set(0, 0.16, 0);
  a.root.add(rotor);
  C(rotor, 0.13, 0.15, 0.11, 16, 0x92400e, 0, 0, 0);              // rumah motor
  Tor(rotor, 0.145, 0.014, 0x78350f, 0, 0.045, 0, Math.PI / 2);
  Tor(rotor, 0.145, 0.014, 0x78350f, 0, -0.045, 0, Math.PI / 2);
  for (let i = 0; i < 12; i++) {                                  // ventilasi motor
    const ang = (i / 12) * TAU;
    B(rotor, 0.02, 0.05, 0.015, 0x451a03, Math.cos(ang) * 0.148, 0, Math.sin(ang) * 0.148, 0, -ang);
  }
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * TAU;
    const arm = new THREE.Group();
    arm.rotation.y = ang;
    rotor.add(arm);
    bar(arm, [0.1, -0.03, 0], [0.2, -0.015, 0], 0.028, 0x475569); // besi bilah
    const blade = B(arm, 0.38, 0.014, 0.15, WOOD, 0.38, 0, 0, 0.22, 0, 0); // bilah miring (pitch)
    B(arm, 0.34, 0.008, 0.02, 0x92400e, 0.38, 0.012, 0.055, 0.22);
    for (const dx of [0.24, 0.3]) C(arm, 0.011, 0.011, 0.02, 6, DARK, dx, 0.005, 0);
    void blade;
  }
  // kit lampu mangkuk di bawah motor (tidak ikut berputar terlihat)
  C(a.root, 0.035, 0.05, 0.05, 10, 0x92400e, 0, 0.085, 0);
  const bowl = S(a.root, 0.11, 0xfef3c7, 0, 0.072, 0, 1, 0.62, 1,
    { transparent: true, opacity: 0.85, emissive: 0xfacc15, emissiveIntensity: 1.1 });
  S(a.root, 0.04, 0xfff7cc, 0, 0.062, 0, 1, 0.8, 1, { emissive: 0xfde68a, emissiveIntensity: 2.0 });
  C(a.root, 0.018, 0.018, 0.03, 8, 0x92400e, 0, 0.02, 0);        // finial bawah
  // rantai tarik berbandul (2)
  const chains = [];
  for (const [x, z, len] of [[0.09, 0.05, 0.055], [-0.07, 0.08, 0.045]]) {
    const ch = new THREE.Group();
    ch.position.set(x, 0.11, z);
    a.root.add(ch);
    const beads = Math.floor(len / 0.016);
    for (let i = 0; i < beads; i++) S(ch, 0.0075, CHROME, 0, -0.01 - i * 0.016, 0);
    S(ch, 0.016, WOOD, 0, -len - 0.02, 0, 0.8, 1.3, 0.8);
    chains.push(ch);
  }

  a.seekTo = (t) => {
    rotor.rotation.y = t * 7.5;
    bowl.material.emissiveIntensity = 1.05 + 0.12 * Math.sin(t * 1.9);
    chains.forEach((ch, i) => {
      ch.rotation.x = Math.sin(t * 1.7 + i * 2.2) * 0.07;
      ch.rotation.z = Math.cos(t * 1.35 + i * 1.6) * 0.07;
    });
  };
  a.seekTo(0);
  return a;
}

export const DETAIL_VILLAGE_B = {
  water_heater_tank: buildWaterHeater,
  hvac_outdoor_unit: buildHvac,
  washing_machine_cutaway: buildWashingMachine,
  refrigerator_cutaway: buildRefrigerator,
  breaker_box_wall_mount: buildBreakerBox,
  toilet_plumbing_cutaway: buildToilet,
  radiator_heater: buildRadiator,
  smart_meter_box: buildSmartMeter,
  rooftop_water_tank: buildRooftopTank,
  septic_tank_cutaway: buildSepticTank,
  garden_hose_reel: buildHoseReel,
  trash_bin_wheelie: buildTrashBin,
  porch_light_fixture: buildPorchLight,
  satellite_dish: buildSatelliteDish,
  driveway_car_lowpoly: buildCar,
  delivery_van_lowpoly: buildVan,
  bicycle_parked: buildBicycle,
  attic_insulation_cutaway: buildAtticInsulation,
  gutter_downspout_run: buildGutter,
  heat_pump_indoor_unit: buildHeatPumpIndoor,
  electric_ev_charger: buildEvCharger,
  sump_pump_pit_cutaway: buildSumpPump,
  gas_meter_manifold: buildGasMeter,
  ceiling_fan_assembly: buildCeilingFan,
};
