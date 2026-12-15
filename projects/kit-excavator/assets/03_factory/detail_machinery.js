// 03_factory/detail_machinery.js — Tahap B: builder pengganti detail+animasi
// 9 mesin pabrik utama. Orisinal prosedural, gaya Faceted 3D terrain,
// warna identitas + bbox native builder lama dipertahankan kurang lebih.
// seekTo(t) murni deterministik, loop mulus, gerak masuk akal secara fisika.

import * as THREE from 'three';
import {
  facetedBox, facetedCylinder, facetedCone, facetedRock,
  makeFacetedMesh, hashString, mulberry32,
} from '../../core/compat/faceted_builder.js';

const TAU = Math.PI * 2;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (k) => { k = clamp01(k); return k * k * (3 - 2 * k); };
const seg = (p, a, b) => smooth((p - a) / (b - a));          // progres eased antar-fase
const phase = (t, T) => ((t % T) + T) % T / T;
const mod = (a, n) => ((a % n) + n) % n;

// Palet identitas (dari builder lama) + pendukung
const C = {
  slate: 0x334155, slate2: 0x475569, dark: 0x1e293b, ink: 0x0f172a,
  steel: 0x94a3b8, steelLt: 0xcbd5e1, chrome: 0xe2e8f0,
  orange: 0xf97316, orangeDk: 0xea580c, yellow: 0xfacc15, amber: 0xf59e0b,
  blue: 0x1d4ed8, blue2: 0x0284c7, blue3: 0x3b82f6, sky: 0x38bdf8,
  white: 0xf8fafc, light: 0xe2e8f0, red: 0xdc2626, green: 0x22c55e,
  cyan: 0x22d3ee, cardboard: 0xb97f45, cardboardLt: 0xcf9a5c, tape: 0xd9c08a,
  brick: 0xa85b3f, brick2: 0x96502f, brick3: 0xb96a48,
};

/** Pabrik mesh ber-seed deterministik per aset. */
function kit(id) {
  let n = 0;
  const s = hashString(id);
  const o = () => ({ seed: s + (n++) * 13 });
  return {
    rng: mulberry32(s),
    B: (w, h, d, c, opts = {}) => facetedBox(w, h, d, c, { ...o(), ...opts }),
    Cyl: (rt, rb, h, sg, c, opts = {}) => facetedCylinder(rt, rb, h, sg, c, { ...o(), ...opts }),
    Cone: (r, h, sg, c, opts = {}) => facetedCone(r, h, sg, c, { ...o(), ...opts }),
    Rock: (r, det, c, opts = {}) => facetedRock(r, det, c, { ...o(), ...opts }),
    M: (geo, c, opts = {}) => makeFacetedMesh(geo, c, { ...o(), ...opts }),
  };
}

function grp(parent, x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
function put(parent, mesh, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  parent.add(mesh);
  return mesh;
}
function wrap(id) {
  const root = new THREE.Group();
  root.name = id;
  root.userData = { assetId: id, module: '03_factory', category: 'machinery' };
  return root;
}
const ret = (id, root, seekTo) => ({ id, module: '03_factory', category: 'machinery', root, seekTo });

/** Pipa/kabel lurus antar dua titik. */
function tube(k, parent, p1, p2, r, c, sg = 7) {
  const a = new THREE.Vector3(...p1), b = new THREE.Vector3(...p2);
  const dir = b.clone().sub(a), len = dir.length();
  const m = k.Cyl(r, r, len, sg, c);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  parent.add(m);
  return m;
}

/** Motor listrik bersirip, sumbu X lokal. */
function motorX(k, r, len, c = C.blue) {
  const g = new THREE.Group();
  put(g, k.Cyl(r, r, len, 10, c), 0, 0, 0, 0, 0, Math.PI / 2);
  for (let i = 0; i < 6; i++) {
    put(g, k.Cyl(r * 1.09, r * 1.09, len * 0.07, 10, c),
      -len * 0.36 + i * len * 0.145, 0, 0, 0, 0, Math.PI / 2);
  }
  put(g, k.Cyl(r * 0.72, r * 0.72, len * 0.16, 9, C.dark), -len * 0.56, 0, 0, 0, 0, Math.PI / 2);
  put(g, k.B(len * 0.34, r * 0.55, r * 1.05, C.dark), 0, r * 1.12, 0);       // terminal box
  put(g, k.Cyl(r * 0.2, r * 0.2, len * 0.22, 8, C.steel), len * 0.6, 0, 0, 0, 0, Math.PI / 2);
  return g;
}

/** Kotak kardus: badan, flap atas, strip tape, label barcode. Origin di tengah. */
function cardboardBox(k, w, h, d, { tape = true } = {}) {
  const g = new THREE.Group();
  put(g, k.B(w, h, d, C.cardboard), 0, 0, 0);
  put(g, k.B(w * 0.98, 0.016, d * 0.48, C.cardboardLt), 0, h / 2 + 0.008, -d * 0.25);
  put(g, k.B(w * 0.98, 0.016, d * 0.48, C.cardboardLt), 0, h / 2 + 0.008, d * 0.25);
  if (tape) put(g, k.B(w * 0.3, 0.012, d * 1.01, C.tape), 0, h / 2 + 0.02, 0);
  put(g, k.B(0.02, h * 0.42, d * 0.52, C.white), w / 2 + 0.006, 0.02, 0);   // label
  for (let i = 0; i < 4; i++) {
    put(g, k.B(0.012, h * 0.3, 0.018, C.ink), w / 2 + 0.014, 0.02, -d * 0.16 + i * d * 0.1);
  }
  put(g, k.B(w * 1.01, h * 0.1, d * 1.01, C.cardboardLt), 0, -h * 0.38, 0); // sabuk bawah
  return g;
}

/** Panel kontrol: kotak + layar emissive + tombol + e-stop. Menghadap +Z lokal. */
function controlPanel(k, w, h) {
  const g = new THREE.Group();
  put(g, k.B(w, h, 0.09, C.slate), 0, 0, 0);
  const screen = put(g, k.B(w * 0.72, h * 0.42, 0.02, 0x164e63,
    { emissive: 0x0891b2, emissiveIntensity: 0.75 }), 0, h * 0.2, 0.055);
  const btnCols = [C.green, C.amber, C.blue3];
  btnCols.forEach((c, i) => {
    put(g, k.Cyl(0.026, 0.026, 0.03, 9, c, { emissive: c, emissiveIntensity: 0.35 }),
      -w * 0.28 + i * w * 0.24, -h * 0.18, 0.06, Math.PI / 2);
  });
  put(g, k.Cyl(0.045, 0.05, 0.035, 10, C.yellow), w * 0.32, -h * 0.18, 0.055, Math.PI / 2);
  put(g, k.Cyl(0.034, 0.034, 0.04, 10, C.red), w * 0.32, -h * 0.18, 0.075, Math.PI / 2); // e-stop
  g.userData.screen = screen;
  return g;
}

/** Lingkaran baut heksagonal di bidang XZ. */
function boltRing(k, parent, radius, y, count, br = 0.028) {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * TAU;
    put(parent, k.Cyl(br, br, br * 1.1, 6, C.dark), Math.cos(a) * radius, y, Math.sin(a) * radius);
  }
}

/** Roller sumbu X lokal dengan garis penanda agar putaran terbaca. Putar group.rotation.x. */
function rollerX(k, len, r, c = C.steel, rInner = null) {
  const g = new THREE.Group();
  put(g, k.Cyl(rInner ?? r, r, len, 11, c), 0, 0, 0, 0, 0, Math.PI / 2);
  put(g, k.B(len * 0.94, 0.012, r * 0.85, C.dark), 0, r * 0.98, 0);
  put(g, k.Cyl(r * 0.34, r * 0.34, len + 0.09, 8, C.slate2), 0, 0, 0, 0, 0, Math.PI / 2);
  return g;
}

/** Kaki conveyor: pasangan tiang + tapak + palang silang. */
function legPair(k, parent, x, z, topY, ry = 0) {
  const g = grp(parent, 0, 0, 0);
  g.rotation.y = ry;
  const h = topY - 0.04;
  for (const sx of [-x, x]) {
    put(g, k.B(0.07, h, 0.07, C.slate2), sx, h / 2 + 0.03, z);
    put(g, k.B(0.19, 0.03, 0.19, C.slate), sx, 0.015, z);
    put(g, k.Cyl(0.022, 0.022, 0.07, 8, C.steel), sx, 0.05, z);
  }
  put(g, k.B(x * 2, 0.06, 0.055, C.slate2), 0, 0.2, z);
  return g;
}

/* ================================================================
   1. conveyor_straight — rangka kaki, roller, belt berusuk, motor,
      rel samping, kardus berjalan lalu jatuh di ujung.
   Native: 0.85 × ~0.9 × 2.8, belt di y≈0.90, warna slate.
   ================================================================ */
