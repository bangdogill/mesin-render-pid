// 02_construction/detail_machinery.js
// Builder pengganti detail+animasi kelompok ALAT BERAT KONSTRUKSI (Tahap B kit final).
// Orisinal prosedural. Ukuran native dipertahankan kurang lebih sama dengan builder
// lama di index.js (core/scale.js mengalikan faktor tetap + menempelkan min.y ke 0).
// seekTo(t) fungsi murni deterministik dari t detik, loop mulus, tanpa state akumulatif.

import * as THREE from 'three';
import {
  facetedBox,
  facetedCylinder,
  facetedCone,
  facetedRock,
  makeFacetedMesh,
  hashString,
} from '../../core/compat/faceted_builder.js';

const TAU = Math.PI * 2;
const D2R = Math.PI / 180;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smooth = (v) => { const u = clamp01(v); return u * u * (3 - 2 * u); };
const lerp = (a, b, u) => a + (b - a) * u;

// Interpolasi keyframe melingkar: keys = [[frac, [nilai...]], ...] terurut, frac 0..1,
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
  // batang kotak/cylinder antara dua titik (ruang parent yang sama)
  function bar(parent, p1, p2, th, color, round = false) {
    const a = new THREE.Vector3(...p1);
    const b = new THREE.Vector3(...p2);
    const dir = b.clone().sub(a);
    const len = dir.length();
    const m = round
      ? facetedCylinder(th / 2, th / 2, len, 6, color, { seed: seed() })
      : facetedBox(th, len, th, color, { seed: seed() });
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    parent.add(m);
    return m;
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
  // silinder hidrolik: tabung + rod krom + mata pin. aim(a,b) di ruang parent.
  function hydraulic(parent, rBarrel, barrelColor = 0xd97706) {
    const g = new THREE.Group();
    parent.add(g);
    const barrelGeo = new THREE.CylinderGeometry(rBarrel, rBarrel * 1.08, 1, 9);
    barrelGeo.translate(0, 0.5, 0);
    const barrel = makeFacetedMesh(barrelGeo, barrelColor, { seed: seed() });
    g.add(barrel);
    const collarGeo = new THREE.CylinderGeometry(rBarrel * 1.18, rBarrel * 1.18, 0.09, 9);
    const collar = makeFacetedMesh(collarGeo, 0x334155, { seed: seed() });
    g.add(collar);
    const rodGeo = new THREE.CylinderGeometry(rBarrel * 0.55, rBarrel * 0.55, 1, 8);
    rodGeo.translate(0, 0.5, 0);
    const rod = makeFacetedMesh(rodGeo, 0xe8eef4, { seed: seed(), shadeVariance: 0.02 });
    g.add(rod);
    const eyeGeo = new THREE.SphereGeometry(rBarrel * 1.25, 7, 5);
    const eyeA = makeFacetedMesh(eyeGeo, 0x334155, { seed: seed() });
    g.add(eyeA);
    const eyeB = makeFacetedMesh(eyeGeo.clone(), 0x334155, { seed: seed() });
    g.add(eyeB);
    const up = new THREE.Vector3(0, 1, 0);
    return {
      group: g,
      aim(a, b) {
        const va = new THREE.Vector3(...a);
        const vb = new THREE.Vector3(...b);
        const dir = vb.clone().sub(va);
        const len = Math.max(0.05, dir.length());
        g.position.copy(va);
        g.quaternion.setFromUnitVectors(up, dir.normalize());
        const bl = len * 0.58;
        barrel.scale.y = bl;
        collar.position.y = bl;
        rod.position.y = bl - 0.03;
        rod.scale.y = len - bl + 0.03;
        eyeB.position.y = len;
      },
    };
  }
  // roda berban + velg + hub + baut, sumbu x
  function wheel(parent, r, w, x, y, z, rimColor = 0xd8dee6) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    parent.add(g);
    C(g, r, r, w, 14, 0x14181d, 0, 0, 0, 0, 0, Math.PI / 2);
    C(g, r * 0.97, r * 0.97, w * 1.02, 14, 0x1e242c, 0, 0, 0, 0, 0, Math.PI / 2, { shadeVariance: 0.03 });
    const side = Math.sign(x) || 1;
    C(g, r * 0.58, r * 0.58, w * 0.5, 10, rimColor, side * w * 0.32, 0, 0, 0, 0, Math.PI / 2);
    C(g, r * 0.2, r * 0.2, w * 0.72, 8, 0x475569, side * w * 0.36, 0, 0, 0, 0, Math.PI / 2);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      C(g, r * 0.07, r * 0.07, w * 0.2, 5, 0x334155,
        side * w * 0.6, Math.cos(a) * r * 0.38, Math.sin(a) * r * 0.38, 0, 0, Math.PI / 2);
    }
    // alur tapak ban
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      B(g, w * 0.96, r * 0.1, r * 0.3, 0x232a33, 0, Math.cos(a) * r * 0.94, Math.sin(a) * r * 0.94, -a, 0, 0);
    }
    return g;
  }
  return { B, C, bar, prismYZ, hydraulic, wheel, seed };
}

function wrapper(id) {
  const root = new THREE.Group();
  root.name = id;
  root.userData = { assetId: id, module: '02_construction', category: 'machinery' };
  return { id, module: '02_construction', category: 'machinery', root, seekTo() {} };
}

const GLASS = { transparent: true, opacity: 0.72, shadeVariance: 0.02 };
const CHROME = 0xe8eef4;
const STEEL = 0x475569;
const DARK = 0x1e293b;