function conveyor_straight() {
  const id = 'conveyor_straight', k = kit(id), root = wrap(id);
  const V = 0.56, TRAVEL = 3.36;               // perioda kotak = 6 dtk pas
  // rangka samping + ujung
  for (const sx of [-0.395, 0.395]) {
    put(root, k.B(0.07, 0.13, 2.8, C.slate), sx, 0.735, 0);
    put(root, k.B(0.09, 0.035, 2.8, C.slate2), sx, 0.815, 0);
  }
  for (const sz of [-1.38, 1.38]) put(root, k.B(0.8, 0.16, 0.06, C.slate), 0, 0.76, sz);
  for (const z of [-1.15, 0, 1.15]) {
    legPair(k, root, 0.36, z, 0.72);
    put(root, k.B(0.72, 0.06, 0.06, C.slate), 0, 0.66, z);
  }
  for (const sx of [-0.36, 0.36]) {            // brace memanjang + diagonal
    put(root, k.B(0.045, 0.045, 2.3, C.slate2), sx, 0.24, 0);
    tube(k, root, [sx, 0.1, -1.15], [sx, 0.62, 0], 0.02, C.slate2);
    tube(k, root, [sx, 0.62, 0], [sx, 0.1, 1.15], 0.02, C.slate2);
  }
  // belt + rusuk bergerak
  put(root, k.B(0.6, 0.03, 2.74, C.dark), 0, 0.885, 0);
  const ribs = [];
  for (let i = 0; i < 12; i++) ribs.push(put(root, k.B(0.58, 0.014, 0.055, C.slate2), 0, 0.906, 0));
  // roller + drum ujung
  const rollers = [];
  for (let i = 0; i < 13; i++) {
    const r = rollerX(k, 0.78, 0.0486);
    r.position.set(0, 0.845, -1.26 + i * 0.21);
    root.add(r); rollers.push(r);
  }
  const drums = [];
  for (const sz of [-1.33, 1.33]) {
    const d = rollerX(k, 0.66, 0.089, C.slate2);
    d.position.set(0, 0.815, sz);
    root.add(d); drums.push(d);
  }
  // motor + gearbox + pelindung rantai di bawah ujung keluar
  const motor = motorX(k, 0.13, 0.44);
  motor.position.set(-0.05, 0.47, 1.02);
  root.add(motor);
  put(root, k.B(0.24, 0.26, 0.26, C.slate), 0.28, 0.5, 1.02);
  put(root, k.B(0.045, 0.42, 0.55, C.amber), 0.44, 0.66, 1.16);
  tube(k, root, [-0.05, 0.6, 1.02], [-0.36, 0.42, 1.15], 0.018, C.ink);
  put(root, k.B(0.16, 0.2, 0.08, C.slate), -0.38, 0.45, 1.15);
  // rel pemandu samping
  for (const sx of [-0.37, 0.37]) {
    put(root, k.Cyl(0.016, 0.016, 2.66, 8, C.chrome), sx, 1.1, 0, Math.PI / 2);
    for (const z of [-1.2, -0.4, 0.4, 1.2]) {
      put(root, k.Cyl(0.014, 0.014, 0.24, 7, C.steel), sx, 0.98, z);
    }
    tube(k, root, [sx, 1.1, -1.33], [sx, 0.95, -1.45], 0.016, C.chrome);
    tube(k, root, [sx, 1.1, 1.33], [sx, 0.95, 1.45], 0.016, C.chrome);
  }
  // ramp masuk
  put(root, k.B(0.6, 0.03, 0.42, C.slate2), 0, 0.865, -1.52, -0.16);
  // kardus berjalan
  const boxes = [cardboardBox(k, 0.42, 0.34, 0.42), cardboardBox(k, 0.42, 0.34, 0.42)];
  boxes.forEach((b) => root.add(b));
  const seekTo = (t) => {
    const travel = t * V;
    const off = mod(travel, 0.28);
    ribs.forEach((rib, i) => {
      rib.position.z = -1.54 + i * 0.28 + off;
      rib.visible = rib.position.z < 1.38;
    });
    const ang = travel / 0.0486;
    rollers.forEach((r) => { r.rotation.x = ang; });
    drums.forEach((d) => { d.rotation.x = travel / 0.089; });
    boxes.forEach((b, i) => {
      const z = -TRAVEL / 2 + mod(travel + i * TRAVEL / 2, TRAVEL);
      let y = 1.075, tilt = 0;
      if (z < -1.4) { y += (-1.4 - z) * 0.16; tilt = -0.16; }        // meluncur turun ramp
      if (z > 1.42) { const dz = z - 1.42; y = Math.max(0.18, y - 13 * dz * dz); tilt = dz * 2.4; }
      b.position.set(0, y, z);
      b.rotation.x = tilt;
      b.visible = z > -1.62 && z < 1.67;
    });
  };
  seekTo(0);
  return ret(id, root, seekTo);
}

/* ================================================================
   2. conveyor_curved — segmen lengkung 90°, roller kerucut, belt
      melengkung, kaki, motor; kardus mengikuti lengkung.
   Native: busur R1.2 dari (0,0) ke (-1.2,1.2), belt y≈0.86 (FLOATING:
      posisi native dipertahankan, kaki turun ke lantai).
   ================================================================ */
function conveyor_curved() {
  const id = 'conveyor_curved', k = kit(id), root = wrap(id);
  const R = 1.2, CX = -1.2;
  const pt = (a, r = R) => [CX + Math.cos(a) * r, Math.sin(a) * r];
  const OMEGA = 0.42, ARC = 2.52;              // perioda kotak 6 dtk, rusuk pas
  // rangka segmen + kanal samping mengikuti busur
  for (let i = 0; i < 9; i++) {
    const a = ((i + 0.5) / 9) * Math.PI / 2, [x, z] = pt(a);
    put(root, k.B(0.82, 0.13, 0.32, C.slate), x, 0.72, z, 0, -a);
  }
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12) * Math.PI / 2;
    for (const rr of [R - 0.39, R + 0.39]) {
      const [x, z] = pt(a, rr);
      put(root, k.B(0.06, 0.17, 0.36, C.slate), x, 0.775, z, 0, -a);
    }
    const [bx, bz] = pt(a);                    // belt melengkung tersegmen
    put(root, k.B(0.6, 0.028, 0.34, C.dark), bx, 0.885, bz, 0, -a);
  }
  // roller kerucut radial (kecil di dalam, besar di luar)
  const rollers = [];
  for (let i = 0; i < 11; i++) {
    const a = (i / 10) * Math.PI / 2, [x, z] = pt(a);
    const holder = grp(root, x, 0.845, z);
    holder.rotation.y = -a;
    const r = rollerX(k, 0.78, 0.056, C.steel, 0.03);
    holder.add(r); rollers.push(r);
  }
  const ribs = [];
  for (let i = 0; i < 12; i++) ribs.push(put(root, k.B(0.58, 0.014, 0.055, C.slate2), 0, 0.906, 0));
  // kaki di tiga titik busur
  for (const a of [0.16, 0.785, 1.41]) {
    const [x, z] = pt(a);
    const holder = grp(root, x, 0, z);
    holder.rotation.y = -a;
    legPair(k, holder, 0.34, 0, 0.7);
    put(holder, k.B(0.72, 0.06, 0.06, C.slate), 0, 0.64, 0);
  }
  // motor di bawah tengah busur, sumbu radial
  const [mx, mz] = pt(0.785);
  const mHolder = grp(root, mx, 0.45, mz);
  mHolder.rotation.y = -0.785;
  const motor = motorX(k, 0.12, 0.4);
  mHolder.add(motor);
  put(mHolder, k.B(0.22, 0.24, 0.24, C.slate), 0.3, 0.03, 0);
  put(mHolder, k.B(0.045, 0.4, 0.5, C.amber), 0.44, 0.2, 0);
  // rel pemandu melengkung tersegmen
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12) * Math.PI / 2;
    for (const rr of [R - 0.36, R + 0.36]) {
      const [x, z] = pt(a, rr);
      const holder = grp(root, x, 1.09, z);
      holder.rotation.y = -a;
      put(holder, k.Cyl(0.016, 0.016, 0.36, 8, C.chrome), 0, 0, 0, Math.PI / 2);
    }
  }
  for (const a of [0.1, 0.55, 1.0, 1.47]) {
    for (const rr of [R - 0.36, R + 0.36]) {
      const [x, z] = pt(a, rr);
      put(root, k.Cyl(0.014, 0.014, 0.24, 7, C.steel), x, 0.97, z);
    }
  }
  const boxes = [cardboardBox(k, 0.42, 0.34, 0.42), cardboardBox(k, 0.42, 0.34, 0.42)];
  boxes.forEach((b) => root.add(b));
  const seekTo = (t) => {
    const travel = t * OMEGA;
    rollers.forEach((r) => { r.rotation.x = (travel * R) / 0.0437; });
    ribs.forEach((rib, i) => {
      const a = -0.475 + mod(travel + i * 0.21, ARC);
      const [x, z] = pt(a);
      rib.position.set(x, 0.906, z);
      rib.rotation.y = -a;
      rib.visible = a > 0.02 && a < Math.PI / 2 - 0.02;
    });
    boxes.forEach((b, i) => {
      const a = -ARC / 2 + Math.PI / 4 + mod(travel + i * ARC / 2, ARC);
      const [x, z] = pt(a);
      let y = 1.075, tilt = 0;
      const over = a - Math.PI / 2;
      // lantai jatuh: pusat kotak berhenti di 0,27 (setengah tinggi 0,17 +
      // sudut miring tilt) supaya vertex tidak tembus tanah (QC Tahap D)
      if (over > 0.16) { const d = (over - 0.16) * R; y = Math.max(0.27, y - 13 * d * d); tilt = d * 2.4; }
      b.position.set(x, y, z);
      b.rotation.set(0, -a, 0);
      b.rotateX(tilt);
      b.visible = a > -0.36 && a < Math.PI / 2 + 0.38;
    });
  };
  seekTo(0);
  return ret(id, root, seekTo);
}

/* ================================================================
   3. robotic_arm_6axis — pedestal berbaut, sendi silinder beneran
      (pinggang/bahu/siku/pergelangan), kabel, gripper dua rahang.
      Pick-and-place IK 2-link antar dua stasiun, kotak ikut gripper.
   Native: pedestal r0.44, oranye/putih, tinggi ±1.7.
   ================================================================ */
function robotic_arm_6axis() {
  const id = 'robotic_arm_6axis', k = kit(id), root = wrap(id);
  // alas + pedestal
  put(root, k.Cyl(0.47, 0.5, 0.07, 12, C.slate), 0, 0.035, 0);
  boltRing(k, root, 0.41, 0.085, 8, 0.03);
  put(root, k.Cyl(0.3, 0.39, 0.36, 11, C.slate2), 0, 0.25, 0);
  put(root, k.Cyl(0.32, 0.32, 0.06, 11, C.orangeDk), 0, 0.45, 0);
  const ring = put(root, k.M(new THREE.TorusGeometry(0.74, 0.016, 6, 40), C.yellow), 0, 0.012, 0, Math.PI / 2);
  ring.scale.y = 1;
  // stasiun pick/place
  const PHI = 0.65, SR = 0.62;
  const stationPos = (phi) => [SR * Math.sin(phi), SR * Math.cos(phi)];
  for (const phi of [-PHI, PHI]) {
    const [x, z] = stationPos(phi);
    const pad = grp(root, x, 0, z);
    pad.rotation.y = phi;
    put(pad, k.B(0.4, 0.06, 0.4, C.slate), 0, 0.03, 0);
    put(pad, k.B(0.42, 0.02, 0.05, C.yellow), 0, 0.045, 0.19);
    for (const sx of [-0.16, 0.16]) put(pad, k.B(0.04, 0.14, 0.04, C.slate2), sx, 0.13, -0.17);
  }
  // pinggang (waist)
  const waist = grp(root, 0, 0.48, 0);
  put(waist, k.Cyl(0.27, 0.3, 0.14, 11, C.orange), 0, 0.05, 0);          // cakram pinggang
  put(waist, k.B(0.44, 0.34, 0.44, C.orange), 0, 0.24, -0.03);           // turret
  put(waist, k.B(0.36, 0.26, 0.1, C.dark), 0, 0.22, -0.29);              // counterweight
  put(waist, k.B(0.3, 0.05, 0.3, C.orangeDk), 0, 0.435, -0.03);
  const beacon = put(waist, k.Cyl(0.035, 0.045, 0.09, 9, C.amber,
    { emissive: 0xf59e0b, emissiveIntensity: 0.8 }), 0.16, 0.5, -0.16);
  // bahu
  const SHOULDER_Y = 0.3, L1 = 0.76, L2 = 0.64;                          // waist lokal / panjang link
  const shoulder = grp(waist, 0, SHOULDER_Y, 0.02);
  put(shoulder, k.Cyl(0.17, 0.17, 0.34, 12, C.dark), 0, 0, 0, 0, 0, Math.PI / 2);
  for (const sx of [-0.19, 0.19]) {
    put(shoulder, k.Cyl(0.11, 0.11, 0.05, 11, C.orangeDk), sx, 0, 0, 0, 0, Math.PI / 2);
  }
  const shMotor = motorX(k, 0.09, 0.2, C.slate);
  shMotor.position.set(0.3, 0, 0);
  shoulder.add(shMotor);
  // lengan atas (berlekuk: pangkal lebar, ujung ramping) — TIDAK ikut putar motor
  const upper = grp(shoulder, 0, 0, 0);
  put(upper, k.B(0.24, 0.5, 0.3, C.orange), 0, 0.22, 0);
  put(upper, k.B(0.19, 0.42, 0.24, C.orange), 0, 0.58, 0.01);
  put(upper, k.B(0.2, 0.3, 0.02, C.white), 0, 0.3, 0.16);                // panel putih
  tube(k, upper, [0, 0.02, -0.19], [0, 0.72, -0.16], 0.032, C.ink);      // kabel punggung
  put(upper, k.M(new THREE.TorusGeometry(0.13, 0.03, 6, 12, Math.PI), C.ink), 0, 0.74, -0.1, 0, Math.PI / 2, 0);
  // siku
  const elbow = grp(upper, 0, L1, 0);
  put(elbow, k.Cyl(0.14, 0.14, 0.28, 12, C.dark), 0, 0, 0, 0, 0, Math.PI / 2);
  for (const sx of [-0.16, 0.16]) {
    put(elbow, k.Cyl(0.09, 0.09, 0.045, 11, C.orangeDk), sx, 0, 0, 0, 0, Math.PI / 2);
  }
  const elMotor = motorX(k, 0.075, 0.16, C.slate);
  elMotor.position.set(-0.25, 0, 0);
  elbow.add(elMotor);
  // lengan bawah putih
  const fore = grp(elbow, 0, 0, 0);
  put(fore, k.B(0.17, 0.52, 0.21, C.white), 0, 0.26, 0);
  put(fore, k.B(0.14, 0.3, 0.17, C.white), 0, 0.52, 0);
  put(fore, k.B(0.18, 0.09, 0.22, C.orange), 0, 0.1, 0);                 // band oranye
  tube(k, fore, [0, 0.02, -0.14], [0, 0.6, -0.11], 0.026, C.ink);
  // pergelangan + gripper (tool memanjang +Y lokal)
  const wrist = grp(fore, 0, L2, 0);
  put(wrist, k.Cyl(0.1, 0.1, 0.2, 11, C.dark), 0, 0, 0, 0, 0, Math.PI / 2);
  const tool = grp(wrist, 0, 0, 0);
  put(tool, k.Cyl(0.085, 0.095, 0.09, 11, C.orangeDk), 0, 0.06, 0);       // flange
  boltRing(k, tool, 0.065, 0.11, 6, 0.014);
  put(tool, k.B(0.2, 0.07, 0.13, C.slate), 0, 0.145, 0);                 // palm
  const fingers = [];
  for (const sgn of [-1, 1]) {
    const f = grp(tool, sgn * 0.17, 0.18, 0);
    put(f, k.B(0.035, 0.17, 0.06, C.steel), 0, 0.075, 0);
    put(f, k.B(0.075, 0.035, 0.06, C.steel), -sgn * 0.02, 0.165, 0);     // ujung rahang masuk
    put(f, k.B(0.02, 0.1, 0.065, C.ink), -sgn * 0.026, 0.08, 0);         // bantalan karet
    fingers.push(f);
  }
  const box = cardboardBox(k, 0.28, 0.28, 0.28);
  root.add(box);
  // keyframe pick-and-place: [fase, azimuth, radius, tinggi grip, grip]
  const half = (from, to) => [
    [0.0, from, SR, 0.88, 0], [0.08, from, SR, 0.32, 0], [0.13, from, SR, 0.32, 1],
    [0.2, from, 0.58, 0.95, 1], [0.31, to, 0.58, 0.95, 1], [0.38, to, SR, 0.32, 1],
    [0.43, to, SR, 0.32, 0], [0.5, to, SR, 0.88, 0],
  ];
  const keys = [...half(-PHI, PHI), ...half(PHI, -PHI).slice(1).map(
    ([p, phi, r, y, g]) => [p + 0.5, phi, r, y, g])];
  const T = 8;
  const seekTo = (t) => {
    const p = phase(t, T);
    let i = 0;
    while (i < keys.length - 1 && keys[i + 1][0] <= p) i++;
    const a = keys[i], b = keys[(i + 1) % keys.length];
    const span = (b[0] > a[0] ? b[0] : b[0] + 1) - a[0];
    const kk = smooth((p - a[0]) / span);
    const phi = lerp(a[1], b[1], kk), r = lerp(a[2], b[2], kk);
    const gy = lerp(a[3], b[3], kk), grip = lerp(a[4], b[4], kk);
    // IK 2-link: target pergelangan 0.24 di atas titik grip
    const wy = gy + 0.24, sy = 0.48 + SHOULDER_Y;
    const dy = wy - sy, d = Math.min(Math.hypot(r, dy), L1 + L2 - 0.01);
    const alpha = Math.atan2(r, dy);
    const gamma = Math.acos(Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)));
    const beta = Math.acos(Math.min(1, Math.max(-1, (L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2))));
    const th1 = alpha - gamma, th2 = Math.PI - beta;
    waist.rotation.y = phi;
    upper.rotation.x = th1;
    fore.rotation.x = th2;
    tool.rotation.x = Math.PI - (th1 + th2);                              // jari selalu vertikal
    const jaw = lerp(0.185, 0.155, grip);
    fingers[0].position.x = -jaw;
    fingers[1].position.x = jaw;
    beacon.material.emissiveIntensity = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(TAU * p * 8));
    if (grip > 0.5) {                                                     // kotak terpegang
      box.position.set(r * Math.sin(phi), gy - 0.12, r * Math.cos(phi));
      box.rotation.y = phi;
    } else {                                                              // kotak di stasiun
      const atB = (p < 0.5 && p > 0.3) || (p >= 0.5 && p < 0.8);
      const [x, z] = stationPos(atB ? PHI : -PHI);
      box.position.set(x, 0.2, z);
      box.rotation.y = atB ? PHI : -PHI;
    }
  };
  seekTo(0);
  return ret(id, root, seekTo);
}

/* ================================================================
   4. hydraulic_stamping_press — rangka portal belakang, silinder
      hidrolik + rod, ram + die, bolster, panel, tirai cahaya.
      Ram menekan lembaran (dome terbentuk), lembaran keluar ke bin.
   Native: 1.4 × 2.5 × 1.3, biru + ram kuning.
   ================================================================ */