// =====================================================================
// EXCAVATOR — track beroda jalan, kabin berframe, boom/stick berlekuk,
// silinder hidrolik mengikuti sendi, bucket terbuka bergigi.
// Siklus 12 dtk: gali -> curl -> angkat+putar -> buang -> kembali.
// =====================================================================
function buildExcavator() {
  const a = wrapper('excavator');
  const { B, C, bar, prismYZ, hydraulic } = kit(a.id);
  const ORANGE = 0xf59e0b;
  const ORANGE_D = 0xd97706;

  // ---------- undercarriage ----------
  const under = new THREE.Group();
  a.root.add(under);
  // frame tengah (carbody) + slew ring
  B(under, 1.15, 0.3, 1.1, 0x2b3442, 0, 0.42, 0);
  B(under, 1.7, 0.16, 0.62, 0x2b3442, 0, 0.4, 0);
  C(under, 0.52, 0.56, 0.16, 14, STEEL, 0, 0.6, -0.05);
  for (let i = 0; i < 12; i++) { // baut slew ring
    const ang = (i / 12) * TAU;
    C(under, 0.03, 0.03, 0.05, 5, DARK, Math.cos(ang) * 0.48, 0.69, -0.05 + Math.sin(ang) * 0.48);
  }

  for (const sx of [-1, 1]) {
    const tx = sx * 0.72;
    const track = new THREE.Group();
    track.position.x = tx;
    under.add(track);
    // track frame
    B(track, 0.34, 0.3, 1.85, 0x39434f, 0, 0.3, 0);
    B(track, 0.4, 0.1, 1.5, 0x2b3442, 0, 0.48, 0);
    // road wheels (5) terlihat dari sisi luar
    for (let i = 0; i < 5; i++) {
      const z = -0.72 + i * 0.36;
      C(track, 0.145, 0.145, 0.3, 11, 0x232b36, 0, 0.175, z, 0, 0, Math.PI / 2);
      C(track, 0.085, 0.085, 0.34, 9, 0x4b5766, 0, 0.175, z, 0, 0, Math.PI / 2);
      C(track, 0.04, 0.04, 0.38, 6, 0x141a21, 0, 0.175, z, 0, 0, Math.PI / 2);
    }
    // carrier rollers atas (2)
    for (const z of [-0.42, 0.42]) {
      C(track, 0.075, 0.075, 0.26, 9, 0x39434f, 0, 0.47, z, 0, 0, Math.PI / 2);
    }
    // idler depan (z+) + sprocket belakang (z-) bergigi
    C(track, 0.21, 0.21, 0.26, 13, 0x2e3742, 0, 0.26, 0.93, 0, 0, Math.PI / 2);
    C(track, 0.1, 0.1, 0.32, 8, STEEL, 0, 0.26, 0.93, 0, 0, Math.PI / 2);
    C(track, 0.19, 0.19, 0.24, 11, 0x2e3742, 0, 0.28, -0.93, 0, 0, Math.PI / 2);
    for (let i = 0; i < 9; i++) {
      const ang = (i / 9) * TAU;
      B(track, 0.2, 0.09, 0.07, 0x39434f, 0, 0.28 + Math.cos(ang) * 0.21, -0.93 + Math.sin(ang) * 0.21, -ang, 0, 0);
    }
    C(track, 0.09, 0.09, 0.34, 8, STEEL, 0, 0.28, -0.93, 0, 0, Math.PI / 2);
    // track pad beruas mengelilingi loop stadium (pusat roda ujung z=+-0.93, r=0.26)
    const R = 0.27;
    const cy = 0.295;
    const half = 0.93;
    const straight = half * 2;
    const per = straight * 2 + TAU * R;
    const nPad = 34;
    for (let i = 0; i < nPad; i++) {
      let d = (i / nPad) * per;
      let z, y, tilt;
      if (d < straight) { // bawah, depan->belakang
        z = half - d; y = cy - R; tilt = 0;
      } else if (d < straight + Math.PI * R) { // busur belakang
        const ang = -Math.PI / 2 - (d - straight) / R;
        z = -half + Math.cos(ang) * R; y = cy + Math.sin(ang) * R; tilt = -(ang + Math.PI / 2);
      } else if (d < straight * 2 + Math.PI * R) { // atas, belakang->depan
        z = -half + (d - straight - Math.PI * R); y = cy + R; tilt = 0;
      } else { // busur depan
        const ang = Math.PI / 2 - (d - straight * 2 - Math.PI * R) / R;
        z = half + Math.cos(ang) * R; y = cy + Math.sin(ang) * R; tilt = -(ang - Math.PI / 2);
      }
      const pad = B(track, 0.46, 0.055, 0.155, i % 2 ? 0x252d37 : 0x2b333e, 0, y, z, tilt, 0, 0);
      pad.position.y = Math.max(0.045, y);
      // grouser (bilah cengkeram) di sisi luar pad
      const gy = y + Math.cos(tilt) * 0.045 * (y >= cy ? 1 : -1) * (Math.abs(y - cy) > R * 0.9 ? 1 : 0.4);
      B(track, 0.46, 0.035, 0.045, 0x1b212a, 0, Math.max(0.038, gy), z, tilt, 0, 0);
    }
  }

  // ---------- upper structure ----------
  const upper = new THREE.Group();
  upper.position.y = 0.68;
  a.root.add(upper);
  // deck + counterweight berlekuk di belakang
  B(upper, 1.55, 0.14, 1.95, ORANGE_D, 0, 0.02, -0.08);
  const cwProfile = [[-1.02, 0.08], [-1.06, 0.5], [-0.98, 0.82], [-0.72, 0.95], [-0.45, 0.9], [-0.42, 0.1]];
  prismYZ(upper, cwProfile, 1.42, ORANGE).position.x = 0.02;
  B(upper, 1.2, 0.1, 0.06, DARK, 0.02, 0.32, -1.05); // garis/strip belakang
  B(upper, 0.5, 0.16, 0.05, 0x11161d, 0.02, 0.62, -1.04); // ventilasi belakang
  // rumah mesin kanan + kap + ventilasi sirip + knalpot
  B(upper, 0.82, 0.72, 1.25, ORANGE, 0.34, 0.45, -0.28);
  B(upper, 0.86, 0.08, 1.3, ORANGE_D, 0.34, 0.85, -0.28);
  for (let i = 0; i < 5; i++) B(upper, 0.03, 0.05, 0.95, 0xb45309, 0.76, 0.3 + i * 0.11, -0.28);
  for (let i = 0; i < 4; i++) B(upper, 0.6, 0.04, 0.03, 0xb45309, 0.34, 0.35 + i * 0.12, 0.36);
  C(upper, 0.055, 0.065, 0.34, 8, 0x2b3442, 0.55, 1.02, -0.62);
  C(upper, 0.075, 0.075, 0.05, 8, 0x141a21, 0.55, 1.2, -0.62); // tutup knalpot
  C(upper, 0.09, 0.09, 0.3, 9, STEEL, 0.12, 0.98, -0.55, 0, 0, Math.PI / 2); // filter udara
  // tangki hidrolik / bahan bakar di tengah
  B(upper, 0.42, 0.55, 0.7, ORANGE_D, -0.02, 0.36, -0.55);
  C(upper, 0.06, 0.06, 0.05, 8, DARK, -0.02, 0.66, -0.7);

  // kabin kiri berframe kaca + pintu + atap
  const cab = new THREE.Group();
  cab.position.set(-0.44, 0.09, 0.32);
  upper.add(cab);
  B(cab, 0.62, 0.3, 0.85, ORANGE, 0, 0.15, 0); // bagian bawah kabin
  const post = (x, z) => B(cab, 0.07, 0.78, 0.07, ORANGE_D, x, 0.68, z);
  post(-0.28, 0.39); post(0.28, 0.39); post(-0.28, -0.39); post(0.28, -0.39);
  B(cab, 0.66, 0.09, 0.9, ORANGE, 0, 1.11, 0); // atap
  B(cab, 0.7, 0.04, 0.94, ORANGE_D, 0, 1.17, 0);
  B(cab, 0.5, 0.72, 0.03, 0x7dd3fc, 0, 0.68, 0.4, 0, 0, 0, GLASS); // kaca depan
  B(cab, 0.03, 0.72, 0.7, 0x7dd3fc, 0.3, 0.68, 0, 0, 0, 0, GLASS); // kaca kanan
  B(cab, 0.5, 0.72, 0.03, 0x7dd3fc, 0, 0.68, -0.4, 0, 0, 0, GLASS); // kaca belakang
  // pintu kiri: frame + kaca + handle + engsel
  B(cab, 0.04, 0.78, 0.72, ORANGE_D, -0.3, 0.68, 0.02);
  B(cab, 0.045, 0.55, 0.56, 0x7dd3fc, -0.3, 0.78, 0.02, 0, 0, 0, GLASS);
  B(cab, 0.05, 0.04, 0.16, DARK, -0.33, 0.55, -0.22);
  B(cab, 0.03, 0.12, 0.05, STEEL, -0.32, 0.9, 0.36);
  B(cab, 0.03, 0.12, 0.05, STEEL, -0.32, 0.45, 0.36);
  // interior: kursi + joystick + konsol (terlihat lewat kaca)
  B(cab, 0.34, 0.12, 0.34, 0x334155, 0, 0.42, -0.12);
  B(cab, 0.34, 0.45, 0.1, 0x334155, 0, 0.68, -0.3, -0.15);
  B(cab, 0.12, 0.3, 0.4, 0x1e293b, 0.22, 0.45, 0.05);
  bar(cab, [0.22, 0.6, 0.18], [0.2, 0.78, 0.24], 0.035, DARK, true);
  // wiper, spion, lampu kerja kabin, beacon
  bar(cab, [-0.18, 0.36, 0.43], [0.05, 0.85, 0.43], 0.025, DARK, true);
  bar(cab, [0.3, 0.95, 0.42], [0.48, 0.95, 0.5], 0.03, DARK, true);
  B(cab, 0.04, 0.2, 0.13, DARK, 0.5, 0.88, 0.52);
  B(cab, 0.16, 0.1, 0.07, DARK, -0.18, 1.02, 0.46);
  B(cab, 0.13, 0.07, 0.02, 0xfde68a, -0.18, 1.02, 0.5);
  B(cab, 0.16, 0.1, 0.07, DARK, 0.18, 1.02, 0.46);
  B(cab, 0.13, 0.07, 0.02, 0xfde68a, 0.18, 1.02, 0.5);
  C(cab, 0.05, 0.06, 0.1, 8, 0xf97316, -0.22, 1.24, -0.32);
  // tangga naik ke kabin + handrail deck
  for (let i = 0; i < 3; i++) B(upper, 0.34, 0.04, 0.22, STEEL, -0.72, -0.28 + i * 0.24, 0.62);
  bar(upper, [-0.88, -0.1, 0.45], [-0.88, 0.75, 0.45], 0.035, 0xfacc15, true);
  bar(upper, [-0.88, 0.75, 0.45], [-0.8, 0.75, 0.05], 0.035, 0xfacc15, true);
  bar(upper, [0.8, 0.1, -0.85], [0.8, 0.62, -0.85], 0.035, 0xfacc15, true);
  bar(upper, [0.8, 0.62, -0.85], [0.8, 0.62, 0.25], 0.035, 0xfacc15, true);
  bar(upper, [0.8, 0.1, 0.25], [0.8, 0.62, 0.25], 0.035, 0xfacc15, true);
  bar(upper, [0.8, 0.38, -0.85], [0.8, 0.38, 0.25], 0.028, 0xfacc15, true);
  // lampu kerja di rumah mesin
  B(upper, 0.14, 0.1, 0.06, DARK, 0.62, 0.72, 0.38);
  B(upper, 0.11, 0.07, 0.02, 0xfde68a, 0.62, 0.72, 0.42);

  // ---------- boom / stick / bucket ----------
  const ARM_X = 0.18;
  const boomPivot = [ARM_X, 0.42, 0.62]; // di ruang upper
  // pedestal boom (dua pipi)
  B(upper, 0.09, 0.55, 0.5, ORANGE_D, ARM_X - 0.2, 0.28, 0.55);
  B(upper, 0.09, 0.55, 0.5, ORANGE_D, ARM_X + 0.2, 0.28, 0.55);

  const boom = new THREE.Group();
  boom.position.set(...boomPivot);
  upper.add(boom);
  // boom berlekuk tapered: profil melengkung, pangkal tebal ujung ramping
  const boomProfile = [
    [-0.22, -0.3], [0.25, -0.26], [0.85, -0.1], [1.35, 0.08], [1.58, 0.16],
    [1.6, 0.34], [1.3, 0.42], [0.8, 0.34], [0.25, 0.3], [-0.2, 0.22],
  ];
  prismYZ(boom, boomProfile, 0.3, ORANGE);
  B(boom, 0.34, 0.1, 0.5, ORANGE_D, 0, 0.36, 0.55, 0.1); // plat atas / dudukan silinder stick
  C(boom, 0.11, 0.11, 0.44, 10, STEEL, 0, 0, 0, 0, 0, Math.PI / 2); // pin pangkal boom
  B(boom, 0.13, 0.09, 0.06, DARK, -0.2, 0.42, 1.05); // lampu kerja boom
  B(boom, 0.1, 0.06, 0.02, 0xfde68a, -0.2, 0.42, 1.09);
  // selang hidrolik sepanjang boom
  bar(boom, [0.19, 0.3, -0.1], [0.19, 0.44, 0.8], 0.045, 0x141a21, true);
  bar(boom, [0.19, 0.44, 0.8], [0.19, 0.4, 1.45], 0.045, 0x141a21, true);
  bar(boom, [-0.19, 0.3, -0.1], [-0.19, 0.42, 0.9], 0.04, 0x232b36, true);

  const STICK_PIVOT = [0, 0.26, 1.55]; // di ruang boom
  const stick = new THREE.Group();
  stick.position.set(...STICK_PIVOT);
  boom.add(stick);
  const stickProfile = [
    [-0.34, 0.16], [-0.1, 0.2], [0.55, 0.12], [1.12, 0.05], [1.28, 0.0],
    [1.24, -0.14], [0.6, -0.16], [-0.05, -0.18], [-0.3, -0.05],
  ];
  prismYZ(stick, stickProfile, 0.22, ORANGE);
  C(stick, 0.09, 0.09, 0.38, 10, STEEL, 0, 0, 0, 0, 0, Math.PI / 2); // pin boom-stick
  bar(stick, [0.15, 0.16, -0.2], [0.15, 0.1, 0.9], 0.04, 0x141a21, true); // selang

  const BUCKET_PIVOT = [0, -0.05, 1.24]; // di ruang stick
  const bucket = new THREE.Group();
  bucket.position.set(...BUCKET_PIVOT);
  stick.add(bucket);
  C(bucket, 0.075, 0.075, 0.34, 9, STEEL, 0, 0, 0, 0, 0, Math.PI / 2); // pin stick-bucket
  // bucket backhoe v4 GEMUK (referensi foto CAT dari Hendra, vonis v3
  // "bentuk buketnya kurang"): bucket SANGAT besar mendominasi ujung
  // stick — lebar 1.44 mendekati lebar track (1.9), busur cangkang besar
  // dan dalam seperti sendok gemuk, pipi samping plat tinggi, gigi besar
  // panjang. Sewarna mesin (kuning/oranye), punggung cembung + rusuk
  // melintang, liner dalam gelap agar cekungan terbaca.
  // Lokal: busur cangkang dari pangkal (-z) ke cutting edge (+z), punggung
  // cembung sisi +Y, bukaan menghadap -Y/+Z diagonal. Elevasi phiK:
  // gali -100 gigi menusuk tanah bukaan ke mesin, curl -165 terlipat,
  // bawa -160 bukaan ke atas, buang -96 gigi ke bawah sedikit ke mesin.
  const shellPts = [[-0.28, -0.05], [-0.16, 0.26], [0.06, 0.5], [0.32, 0.63], [0.6, 0.58]];
  // pipi samping: plat D TINGGI mengikuti busur besar, menutup sisi bucket
  const cheek = shellPts; // plat D padat: busur cangkang + garis bukaan
  prismYZ(bucket, cheek, 0.07, ORANGE_D).position.x = -0.7;
  prismYZ(bucket, cheek, 0.07, ORANGE_D).position.x = 0.7;
  // cangkang: plat per segmen busur, lebar penuh, sewarna mesin
  for (let i = 0; i < shellPts.length - 1; i++) {
    const [z1, y1] = shellPts[i];
    const [z2, y2] = shellPts[i + 1];
    const len = Math.hypot(z2 - z1, y2 - y1);
    const ang = Math.atan2(y2 - y1, z2 - z1);
    B(bucket, 1.38, 0.06, len + 0.05, i % 2 ? 0xfbbf24 : ORANGE,
      0, (y1 + y2) / 2, (z1 + z2) / 2, -ang);
    // liner dalam lebih gelap, digeser ke sisi cekung agar bukaan terbaca
    B(bucket, 1.3, 0.035, len + 0.02, 0x92400e,
      0, (y1 + y2) / 2 - 0.055, (z1 + z2) / 2 - 0.02, -ang);
  }
  // rusuk penguat melintang di punggung (band selebar bucket, seperti foto)
  for (let i = 1; i < shellPts.length - 1; i++) {
    const [z, y] = shellPts[i];
    const [za, ya] = shellPts[i - 1];
    const [zb, yb] = shellPts[i + 1];
    const ang = Math.atan2(yb - ya, zb - za);
    B(bucket, 1.46, 0.09, 0.11, ORANGE_D, 0, y + 0.045, z - 0.01, -ang);
  }
  // cutting edge baja + adapter + 6 gigi BESAR PANJANG sebaris di tepi bukaan
  B(bucket, 1.52, 0.07, 0.2, STEEL, 0, 0.58, 0.62, 0.06);
  for (let i = 0; i < 6; i++) {
    const gx = -0.6 + i * 0.24;
    B(bucket, 0.18, 0.15, 0.26, ORANGE_D, gx, 0.58, 0.68, 0.1); // adapter gigi
    const tooth = facetedCone(0.13, 0.64, 6, 0xd6dee8, { seed: a.id.length * 31 + i });
    tooth.position.set(gx, 0.53, 0.94);
    tooth.rotation.x = Math.PI / 2 + 0.22; // ujung gigi miring ke sisi bukaan
    tooth.scale.x = 0.82;
    bucket.add(tooth);
  }
  // side cutter di pipi luar dekat gigi
  B(bucket, 0.05, 0.16, 0.32, ORANGE_D, -0.76, 0.48, 0.55, 0.25);
  B(bucket, 0.05, 0.16, 0.32, ORANGE_D, 0.76, 0.48, 0.55, 0.25);
  // telinga pin + linkage bucket (titik ear tetap: applyElev(0.3,-0.12))
  B(bucket, 0.06, 0.34, 0.18, ORANGE_D, -0.12, 0.14, -0.1, 0.35);
  B(bucket, 0.06, 0.34, 0.18, ORANGE_D, 0.12, 0.14, -0.1, 0.35);
  // muatan tanah di bucket gemuk (skala mengikuti fase siklus)
  const soil = facetedRock(0.42, 1, 0x6b4a2f, { seed: 777, scaleX: 1.45, scaleY: 0.5, scaleZ: 1.0 });
  soil.position.set(0, 0.2, 0.16);
  bucket.add(soil);

  // silinder hidrolik: boom (sepasang), stick, bucket
  const boomCylL = hydraulic(upper, 0.085, ORANGE_D);
  const boomCylR = hydraulic(upper, 0.085, ORANGE_D);
  const stickCyl = hydraulic(boom, 0.075, ORANGE_D);
  const bucketCyl = hydraulic(stick, 0.06, ORANGE_D);
  // batang linkage bucket (di ruang stick, diperbarui tiap seek)
  const linkGeo = new THREE.BoxGeometry(0.05, 1, 0.09);
  linkGeo.translate(0, 0.5, 0);
  const linkL = makeFacetedMesh(linkGeo, STEEL, { seed: 991 });
  const linkR = makeFacetedMesh(linkGeo.clone(), STEEL, { seed: 992 });
  stick.add(linkL, linkR);
  const aimBar = (mesh, p1, p2) => {
    const va = new THREE.Vector3(...p1);
    const vb = new THREE.Vector3(...p2);
    const dir = vb.clone().sub(va);
    mesh.position.copy(va);
    mesh.scale.y = dir.length();
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  };
  // titik lokal -> ruang induk lewat rotasi x sudut elevasi phi (rotation.x = -phi):
  // y' = y cos phi + z sin phi ; z' = -y sin phi + z cos phi
  const applyElev = (y, z, phi) => [
    y * Math.cos(phi) + z * Math.sin(phi),
    -y * Math.sin(phi) + z * Math.cos(phi),
  ];

  // keyframe siklus: [slew rad, elevasi boom, elevasi stick, elevasi bucket] derajat
  // elevasi bucket backhoe: gali gigi ke bawah bukaan ke mesin (-100),
  // curl gigi berputar KE ARAH MESIN (-165), bawa bukaan ke atas,
  // buang uncurl gigi ke bawah sedikit ke mesin (-96). Bukan loader.
  const KEYS = [
    [0.0, [0, 20, -56, -100]],     // gigi menyentuh tanah, siap gali
    [0.16, [0, 24, -44, -165]],   // curl mengeruk ke arah mesin, bucket terisi
    [0.34, [0.55, 48, -18, -160]], // angkat + putar, bukaan ke atas
    [0.5, [0.95, 44, -26, -158]],  // di atas titik buang
    [0.62, [0.95, 42, -30, -96]],  // uncurl, gigi ke bawah, tanah jatuh dari bukaan
    [0.74, [0.7, 44, -28, -130]],  // bucket kosong curl sebagian
    [0.9, [0.15, 26, -44, -95]],   // putar kembali + turun
    [1.0, [0, 20, -56, -100]],
  ];
  const PERIOD = 12;
  a.seekTo = (t) => {
    const frac = (((t / PERIOD) % 1) + 1) % 1;
    const [slew, boomDeg, stickDeg, bucketDeg] = keyLerp(KEYS, frac);
    const phiB = boomDeg * D2R;
    const phiS = stickDeg * D2R;
    const phiK = bucketDeg * D2R;
    upper.rotation.y = slew;
    boom.rotation.x = -phiB;
    stick.rotation.x = -(phiS - phiB);
    bucket.rotation.x = -(phiK - phiS);
    // tanah: terisi saat curl (0-0.16), penuh saat angkat, kosong saat buang (0.5-0.62)
    let fill;
    if (frac < 0.16) fill = smooth(frac / 0.16);
    else if (frac < 0.5) fill = 1;
    else if (frac < 0.62) fill = 1 - smooth((frac - 0.5) / 0.12);
    else fill = 0;
    const ss = Math.max(0.001, fill);
    soil.scale.set(ss, ss, ss);
    soil.visible = fill > 0.02;
    // silinder boom: pangkal di deck -> titik di boom (ruang upper)
    const [by, bz] = applyElev(0.05, 0.95, phiB);
    boomCylL.aim([ARM_X - 0.3, 0.12, 0.28], [ARM_X - 0.3, boomPivot[1] + by, boomPivot[2] + bz]);
    boomCylR.aim([ARM_X + 0.3, 0.12, 0.28], [ARM_X + 0.3, boomPivot[1] + by, boomPivot[2] + bz]);
    // silinder stick: atas boom -> ekor stick (ruang boom)
    const relS = phiS - phiB;
    const [sy, sz] = applyElev(0.3, -0.34, relS);
    stickCyl.aim([0, 0.42, 0.35], [STICK_PIVOT[0], STICK_PIVOT[1] + sy, STICK_PIVOT[2] + sz]);
    // silinder bucket + linkage: atas stick -> telinga bucket (ruang stick)
    const relK = phiK - phiS;
    const [ky, kz] = applyElev(0.3, -0.12, relK);
    const earY = BUCKET_PIVOT[1] + ky;
    const earZ = BUCKET_PIVOT[2] + kz;
    bucketCyl.aim([0, 0.24, 0.3], [0, earY, earZ]);
    aimBar(linkL, [-0.13, BUCKET_PIVOT[1] + 0.02, BUCKET_PIVOT[2] - 0.05], [-0.13, earY, earZ]);
    aimBar(linkR, [0.13, BUCKET_PIVOT[1] + 0.02, BUCKET_PIVOT[2] - 0.05], [0.13, earY, earZ]);
  };
  a.seekTo(0);
  return a;
}

// =====================================================================
// TOWER CRANE — mast lattice, jib lattice segitiga, counter-jib +
// counterweight bertumpuk, apex + tie bar, trolley, hook block kabel
// ganda, beban balok baja bergoyang pendulum halus.
// =====================================================================
function buildTowerCrane() {
  const a = wrapper('tower_crane');
  const { B, C, bar } = kit(a.id);
  const YELLOW = 0xeab308;
  const YELLOW_L = 0xfacc15;

  // fondasi: blok beton silang + ballast + kaki mast
  B(a.root, 2.0, 0.32, 0.85, 0x8b98a8, 0, 0.175, 0, 0, 0, 0, { jitter: 0.008 });
  B(a.root, 0.85, 0.32, 2.0, 0x7d8b9c, 0, 0.175, 0, 0, 0, 0, { jitter: 0.008 });
  B(a.root, 1.15, 0.3, 1.15, 0x64748b, 0, 0.45, 0);
  for (const [x, z] of [[-0.62, -0.62], [0.62, -0.62], [-0.62, 0.62], [0.62, 0.62]]) {
    B(a.root, 0.55, 0.42, 0.55, 0x94a3b8, x, 0.225, z, 0, 0.2, 0, { jitter: 0.01 });
  }
  // mast lattice: 4 chord + rangka horizontal + diagonal tiap muka, 6 seksi
  const MAST_BOT = 0.6;
  const SEC_H = 1.13;
  const N_SEC = 6;
  const MAST_TOP = MAST_BOT + SEC_H * N_SEC; // 7.38
  const HW = 0.29;
  const corners = [[-HW, -HW], [HW, -HW], [HW, HW], [-HW, HW]];
  for (let sIdx = 0; sIdx < N_SEC; sIdx++) {
    const y0 = MAST_BOT + sIdx * SEC_H;
    const y1 = y0 + SEC_H;
    for (const [cx, cz] of corners) bar(a.root, [cx, y0, cz], [cx, y1, cz], 0.085, YELLOW);
    for (let f = 0; f < 4; f++) {
      const [x1, z1] = corners[f];
      const [x2, z2] = corners[(f + 1) % 4];
      bar(a.root, [x1, y1, z1], [x2, y1, z2], 0.055, YELLOW);
      bar(a.root, [x1, y0 + SEC_H * 0.5, z1], [x2, y0 + SEC_H * 0.5, z2], 0.045, YELLOW);
      if ((sIdx + f) % 2 === 0) bar(a.root, [x1, y0, z1], [x2, y1, z2], 0.045, YELLOW);
      else bar(a.root, [x2, y0, z2], [x1, y1, z1], 0.045, YELLOW);
    }
    // tangga + platform istirahat di dalam mast
    if (sIdx % 2 === 0) B(a.root, 0.4, 0.04, 0.4, STEEL, 0, y0 + 0.06, 0);
  }
  for (let i = 0; i < 16; i++) { // anak tangga vertikal
    B(a.root, 0.3, 0.035, 0.04, STEEL, 0, MAST_BOT + 0.3 + i * 0.42, -0.18);
  }
  bar(a.root, [-0.16, MAST_BOT, -0.18], [-0.16, MAST_TOP, -0.18], 0.035, STEEL, true);
  bar(a.root, [0.16, MAST_BOT, -0.18], [0.16, MAST_TOP, -0.18], 0.035, STEEL, true);

  // ---------- bagian berputar (slew) ----------
  const slew = new THREE.Group();
  slew.position.y = MAST_TOP;
  a.root.add(slew);
  C(slew, 0.46, 0.5, 0.22, 12, STEEL, 0, 0.05, 0); // turntable
  B(slew, 2.5, 0.14, 0.78, YELLOW, -0.35, 0.22, 0); // deck mesin
  // kabin operator kaca di samping
  const cab = new THREE.Group();
  cab.position.set(0.42, 0.28, 0.52);
  slew.add(cab);
  B(cab, 0.58, 0.25, 0.55, YELLOW_L, 0, 0.12, 0);
  for (const [px, pz] of [[-0.25, -0.24], [0.25, -0.24], [-0.25, 0.24], [0.25, 0.24]]) {
    B(cab, 0.06, 0.62, 0.06, YELLOW, px, 0.55, pz);
  }
  B(cab, 0.62, 0.08, 0.6, YELLOW, 0, 0.9, 0);
  B(cab, 0.44, 0.56, 0.03, 0x7dd3fc, 0, 0.56, 0.26, 0, 0, 0, GLASS);
  B(cab, 0.03, 0.56, 0.42, 0x7dd3fc, 0.27, 0.56, 0, 0, 0, 0, GLASS);
  B(cab, 0.03, 0.56, 0.42, 0x7dd3fc, -0.27, 0.56, 0, 0, 0, 0, GLASS);
  B(cab, 0.3, 0.4, 0.3, 0x334155, -0.05, 0.42, -0.05); // kursi
  B(cab, 0.34, 0.14, 0.2, DARK, 0.08, 0.36, 0.18); // konsol
  C(cab, 0.045, 0.055, 0.09, 8, 0xdc2626, 0.2, 0.98, -0.2); // beacon merah

  // apex (menara A) di atas deck
  const APEX_Y = 1.32;
  for (const sz of [-1, 1]) {
    bar(slew, [0.32, 0.28, sz * 0.3], [-0.05, APEX_Y, sz * 0.07], 0.07, YELLOW);
    bar(slew, [-0.55, 0.28, sz * 0.3], [-0.05, APEX_Y, sz * 0.07], 0.07, YELLOW);
    bar(slew, [0.14, 0.78, sz * 0.2], [-0.32, 0.78, sz * 0.2], 0.045, YELLOW);
  }
  bar(slew, [-0.05, APEX_Y, -0.1], [-0.05, APEX_Y, 0.1], 0.06, YELLOW);
  B(slew, 0.16, 0.22, 0.2, STEEL, -0.05, APEX_Y + 0.08, 0);
  C(slew, 0.04, 0.05, 0.09, 8, 0xdc2626, -0.05, APEX_Y + 0.24, 0); // lampu puncak

  // jib lattice segitiga: 2 chord bawah + 1 chord atas, meruncing ke ujung
  const JIB_X0 = 0.35;
  const JIB_X1 = 4.7;
  const JIB_Y = 0.42;
  const nSeg = 8;
  const jibPt = (i) => {
    const u = i / nSeg;
    const x = lerp(JIB_X0, JIB_X1, u);
    const wHalf = lerp(0.26, 0.1, u);
    const hTop = lerp(0.55, 0.22, u);
    return { x, wHalf, hTop };
  };
  for (let i = 0; i < nSeg; i++) {
    const p = jibPt(i);
    const q = jibPt(i + 1);
    for (const sz of [-1, 1]) {
      bar(slew, [p.x, JIB_Y, sz * p.wHalf], [q.x, JIB_Y, sz * q.wHalf], 0.06, YELLOW);
      bar(slew, [p.x, JIB_Y, sz * p.wHalf], [p.x, JIB_Y + p.hTop, 0], 0.045, YELLOW);
      bar(slew, [p.x, JIB_Y, sz * p.wHalf], [q.x, JIB_Y + q.hTop, 0], 0.04, YELLOW);
    }
    bar(slew, [p.x, JIB_Y + p.hTop, 0], [q.x, JIB_Y + q.hTop, 0], 0.055, YELLOW);
    bar(slew, [p.x, JIB_Y, -p.wHalf], [p.x, JIB_Y, p.wHalf], 0.04, YELLOW);
    bar(slew, [p.x, JIB_Y, -p.wHalf], [q.x, JIB_Y, q.wHalf], 0.035, YELLOW);
  }
  const tip = jibPt(nSeg);
  B(slew, 0.1, 0.3, 0.24, YELLOW, tip.x, JIB_Y + 0.12, 0);
  C(slew, 0.04, 0.05, 0.08, 8, 0xdc2626, tip.x, JIB_Y + 0.32, 0);

  // counter-jib lattice persegi + rumah winch + counterweight balok bertumpuk
  const CJ_X1 = -1.75;
  for (const sz of [-1, 1]) {
    bar(slew, [-0.3, 0.32, sz * 0.3], [CJ_X1, 0.32, sz * 0.3], 0.06, YELLOW);
    bar(slew, [-0.3, 0.85, sz * 0.3], [CJ_X1, 0.85, sz * 0.3], 0.06, YELLOW);
    for (let i = 0; i <= 3; i++) {
      const x = lerp(-0.3, CJ_X1, i / 3);
      bar(slew, [x, 0.32, sz * 0.3], [x, 0.85, sz * 0.3], 0.045, YELLOW);
      if (i < 3) {
        const xn = lerp(-0.3, CJ_X1, (i + 1) / 3);
        bar(slew, [x, 0.32, sz * 0.3], [xn, 0.85, sz * 0.3], 0.04, YELLOW);
      }
    }
  }
  B(slew, 0.75, 0.55, 0.62, YELLOW_L, -0.85, 0.58, 0); // rumah mesin winch
  for (let i = 0; i < 4; i++) B(slew, 0.6, 0.04, 0.03, 0xb45309, -0.85, 0.42 + i * 0.11, 0.33);
  C(slew, 0.17, 0.17, 0.44, 11, STEEL, -1.32, 0.55, 0, Math.PI / 2); // drum winch
  for (let i = 0; i < 5; i++) C(slew, 0.185, 0.185, 0.03, 11, DARK, -1.32, 0.55, -0.16 + i * 0.08, Math.PI / 2);
  // counterweight: 5 balok beton bertumpuk menggantung di ujung counter-jib
  for (let i = 0; i < 4; i++) {
    B(slew, 0.17, 0.95, 0.78, i % 2 ? 0x55636f : 0x475569, -1.18 - i * 0.19, -0.18, 0);
  }
  bar(slew, [-1.12, 0.85, -0.3], [-1.12, 0.32, -0.3], 0.05, STEEL);
  bar(slew, [-1.8, 0.85, 0.3], [-1.8, 0.32, 0.3], 0.05, STEEL);
  // tie bar apex -> ujung jib & counter-jib (sepasang)
  for (const sz of [-1, 1]) {
    bar(slew, [-0.05, APEX_Y, sz * 0.07], [tip.x - 0.05, JIB_Y + tip.hTop, sz * 0.05], 0.035, 0x334155, true);
    bar(slew, [-0.05, APEX_Y, sz * 0.07], [2.6, JIB_Y + 0.4, sz * 0.05], 0.03, 0x334155, true);
    bar(slew, [-0.05, APEX_Y, sz * 0.07], [CJ_X1, 0.85, sz * 0.28], 0.035, 0x334155, true);
  }
  // handrail deck
  for (const sz of [-1, 1]) {
    bar(slew, [-1.6, 0.85, sz * 0.38], [0.6, 0.85, sz * 0.38], 0.03, YELLOW_L, true);
    for (const px of [-1.6, -0.5, 0.6]) bar(slew, [px, 0.3, sz * 0.38], [px, 0.85, sz * 0.38], 0.03, YELLOW_L, true);
  }

  // trolley di bawah jib + grup gantung (kabel ganda, hook block, beban)
  const trolley = new THREE.Group();
  slew.add(trolley);
  B(trolley, 0.42, 0.16, 0.5, 0xdc2626, 0, 0, 0);
  for (const [wx, wz] of [[-0.15, -0.2], [0.15, -0.2], [-0.15, 0.2], [0.15, 0.2]]) {
    C(trolley, 0.07, 0.07, 0.05, 9, DARK, wx, 0.12, wz, Math.PI / 2);
  }
  B(trolley, 0.2, 0.14, 0.2, STEEL, 0, -0.14, 0);
  const hang = new THREE.Group();
  hang.position.y = -0.18;
  trolley.add(hang);
  const cables = [];
  for (const cz of [-0.1, 0.1]) {
    const cg = new THREE.CylinderGeometry(0.016, 0.016, 1, 5);
    cg.translate(0, -0.5, 0);
    const cable = makeFacetedMesh(cg, 0x141a21, { seed: 4242 + cz * 100 });
    cable.position.z = cz;
    hang.add(cable);
    cables.push(cable);
  }
  const hookBlock = new THREE.Group();
  hang.add(hookBlock);
  B(hookBlock, 0.16, 0.34, 0.3, 0xf97316, 0, 0, 0);
  B(hookBlock, 0.2, 0.08, 0.34, DARK, 0, 0.14, 0);
  C(hookBlock, 0.09, 0.09, 0.34, 9, STEEL, 0, 0.02, 0, Math.PI / 2);
  // kait (hook) dari segmen torus
  const hookGeo = new THREE.TorusGeometry(0.11, 0.032, 6, 10, Math.PI * 1.35);
  const hook = makeFacetedMesh(hookGeo, STEEL, { seed: 5151 });
  hook.position.set(0, -0.3, 0);
  hook.rotation.z = Math.PI * 0.85;
  hookBlock.add(hook);
  // sling 4 kaki ke beban balok baja I bertumpuk di atas palet kayu
  const load = new THREE.Group();
  hookBlock.add(load);
  for (const [lx, lz] of [[-0.55, -0.2], [0.55, -0.2], [-0.55, 0.2], [0.55, 0.2]]) {
    bar(load, [0, -0.38, 0], [lx, -0.95, lz], 0.028, 0x141a21, true);
  }
  for (let i = 0; i < 3; i++) { // 3 balok I
    const by = -1.02 - i * 0.17;
    const bz = -0.16 + i * 0.16;
    B(load, 1.5, 0.045, 0.2, 0x5b6b7c, 0, by + 0.065, bz);
    B(load, 1.5, 0.09, 0.045, 0x4b5a6a, 0, by, bz);
    B(load, 1.5, 0.045, 0.2, 0x5b6b7c, 0, by - 0.065, bz);
  }
  for (let i = 0; i < 4; i++) B(load, 1.45, 0.04, 0.16, 0xa9743f, 0, -1.52, -0.3 + i * 0.2);
  for (const px of [-0.6, 0, 0.6]) B(load, 0.14, 0.09, 0.85, 0x8a5a30, px, -1.58, 0);

  const PERIOD = 16;
  a.seekTo = (t) => {
    const w = (TAU / PERIOD) * t;
    slew.rotation.y = Math.sin(w) * 0.55;
    const trolleyX = 2.75 + Math.sin(w + 1.15) * 1.35;
    trolley.position.set(trolleyX, JIB_Y - 0.1, 0);
    const drop = 3.1 + Math.sin(w * 2 + 0.6) * 1.55; // 1.55..4.65, beban tak menyentuh tanah
    for (const c of cables) c.scale.y = drop;
    hookBlock.position.y = -drop;
    // goyangan pendulum kecil tertinggal dari gerak slew+trolley
    hang.rotation.z = Math.sin(w + 0.35) * 0.045;
    hang.rotation.x = Math.sin(w * 1.0 - 0.8) * 0.03;
    load.rotation.y = Math.sin(w + 2.0) * 0.06;
  };
  a.seekTo(0);
  return a;
}