function hydraulic_stamping_press() {
  const id = 'hydraulic_stamping_press', k = kit(id), root = wrap(id);
  // alas + kolom belakang + crown (C-frame terbuka ke depan/samping)
  put(root, k.B(1.4, 0.22, 1.3, C.blue), 0, 0.11, 0);
  put(root, k.B(1.46, 0.07, 1.36, C.dark), 0, 0.035, 0);
  for (const sx of [-0.52, 0.52]) {
    put(root, k.B(0.34, 2.28, 0.42, C.blue), sx, 1.36, -0.42);
    put(root, k.B(0.12, 1.25, 0.44, C.blue), sx * 1.19, 1.62, -0.28);    // pipi samping belakang
    put(root, k.B(0.06, 1.7, 0.05, C.steel), sx, 1.35, -0.19);           // rel pemandu ram
  }
  put(root, k.B(1.4, 0.5, 0.82, C.blue), 0, 2.25, -0.18);                // crown
  put(root, k.B(1.42, 0.08, 0.86, C.dark), 0, 2.52, -0.18);
  put(root, k.B(0.7, 0.16, 0.03, C.yellow), 0, 2.32, 0.24);              // papan nama
  // bolster + die bawah + pin pemandu
  put(root, k.B(0.82, 0.66, 0.82, C.slate), 0, 0.55, 0.12);
  put(root, k.B(1.05, 0.16, 1.0, C.slate2), 0, 0.94, 0.12);
  for (let i = -1; i <= 1; i++) put(root, k.B(0.95, 0.015, 0.045, C.ink), 0, 1.025, 0.12 + i * 0.3);
  put(root, k.B(0.62, 0.12, 0.58, C.steel), 0, 1.08, 0.18);              // die bawah, atas y1.14
  put(root, k.B(0.44, 0.03, 0.4, C.dark), 0, 1.15, 0.18);                // rongga die
  for (const sx of [-0.26, 0.26]) for (const sz of [-0.04, 0.4]) {
    put(root, k.Cyl(0.022, 0.022, 0.16, 8, C.chrome), sx, 1.2, sz);
  }
  // roller umpan kiri/kanan setinggi die
  for (const sx of [-0.8, 0.8]) {
    put(root, k.B(0.34, 0.05, 0.08, C.slate), sx * 0.82, 0.98, 0.18);
    const fr = rollerX(k, 0.5, 0.05, C.steel);
    fr.rotation.y = Math.PI / 2;
    fr.position.set(sx, 1.09, 0.18);
    root.add(fr);
  }
  // silinder hidrolik di crown depan + rod krom (panjang berubah)
  put(root, k.Cyl(0.24, 0.24, 0.56, 13, C.slate), 0, 2.24, 0.18);
  put(root, k.Cyl(0.27, 0.27, 0.09, 13, C.dark), 0, 2.5, 0.18);
  put(root, k.Cyl(0.27, 0.27, 0.09, 13, C.dark), 0, 1.98, 0.18);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + 0.4;
    put(root, k.Cyl(0.018, 0.018, 0.6, 7, C.steel), Math.cos(a) * 0.26, 2.24, 0.18 + Math.sin(a) * 0.26);
  }
  const rod = put(root, k.Cyl(0.1, 0.1, 1, 11, C.chrome), 0, 1.9, 0.18);
  tube(k, root, [0.16, 2.48, 0.1], [0.55, 2.3, -0.35], 0.03, C.ink);    // selang hidrolik
  tube(k, root, [-0.16, 2.48, 0.1], [-0.55, 2.3, -0.35], 0.03, C.ink);
  put(root, k.B(0.34, 0.4, 0.3, C.slate), 0.5, 1.95, -0.42);             // manifold
  const gauge = put(root, k.Cyl(0.06, 0.06, 0.03, 11, C.white), 0.5, 2.2, -0.26, Math.PI / 2);
  put(root, k.B(0.012, 0.045, 0.012, C.red), 0.5, 2.21, -0.24, 0, 0, -0.7);
  // ram + die atas
  const ram = grp(root, 0, 1.82, 0.18);
  put(ram, k.B(0.95, 0.38, 0.85, C.yellow), 0, 0, 0);
  put(ram, k.B(0.97, 0.07, 0.87, C.dark), 0, -0.16, 0);
  put(ram, k.B(0.62, 0.12, 0.58, C.steel), 0, -0.25, 0);                 // die atas
  put(ram, k.B(0.4, 0.05, 0.36, C.slate2), 0, -0.335, 0);                // punch
  for (const sx of [-0.52, 0.52]) put(ram, k.B(0.1, 0.3, 0.3, C.dark), sx, 0.05, -0.3);
  put(ram, k.B(0.3, 0.1, 0.3, C.dark), 0, 0.24, 0);                      // lug rod
  // lembaran + dome hasil stamping
  const sheet = grp(root, -0.95, 1.165, 0.18);
  put(sheet, k.B(0.72, 0.025, 0.46, C.steelLt), 0, 0, 0);
  const dome = put(sheet, k.B(0.36, 0.07, 0.28, C.steel), 0, 0.03, 0);
  put(sheet, k.Cyl(0.045, 0.045, 0.03, 10, C.dark), -0.26, 0.005, 0);
  put(sheet, k.Cyl(0.045, 0.045, 0.03, 10, C.dark), 0.26, 0.005, 0);
  // bin part di kanan
  const bin = grp(root, 1.02, 0, 0.18);
  put(bin, k.B(0.52, 0.05, 0.62, C.slate2), 0, 0.28, 0);
  for (const [x, z, w, d] of [[-0.24, 0, 0.04, 0.62], [0.24, 0, 0.04, 0.62],
    [0, -0.29, 0.52, 0.04], [0, 0.29, 0.52, 0.04]]) {
    put(bin, k.B(w, 0.55, d, C.slate), x, 0.55, z);
  }
  for (const sx of [-0.2, 0.2]) for (const sz of [-0.24, 0.24]) {
    put(bin, k.B(0.05, 0.28, 0.05, C.dark), sx, 0.14, sz);
  }
  // tirai cahaya keselamatan di depan
  const curtainDots = [];
  for (const sx of [-0.66, 0.66]) {
    put(root, k.B(0.07, 1.55, 0.07, C.yellow), sx, 0.78, 0.64);
    put(root, k.B(0.16, 0.04, 0.16, C.dark), sx, 0.02, 0.64);
    for (let i = 0; i < 7; i++) {
      curtainDots.push(put(root, k.B(0.03, 0.03, 0.03, C.red,
        { emissive: 0xdc2626, emissiveIntensity: 1.1 }), sx * 0.94, 0.45 + i * 0.17, 0.64));
    }
  }
  put(root, k.B(1.26, 1.05, 0.012, C.red,
    { transparent: true, opacity: 0.07, emissive: 0xdc2626, emissiveIntensity: 0.5,
      castShadow: false }), 0, 0.98, 0.64);
  // panel kontrol di tiang kanan depan
  put(root, k.Cyl(0.03, 0.03, 1.05, 8, C.slate2), 0.8, 0.53, 0.52);
  const panel = controlPanel(k, 0.4, 0.52);
  panel.position.set(0.8, 1.32, 0.52);
  panel.rotation.set(-0.18, 0.35, 0);
  root.add(panel);
  const T = 4.6;
  const seekTo = (t) => {
    const p = phase(t, T);
    // ram: turun cepat, dwell tekan, naik
    let stroke;
    if (p < 0.2) stroke = 0;
    else if (p < 0.36) { const kk = (p - 0.2) / 0.16; stroke = kk * kk; }
    else if (p < 0.46) stroke = 1;
    else if (p < 0.62) stroke = 1 - seg(p, 0.46, 0.62);
    else stroke = 0;
    const ramY = lerp(1.82, 1.5, stroke);                                 // punch menyentuh lembaran
    ram.position.y = ramY;
    const rodTop = 2.06, rodBot = ramY + 0.27;
    rod.scale.y = Math.max(0.03, rodTop - rodBot);
    rod.position.y = (rodTop + rodBot) / 2;
    // lembaran: masuk kiri, ditekan, keluar kanan, jatuh ke bin
    let sx, sy = 1.165, tilt = 0;
    if (p < 0.16) sx = lerp(-0.95, 0, seg(p, 0, 0.16));
    else if (p < 0.62) sx = 0;
    else if (p < 0.8) sx = lerp(0, 1.0, seg(p, 0.62, 0.8));
    else if (p < 0.9) {
      const kk = (p - 0.8) / 0.1;
      sx = 1.0; sy = 1.165 - 0.72 * kk * kk; tilt = kk * 0.5;
    } else { sx = -0.95; }
    sheet.position.set(sx, sy, 0.18);
    sheet.rotation.z = -tilt;
    sheet.visible = p < 0.9;
    const formed = p < 0.34 ? 0.12 : p < 0.44 ? lerp(0.12, 1, seg(p, 0.34, 0.44)) : 1;
    dome.scale.y = p >= 0.9 ? 0.12 : formed;
    dome.position.y = 0.012 + 0.035 * dome.scale.y;
    const pulse = 0.85 + 0.35 * Math.sin(TAU * p * 6);
    curtainDots.forEach((d) => { d.material.emissiveIntensity = pulse; });
    gauge.material.emissiveIntensity = 0;
  };
  seekTo(0);
  return ret(id, root, seekTo);
}

/* ================================================================
   5. injection_molding_machine — unit clamp (platen + tie bar +
      mold dua belah + toggle), unit injeksi (barrel + hopper +
      motor), alas, panel. Mold tutup-buka, part jatuh ke chute.
   Native: 1.1 × ~1.7 × 3.4, biru/oranye.
   ================================================================ */