// =====================================================================
// CONCRETE MIXER TRUCK — sasis, kabin truk lengkap, 6 roda berban+velg,
// drum berlekuk sirip spiral berputar, corong + chute bergeser, tangki
// air, tangga belakang. Truk diam di tempat.
// =====================================================================
function buildMixerTruck() {
  const a = wrapper('concrete_mixer_truck');
  const { B, C, bar, wheel } = kit(a.id);
  const WHITE = 0xf1f5f9;
  const ORANGE = 0xf97316;

  // sasis rel ganda + cross member + bemper belakang
  for (const sx of [-1, 1]) B(a.root, 0.12, 0.26, 3.55, 0x232b36, sx * 0.34, 0.55, -0.05);
  for (const z of [-1.55, -0.7, 0.15, 1.0, 1.65]) B(a.root, 0.8, 0.12, 0.14, 0x2b3442, 0, 0.55, z);
  B(a.root, 1.3, 0.16, 0.1, STEEL, 0, 0.42, -1.86);
  for (const sx of [-1, 1]) {
    B(a.root, 0.22, 0.12, 0.05, 0xdc2626, sx * 0.5, 0.48, -1.92); // lampu belakang
    B(a.root, 0.1, 0.12, 0.05, 0xf59e0b, sx * 0.32, 0.48, -1.92);
  }
  // gardan + diferensial + driveshaft
  for (const z of [1.28, -0.72, -1.32]) {
    C(a.root, 0.07, 0.07, 1.3, 8, 0x2b3442, 0, 0.34, z, 0, 0, Math.PI / 2);
  }
  const diff = facetedRock(0.16, 0, 0x39434f, { seed: 606, scaleY: 0.9 });
  diff.position.set(0, 0.34, -1.02);
  a.root.add(diff);
  bar(a.root, [0, 0.42, 0.7], [0, 0.36, -0.95], 0.09, STEEL, true);
  // per daun
  for (const sx of [-1, 1]) for (const z of [1.28, -1.02]) {
    B(a.root, 0.07, 0.05, 0.72, 0x39434f, sx * 0.42, 0.48, z);
    B(a.root, 0.07, 0.04, 0.55, 0x2b3442, sx * 0.42, 0.53, z);
  }

  // roda 6: depan tunggal, belakang tandem ganda visual
  wheel(a.root, 0.34, 0.26, -0.66, 0.34, 1.28);
  wheel(a.root, 0.34, 0.26, 0.66, 0.34, 1.28);
  for (const z of [-0.72, -1.32]) {
    wheel(a.root, 0.34, 0.24, -0.68, 0.34, z);
    wheel(a.root, 0.34, 0.24, 0.68, 0.34, z);
    wheel(a.root, 0.33, 0.18, -0.44, 0.34, z, 0x9aa7b5);
    wheel(a.root, 0.33, 0.18, 0.44, 0.34, z, 0x9aa7b5);
  }
  // mudguard atas roda belakang + mudflap
  for (const sx of [-1, 1]) {
    B(a.root, 0.34, 0.05, 1.45, 0x334155, sx * 0.66, 0.74, -1.02);
    B(a.root, 0.34, 0.4, 0.04, 0x141a21, sx * 0.66, 0.3, -1.72);
  }

  // ---------- kabin truk (depan, +z) ----------
  const cab = new THREE.Group();
  cab.position.set(0, 0, 1.32);
  a.root.add(cab);
  B(cab, 1.32, 0.55, 1.0, WHITE, 0, 0.78, 0); // badan bawah
  B(cab, 1.32, 0.14, 1.02, ORANGE, 0, 0.58, 0); // strip oranye
  B(cab, 1.26, 0.62, 0.92, WHITE, 0, 1.36, -0.03); // badan atas
  // kaca depan miring + frame + wiper
  B(cab, 1.08, 0.52, 0.04, 0x7dd3fc, 0, 1.42, 0.45, -0.16, 0, 0, GLASS);
  B(cab, 1.16, 0.07, 0.06, WHITE, 0, 1.7, 0.4, -0.16);
  B(cab, 0.06, 0.55, 0.06, WHITE, 0, 1.42, 0.46, -0.16);
  bar(cab, [-0.35, 1.2, 0.49], [-0.12, 1.55, 0.47], 0.025, DARK, true);
  bar(cab, [0.35, 1.2, 0.49], [0.12, 1.55, 0.47], 0.025, DARK, true);
  for (const sx of [-1, 1]) {
    B(cab, 0.04, 0.44, 0.62, 0x7dd3fc, sx * 0.64, 1.42, 0.05, 0, 0, 0, GLASS); // kaca samping
    B(cab, 0.03, 0.85, 0.7, 0xe2e8f0, sx * 0.67, 1.05, 0.02); // panel pintu
    B(cab, 0.04, 0.045, 0.18, DARK, sx * 0.69, 1.08, -0.2); // handle pintu
    bar(cab, [sx * 0.64, 1.62, 0.42], [sx * 0.86, 1.58, 0.5], 0.03, DARK, true); // lengan spion
    B(cab, 0.05, 0.3, 0.16, DARK, sx * 0.88, 1.45, 0.52); // spion
    B(cab, 0.36, 0.05, 0.3, STEEL, sx * 0.62, 0.42, 0.28); // tangga kabin
    B(cab, 0.36, 0.05, 0.3, STEEL, sx * 0.62, 0.2, 0.28);
    // lampu depan + sein
    C(cab, 0.11, 0.11, 0.06, 10, 0xfde68a, sx * 0.45, 0.82, 0.52, Math.PI / 2);
    C(cab, 0.125, 0.125, 0.04, 10, STEEL, sx * 0.45, 0.82, 0.5, Math.PI / 2);
    B(cab, 0.16, 0.09, 0.05, 0xf59e0b, sx * 0.45, 0.64, 0.52);
  }
  B(cab, 0.72, 0.34, 0.05, 0x1e293b, 0, 0.78, 0.51); // grille
  for (let i = 0; i < 4; i++) B(cab, 0.66, 0.04, 0.02, 0x64748b, 0, 0.66 + i * 0.09, 0.54);
  B(cab, 1.42, 0.2, 0.14, 0x334155, 0, 0.42, 0.52); // bumper
  B(cab, 0.4, 0.13, 0.03, 0xf8fafc, 0, 0.42, 0.6); // plat nomor
  B(cab, 1.3, 0.07, 0.95, 0xe2e8f0, 0, 1.71, -0.03); // atap
  for (let i = 0; i < 3; i++) B(cab, 0.09, 0.06, 0.05, 0xf59e0b, -0.3 + i * 0.3, 1.78, 0.38); // lampu atap
  C(cab, 0.05, 0.06, 0.1, 8, 0xf97316, 0.5, 1.8, -0.3); // beacon
  // knalpot vertikal belakang kabin + pelindung panas berlubang visual
  C(a.root, 0.06, 0.06, 1.25, 8, STEEL, 0.58, 1.25, 0.72);
  C(a.root, 0.085, 0.085, 0.7, 8, 0x94a3b8, 0.58, 1.15, 0.72);
  // tangki bahan bakar + kotak aki di sisi sasis
  C(a.root, 0.21, 0.21, 0.75, 11, 0xb6c2cf, -0.55, 0.48, 0.55, Math.PI / 2);
  B(a.root, 0.34, 0.34, 0.55, 0x2b3442, 0.55, 0.48, 0.45);

  // ---------- drum mixer ----------
  // dudukan depan (gearbox) + dudukan belakang roller
  B(a.root, 0.7, 0.55, 0.4, 0x334155, 0, 0.95, 0.62, -0.2);
  for (const sx of [-1, 1]) {
    bar(a.root, [sx * 0.45, 0.62, -1.35], [sx * 0.3, 1.15, -1.25], 0.11, 0x334155);
    C(a.root, 0.11, 0.11, 0.12, 9, STEEL, sx * 0.3, 1.18, -1.24, 0, 0, Math.PI / 2); // support roller
  }
  const drumTilt = new THREE.Group();
  drumTilt.position.set(0, 1.3, -0.32);
  drumTilt.rotation.x = -1.13; // sumbu drum miring, mulut di belakang atas
  a.root.add(drumTilt);
  const drumSpin = new THREE.Group();
  drumTilt.add(drumSpin);
  // profil lathe drum: kerucut depan -> badan -> kerucut belakang -> mulut
  const profile = [
    [0.02, -1.12], [0.3, -1.08], [0.55, -0.82], [0.72, -0.45], [0.75, -0.1],
    [0.75, 0.35], [0.68, 0.68], [0.5, 0.95], [0.36, 1.1], [0.34, 1.18],
  ];
  const lathePts = profile.map(([r, y]) => new THREE.Vector2(r, y));
  const drum = makeFacetedMesh(new THREE.LatheGeometry(lathePts, 13), ORANGE,
    { seed: 2024, shadeVariance: 0.05 });
  drumSpin.add(drum);
  // pita putih + ring race baja
  const bandPts = [new THREE.Vector2(0.765, -0.02), new THREE.Vector2(0.765, 0.3)];
  drumSpin.add(makeFacetedMesh(new THREE.LatheGeometry(bandPts, 13), 0xf8fafc, { seed: 2025 }));
  const racePts = [new THREE.Vector2(0.62, 0.78), new THREE.Vector2(0.65, 0.9)];
  drumSpin.add(makeFacetedMesh(new THREE.LatheGeometry(racePts, 13), 0x334155, { seed: 2026 }));
  C(drumSpin, 0.2, 0.26, 0.22, 10, STEEL, 0, -1.16, 0); // hub depan drum
  // sirip spiral dua jalur mengikuti permukaan drum
  const radiusAt = (y) => {
    for (let i = 0; i < profile.length - 1; i++) {
      const [r1, y1] = profile[i];
      const [r2, y2] = profile[i + 1];
      if (y >= y1 && y <= y2) return lerp(r1, r2, (y - y1) / (y2 - y1));
    }
    return 0.4;
  };
  for (const phase of [0, Math.PI]) {
    const pts = [];
    for (let i = 0; i <= 60; i++) {
      const u = i / 60;
      const y = lerp(-0.95, 1.0, u);
      const ang = phase + u * TAU * 2.2;
      const r = radiusAt(y) + 0.025;
      pts.push(new THREE.Vector3(Math.cos(ang) * r, y, Math.sin(ang) * r));
    }
    const tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.038, 5, false);
    drumSpin.add(makeFacetedMesh(tube, 0xea580c, { seed: 3030 + phase * 10 }));
  }
  // mulut corong (hopper) statis di belakang drum + cincin
  const hopper = new THREE.Group();
  hopper.position.set(0, 1.78, -1.52);
  hopper.rotation.x = 0.45;
  a.root.add(hopper);
  const hopGeo = new THREE.CylinderGeometry(0.34, 0.17, 0.42, 11, 1, true);
  const hopMesh = makeFacetedMesh(hopGeo, 0x475569, { seed: 4040, side: THREE.DoubleSide });
  hopper.add(hopMesh);
  C(hopper, 0.35, 0.35, 0.06, 11, STEEL, 0, 0.22, 0);
  bar(a.root, [-0.4, 0.7, -1.6], [-0.22, 1.62, -1.5], 0.06, 0x334155);
  bar(a.root, [0.4, 0.7, -1.6], [0.22, 1.62, -1.5], 0.06, 0x334155);
  // chute (talang cor) berengsel di bawah hopper, bergeser halus
  const chute = new THREE.Group();
  chute.position.set(0, 1.52, -1.66);
  a.root.add(chute);
  const chuteArm = new THREE.Group();
  chute.add(chuteArm);
  B(chuteArm, 0.3, 0.04, 0.85, 0x64748b, 0, -0.2, -0.34, -0.6);
  B(chuteArm, 0.04, 0.14, 0.85, 0x55636f, -0.15, -0.14, -0.34, -0.6);
  B(chuteArm, 0.04, 0.14, 0.85, 0x55636f, 0.15, -0.14, -0.34, -0.6);
  C(chute, 0.07, 0.07, 0.4, 8, STEEL, 0, 0, 0, 0, 0, Math.PI / 2);
  bar(a.root, [0.35, 1.0, -1.7], [0.12, 1.45, -1.66], 0.04, STEEL, true); // penyangga chute
  // tangki air silinder di sisi drum + selang
  C(a.root, 0.19, 0.19, 1.15, 11, 0x38bdf8, -0.62, 0.95, -0.35, Math.PI / 2);
  C(a.root, 0.2, 0.2, 0.06, 11, STEEL, -0.62, 0.95, -0.75, Math.PI / 2);
  C(a.root, 0.2, 0.2, 0.06, 11, STEEL, -0.62, 0.95, 0.05, Math.PI / 2);
  bar(a.root, [-0.62, 0.8, -0.85], [-0.3, 0.62, -1.5], 0.05, 0x141a21, true);
  // tangga + platform belakang untuk akses hopper
  for (let i = 0; i < 4; i++) B(a.root, 0.4, 0.04, 0.16, STEEL, 0.52, 0.45 + i * 0.32, -1.78);
  bar(a.root, [0.34, 0.35, -1.82], [0.34, 1.75, -1.82], 0.035, 0xfacc15, true);
  bar(a.root, [0.7, 0.35, -1.82], [0.7, 1.75, -1.82], 0.035, 0xfacc15, true);
  B(a.root, 0.55, 0.05, 0.4, STEEL, 0.45, 1.72, -1.68);
  bar(a.root, [0.7, 1.72, -1.85], [0.7, 1.98, -1.85], 0.03, 0xfacc15, true);
  bar(a.root, [0.7, 1.98, -1.85], [0.2, 1.98, -1.85], 0.03, 0xfacc15, true);

  a.seekTo = (t) => {
    drumSpin.rotation.y = t * 1.9; // drum berputar terus, truk diam
    chute.rotation.y = Math.sin(t * 0.55) * 0.38;
    chuteArm.rotation.x = Math.sin(t * 0.55 + 1.2) * 0.07;
    hopper.rotation.z = Math.sin(t * 1.9) * 0.004; // getaran halus mesin
  };
  a.seekTo(0);
  return a;
}