function injection_molding_machine() {
  const id = 'injection_molding_machine', k = kit(id), root = wrap(id);
  const MY = 1.18;                                                        // sumbu mold
  // alas kabinet + kaki + pintu panel
  put(root, k.B(1.05, 0.66, 3.3, C.blue2), 0, 0.42, 0);
  put(root, k.B(1.1, 0.08, 3.36, C.dark), 0, 0.79, 0);
  for (const sx of [-0.42, 0.42]) for (const sz of [-1.45, 1.45]) {
    put(root, k.Cyl(0.09, 0.11, 0.1, 9, C.dark), sx, 0.05, sz);
  }
  for (const sx of [-0.535, 0.535]) {
    for (let i = 0; i < 3; i++) {
      put(root, k.B(0.02, 0.46, 0.9, C.blue), sx, 0.42, -1.05 + i * 1.05);
      put(root, k.B(0.03, 0.04, 0.22, C.dark), sx * 1.01, 0.55, -0.7 + i * 1.05);
    }
  }
  for (const sx of [-0.3, 0.3]) put(root, k.B(0.07, 0.05, 1.5, C.steel), sx, 0.86, 0.95); // rel clamp
  // platen tetap + mold A
  put(root, k.B(0.92, 1.0, 0.2, C.orange), 0, MY, 0.42);
  put(root, k.B(0.56, 0.56, 0.18, C.steel), 0, MY, 0.61);
  put(root, k.B(0.4, 0.4, 0.025, C.slate2), 0, MY, 0.705);
  put(root, k.Cyl(0.07, 0.07, 0.04, 11, C.dark), 0, MY, 0.71, Math.PI / 2);
  // platen ujung + tie bar
  put(root, k.B(0.92, 1.0, 0.16, C.slate), 0, MY, 1.58);
  for (const sx of [-0.37, 0.37]) for (const sy of [MY - 0.37, MY + 0.37]) {
    put(root, k.Cyl(0.035, 0.035, 1.3, 9, C.chrome), sx, sy, 1.0, Math.PI / 2);
    put(root, k.Cyl(0.06, 0.06, 0.06, 6, C.dark), sx, sy, 1.68, Math.PI / 2);
    put(root, k.Cyl(0.06, 0.06, 0.06, 6, C.dark), sx, sy, 0.3, Math.PI / 2);
  }
  // platen bergerak + mold B + ejector
  const moving = grp(root, 0, MY, 1.38);
  put(moving, k.B(0.92, 1.0, 0.2, C.orange), 0, 0, 0);
  put(moving, k.B(0.56, 0.56, 0.18, C.steel), 0, 0, -0.19);
  put(moving, k.B(0.4, 0.4, 0.025, C.slate2), 0, 0, -0.285);
  put(moving, k.B(0.7, 0.14, 0.3, C.slate), 0, -0.56, 0);                // sepatu rel
  const ejector = grp(moving, 0, 0, -0.28);
  for (const sx of [-0.13, 0.13]) for (const sy of [-0.13, 0.13]) {
    put(ejector, k.Cyl(0.016, 0.016, 0.16, 7, C.chrome), sx, sy, -0.06, Math.PI / 2);
  }
  // toggle clamp: dua batang menyilang tiap sisi (diperbarui di seekTo)
  const links = [];
  for (const sx of [-0.31, 0.31]) {
    for (let j = 0; j < 2; j++) {
      const bar = put(root, k.B(0.06, 1, 0.045, C.slate2), sx, MY, 1.3);
      links.push({ bar, sx, flip: j === 0 ? 1 : -1 });
    }
    const pin = put(root, k.Cyl(0.05, 0.05, 0.09, 9, C.dark), sx, MY, 1.3, 0, 0, Math.PI / 2);
    links.push({ pin, sx, flip: 0 });
  }
  // guard transparan zona clamp
  for (const sx of [-0.56, 0.56]) {
    put(root, k.B(0.02, 0.95, 1.15, C.amber,
      { transparent: true, opacity: 0.14, castShadow: false }), sx, MY, 1.02);
    put(root, k.B(0.045, 1.0, 0.045, C.yellow), sx, MY, 0.46);
    put(root, k.B(0.045, 1.0, 0.045, C.yellow), sx, MY, 1.58);
    put(root, k.B(0.045, 0.045, 1.16, C.yellow), sx, MY + 0.5, 1.02);
  }
  // unit injeksi: kereta, barrel + heater band, nozzle
  const carriage = grp(root, 0, 0, 0);
  put(carriage, k.B(0.7, 0.16, 1.7, C.slate), 0, 0.92, -0.75);
  put(carriage, k.Cyl(0.17, 0.17, 1.5, 12, C.steel), 0, MY, -0.55, Math.PI / 2);
  for (let i = 0; i < 5; i++) {
    put(carriage, k.Cyl(0.192, 0.192, 0.1, 12, i % 2 ? C.slate2 : C.orangeDk),
      0, MY, -1.12 + i * 0.28, Math.PI / 2);
  }
  put(carriage, k.Cone(0.11, 0.22, 11, C.steel), 0, MY, 0.28, Math.PI / 2); // nozzle
  put(carriage, k.B(0.4, 0.3, 0.3, C.slate2), 0, 1.0, -1.28);            // blok screw
  // hopper + tutup + sight glass
  put(carriage, k.Cyl(0.09, 0.09, 0.18, 10, C.steel), 0, 1.42, -0.95);
  put(carriage, k.Cone(0.31, 0.44, 11, C.light), 0, 1.68, -0.95, Math.PI);
  put(carriage, k.Cyl(0.33, 0.33, 0.06, 11, C.slate2), 0, 1.93, -0.95);
  put(carriage, k.B(0.16, 0.05, 0.05, C.dark), 0, 1.99, -0.95);
  put(carriage, k.Cyl(0.028, 0.028, 0.34, 8, C.cyan,
    { transparent: true, opacity: 0.55, emissive: 0x06b6d4, emissiveIntensity: 0.3 }),
    0.24, 1.62, -0.95);
  // motor screw + kipas berputar
  const screwMotor = motorX(k, 0.24, 0.42, C.blue);
  screwMotor.rotation.y = Math.PI / 2;
  screwMotor.position.set(0, MY, -1.44);
  carriage.add(screwMotor);
  const fan = grp(carriage, 0, MY, -1.7);
  for (let i = 0; i < 5; i++) {
    const blade = put(fan, k.B(0.07, 0.3, 0.02, C.dark), 0, 0, 0);
    blade.rotation.z = (i / 5) * TAU;
  }
  put(fan, k.Cyl(0.07, 0.07, 0.05, 10, C.slate), 0, 0, 0, Math.PI / 2);
  // lampu status + panel pendant
  const lampG = put(root, k.Cyl(0.04, 0.04, 0.09, 9, C.green,
    { emissive: 0x22c55e, emissiveIntensity: 0.2 }), 0.38, MY + 0.58, 0.42);
  const lampA = put(root, k.Cyl(0.04, 0.04, 0.09, 9, C.amber,
    { emissive: 0xf59e0b, emissiveIntensity: 0.2 }), 0.38, MY + 0.48, 0.42);
  put(root, k.Cyl(0.025, 0.025, 0.12, 8, C.dark), 0.38, MY + 0.4, 0.42);
  tube(k, root, [0.5, 0.85, 0.15], [0.66, 1.3, 0.15], 0.028, C.slate2);
  const panel = controlPanel(k, 0.38, 0.5);
  panel.position.set(0.7, 1.42, 0.15);
  panel.rotation.set(-0.12, 0.55, 0);
  root.add(panel);
  // chute keluaran part
  const chute = grp(root, 0, 0.74, 1.08);
  chute.rotation.x = 0.42;
  put(chute, k.B(0.58, 0.03, 0.95, C.steel), 0, 0, 0);
  for (const sx of [-0.28, 0.28]) put(chute, k.B(0.035, 0.09, 0.95, C.slate2), sx, 0.05, 0);
  // part hasil molding
  const part = grp(root, 0, MY, 0.85);
  put(part, k.B(0.3, 0.2, 0.24, C.sky), 0, 0, 0);
  put(part, k.B(0.34, 0.05, 0.28, C.blue3), 0, -0.1, 0);
  put(part, k.Cyl(0.07, 0.07, 0.08, 10, C.sky), 0, 0.13, 0);
  for (let i = -1; i <= 1; i++) put(part, k.B(0.32, 0.16, 0.03, C.blue3), 0, 0, i * 0.09);
  const T = 6.5;
  const seekTo = (t) => {
    const p = phase(t, T);
    // platen: tutup, dwell injeksi+pendinginan, buka
    let pz;
    if (p < 0.14) pz = lerp(1.38, 0.98, seg(p, 0, 0.14));
    else if (p < 0.48) pz = 0.98;
    else if (p < 0.62) pz = lerp(0.98, 1.38, seg(p, 0.48, 0.62));
    else pz = 1.38;
    moving.position.z = pz;
    // toggle mengikuti platen
    for (const { bar, pin, sx, flip } of links) {
      if (pin) { pin.position.z = (1.5 + pz + 0.12) / 2; continue; }
      const ay = MY + flip * 0.34, az = 1.5;
      const by = MY - flip * 0.3, bz = pz + 0.12;
      const dy = by - ay, dz = bz - az;
      bar.position.set(sx, (ay + by) / 2, (az + bz) / 2);
      bar.scale.y = Math.hypot(dy, dz);
      bar.rotation.x = Math.atan2(dz, dy);
    }
    // injeksi: kereta maju sedikit + kipas motor berputar cepat
    carriage.position.z = 0.035 * (seg(p, 0.14, 0.2) - seg(p, 0.34, 0.42));
    fan.rotation.z = TAU * (p * 2 + seg(p, 0.14, 0.34) * 7);
    lampG.material.emissiveIntensity = (p > 0.14 && p < 0.34) ? 1.6 : 0.15;
    lampA.material.emissiveIntensity = (p >= 0.34 && p < 0.62) ? 1.4 : 0.15;
    // ejector + part: menempel mold, terdorong, jatuh, meluncur chute
    const push = seg(p, 0.6, 0.67) * 0.14;
    ejector.position.z = -0.28 - push;
    if (p < 0.55 || p > 0.97) {
      part.visible = false;
    } else if (p < 0.67) {
      part.visible = true;
      part.position.set(0, MY, pz - 0.28 - 0.12 - push);
      part.rotation.set(0, 0, 0);
    } else if (p < 0.76) {
      const kk = (p - 0.67) / 0.09;
      part.visible = true;
      part.position.set(0, MY - 0.36 * kk * kk, 0.84 + kk * 0.1);
      part.rotation.x = kk * 0.5;
    } else if (p < 0.92) {
      const kk = seg(p, 0.76, 0.92);
      part.visible = true;
      part.position.set(0, lerp(0.86, 0.52, kk), lerp(0.94, 1.62, kk));
      part.rotation.x = 0.42;
    } else {
      const kk = (p - 0.92) / 0.05;
      part.visible = true;
      part.position.set(0, 0.52 - 0.36 * kk * kk, 1.62 + kk * 0.22);
      part.rotation.x = 0.42 + kk * 0.8;
    }
  };
  seekTo(0);
  return ret(id, root, seekTo);
}

/* ================================================================
   6. industrial_furnace — badan bata/refraktori, mulut tungku +
      pintu angkat, cerobong, api/glow emissive, rel + troli ingot.
      Pintu naik, troli masuk, dipanaskan, keluar membara, mendingin.
   Native: 1.8 × 1.9 × 2.2, slate + inti oranye emissive.
   ================================================================ */
function industrial_furnace() {
  const id = 'industrial_furnace', k = kit(id), root = wrap(id);
  // badan utama + atap + sudut baja
  put(root, k.B(1.8, 1.75, 1.35, C.slate2), 0, 0.925, -0.375);           // badan belakang
  for (const sx of [-0.81, 0.81]) put(root, k.B(0.18, 1.75, 0.62, C.slate2), sx, 0.925, 0.58);
  put(root, k.B(1.8, 0.34, 0.62, C.slate2), 0, 1.63, 0.58);               // lintel di atas mulut
  for (const sx of [-0.51, 0.51]) put(root, k.B(0.07, 1.0, 0.56, C.brick2), sx, 1.0, 0.6);
  put(root, k.B(1.05, 0.07, 0.56, C.brick2), 0, 1.5, 0.6);                // langit-langit rongga
  put(root, k.B(1.0, 0.56, 0.05, C.ink), 0, 0.27, 0.34);                  // panel gelap lubang troli
  put(root, k.B(1.92, 0.1, 2.02, C.slate), 0, 1.85, -0.1);
  put(root, k.B(1.86, 0.14, 1.96, C.dark), 0, 0.07, -0.1);
  for (const sx of [-0.88, 0.88]) for (const sz of [-1.02, 0.82]) {
    put(root, k.B(0.09, 1.75, 0.09, C.dark), sx, 0.925, sz);
  }
  for (const sx of [-0.915, 0.915]) {                                     // panel samping + rusuk
    put(root, k.B(0.03, 1.3, 1.5, C.slate), sx, 0.95, -0.1);
    for (let i = 0; i < 3; i++) put(root, k.B(0.04, 0.07, 1.5, C.dark), sx, 0.5 + i * 0.45, -0.1);
  }
  // dinding depan bata mengelilingi mulut tungku (lubang 0.95 × 0.94, sill y0.55)
  const brickCols = [C.brick, C.brick2, C.brick3];
  const rng = mulberry32(hashString(id) + 99);
  for (let row = 0; row < 13; row++) {
    const y = 0.12 + row * 0.135;
    const offset = (row % 2) * 0.16;
    for (let i = 0; i < 6; i++) {
      const x = -0.8 + i * 0.32 + offset;
      if (x > 0.85) continue;
      if (Math.abs(x) < 0.62 && y < 1.56) continue;                       // lubang mulut + troli
      put(root, k.B(0.3, 0.12, 0.1, brickCols[Math.floor(rng() * 3)]), x, y, 0.88);
    }
  }
  put(root, k.B(1.14, 0.1, 0.14, C.dark), 0, 1.54, 0.88);                // ambang atas mulut
  for (const sx of [-0.58, 0.58]) put(root, k.B(0.28, 0.08, 0.2, C.dark), sx, 0.52, 0.9); // sill
  // interior: glow, bara, api
  const glow = put(root, k.B(0.92, 0.9, 0.12, 0xf97316,
    { emissive: 0xea580c, emissiveIntensity: 1.0 }), 0, 1.02, 0.42);
  put(root, k.B(0.95, 0.08, 0.55, C.dark), 0, 0.55, 0.62);               // lantai hearth
  const coals = [];
  for (let i = 0; i < 9; i++) {
    const cx = -0.4 + (i % 5) * 0.2, cz = 0.52 + Math.floor(i / 5) * 0.22;
    coals.push(put(root, k.Rock(0.085, 0, 0x7c2d12,
      { emissive: 0xea580c, emissiveIntensity: 0.7 }), cx, 0.62, cz));
  }
  const flames = [];
  for (let i = 0; i < 4; i++) {
    const f = put(root, k.Cone(0.11, 0.42, 7, i % 2 ? 0xfacc15 : 0xf97316,
      { emissive: i % 2 ? 0xeab308 : 0xea580c, emissiveIntensity: 1.5,
        transparent: true, opacity: 0.9 }), -0.3 + i * 0.2, 0.85, 0.58);
    flames.push(f);
  }
  // pintu angkat + rel pemandu + katrol + pemberat
  for (const sx of [-0.62, 0.62]) {
    put(root, k.B(0.07, 2.25, 0.07, C.dark), sx, 1.13, 0.97);
    put(root, k.Cyl(0.09, 0.09, 0.05, 10, C.slate), sx, 2.28, 0.97, 0, 0, Math.PI / 2);
  }
  put(root, k.B(1.32, 0.07, 0.07, C.dark), 0, 2.28, 0.97);
  const door = grp(root, 0, 1.06, 0.97);
  put(door, k.B(1.08, 1.02, 0.09, C.slate), 0, 0, 0);
  put(door, k.B(0.92, 0.86, 0.04, C.brick2), 0, 0, -0.06);               // lapisan refraktori
  for (let i = -1; i <= 1; i++) put(door, k.B(1.1, 0.07, 0.03, C.dark), 0, i * 0.34, 0.055);
  put(door, k.Cyl(0.025, 0.025, 0.6, 8, C.steel), 0, -0.38, 0.12, 0, 0, Math.PI / 2);
  put(door, k.Cyl(0.07, 0.07, 0.04, 10, C.dark), 0, 0.18, 0.06, Math.PI / 2); // lubang intip
  put(door, k.Cyl(0.045, 0.045, 0.05, 10, 0xf97316,
    { emissive: 0xea580c, emissiveIntensity: 0.9 }), 0, 0.18, 0.06, Math.PI / 2);
  const weights = [];
  const cables = [];
  for (const sx of [-0.62, 0.62]) {
    weights.push(put(root, k.B(0.16, 0.5, 0.16, C.dark), sx * 1.28, 1.5, 0.97));
    cables.push(put(root, k.Cyl(0.014, 0.014, 1, 6, C.ink), sx, 1.9, 0.97));
  }
  // cerobong + asap faceted
  put(root, k.Cyl(0.21, 0.25, 0.62, 11, C.slate2), -0.45, 2.18, -0.55);
  put(root, k.Cyl(0.26, 0.26, 0.08, 11, C.dark), -0.45, 2.5, -0.55);
  put(root, k.Cone(0.3, 0.18, 11, C.slate), -0.45, 2.66, -0.55);
  for (const y of [2.0, 2.32]) put(root, k.Cyl(0.235, 0.235, 0.05, 11, C.orangeDk), -0.45, y, -0.55);
  const puffs = [];
  for (let i = 0; i < 4; i++) {
    puffs.push(put(root, k.Rock(0.16, 0, 0x9ca3af,
      { transparent: true, opacity: 0.4, castShadow: false }), -0.45, 2.8, -0.55));
  }
  // burner + pipa gas + roda katup + panel
  tube(k, root, [0.92, 0.45, 0.5], [0.92, 0.45, -0.7], 0.045, C.amber);
  tube(k, root, [0.92, 0.45, 0.5], [0.7, 0.7, 0.72], 0.04, C.slate2);
  put(root, k.Cyl(0.09, 0.11, 0.22, 9, C.dark), 0.68, 0.74, 0.74, 0.7, 0, -0.7);
  const wheel = grp(root, 0.98, 0.78, 0.5);
  wheel.rotation.z = Math.PI / 2;
  put(wheel, k.M(new THREE.TorusGeometry(0.11, 0.02, 6, 14), C.red), 0, 0, 0);
  for (let i = 0; i < 3; i++) put(wheel, k.B(0.2, 0.025, 0.025, C.red), 0, 0, 0, 0, 0, i * Math.PI / 3);
  const panel = controlPanel(k, 0.36, 0.46);
  panel.position.set(0.72, 1.25, 0.95);
  panel.rotation.y = 0.25;
  root.add(panel);
  // rel + bantalan + troli ingot
  for (const sx of [-0.33, 0.33]) put(root, k.B(0.07, 0.09, 1.65, C.steel), sx, 0.17, 1.68);
  for (let i = 0; i < 5; i++) put(root, k.B(0.95, 0.07, 0.18, C.dark), 0, 0.075, 1.05 + i * 0.34);
  put(root, k.B(0.9, 0.12, 0.08, C.yellow), 0, 0.24, 2.48);              // stopper ujung rel
  const trolley = grp(root, 0, 0, 1.95);
  put(trolley, k.B(0.84, 0.07, 0.95, C.slate), 0, 0.515, 0);             // dek setinggi sill
  put(trolley, k.B(0.7, 0.12, 0.8, C.dark), 0, 0.42, 0);
  const wheels = [];
  for (const sx of [-0.33, 0.33]) for (const sz of [-0.34, 0.34]) {
    const w = grp(trolley, sx, 0.345, sz);
    put(w, k.Cyl(0.13, 0.13, 0.07, 11, C.dark), 0, 0, 0, 0, 0, Math.PI / 2);
    put(w, k.B(0.09, 0.2, 0.035, C.steel), 0, 0, 0);
    wheels.push(w);
  }
  const ingots = [];
  const ingotPos = [[-0.2, 0.63, 0], [0.2, 0.63, 0], [0, 0.79, 0]];
  for (const [x, y, z] of ingotPos) {
    ingots.push(put(trolley, k.B(0.36, 0.15, 0.55, 0x64748b,
      { emissive: 0xea580c, emissiveIntensity: 0 }), x, y, z));
    ingots.push(put(trolley, k.B(0.28, 0.05, 0.46, 0x7d8ea3,
      { emissive: 0xea580c, emissiveIntensity: 0 }), x, y + 0.09, z));
  }
  const T = 10;
  const seekTo = (t) => {
    const p = phase(t, T);
    // pintu: buka, troli masuk, tutup, panaskan, buka, troli keluar, tutup
    const doorOpen = seg(p, 0.0, 0.12) - seg(p, 0.32, 0.44)
      + seg(p, 0.62, 0.74) - seg(p, 0.92, 1.0);
    const doorY = lerp(1.06, 1.86, clamp01(doorOpen));
    door.position.y = doorY;
    weights.forEach((w) => { w.position.y = lerp(1.72, 0.95, clamp01(doorOpen)); });
    cables.forEach((cb, i) => {
      const top = 2.28, bot = doorY + 0.51;
      cb.scale.y = Math.max(0.05, top - bot);
      cb.position.set(i === 0 ? -0.62 : 0.62, (top + bot) / 2, 0.97);
    });
    // troli masuk-keluar perlahan
    const tz = 1.95 - 1.33 * (seg(p, 0.14, 0.3) - seg(p, 0.76, 0.92));
    trolley.position.z = tz;
    wheels.forEach((w) => { w.rotation.x = (1.95 - tz) / 0.13; });
    // api + glow berdenyut, makin kuat saat pemanasan
    const heat = seg(p, 0.44, 0.6) - seg(p, 0.9, 1.0);
    const flick = 0.5 + 0.5 * Math.sin(TAU * p * 22) * Math.sin(TAU * p * 7 + 1.3);
    glow.material.emissiveIntensity = 0.85 + 0.45 * flick + 0.5 * clamp01(heat);
    flames.forEach((f, i) => {
      const s = 0.75 + 0.4 * (0.5 + 0.5 * Math.sin(TAU * p * 18 + i * 1.7)) + 0.3 * clamp01(heat);
      f.scale.set(1, s, 1);
      f.position.y = 0.64 + 0.21 * s;
      f.material.emissiveIntensity = 1.1 + 0.8 * flick;
    });
    coals.forEach((c, i) => {
      c.material.emissiveIntensity = 0.55 + 0.5 * (0.5 + 0.5 * Math.sin(TAU * p * 9 + i * 2.1));
    });
    // ingot membara sesudah dipanaskan lalu mendingin di akhir siklus
    const glowIngot = clamp01(seg(p, 0.46, 0.64) - seg(p, 0.9, 1.0));
    ingots.forEach((ing) => { ing.material.emissiveIntensity = glowIngot * 0.85; });
    // asap naik membesar memudar
    puffs.forEach((pf, i) => {
      const u = mod(p * 2 + i / 4, 1);
      pf.position.set(-0.45 + u * 0.28, 2.76 + u * 0.48, -0.55 - u * 0.08);
      const s = 0.5 + u * 1.05;
      pf.scale.set(s, s * 0.8, s);
      pf.material.opacity = 0.38 * (1 - u);
    });
  };
  seekTo(0);
  return ret(id, root, seekTo);
}

/* ================================================================
   7. optical_scanner_arch — gerbang arch + panel sensor + lampu
      status + belt pendek; garis scan menyapu, lampu hijau
      berkedip saat kotak lewat di bawah arch.
   Native: 1.2 × 1.55 × 0.45, abu terang + beam cyan.
   ================================================================ */