// =====================================================================
// PLATE COMPACTOR — pelat baja melengkung, mesin bensin lengkap,
// rangka pipa, stang + grip, roda transport. Getaran frekuensi tinggi
// + maju-mundur perlahan rentang pendek.
// =====================================================================
function buildPlateCompactor() {
  const a = wrapper('plate_compactor');
  const { B, C, bar } = kit(a.id);
  const RED = 0xdc2626;
  const YELLOW = 0xfacc15;

  const body = new THREE.Group(); // grup bergetar + bergerak maju-mundur
  a.root.add(body);
  // pelat dasar baja dengan ujung melengkung naik (depan & belakang)
  B(body, 0.58, 0.055, 0.62, 0x39434f, 0, 0.045, 0);
  B(body, 0.58, 0.045, 0.2, 0x2e3742, 0, 0.09, 0.38, -0.55);
  B(body, 0.58, 0.045, 0.2, 0x2e3742, 0, 0.09, -0.38, 0.55);
  for (const sx of [-1, 1]) B(body, 0.045, 0.09, 0.66, 0x2b333e, sx * 0.28, 0.09, 0); // bibir samping
  // rumah exciter (poros eksentrik) melintang + baut pelat
  C(body, 0.11, 0.11, 0.46, 10, 0x55636f, 0, 0.16, 0.02, 0, 0, Math.PI / 2);
  C(body, 0.06, 0.06, 0.52, 8, STEEL, 0, 0.16, 0.02, 0, 0, Math.PI / 2);
  for (const [bx, bz] of [[-0.22, 0.26], [0.22, 0.26], [-0.22, -0.26], [0.22, -0.26]]) {
    C(body, 0.032, 0.032, 0.05, 6, 0x141a21, bx, 0.09, bz);
  }
  // dudukan mesin dengan karet peredam (shock mount) 4 titik
  B(body, 0.46, 0.05, 0.52, 0x2b3442, 0, 0.24, 0.02);
  for (const [mx, mz] of [[-0.17, 0.2], [0.17, 0.2], [-0.17, -0.16], [0.17, -0.16]]) {
    C(body, 0.045, 0.055, 0.09, 8, 0x141a21, mx, 0.19, mz);
  }
  // mesin bensin: blok + sirip kepala silinder + tangki + recoil + filter + knalpot
  const engine = new THREE.Group();
  engine.position.set(0, 0.27, 0.04);
  body.add(engine);
  B(engine, 0.36, 0.3, 0.4, RED, 0, 0.16, 0);
  for (let i = 0; i < 4; i++) B(engine, 0.3, 0.03, 0.34, 0xb91c1c, 0, 0.3 + i * 0.045, 0.02); // sirip
  B(engine, 0.34, 0.16, 0.36, 0x991b1b, 0, 0.42, 0); // tangki bahan bakar
  C(engine, 0.16, 0.16, 0.34, 10, 0xb91c1c, 0, 0.5, 0, Math.PI / 2); // punggung tangki membulat
  C(engine, 0.055, 0.055, 0.05, 8, 0x141a21, 0.08, 0.63, 0.05); // tutup tangki
  C(engine, 0.14, 0.14, 0.07, 11, 0x1e293b, -0.21, 0.18, 0, 0, 0, Math.PI / 2); // recoil starter
  C(engine, 0.06, 0.06, 0.09, 8, STEEL, -0.22, 0.18, 0, 0, 0, Math.PI / 2);
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * TAU;
    B(engine, 0.03, 0.05, 0.05, 0x0f172a, -0.25, 0.18 + Math.cos(ang) * 0.1, Math.sin(ang) * 0.1);
  }
  B(engine, 0.16, 0.2, 0.24, 0x1e293b, 0.24, 0.34, -0.05); // kotak filter udara
  C(engine, 0.07, 0.08, 0.22, 9, 0x94a3b8, 0.2, 0.42, 0.16, 0.5); // muffler
  C(engine, 0.035, 0.035, 0.1, 7, 0x475569, 0.2, 0.54, 0.21, 0.5); // pipa buang
  B(engine, 0.2, 0.1, 0.03, 0xf8fafc, 0, 0.18, 0.21); // label mesin
  B(engine, 0.16, 0.04, 0.035, RED, 0, 0.2, 0.21);
  // rangka pipa pelindung mengelilingi mesin + titik angkat
  for (const sx of [-1, 1]) {
    bar(body, [sx * 0.26, 0.14, 0.3], [sx * 0.26, 0.78, 0.3], 0.045, YELLOW, true);
    bar(body, [sx * 0.26, 0.14, -0.26], [sx * 0.26, 0.78, -0.26], 0.045, YELLOW, true);
    bar(body, [sx * 0.26, 0.78, 0.3], [sx * 0.26, 0.78, -0.26], 0.045, YELLOW, true);
  }
  bar(body, [-0.26, 0.78, 0.02], [0.26, 0.78, 0.02], 0.045, YELLOW, true);
  const eyeGeo = new THREE.TorusGeometry(0.055, 0.016, 5, 9);
  const liftEye = makeFacetedMesh(eyeGeo, STEEL, { seed: 707 });
  liftEye.position.set(0, 0.84, 0.02);
  body.add(liftEye);
  // stang kemudi pipa miring ke belakang + crossbar + grip karet + tuas gas
  const handle = new THREE.Group();
  handle.position.set(0, 0.3, -0.28);
  body.add(handle);
  for (const sx of [-1, 1]) {
    bar(handle, [sx * 0.24, 0, 0], [sx * 0.26, 0.52, -0.26], 0.042, YELLOW, true);
    C(handle, 0.045, 0.045, 0.22, 8, 0x141a21, sx * 0.26, 0.56, -0.33, Math.PI / 2 - 0.35); // grip
  }
  bar(handle, [-0.26, 0.52, -0.26], [0.26, 0.52, -0.26], 0.042, YELLOW, true);
  B(handle, 0.12, 0.05, 0.08, 0x1e293b, 0.14, 0.56, -0.29); // rumah tuas gas
  bar(handle, [0.14, 0.58, -0.29], [0.2, 0.66, -0.37], 0.025, RED, true);
  bar(handle, [0.12, 0.54, -0.27], [0.08, 0.2, -0.1], 0.018, 0x141a21, true); // kabel gas
  // roda transport kecil di belakang (terlipat, menyentuh tanah saat miring)
  for (const sx of [-1, 1]) {
    bar(body, [sx * 0.2, 0.22, -0.3], [sx * 0.3, 0.12, -0.44], 0.04, STEEL, true);
    C(body, 0.11, 0.11, 0.07, 11, 0x14181d, sx * 0.31, 0.11, -0.46, 0, 0, Math.PI / 2);
    C(body, 0.05, 0.05, 0.09, 8, 0xd8dee6, sx * 0.31, 0.11, -0.46, 0, 0, Math.PI / 2);
  }

  a.seekTo = (t) => {
    // maju-mundur perlahan rentang pendek + getaran pelat frekuensi tinggi
    body.position.z = Math.sin(t * 0.85) * 0.13;
    body.position.y = 0.008 + Math.abs(Math.sin(t * 46)) * 0.009;
    body.rotation.x = Math.sin(t * 46 + 1.1) * 0.012;
    body.rotation.z = Math.sin(t * 46) * 0.006;
    engine.position.y = 0.27 + Math.sin(t * 52) * 0.006; // mesin bergetar di atas karet
    handle.rotation.x = Math.sin(t * 0.85 + 0.6) * 0.05 + Math.sin(t * 46) * 0.008;
  };
  a.seekTo(0);
  return a;
}