function optical_scanner_arch() {
  const id = 'optical_scanner_arch', k = kit(id), root = wrap(id);
  const V = 0.5, TRAVEL = 2.5;                                            // perioda kotak 5 dtk
  // belt pendek: kanal, roller, rusuk, kaki, motor
  for (const sx of [-0.395, 0.395]) put(root, k.B(0.07, 0.13, 1.9, C.slate), sx, 0.68, 0);
  put(root, k.B(0.62, 0.028, 1.86, C.dark), 0, 0.805, 0);                 // belt atas y0.82
  const ribs = [];
  for (let i = 0; i < 10; i++) ribs.push(put(root, k.B(0.6, 0.013, 0.05, C.slate2), 0, 0.826, 0));
  const rollers = [];
  for (let i = 0; i < 9; i++) {
    const r = rollerX(k, 0.76, 0.0497);
    r.position.set(0, 0.765, -0.84 + i * 0.21);
    root.add(r); rollers.push(r);
  }
  for (const z of [-0.78, 0.78]) {
    legPair(k, root, 0.35, z, 0.64);
    put(root, k.B(0.7, 0.06, 0.06, C.slate), 0, 0.58, z);
  }
  const motor = motorX(k, 0.105, 0.36);
  motor.position.set(0, 0.42, 0.72);
  root.add(motor);
  put(root, k.B(0.2, 0.22, 0.22, C.slate), 0.27, 0.45, 0.72);
  for (const sx of [-0.35, 0.35]) {                                       // rel pemandu
    put(root, k.Cyl(0.015, 0.015, 1.8, 8, C.chrome), sx, 1.0, 0, Math.PI / 2);
    for (const z of [-0.8, -0.35, 0.35, 0.8]) {
      put(root, k.Cyl(0.013, 0.013, 0.2, 7, C.steel), sx, 0.9, z);
    }
  }
  // gerbang arch
  for (const sx of [-0.54, 0.54]) {
    put(root, k.B(0.17, 1.5, 0.44, C.light), sx, 0.75, 0);
    put(root, k.B(0.22, 0.12, 0.5, C.slate), sx, 0.06, 0);
    put(root, k.B(0.19, 0.1, 0.46, C.blue3), sx, 1.28, 0);                // aksen biru
    // panel sensor menghadap ke dalam + lensa
    put(root, k.B(0.035, 0.82, 0.32, C.dark), sx * 0.83, 1.02, 0);
    for (let i = 0; i < 4; i++) {
      put(root, k.Cyl(0.026, 0.026, 0.03, 9, C.cyan,
        { emissive: 0x06b6d4, emissiveIntensity: 0.9 }),
        sx * 0.79, 0.72 + i * 0.2, 0, 0, 0, Math.PI / 2);
    }
  }
  put(root, k.B(1.26, 0.3, 0.46, C.light), 0, 1.42, 0);                   // balok atas
  put(root, k.B(1.28, 0.06, 0.48, C.slate2), 0, 1.6, 0);
  put(root, k.B(0.8, 0.07, 0.34, C.dark), 0, 1.24, 0);                    // bar sensor atas
  for (let i = 0; i < 5; i++) {
    put(root, k.Cyl(0.024, 0.024, 0.03, 9, C.cyan,
      { emissive: 0x06b6d4, emissiveIntensity: 0.9 }), -0.3 + i * 0.15, 1.2, 0);
  }
  // lampu status di muka balok
  const lampCols = [C.red, C.amber, C.green];
  const lamps = lampCols.map((c, i) => put(root,
    k.Cyl(0.047, 0.047, 0.04, 11, c, { emissive: c, emissiveIntensity: 0.15 }),
    -0.18 + i * 0.18, 1.42, 0.245, Math.PI / 2));
  put(root, k.B(0.56, 0.15, 0.02, C.dark), 0, 1.42, 0.235);
  // bidang scan menyapu + garis terang + kipas beam
  const scanPlane = put(root, k.B(0.82, 0.98, 0.014, C.cyan,
    { transparent: true, opacity: 0.32, emissive: 0x06b6d4, emissiveIntensity: 0.9,
      castShadow: false }), 0, 1.06, 0);
  const scanLine = put(root, k.B(0.82, 0.025, 0.025, 0xa5f3fc,
    { emissive: 0x22d3ee, emissiveIntensity: 1.8, castShadow: false }), 0, 0.845, 0);
  const fans = [];
  for (const sx of [-0.34, 0.34]) {
    const fanBeam = put(root, k.B(0.012, 0.62, 0.3, C.cyan,
      { transparent: true, opacity: 0.16, emissive: 0x06b6d4, emissiveIntensity: 0.7,
        castShadow: false }), sx * 0.72, 1.0, 0, 0, 0, sx > 0 ? 0.5 : -0.5);
    fans.push(fanBeam);
  }
  const panel = controlPanel(k, 0.34, 0.44);
  panel.position.set(0.64, 1.02, 0.42);
  panel.rotation.y = 0.5;
  root.add(panel);
  put(root, k.Cyl(0.026, 0.026, 0.85, 8, C.slate2), 0.64, 0.43, 0.42);
  const boxes = [cardboardBox(k, 0.44, 0.36, 0.44), cardboardBox(k, 0.44, 0.36, 0.44)];
  boxes.forEach((b) => root.add(b));
  const seekTo = (t) => {
    const travel = t * V;
    ribs.forEach((rib, i) => {
      rib.position.z = -1.125 + i * 0.25 + mod(travel, 0.25);
      rib.visible = rib.position.z < 0.94;
    });
    rollers.forEach((r) => { r.rotation.x = travel / 0.0497; });
    let scanning = 0;
    boxes.forEach((b, i) => {
      const z = -TRAVEL / 2 + mod(travel + i * TRAVEL / 2, TRAVEL);
      let by = 1.0, btilt = 0;
      if (z > 0.98) { const dz = z - 0.98; by = Math.max(0.19, by - 16 * dz * dz); btilt = dz * 2.6; }
      b.position.set(0, by, z);
      b.rotation.x = btilt;
      b.visible = z > -1.18 && z < 1.2;
      if (Math.abs(z) < 0.34) scanning = Math.max(scanning, 1 - Math.abs(z) / 0.34);
    });
    const sweep = Math.sin(t * TAU * 0.9) * 0.17;
    scanPlane.position.z = sweep;
    scanLine.position.z = sweep;
    scanPlane.material.opacity = 0.14 + 0.3 * scanning;
    scanLine.material.emissiveIntensity = 0.7 + 1.6 * scanning;
    fans.forEach((f) => { f.material.opacity = 0.06 + 0.2 * scanning; });
    const blink = Math.sin(t * TAU * 2.4) > 0 ? 1 : 0.25;
    lamps[2].material.emissiveIntensity = scanning > 0.25 ? 1.9 * blink : 0.12;
    lamps[1].material.emissiveIntensity = scanning > 0.25 ? 0.15 : 0.7;
    lamps[0].material.emissiveIntensity = 0.12;
  };
  seekTo(0);
  return ret(id, root, seekTo);
}

/* ================================================================
   8. automated_box_sealer — rangka portal + kepala sealer + rol
      tape + belt; kotak lewat, flap menutup, tape menempel
      memanjang di atas kotak, rol berputar, kepala menekan.
   Native: 1.05 × 1.35 × 1.3, biru.
   ================================================================ */
function automated_box_sealer() {
  const id = 'automated_box_sealer', k = kit(id), root = wrap(id);
  const V = 0.52, TRAVEL = 2.6;                                           // perioda kotak 5 dtk
  // belt
  for (const sx of [-0.395, 0.395]) put(root, k.B(0.07, 0.13, 2.0, C.blue3), sx, 0.64, 0);
  put(root, k.B(0.62, 0.028, 1.96, C.dark), 0, 0.765, 0);                 // belt atas y0.78
  const ribs = [];
  for (let i = 0; i < 10; i++) ribs.push(put(root, k.B(0.6, 0.013, 0.05, C.slate2), 0, 0.786, 0));
  const rollers = [];
  for (let i = 0; i < 9; i++) {
    const r = rollerX(k, 0.76, 0.046);
    r.position.set(0, 0.725, -0.88 + i * 0.22);
    root.add(r); rollers.push(r);
  }
  for (const z of [-0.85, 0.85]) {
    legPair(k, root, 0.35, z, 0.6);
    put(root, k.B(0.7, 0.06, 0.06, C.blue3), 0, 0.54, z);
  }
  const motor = motorX(k, 0.11, 0.38, C.blue);
  motor.position.set(0, 0.4, -0.78);
  root.add(motor);
  put(root, k.B(0.2, 0.22, 0.22, C.slate), 0.27, 0.43, -0.78);
  // rangka portal
  for (const sx of [-0.5, 0.5]) {
    put(root, k.B(0.12, 1.42, 0.17, C.blue3), sx, 0.71, 0);
    put(root, k.B(0.2, 0.05, 0.26, C.dark), sx, 0.025, 0);
    put(root, k.B(0.14, 0.3, 0.2, C.blue), sx, 1.05, 0);
  }
  put(root, k.B(1.12, 0.16, 0.22, C.blue3), 0, 1.38, 0);                  // crossbeam
  put(root, k.B(0.5, 0.1, 0.03, C.yellow), 0, 1.38, 0.12);
  // rol pemandu samping vertikal
  const guides = [];
  for (const sx of [-0.3, 0.3]) for (const sz of [-0.42, 0.42]) {
    const g = grp(root, sx, 0.98, sz);
    put(g, k.Cyl(0.045, 0.045, 0.34, 10, C.ink), 0, 0, 0);
    put(g, k.B(0.02, 0.3, 0.05, C.steel), sx > 0 ? 0.04 : -0.04, 0, 0);
    guides.push(g);
    tube(k, root, [sx * 1.55, 1.15, sz], [sx, 1.16, sz], 0.018, C.steel);
  }
  // kepala sealer (turun menekan saat kotak di bawah)
  const head = grp(root, 0, 0, 0);
  put(head, k.B(0.3, 0.34, 0.5, C.blue), 0, 1.24, -0.05);                 // rumah kepala
  put(head, k.B(0.34, 0.06, 0.54, C.dark), 0, 1.43, -0.05);
  const tapeRoll = grp(head, 0, 1.26, -0.42);
  put(tapeRoll, k.Cyl(0.138, 0.138, 0.13, 14, C.tape), 0, 0, 0, 0, 0, Math.PI / 2);
  put(tapeRoll, k.Cyl(0.055, 0.055, 0.16, 10, C.cardboard), 0, 0, 0, 0, 0, Math.PI / 2);
  put(tapeRoll, k.B(0.14, 0.03, 0.06, C.orangeDk), 0, 0.132, 0);          // penanda putaran
  tube(k, head, [0.12, 1.3, -0.42], [0.12, 1.38, -0.1], 0.018, C.steel);  // lengan rol
  tube(k, head, [-0.12, 1.3, -0.42], [-0.12, 1.38, -0.1], 0.018, C.steel);
  // lembar tape dari rol ke aplikator
  put(head, k.B(0.12, 0.008, 0.42, C.tape,
    { transparent: true, opacity: 0.85 }), 0, 1.17, -0.24, 0.32);
  const pressRollers = [];
  for (const sz of [-0.26, 0.3]) {                                        // rol penekan depan/belakang
    const pr = rollerX(k, 0.3, 0.062, C.ink);
    pr.position.set(0, 1.175, sz);
    head.add(pr); pressRollers.push(pr);
    for (const sx of [-0.17, 0.17]) {
      tube(k, head, [sx, 1.32, sz * 0.6], [sx, 1.19, sz], 0.016, C.steel);
    }
  }
  put(head, k.B(0.16, 0.05, 0.1, C.steel), 0, 1.13, 0.05, 0.25);          // pisau/wiper tape
  const panel = controlPanel(k, 0.32, 0.42);
  panel.position.set(0.62, 1.05, 0.34);
  panel.rotation.y = 0.55;
  root.add(panel);
  put(root, k.Cyl(0.024, 0.024, 0.8, 8, C.slate2), 0.62, 0.42, 0.34);
  // kotak dengan flap berengsel + tape yang tumbuh
  const boxes = [];
  for (let i = 0; i < 2; i++) {
    const b = grp(root, 0, 0.97, 0);
    put(b, k.B(0.44, 0.38, 0.46, C.cardboard), 0, 0, 0);
    put(b, k.B(0.45, 0.05, 0.47, C.cardboardLt), 0, -0.15, 0);
    put(b, k.B(0.02, 0.16, 0.24, C.white), 0.225, 0.02, 0);
    const flaps = [];
    for (const sgn of [-1, 1]) {
      const hinge = grp(b, sgn * 0.22, 0.19, 0);
      put(hinge, k.B(0.21, 0.016, 0.44, C.cardboardLt), -sgn * 0.105, 0.008, 0);
      flaps.push({ hinge, sgn });
    }
    const tapeStrip = put(b, k.B(0.13, 0.014, 1, C.tape), 0, 0.2, 0);
    boxes.push({ b, flaps, tapeStrip });
  }
  const seekTo = (t) => {
    const travel = t * V;
    ribs.forEach((rib, i) => {
      rib.position.z = -1.17 + i * 0.26 + mod(travel, 0.26);
      rib.visible = rib.position.z < 0.99;
    });
    rollers.forEach((r) => { r.rotation.x = travel / 0.046; });
    guides.forEach((g) => { g.rotation.y = travel / 0.045; });
    let press = 0;
    boxes.forEach(({ b, flaps, tapeStrip }, i) => {
      const z = -TRAVEL / 2 + mod(travel + i * TRAVEL / 2, TRAVEL);
      let by = 0.97, btilt = 0;
      if (z > 1.02) { const dz = z - 1.02; by = Math.max(0.3, by - 14 * dz * dz); btilt = dz * 2.6; }
      b.position.set(0, by, z);
      b.rotation.x = btilt;
      b.visible = z > -1.24 && z < 1.24;
      const closed = seg(z, -0.55, -0.18);                                // flap menutup jelang kepala
      flaps.forEach(({ hinge, sgn }) => { hinge.rotation.z = -sgn * lerp(0.55, 0.02, closed); });
      const tapeLen = Math.min(0.46, Math.max(0.001, z + 0.23));          // tape menempel progresif
      tapeStrip.scale.z = tapeLen;
      tapeStrip.position.z = 0.23 - tapeLen / 2;
      tapeStrip.visible = z > -0.23;
      if (Math.abs(z) < 0.42) press = Math.max(press, 1 - Math.abs(z) / 0.42);
    });
    head.position.y = -0.045 * smooth(press);                             // kepala menekan
    tapeRoll.rotation.x = travel / 0.138;
    pressRollers.forEach((pr) => { pr.rotation.x = travel / 0.062; });
  };
  seekTo(0);
  return ret(id, root, seekTo);
}

/* ================================================================
   9. overhead_gantry_crane — dua girder + end truck + rel runway
      di kolom, trolley + hoist + kabel + hook + beban.
      Bridge jalan, trolley menyamping, beban naik-turun + ayun.
   Native: girder 4.8 di y≈3.4 (FLOATING: ketinggian dipertahankan),
      kuning + hoist biru.
   ================================================================ */
function overhead_gantry_crane() {
  const id = 'overhead_gantry_crane', k = kit(id), root = wrap(id);
  // kolom + runway rail
  for (const sx of [-2.3, 2.3]) {
    for (const sz of [-1.15, 1.15]) {
      put(root, k.B(0.24, 2.95, 0.24, C.slate2), sx, 1.475, sz);
      put(root, k.B(0.44, 0.07, 0.44, C.slate), sx, 0.035, sz);
    }
    put(root, k.B(0.28, 0.24, 2.9, C.slate), sx, 3.02, 0);                // runway beam
    put(root, k.B(0.09, 0.05, 2.9, C.steel), sx, 3.165, 0);               // rel
    tube(k, root, [sx, 0.25, -1.15], [sx, 2.7, 1.15], 0.032, C.slate2);  // brace silang
    tube(k, root, [sx, 2.7, -1.15], [sx, 0.25, 1.15], 0.032, C.slate2);
    for (const sz of [-1.42, 1.42]) put(root, k.B(0.2, 0.3, 0.1, C.red), sx, 3.3, sz); // stopper
  }
  // bridge bergerak sepanjang runway (z)
  const bridge = grp(root, 0, 0, 0);
  for (const sz of [-0.3, 0.3]) {
    put(bridge, k.B(4.8, 0.32, 0.26, C.yellow), 0, 3.42, sz);             // girder
    put(bridge, k.B(4.82, 0.06, 0.3, C.amber), 0, 3.6, sz);
    for (const sx of [-2.42, 2.42]) put(bridge, k.B(0.06, 0.36, 0.3, C.dark), sx, 3.42, sz);
  }
  put(bridge, k.B(4.7, 0.035, 0.36, C.dark), 0, 3.62, 0);                // walkway
  for (let i = 0; i <= 10; i++) {                                         // handrail
    put(bridge, k.Cyl(0.014, 0.014, 0.42, 6, C.steel), -2.3 + i * 0.46, 3.85, 0.42);
  }
  put(bridge, k.Cyl(0.016, 0.016, 4.65, 7, C.steel), 0, 4.06, 0.42, 0, 0, Math.PI / 2);
  put(bridge, k.Cyl(0.013, 0.013, 4.65, 7, C.steel), 0, 3.86, 0.42, 0, 0, Math.PI / 2);
  // end truck + roda di atas rel runway
  const truckWheels = [];
  for (const sx of [-2.3, 2.3]) {
    put(bridge, k.B(0.36, 0.3, 1.1, C.dark), sx, 3.42, 0);
    for (let i = 0; i < 4; i++) {                                         // strip hazard
      put(bridge, k.B(0.38, 0.09, 0.13, i % 2 ? C.yellow : C.ink), sx, 3.3, -0.42 + i * 0.28);
    }
    for (const sz of [-0.38, 0.38]) {
      const w = grp(bridge, sx, 3.32, sz);
      put(w, k.Cyl(0.13, 0.13, 0.09, 12, C.slate), 0, 0, 0, 0, 0, Math.PI / 2);
      put(w, k.B(0.11, 0.2, 0.04, C.steel), 0, 0, 0);
      truckWheels.push(w);
    }
    const bm = motorX(k, 0.11, 0.3, C.blue);                              // motor bridge
    bm.rotation.y = Math.PI / 2;
    bm.position.set(sx, 3.68, -0.3);
    bridge.add(bm);
  }
  // kabel festoon melengkung di sisi girder
  const festoonPts = [];
  for (let i = 0; i <= 24; i++) {
    const x = -2.25 + (i / 24) * 4.5;
    festoonPts.push(new THREE.Vector3(x, 3.52 - Math.abs(Math.sin(i * 1.15)) * 0.22, 0.52));
  }
  put(bridge, k.M(new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(festoonPts), 48, 0.02, 6), C.ink), 0, 0, 0);
  // kabin operator menggantung
  const cab = grp(bridge, -1.95, 2.82, 0.55);
  put(cab, k.B(0.56, 0.78, 0.56, C.yellow), 0, 0, 0);
  put(cab, k.B(0.5, 0.34, 0.03, 0x164e63,
    { emissive: 0x0e7490, emissiveIntensity: 0.35 }), 0, 0.12, 0.29);
  put(cab, k.B(0.03, 0.34, 0.44, 0x164e63,
    { emissive: 0x0e7490, emissiveIntensity: 0.35 }), 0.29, 0.12, 0);
  put(cab, k.B(0.6, 0.06, 0.6, C.dark), 0, 0.42, 0);
  tube(k, bridge, [-1.95, 3.26, 0.55], [-1.95, 3.42, 0.3], 0.03, C.dark);
  // trolley menyamping di atas girder
  const trolley = grp(bridge, 0, 0, 0);
  put(trolley, k.B(0.66, 0.13, 0.92, C.slate), 0, 3.72, 0);
  const trolleyWheels = [];
  for (const sx of [-0.24, 0.24]) for (const sz of [-0.3, 0.3]) {
    const w = grp(trolley, sx, 3.66, sz);
    put(w, k.Cyl(0.09, 0.09, 0.07, 11, C.dark), 0, 0, 0, Math.PI / 2);
    put(w, k.B(0.035, 0.14, 0.09, C.steel), 0, 0, 0);
    trolleyWheels.push(w);
  }
  put(trolley, k.B(0.5, 0.34, 0.5, C.blue), 0, 3.42, 0);                 // rumah hoist
  const drum = grp(trolley, 0, 3.42, 0);
  put(drum, k.Cyl(0.15, 0.15, 0.34, 12, C.slate2), 0, 0, 0, Math.PI / 2);
  for (let i = 0; i < 5; i++) {
    put(drum, k.Cyl(0.16, 0.16, 0.025, 12, C.dark), 0, 0, -0.13 + i * 0.065, Math.PI / 2);
  }
  put(drum, k.B(0.05, 0.3, 0.36, C.amber), 0.14, 0, 0);                  // penanda putaran drum
  const hoistMotor = motorX(k, 0.14, 0.34, C.blue);
  hoistMotor.rotation.y = Math.PI / 2;
  hoistMotor.position.set(0.42, 3.52, 0);
  trolley.add(hoistMotor);
  const beacon = put(trolley, k.Cyl(0.04, 0.05, 0.1, 9, C.amber,
    { emissive: 0xf59e0b, emissiveIntensity: 0.8 }), -0.26, 3.85, 0.34);
  // pendulum: kabel + hook block + beban (pivot di trolley)
  const pendulum = grp(trolley, 0, 3.34, 0);
  const cable = put(pendulum, k.Cyl(0.018, 0.018, 1, 7, C.ink), 0, -0.6, 0);
  const cable2 = put(pendulum, k.Cyl(0.012, 0.012, 1, 6, C.slate2), 0.07, -0.6, 0);
  const hookBlock = grp(pendulum, 0, -1.2, 0);
  put(hookBlock, k.B(0.17, 0.26, 0.11, C.yellow), 0, 0, 0);
  put(hookBlock, k.B(0.19, 0.06, 0.13, C.dark), 0, 0.1, 0);
  put(hookBlock, k.M(new THREE.TorusGeometry(0.085, 0.026, 6, 12, Math.PI * 1.45), C.dark),
    0, -0.24, 0, 0, 0, Math.PI * 0.78);
  put(hookBlock, k.Cone(0.03, 0.09, 8, C.dark), 0.075, -0.17, 0, 0, 0, -0.7);
  const load = grp(pendulum, 0, -1.75, 0);
  for (let i = 0; i < 3; i++) {                                           // bundel balok baja
    put(load, k.B(1.15, 0.13, 0.15, i === 1 ? C.steel : C.slate2), 0, i * 0.145, (i - 1) * 0.05);
  }
  for (const sx of [-0.42, 0.42]) {
    put(load, k.B(0.06, 0.46, 0.3, C.orangeDk), sx, 0.14, 0);            // strap pengikat
    tube(k, load, [0, 0.62, 0], [sx, 0.3, 0], 0.016, C.ink);             // sling ke hook
  }
  const T = 11;
  const seekTo = (t) => {
    const p = phase(t, T);
    const bridgeZ = 0.62 * Math.sin(TAU * p);
    const trolleyX = 1.45 * Math.sin(TAU * 2 * p + 0.6);
    const L = 1.15 + 0.4 * Math.sin(TAU * 2 * p - 1.1);                  // panjang kabel
    bridge.position.z = bridgeZ;
    trolley.position.x = trolleyX;
    truckWheels.forEach((w) => { w.rotation.x = bridgeZ / 0.13; });
    trolleyWheels.forEach((w) => { w.rotation.z = -trolleyX / 0.09; });
    drum.rotation.z = L / 0.15;
    pendulum.rotation.z = 0.05 * Math.sin(TAU * 2 * p - 0.2);            // ayun tertinggal gerak trolley
    pendulum.rotation.x = 0.04 * Math.sin(TAU * p - 0.9);
    cable.scale.y = L;
    cable.position.y = -L / 2;
    cable2.scale.y = L;
    cable2.position.y = -L / 2;
    hookBlock.position.y = -L - 0.13;
    load.position.y = -L - 0.95;
    beacon.material.emissiveIntensity = 0.4 + 0.9 * (0.5 + 0.5 * Math.sin(TAU * p * 11));
  };
  seekTo(0);
  return ret(id, root, seekTo);
}

export const DETAIL_MACHINERY = {
  conveyor_straight,
  conveyor_curved,
  robotic_arm_6axis,
  hydraulic_stamping_press,
  injection_molding_machine,
  industrial_furnace,
  optical_scanner_arch,
  automated_box_sealer,
  overhead_gantry_crane,
};