// =====================================================================
// SCISSOR LIFT — sasis beroda, gunting X 3 tingkat berpin konsisten
// geometri, platform + pagar + gerbang + panel kontrol, silinder
// hidrolik pengangkat mengikuti lengan.
// =====================================================================
function buildScissorLift() {
  const a = wrapper('scissor_lift');
  const { B, C, bar, hydraulic, wheel } = kit(a.id);
  const ORANGE = 0xd97706;
  const ORANGE_L = 0xf59e0b;
  const YELLOW = 0xfacc15;

  // sasis + kotak baterai/hidrolik samping + strip peringatan
  B(a.root, 1.05, 0.3, 1.95, ORANGE, 0, 0.42, 0);
  B(a.root, 1.12, 0.1, 2.0, 0xb45309, 0, 0.6, 0);
  for (const sx of [-1, 1]) {
    B(a.root, 0.08, 0.34, 0.8, ORANGE_L, sx * 0.56, 0.42, -0.35);
    B(a.root, 0.08, 0.34, 0.55, ORANGE_L, sx * 0.56, 0.42, 0.55);
    for (let i = 0; i < 5; i++) {
      B(a.root, 0.03, 0.12, 0.16, i % 2 ? 0x141a21 : YELLOW, sx * 0.61, 0.3, -0.72 + i * 0.36, 0, 0, 0);
    }
    // pothole guard + tangga naik
    B(a.root, 0.3, 0.05, 1.5, STEEL, sx * 0.52, 0.14, 0);
  }
  for (let i = 0; i < 3; i++) B(a.root, 0.4, 0.04, 0.18, STEEL, 0, 0.18 + i * 0.17, -1.02);
  B(a.root, 0.5, 0.22, 0.4, 0x334155, 0, 0.72, -0.72); // unit pompa/motor
  C(a.root, 0.09, 0.09, 0.3, 9, STEEL, 0.18, 0.78, -0.72, Math.PI / 2);
  // roda 4 + steering link depan
  wheel(a.root, 0.27, 0.2, -0.52, 0.27, 0.72, 0xf59e0b);
  wheel(a.root, 0.27, 0.2, 0.52, 0.27, 0.72, 0xf59e0b);
  wheel(a.root, 0.27, 0.2, -0.52, 0.27, -0.72, 0xf59e0b);
  wheel(a.root, 0.27, 0.2, 0.52, 0.27, -0.72, 0xf59e0b);
  bar(a.root, [-0.52, 0.3, 0.6], [0.52, 0.3, 0.6], 0.05, STEEL, true);
  for (const sx of [-1, 1]) {
    B(a.root, 0.16, 0.12, 0.05, 0xfde68a, sx * 0.35, 0.5, 1.0); // lampu depan sasis
    B(a.root, 0.14, 0.1, 0.05, 0xdc2626, sx * 0.35, 0.5, -1.0);
  }

  // ---------- mekanisme gunting 3 tingkat ----------
  const ARM_L = 1.45;
  const LEVELS = 3;
  const BASE_Y = 0.68;
  const arms = []; // {mesh, level, dir} dir=+1 naik ke +z, -1 naik ke -z
  for (let lv = 0; lv < LEVELS; lv++) {
    for (const sx of [-1, 1]) {
      for (const dir of [1, -1]) {
        const m = B(a.root, 0.075, 0.17, ARM_L, lv % 2 ? ORANGE_L : ORANGE, sx * 0.46, 1, 0);
        // lubang/pin visual di ujung lengan
        arms.push({ mesh: m, level: lv, dir, x: sx * 0.46 + (dir > 0 ? 0.045 : -0.045) * sx });
      }
    }
  }
  // poros pin tengah + pin ujung antar tingkat (melintang sumbu x)
  const centerPins = [];
  const endPins = [];
  for (let lv = 0; lv < LEVELS; lv++) {
    centerPins.push(C(a.root, 0.05, 0.05, 1.02, 9, STEEL, 0, 1, 0, 0, 0, Math.PI / 2));
  }
  for (let lv = 0; lv <= LEVELS; lv++) {
    endPins.push({
      front: C(a.root, 0.045, 0.045, 1.0, 9, 0x39434f, 0, 1, 0.7, 0, 0, Math.PI / 2),
      back: C(a.root, 0.045, 0.045, 1.0, 9, 0x39434f, 0, 1, -0.7, 0, 0, Math.PI / 2),
    });
  }
  // rel geser di sasis & bawah platform
  for (const sx of [-1, 1]) B(a.root, 0.1, 0.07, 1.7, 0x39434f, sx * 0.46, BASE_Y - 0.02, 0);
  const liftCyl = hydraulic(a.root, 0.07, 0xb45309);
  bar(a.root, [0, BASE_Y, -0.55], [0, BASE_Y + 0.18, -0.55], 0.09, STEEL); // dudukan silinder

  // ---------- platform ----------
  const deck = new THREE.Group();
  a.root.add(deck);
  for (const sx of [-1, 1]) B(deck, 0.1, 0.07, 1.7, 0x39434f, sx * 0.46, -0.05, 0);
  B(deck, 1.2, 0.09, 2.05, ORANGE_L, 0, 0.05, 0);
  for (let i = 0; i < 7; i++) B(deck, 1.1, 0.02, 0.09, 0xb45309, 0, 0.105, -0.85 + i * 0.28); // anti-slip
  // toe board keliling
  B(deck, 1.2, 0.16, 0.04, ORANGE, 0, 0.17, 1.0);
  B(deck, 1.2, 0.16, 0.04, ORANGE, 0, 0.17, -1.0);
  B(deck, 0.04, 0.16, 2.05, ORANGE, -0.58, 0.17, 0);
  B(deck, 0.04, 0.16, 2.05, ORANGE, 0.58, 0.17, 0);
  // pagar: tiang + rel atas + rel tengah
  const railPosts = [
    [-0.56, -0.98], [0.56, -0.98], [-0.56, 0], [0.56, 0], [-0.56, 0.98], [0.56, 0.98],
  ];
  for (const [px, pz] of railPosts) bar(deck, [px, 0.1, pz], [px, 0.95, pz], 0.045, YELLOW, true);
  for (const ry of [0.95, 0.55]) {
    bar(deck, [-0.56, ry, -0.98], [-0.56, ry, 0.98], 0.042, YELLOW, true);
    bar(deck, [0.56, ry, -0.98], [0.56, ry, 0.98], 0.042, YELLOW, true);
    bar(deck, [-0.56, ry, 0.98], [0.56, ry, 0.98], 0.042, YELLOW, true);
  }
  // gerbang belakang: rangka pintu + rantai
  const gate = new THREE.Group();
  gate.position.set(-0.56, 0, -0.98);
  deck.add(gate);
  bar(gate, [0, 0.95, 0], [1.12, 0.95, 0], 0.042, YELLOW, true);
  bar(gate, [0, 0.55, 0], [1.12, 0.55, 0], 0.04, YELLOW, true);
  bar(gate, [1.12, 0.1, 0], [1.12, 0.95, 0], 0.042, YELLOW, true);
  bar(gate, [0.1, 0.88, 0], [1.02, 0.62, 0], 0.022, STEEL, true); // rantai miring
  B(gate, 0.1, 0.14, 0.05, STEEL, 1.06, 0.72, 0); // kait gerbang
  // panel kontrol platform: kotak + joystick + tombol e-stop + beacon
  B(deck, 0.34, 0.2, 0.16, 0x1e293b, 0.38, 1.02, 0.9);
  bar(deck, [0.32, 1.12, 0.9], [0.3, 1.26, 0.92], 0.03, DARK, true);
  const joyBall = facetedRock(0.045, 0, 0xdc2626, { seed: 808, scaleY: 0.9 });
  joyBall.position.set(0.3, 1.28, 0.92);
  deck.add(joyBall);
  C(deck, 0.04, 0.045, 0.04, 8, 0xdc2626, 0.48, 1.13, 0.9);
  C(deck, 0.03, 0.03, 0.035, 8, 0x22c55e, 0.42, 1.13, 0.82);
  C(deck, 0.05, 0.06, 0.1, 8, 0xf97316, -0.56, 1.04, 0.98);
  // dek ekstensi depan bergeser sedikit + relnya
  const ext = new THREE.Group();
  ext.position.set(0, 0.02, 0.95);
  deck.add(ext);
  B(ext, 1.05, 0.06, 0.42, ORANGE, 0, 0.03, 0.21);
  for (const sx of [-1, 1]) {
    bar(ext, [sx * 0.5, 0.06, 0.4], [sx * 0.5, 0.9, 0.4], 0.04, YELLOW, true);
    bar(ext, [sx * 0.5, 0.9, 0.02], [sx * 0.5, 0.9, 0.4], 0.04, YELLOW, true);
  }
  bar(ext, [-0.5, 0.9, 0.4], [0.5, 0.9, 0.4], 0.04, YELLOW, true);

  const PERIOD = 11;
  a.seekTo = (t) => {
    const u = 0.5 - 0.5 * Math.cos((TAU / PERIOD) * t); // 0..1..0 mulus
    const theta = (12 + u * 11) * D2R; // sudut lengan 12..23 derajat
    const h = ARM_L * Math.sin(theta);
    const halfSpan = (ARM_L / 2) * Math.cos(theta);
    for (const arm of arms) {
      arm.mesh.position.set(arm.x, BASE_Y + (arm.level + 0.5) * h, 0);
      arm.mesh.rotation.x = -arm.dir * theta;
    }
    for (let lv = 0; lv < LEVELS; lv++) {
      centerPins[lv].position.y = BASE_Y + (lv + 0.5) * h;
    }
    for (let lv = 0; lv <= LEVELS; lv++) {
      const y = BASE_Y + lv * h;
      endPins[lv].front.position.set(0, y, halfSpan);
      endPins[lv].back.position.set(0, y, -halfSpan);
    }
    deck.position.y = BASE_Y + LEVELS * h + 0.08;
    ext.position.z = 0.95 + u * 0.12; // dek ekstensi ikut memanjang saat naik
    gate.rotation.y = Math.sin(t * 0.7) * 0.03;
    // silinder: pangkal sasis -> titik 62% lengan naik tingkat pertama
    const px = 0;
    const py = BASE_Y + 0.5 * h + Math.sin(theta) * ARM_L * 0.22;
    const pz = Math.cos(theta) * ARM_L * 0.22;
    liftCyl.aim([px, BASE_Y + 0.1, -0.55], [px, py, pz]);
  };
  a.seekTo(0);
  return a;
}

export const DETAIL_MACHINERY = {
  tower_crane: buildTowerCrane,
  excavator: buildExcavator,
  concrete_mixer_truck: buildMixerTruck,
  plate_compactor: buildPlateCompactor,
  scissor_lift: buildScissorLift,
};
