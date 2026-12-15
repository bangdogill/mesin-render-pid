// assets/03_factory/detail_extra_b.js
// Tahap B — builder detail pengganti balok tunggal untuk 17 aset EXTRA pabrik
// kelompok B. Mesin terbaca sebagai mesin: enclosure, gantry, turntable,
// jaring pengaman, tangga, menara scrubber, dst. Gaya faceted terrain,
// matte + AO dari registry, emissive hanya untuk lampu/laser/display.
// Skala bbox native dipertahankan kurang lebih (lihat EXTRA_FACTORY_ITEMS di
// index.js); tanah y=0 kecuali overhead_busbar_track yang melayang.
// Animasi seekTo(t) murni fungsi t detik, loop mulus; aset yang memang
// diam memakai NOOP_SEEK jujur.

import * as THREE from 'three';
import { NOOP_SEEK } from '../../core/animate.js';
import {
  facetedBox,
  facetedCylinder,
  facetedCone,
  facetedRock,
  makeFacetedMesh,
  hashString,
} from '../../core/compat/faceted_builder.js';

// ---------- helper kecil ----------
function wrap(id) {
  const root = new THREE.Group();
  root.name = id;
  root.userData = { assetId: id, module: '03_factory', category: 'warehouse_prop' };
  return { id, module: '03_factory', category: 'warehouse_prop', root, seekTo: NOOP_SEEK };
}
function seeder(id) {
  let n = hashString(id);
  return () => ++n;
}
function place(parent, mesh, x, y, z, o = {}) {
  mesh.position.set(x, y, z);
  if (o.rx) mesh.rotation.x = o.rx;
  if (o.ry) mesh.rotation.y = o.ry;
  if (o.rz) mesh.rotation.z = o.rz;
  parent.add(mesh);
  return mesh;
}
function box(parent, s, w, h, d, color, x, y, z, o = {}) {
  return place(parent, facetedBox(w, h, d, color, { seed: s(), ...o }), x, y, z, o);
}
function cyl(parent, s, rt, rb, h, seg, color, x, y, z, o = {}) {
  return place(parent, facetedCylinder(rt, rb, h, seg, color, { seed: s(), ...o }), x, y, z, o);
}
function cone(parent, s, r, h, seg, color, x, y, z, o = {}) {
  return place(parent, facetedCone(r, h, seg, color, { seed: s(), ...o }), x, y, z, o);
}
function rock(parent, s, r, color, x, y, z, o = {}) {
  return place(parent, facetedRock(r, 0, color, { seed: s(), ...o }), x, y, z, o);
}
function ball(parent, s, r, color, x, y, z, o = {}) {
  const m = makeFacetedMesh(new THREE.IcosahedronGeometry(r, 1), color, { seed: s(), ...o });
  if (o.sx || o.sy || o.sz) m.scale.set(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1);
  return place(parent, m, x, y, z, o);
}
function torus(parent, s, r, tube, color, x, y, z, o = {}) {
  const m = makeFacetedMesh(new THREE.TorusGeometry(r, tube, 5, 18), color, { seed: s(), ...o });
  return place(parent, m, x, y, z, o);
}
// tabung lurus antara dua titik (railing, bracing, selang, pipa)
function tube(parent, s, ax, ay, az, bx, by, bz, r, color, o = {}) {
  const a = new THREE.Vector3(ax, ay, az);
  const b = new THREE.Vector3(bx, by, bz);
  const len = a.distanceTo(b);
  const m = facetedCylinder(r, r, len, 6, color, { seed: s(), ...o });
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize());
  parent.add(m);
  return m;
}
// gelombang segitiga halus 0..1, periode 2π dalam argumen
const tri = (x) => 0.5 - 0.5 * Math.cos(x);

const DARK = 0x1e293b, STEEL = 0x94a3b8, STEEL_D = 0x475569, BLACK = 0x0f172a;
const YELLOW = 0xfacc15, RED = 0xef4444, WHITE = 0xf8fafc, BRASS = 0xd97706;

// ---------- 1. warning_beacon_light (0.16 x 0.52 x 0.16, hijau) ----------
function warning_beacon_light() {
  const a = wrap('warning_beacon_light');
  const s = seeder(a.id);
  cyl(a.root, s, 0.08, 0.085, 0.03, 10, STEEL_D, 0, 0.015, 0);            // base plate
  for (let i = 0; i < 4; i++) {
    const an = i * Math.PI / 2 + Math.PI / 4;
    cyl(a.root, s, 0.011, 0.011, 0.02, 6, DARK, Math.cos(an) * 0.062, 0.035, Math.sin(an) * 0.062);
  }
  cyl(a.root, s, 0.021, 0.021, 0.3, 8, STEEL_D, 0, 0.18, 0);             // tiang
  cyl(a.root, s, 0.032, 0.04, 0.045, 8, DARK, 0, 0.05, 0);               // collar bawah
  box(a.root, s, 0.055, 0.09, 0.04, DARK, 0, 0.16, 0.035);               // kotak junction
  cyl(a.root, s, 0.058, 0.052, 0.05, 10, BLACK, 0, 0.355, 0);            // housing
  const dome = cyl(a.root, s, 0.046, 0.06, 0.115, 10, 0x22c55e, 0, 0.437, 0,
    { transparent: true, opacity: 0.82, emissive: 0x16a34a, emissiveIntensity: 0.7 });
  const rotor = new THREE.Group();
  rotor.position.y = 0.437;
  a.root.add(rotor);
  box(rotor, s, 0.012, 0.085, 0.05, 0xbbf7d0, 0.026, 0, 0,
    { emissive: 0x4ade80, emissiveIntensity: 1.6 });                     // reflektor berputar
  cyl(rotor, s, 0.012, 0.012, 0.09, 6, DARK, 0, 0, 0);
  cyl(a.root, s, 0.05, 0.046, 0.025, 10, BLACK, 0, 0.507, 0);            // tutup atas
  a.seekTo = (t) => {
    rotor.rotation.y = t * 5.2;
    dome.material.emissiveIntensity = 0.45 + Math.pow(Math.max(0, Math.sin(t * 5.2)), 3) * 1.5;
  };
  return a;
}

// ---------- 2. factory_pillar_bay (0.45 x 3.8 x 0.45) — statis ----------
function factory_pillar_bay() {
  const a = wrap('factory_pillar_bay');
  const s = seeder(a.id);
  box(a.root, s, 0.45, 0.05, 0.45, STEEL_D, 0, 0.025, 0);                // base plate
  box(a.root, s, 0.38, 0.04, 0.38, 0x64748b, 0, 0.07, 0);                // grout
  for (const x of [-0.17, 0.17]) for (const z of [-0.17, 0.17]) {
    cyl(a.root, s, 0.024, 0.024, 0.1, 6, DARK, x, 0.09, z);              // angkur + mur
    cyl(a.root, s, 0.034, 0.034, 0.03, 6, STEEL, x, 0.13, z);
  }
  const colH = 3.62, colY = 0.09 + colH / 2;
  for (const z of [-0.15, 0.15]) box(a.root, s, 0.34, colH, 0.055, STEEL_D, 0, colY, z); // flange H
  box(a.root, s, 0.055, colH, 0.25, 0x52637a, 0, colY, 0);               // web H
  for (const y of [0.95, 1.9, 2.85]) box(a.root, s, 0.3, 0.045, 0.25, STEEL_D, 0, y, 0); // stiffener
  // gusset segitiga di kaki, empat sisi
  for (const [x, z, rz, rx] of [[0.13, 0, -0.7, 0], [-0.13, 0, 0.7, 0], [0, 0.13, 0, 0.7], [0, -0.13, 0, -0.7]]) {
    box(a.root, s, 0.04, 0.34, 0.04, STEEL_D, x, 0.22, z, { rz, rx });
  }
  // pita pelindung kuning-hitam di kaki flange
  for (const z of [-0.182, 0.182]) {
    box(a.root, s, 0.35, 0.3, 0.012, YELLOW, 0, 0.32, z);
    box(a.root, s, 0.35, 0.07, 0.014, BLACK, 0, 0.32, z);
  }
  // corbel + plat sambung berbaut di puncak (dudukan balok bay)
  for (const x of [-0.185, 0.185]) {
    box(a.root, s, 0.07, 0.42, 0.3, STEEL_D, x, 3.42, 0);
    for (const y of [3.3, 3.42, 3.54]) for (const z of [-0.09, 0.09]) {
      cyl(a.root, s, 0.02, 0.02, 0.1, 6, DARK, x, y, z, { rz: Math.PI / 2 });
    }
  }
  box(a.root, s, 0.42, 0.05, 0.42, STEEL_D, 0, 3.735, 0);                // cap plate
  box(a.root, s, 0.2, 0.14, 0.02, WHITE, 0, 1.55, 0.19);                 // plat label kolom
  box(a.root, s, 0.15, 0.03, 0.022, RED, 0, 1.59, 0.19);
  return a;
}

// ---------- 3. cnc_milling_center (1.8 x 2.1 x 1.6, putih) ----------
function cnc_milling_center() {
  const a = wrap('cnc_milling_center');
  const s = seeder(a.id);
  const BODY = 0xe2e8f0, TRIM = 0x2563eb;
  box(a.root, s, 1.74, 0.16, 1.54, DARK, 0, 0.08, 0);                    // plinth
  for (const x of [-0.78, 0.78]) for (const z of [-0.66, 0.66]) {
    cyl(a.root, s, 0.07, 0.085, 0.05, 8, BLACK, x, 0.025, z);            // kaki leveling
  }
  box(a.root, s, 1.8, 1.86, 0.12, BODY, 0, 1.09, -0.74);                 // dinding belakang
  for (const x of [-0.85, 0.85]) box(a.root, s, 0.1, 1.86, 1.6, BODY, x, 1.09, 0); // sisi
  box(a.root, s, 1.8, 0.12, 1.6, BODY, 0, 1.98, 0);                      // atap
  box(a.root, s, 1.8, 0.34, 0.09, BODY, 0, 1.85, 0.755);                 // header depan
  box(a.root, s, 1.8, 0.09, 0.1, TRIM, 0, 1.66, 0.76);                   // strip biru
  box(a.root, s, 1.8, 0.52, 0.09, BODY, 0, 0.42, 0.755);                 // panel bawah depan
  box(a.root, s, 1.2, 0.34, 0.03, 0xcbd5e1, -0.2, 0.42, 0.81);           // pintu servis
  for (let i = 0; i < 6; i++) box(a.root, s, 0.5, 0.025, 0.02, STEEL_D, 0.55, 0.3 + i * 0.055, 0.81); // ventilasi
  // interior: meja + T-slot + benda kerja + ragum
  box(a.root, s, 1.25, 0.12, 0.85, STEEL_D, -0.15, 0.74, 0.05);
  for (let i = 0; i < 4; i++) box(a.root, s, 1.2, 0.015, 0.035, BLACK, -0.15, 0.805, -0.26 + i * 0.2);
  box(a.root, s, 0.42, 0.16, 0.3, 0xb6c2d4, -0.15, 0.89, 0.05, { metalness: 0.5 }); // benda kerja
  for (const x of [-0.42, 0.12]) box(a.root, s, 0.09, 0.2, 0.34, DARK, x, 0.9, 0.05); // rahang ragum
  box(a.root, s, 0.5, 1.0, 0.3, 0xcbd5e1, -0.15, 1.35, -0.55);           // kolom dalam
  // spindle carriage bergerak XYZ
  const carriage = new THREE.Group();
  a.root.add(carriage);
  box(carriage, s, 0.34, 0.42, 0.34, TRIM, 0, 0, 0);
  box(carriage, s, 0.2, 0.14, 0.2, DARK, 0, -0.27, 0);
  cyl(carriage, s, 0.055, 0.065, 0.16, 10, STEEL, 0, -0.4, 0, { metalness: 0.6 });
  cone(carriage, s, 0.032, 0.11, 8, 0xf59e0b, 0, -0.53, 0, { rx: Math.PI }); // mata bor/endmill
  tube(carriage, s, 0.14, -0.1, 0.1, 0.05, -0.42, 0.05, 0.016, 0x0ea5e9); // nozzle coolant
  // pintu geser kaca (frame + kaca) di depan bukaan
  const door = new THREE.Group();
  door.position.set(-0.28, 0, 0.78);
  a.root.add(door);
  box(door, s, 0.98, 0.07, 0.05, DARK, 0, 1.625, 0);
  box(door, s, 0.98, 0.07, 0.05, DARK, 0, 0.72, 0);
  for (const x of [-0.465, 0.465]) box(door, s, 0.05, 0.97, 0.05, DARK, x, 1.17, 0);
  box(door, s, 0.88, 0.84, 0.015, 0x7dd3fc, 0, 1.17, 0,
    { transparent: true, opacity: 0.28, emissive: 0x0369a1, emissiveIntensity: 0.25 });
  cyl(door, s, 0.018, 0.018, 0.42, 6, STEEL, 0.4, 1.17, 0.06);           // handle pintu
  // panel kontrol kanan depan
  box(a.root, s, 0.44, 0.98, 0.1, DARK, 0.64, 1.17, 0.76);
  box(a.root, s, 0.34, 0.3, 0.02, 0x164e63, 0.64, 1.42, 0.82,
    { emissive: 0x06b6d4, emissiveIntensity: 0.9 });                     // layar
  for (let i = 0; i < 3; i++) box(a.root, s, 0.26 - i * 0.05, 0.035, 0.012, 0xa5f3fc, 0.6, 1.5 - i * 0.08, 0.835,
    { emissive: 0x67e8f9, emissiveIntensity: 1.1 });
  const btnCols = [0x22c55e, YELLOW, 0x3b82f6, WHITE, STEEL, BLACK];
  btnCols.forEach((c, i) => {
    cyl(a.root, s, 0.026, 0.026, 0.03, 8, c, 0.52 + (i % 3) * 0.12, 1.12 - Math.floor(i / 3) * 0.12, 0.82,
      { rx: Math.PI / 2, emissive: c, emissiveIntensity: i === 0 ? 0.8 : 0.1 });
  });
  cyl(a.root, s, 0.045, 0.05, 0.04, 10, RED, 0.64, 0.82, 0.82, { rx: Math.PI / 2 }); // e-stop
  cyl(a.root, s, 0.07, 0.07, 0.035, 12, STEEL_D, 0.64, 0.98, 0.82, { rx: Math.PI / 2 }); // handwheel MPG
  // lampu menara status di atap
  cyl(a.root, s, 0.016, 0.016, 0.06, 6, DARK, 0.72, 2.02, 0.6);
  const lampG = cyl(a.root, s, 0.032, 0.032, 0.045, 10, 0x22c55e, 0.72, 2.075, 0.6,
    { emissive: 0x16a34a, emissiveIntensity: 1.2 });
  // chip conveyor keluar sisi kiri bawah
  box(a.root, s, 0.34, 0.16, 0.9, STEEL_D, -0.72, 0.3, 0.3, { rx: -0.18 });
  a.seekTo = (t) => {
    carriage.position.set(
      -0.15 + Math.sin(t * 0.9) * 0.34,
      1.52 + Math.sin(t * 1.8) * 0.045,
      0.05 + Math.sin(t * 0.6 + 1.1) * 0.2);
    door.position.x = -0.28 - Math.pow(tri(t * 0.45), 2) * 0.34;         // pintu geser buka-tutup pelan
    lampG.material.emissiveIntensity = 0.9 + Math.sin(t * 3) * 0.4;
  };
  return a;
}

// ---------- 4. laser_cutter_bed (1.9 x 1.05 x 2.8, gelap) ----------
function laser_cutter_bed() {
  const a = wrap('laser_cutter_bed');
  const s = seeder(a.id);
  for (const x of [-0.82, 0.82]) for (const z of [-1.25, 0, 1.25]) {
    box(a.root, s, 0.1, 0.52, 0.1, DARK, x, 0.26, z);
    cyl(a.root, s, 0.07, 0.08, 0.04, 8, BLACK, x, 0.02, z);
  }
  box(a.root, s, 1.9, 0.34, 2.8, 0x1e293b, 0, 0.69, 0);                  // badan bed
  box(a.root, s, 1.94, 0.07, 2.84, STEEL_D, 0, 0.895, 0);                // bibir atas
  for (let i = 0; i < 13; i++) {                                          // slat grid
    box(a.root, s, 1.66, 0.025, 0.035, 0x64748b, 0, 0.945, -1.26 + i * 0.21);
  }
  box(a.root, s, 1.3, 0.02, 2.0, 0xcbd5e1, -0.08, 0.965, 0.1, { metalness: 0.55 }); // lembaran baja
  // garis potong yang sudah jadi di lembaran
  box(a.root, s, 0.5, 0.006, 0.02, 0x334155, -0.3, 0.978, -0.4);
  box(a.root, s, 0.02, 0.006, 0.7, 0x334155, -0.05, 0.978, -0.05);
  for (const x of [-0.88, 0.88]) box(a.root, s, 0.07, 0.05, 2.7, STEEL, x, 0.955, 0); // rel gantry
  // gantry menyapu sepanjang z, kepala bergerak x
  const gantry = new THREE.Group();
  a.root.add(gantry);
  box(gantry, s, 1.86, 0.15, 0.24, 0x334155, 0, 1.02, 0);
  box(gantry, s, 1.86, 0.045, 0.26, YELLOW, 0, 0.965, 0);
  for (const x of [-0.88, 0.88]) box(gantry, s, 0.16, 0.2, 0.34, DARK, x, 0.98, 0);
  const head = new THREE.Group();
  gantry.add(head);
  box(head, s, 0.24, 0.3, 0.3, 0x475569, 0, 1.02, 0);
  cyl(head, s, 0.05, 0.035, 0.14, 8, BRASS, 0, 0.82, 0);
  cone(head, s, 0.035, 0.09, 8, STEEL, 0, 0.72, 0, { rx: Math.PI });     // nozzle
  const spark = ball(head, s, 0.035, 0xffedd5, 0, 0.665, 0,
    { emissive: 0xff6a00, emissiveIntensity: 2.4, sy: 0.55 });           // titik api
  const sparks = [];
  for (let i = 0; i < 7; i++) {
    const sp = rock(head, s, 0.012, 0xfbbf24, 0, 0.67, 0,
      { emissive: 0xf59e0b, emissiveIntensity: 2 });
    sparks.push(sp);
  }
  tube(gantry, s, -0.85, 1.11, 0, 0.85, 1.11, 0, 0.026, BLACK);          // kabel chain atas gantry
  // panel kontrol + duct exhaust belakang
  box(a.root, s, 0.4, 0.5, 0.12, DARK, 0.68, 0.62, 1.38);
  box(a.root, s, 0.3, 0.22, 0.02, 0x164e63, 0.68, 0.72, 1.45,
    { emissive: 0x06b6d4, emissiveIntensity: 0.9 });
  cyl(a.root, s, 0.035, 0.04, 0.04, 10, RED, 0.68, 0.48, 1.45, { rx: Math.PI / 2 });
  cyl(a.root, s, 0.17, 0.17, 0.34, 10, STEEL, -0.55, 0.72, -1.42, { rx: Math.PI / 2 }); // duct keluar
  cyl(a.root, s, 0.2, 0.2, 0.05, 10, STEEL_D, -0.55, 0.72, -1.58, { rx: Math.PI / 2 });
  for (let i = 0; i < 8; i++) box(a.root, s, 0.16, 0.05, 0.02, i % 2 ? BLACK : YELLOW, -0.77 + i * 0.22, 0.52, 1.41);
  a.seekTo = (t) => {
    gantry.position.z = Math.sin(t * 0.55) * 0.92;
    head.position.x = Math.sin(t * 1.35 + 0.7) * 0.55;
    const flick = 0.75 + 0.45 * Math.sin(t * 37) * Math.sin(t * 23 + 1.7);
    spark.scale.set(flick, flick * 0.55, flick);
    spark.material.emissiveIntensity = 1.8 + flick;
    sparks.forEach((sp, i) => {
      const ph = (t * 2.6 + i * 0.37) % 1;
      const an = i * 2.4;
      sp.position.set(Math.cos(an) * ph * 0.16, 0.67 + ph * 0.07 - ph * ph * 0.06, Math.sin(an) * ph * 0.16);
      const sc = 1 - ph * 0.7;
      sp.scale.set(sc, sc, sc);
    });
  };
  return a;
}

// ---------- 5. cooling_water_chiller (1.1 x 1.45 x 1.2, biru langit) ----------
function cooling_water_chiller() {
  const a = wrap('cooling_water_chiller');
  const s = seeder(a.id);
  const BODY = 0x0ea5e9;
  box(a.root, s, 1.06, 1.18, 1.16, BODY, 0, 0.71, 0);
  box(a.root, s, 1.1, 0.08, 1.2, 0x0284c7, 0, 0.16, 0);                  // skirt bawah
  for (const x of [-0.45, 0.45]) for (const z of [-0.5, 0.5]) {
    cyl(a.root, s, 0.055, 0.055, 0.05, 8, BLACK, x, 0.06, z, { rz: Math.PI / 2 }); // caster
  }
  // grille depan: inset gelap + slat horizontal
  box(a.root, s, 0.86, 0.72, 0.04, DARK, 0, 0.78, 0.59);
  for (let i = 0; i < 9; i++) box(a.root, s, 0.8, 0.035, 0.025, 0x334155, 0, 0.47 + i * 0.078, 0.615, { rx: 0.5 });
  // ventilasi samping
  for (const x of [-0.545, 0.545]) {
    box(a.root, s, 0.03, 0.6, 0.8, 0x0284c7, x, 0.85, 0);
    for (let i = 0; i < 6; i++) box(a.root, s, 0.02, 0.03, 0.72, DARK, x * 1.01, 0.62 + i * 0.095, 0);
  }
  // kipas atas: sumur gelap + bilah berputar + guard
  cyl(a.root, s, 0.42, 0.42, 0.06, 18, DARK, 0, 1.31, 0);
  const fan = new THREE.Group();
  fan.position.y = 1.345;
  a.root.add(fan);
  cyl(fan, s, 0.09, 0.09, 0.07, 10, STEEL_D, 0, 0, 0);
  for (let i = 0; i < 6; i++) {
    const an = i * Math.PI / 3;
    const blade = box(fan, s, 0.3, 0.015, 0.15, 0x334155, Math.cos(an) * 0.23, 0, Math.sin(an) * 0.23);
    blade.rotation.y = -an;
    blade.rotation.x = 0.55;
  }
  for (const r of [0.16, 0.28, 0.4]) torus(a.root, s, r, 0.008, STEEL_D, 0, 1.4, 0, { rx: Math.PI / 2 });
  for (let i = 0; i < 8; i++) {
    const an = i * Math.PI / 4;
    tube(a.root, s, Math.cos(an) * 0.05, 1.4, Math.sin(an) * 0.05, Math.cos(an) * 0.42, 1.4, Math.sin(an) * 0.42, 0.007, STEEL_D);
  }
  // panel kontrol + gauge depan atas
  box(a.root, s, 0.42, 0.24, 0.05, DARK, -0.24, 1.22, 0.6);
  box(a.root, s, 0.3, 0.13, 0.02, 0x164e63, -0.24, 1.25, 0.63,
    { emissive: 0x22d3ee, emissiveIntensity: 1 });
  const needle = box(a.root, s, 0.012, 0.055, 0.01, RED, 0.32, 1.22, 0.635);
  cyl(a.root, s, 0.075, 0.075, 0.04, 14, WHITE, 0.32, 1.22, 0.61, { rx: Math.PI / 2 });
  cyl(a.root, s, 0.082, 0.082, 0.025, 14, DARK, 0.32, 1.22, 0.6, { rx: Math.PI / 2 });
  // pipa air keluar samping bawah + katup
  for (const [z, c] of [[-0.3, 0x2563eb], [0.05, RED]]) {
    cyl(a.root, s, 0.045, 0.045, 0.2, 8, STEEL, 0.58, 0.32, z, { rz: Math.PI / 2 });
    cyl(a.root, s, 0.065, 0.065, 0.04, 8, STEEL_D, 0.66, 0.32, z, { rz: Math.PI / 2 });
    torus(a.root, s, 0.055, 0.012, c, 0.58, 0.44, z, { rx: Math.PI / 2 }); // handwheel katup
    cyl(a.root, s, 0.016, 0.016, 0.09, 6, BRASS, 0.58, 0.39, z);
  }
  a.seekTo = (t) => {
    fan.rotation.y = t * 9;
    needle.rotation.z = -0.7 + Math.sin(t * 1.4) * 0.35;
    needle.position.x = 0.32 + Math.sin(needle.rotation.z) * -0.02;
  };
  return a;
}

// ---------- 6. pneumatic_valve_bank (0.55 x 0.32 x 0.25, biru) ----------
function pneumatic_valve_bank() {
  const a = wrap('pneumatic_valve_bank');
  const s = seeder(a.id);
  box(a.root, s, 0.52, 0.03, 0.16, STEEL_D, 0, 0.015, 0);                // rel DIN
  box(a.root, s, 0.5, 0.09, 0.14, 0xb6c2d4, 0, 0.075, 0, { metalness: 0.5 }); // manifold
  const leds = [];
  for (let i = 0; i < 5; i++) {
    const x = -0.165 + i * 0.0825;
    box(a.root, s, 0.075, 0.07, 0.11, 0x3b82f6, x, 0.155, 0);            // badan katup
    cyl(a.root, s, 0.026, 0.026, 0.07, 8, BLACK, x, 0.225, -0.02);       // koil solenoid
    box(a.root, s, 0.045, 0.035, 0.045, DARK, x, 0.275, -0.02);          // konektor
    const led = box(a.root, s, 0.018, 0.012, 0.01, 0xfbbf24, x, 0.19, 0.058,
      { emissive: 0xf59e0b, emissiveIntensity: 0.3 });
    leds.push(led);
    for (const dx of [-0.02, 0.02]) {
      cyl(a.root, s, 0.013, 0.016, 0.035, 6, BRASS, x + dx, 0.075, 0.085, { rx: Math.PI / 2 }); // fitting
      const col = dx < 0 ? 0x2563eb : RED;
      tube(a.root, s, x + dx, 0.075, 0.1, x + dx, 0.05, 0.16, 0.009, col);   // selang warna
      tube(a.root, s, x + dx, 0.05, 0.16, x + dx + 0.03, 0.012, 0.19, 0.009, col);
    }
  }
  // regulator + gauge di ujung kanan
  cyl(a.root, s, 0.035, 0.04, 0.1, 8, DARK, 0.235, 0.12, 0);
  cyl(a.root, s, 0.045, 0.045, 0.035, 10, RED, 0.235, 0.2, 0);            // knob regulator
  cyl(a.root, s, 0.04, 0.04, 0.025, 12, WHITE, 0.235, 0.12, 0.075, { rx: Math.PI / 2 });
  box(a.root, s, 0.008, 0.03, 0.008, RED, 0.235, 0.13, 0.09, { rz: -0.6 });
  cyl(a.root, s, 0.02, 0.024, 0.06, 6, BRASS, -0.255, 0.075, 0, { rz: Math.PI / 2 }); // port masuk
  tube(a.root, s, -0.28, 0.075, 0, -0.3, 0.02, 0.05, 0.011, 0x0ea5e9);
  a.seekTo = (t) => {
    leds.forEach((led, i) => {
      const ph = (t * 1.6 - i * 0.22) % 1;
      led.material.emissiveIntensity = ph > 0 && ph < 0.45 ? 2.2 : 0.25; // LED solenoid bergiliran
    });
  };
  return a;
}

// ---------- 7. scrap_metal_bin (1.1 x 0.85 x 1.2) — statis ----------
function scrap_metal_bin() {
  const a = wrap('scrap_metal_bin');
  const s = seeder(a.id);
  const WALL = 0x475569;
  for (const x of [-0.38, 0.38]) box(a.root, s, 0.14, 0.12, 1.1, DARK, x, 0.06, 0); // kantong forklift
  box(a.root, s, 0.86, 0.06, 0.96, STEEL_D, 0, 0.15, 0);                 // lantai bak
  // dinding trapesium miring keluar
  box(a.root, s, 0.98, 0.68, 0.045, WALL, 0, 0.5, 0.53, { rx: 0.16 });
  box(a.root, s, 0.98, 0.68, 0.045, WALL, 0, 0.5, -0.53, { rx: -0.16 });
  box(a.root, s, 0.045, 0.68, 1.08, WALL, 0.48, 0.5, 0, { rz: -0.16 });
  box(a.root, s, 0.045, 0.68, 1.08, WALL, -0.48, 0.5, 0, { rz: 0.16 });
  for (const x of [-0.52, 0.52]) for (const z of [-0.57, 0.57]) {
    box(a.root, s, 0.07, 0.72, 0.07, STEEL_D, x, 0.5, z, { rx: z > 0 ? 0.1 : -0.1, rz: x > 0 ? -0.1 : 0.1 });
  }
  // bibir rim atas
  box(a.root, s, 1.12, 0.05, 0.07, STEEL_D, 0, 0.855, 0.585);
  box(a.root, s, 1.12, 0.05, 0.07, STEEL_D, 0, 0.855, -0.585);
  box(a.root, s, 0.07, 0.05, 1.24, STEEL_D, 0.545, 0.855, 0);
  box(a.root, s, 0.07, 0.05, 1.24, STEEL_D, -0.545, 0.855, 0);
  for (const x of [-0.45, 0.45]) torus(a.root, s, 0.05, 0.014, DARK, x, 0.9, 0.585); // lug angkat
  box(a.root, s, 0.4, 0.16, 0.02, YELLOW, 0, 0.55, 0.6, { rx: 0.16 });   // plat label scrap
  // serpihan logam di dalam: potongan pipa, plat bengkok, gumpalan
  const rngCols = [0x94a3b8, 0x64748b, 0xb45309, 0x7c8aa0, 0x8a5a33];
  for (let i = 0; i < 9; i++) {
    const x = -0.34 + (i % 3) * 0.32 + Math.sin(i * 7.3) * 0.05;
    const z = -0.36 + Math.floor(i / 3) * 0.34 + Math.cos(i * 5.1) * 0.05;
    rock(a.root, s, 0.12 + (i % 3) * 0.02, rngCols[i % 5], x, 0.68 + (i % 2) * 0.06, z,
      { ry: i * 1.3, metalness: 0.45 });
  }
  for (let i = 0; i < 5; i++) {
    cyl(a.root, s, 0.035, 0.035, 0.42, 8, STEEL, -0.3 + i * 0.15, 0.8, -0.2 + (i % 2) * 0.3,
      { rz: Math.PI / 2 - 0.25 + i * 0.12, ry: i * 0.7, metalness: 0.55 });
    box(a.root, s, 0.3, 0.015, 0.18, rngCols[(i + 2) % 5], -0.25 + i * 0.13, 0.82, 0.25 - (i % 3) * 0.18,
      { rx: 0.4 - i * 0.15, ry: i * 0.9, metalness: 0.4 });
  }
  torus(a.root, s, 0.13, 0.022, 0x64748b, 0.22, 0.82, 0.3, { rx: 1.1, metalness: 0.5 }); // gulungan kawat
  return a;
}

// ---------- 8. stretch_wrap_turntable (1.4 x 1.85 x 1.5) ----------
function stretch_wrap_turntable() {
  const a = wrap('stretch_wrap_turntable');
  const s = seeder(a.id);
  box(a.root, s, 1.34, 0.1, 1.44, DARK, 0.02, 0.05, 0);                  // rangka dasar
  const spinner = new THREE.Group();
  spinner.position.set(0.14, 0, 0);
  a.root.add(spinner);
  cyl(spinner, s, 0.58, 0.6, 0.09, 20, 0x334155, 0, 0.145, 0);           // meja putar
  for (let i = 0; i < 10; i++) {
    const an = i * Math.PI / 5;
    box(spinner, s, 0.14, 0.02, 0.06, i % 2 ? YELLOW : BLACK,
      Math.cos(an) * 0.55, 0.195, Math.sin(an) * 0.55, { ry: -an });     // strip tepi meja
  }
  // palet kayu + tumpukan karton terbungkus film
  for (let i = 0; i < 5; i++) box(spinner, s, 0.86, 0.025, 0.13, 0xb45309, 0, 0.27, -0.36 + i * 0.18);
  for (const x of [-0.36, 0, 0.36]) box(spinner, s, 0.12, 0.07, 0.86, 0x92400e, x, 0.225, 0);
  const boxCols = [0xd97706, 0xc2711d, 0xe08a2e];
  for (let layer = 0; layer < 3; layer++) {
    for (const [dx, dz] of [[-0.21, -0.21], [0.21, -0.21], [-0.21, 0.21], [0.21, 0.21]]) {
      box(spinner, s, 0.4, 0.3, 0.4, boxCols[(layer + (dx > 0 ? 1 : 0)) % 3],
        dx, 0.435 + layer * 0.305, dz, { ry: Math.sin(layer * 3 + dx * 9) * 0.03 });
    }
  }
  box(spinner, s, 0.88, 0.92, 0.88, 0xe0f2fe, 0, 0.75, 0,
    { transparent: true, opacity: 0.3 });                                 // lapisan film stretch
  for (let i = 0; i < 4; i++) box(spinner, s, 0.9, 0.03, 0.9, 0xf0f9ff, 0, 0.42 + i * 0.24, 0,
    { transparent: true, opacity: 0.45 });
  // tiang film di kiri
  box(a.root, s, 0.2, 1.85, 0.26, 0x334155, -0.58, 0.925, 0);
  box(a.root, s, 0.24, 0.07, 0.34, DARK, -0.58, 1.835, 0);
  box(a.root, s, 0.05, 1.6, 0.05, STEEL, -0.46, 0.95, 0.1);               // rel carriage
  box(a.root, s, 0.16, 0.34, 0.2, DARK, -0.58, 1.5, 0.24);                // panel kontrol tiang
  box(a.root, s, 0.11, 0.13, 0.02, 0x164e63, -0.58, 1.57, 0.35,
    { emissive: 0x22d3ee, emissiveIntensity: 0.9 });
  cyl(a.root, s, 0.03, 0.035, 0.04, 10, RED, -0.58, 1.42, 0.35, { rx: Math.PI / 2 });
  const carriage = new THREE.Group();
  a.root.add(carriage);
  box(carriage, s, 0.2, 0.34, 0.3, 0x475569, -0.5, 0, 0);                 // carriage film
  cyl(carriage, s, 0.085, 0.085, 0.42, 12, 0xf0f9ff, -0.36, 0, -0.06,
    { transparent: true, opacity: 0.75 });                                // rol film
  cyl(carriage, s, 0.03, 0.03, 0.46, 8, 0xb45309, -0.36, 0, -0.06);
  for (const dz of [0.08, 0.16]) cyl(carriage, s, 0.032, 0.032, 0.4, 8, STEEL_D, -0.33, 0, dz);
  box(carriage, s, 0.34, 0.4, 0.008, 0xe0f2fe, -0.12, 0, 0.1,
    { transparent: true, opacity: 0.35, ry: 0.25 });                      // lembar film ke muatan
  a.seekTo = (t) => {
    spinner.rotation.y = t * 0.85;
    carriage.position.y = 0.45 + tri(t * 0.85) * 0.95;                    // carriage naik-turun seirama putaran
  };
  return a;
}

// ---------- 9. barcode_label_applicator (0.45 x 1.1 x 0.45) ----------
function barcode_label_applicator() {
  const a = wrap('barcode_label_applicator');
  const s = seeder(a.id);
  box(a.root, s, 0.42, 0.04, 0.42, STEEL_D, 0, 0.02, 0);                 // base plate
  for (const x of [-0.16, 0.16]) for (const z of [-0.16, 0.16]) {
    cyl(a.root, s, 0.018, 0.018, 0.03, 6, DARK, x, 0.055, z);
  }
  cyl(a.root, s, 0.035, 0.04, 0.62, 10, STEEL, -0.1, 0.35, -0.08);       // tiang
  box(a.root, s, 0.3, 0.42, 0.34, 0x64748b, -0.02, 0.88, -0.02);         // kabinet printer
  box(a.root, s, 0.24, 0.3, 0.02, DARK, -0.02, 0.9, 0.16);               // jendela media
  const roll = new THREE.Group();
  roll.position.set(-0.06, 0.95, 0.19);
  a.root.add(roll);
  cyl(roll, s, 0.105, 0.105, 0.05, 16, WHITE, 0, 0, 0, { rx: Math.PI / 2 }); // rol label
  cyl(roll, s, 0.035, 0.035, 0.07, 10, 0xb45309, 0, 0, 0, { rx: Math.PI / 2 });
  cyl(a.root, s, 0.055, 0.055, 0.05, 12, 0xe2e8f0, 0.1, 0.78, 0.19, { rx: Math.PI / 2 }); // rol take-up
  box(a.root, s, 0.16, 0.02, 0.008, WHITE, 0.03, 0.85, 0.2, { rz: -0.5 }); // pita label
  box(a.root, s, 0.18, 0.12, 0.02, 0x164e63, -0.02, 1.08, 0.1, { rx: -0.3, emissive: 0x22d3ee, emissiveIntensity: 0.8 }); // HMI miring
  // lengan aplikator berayun + tamp pad
  const arm = new THREE.Group();
  arm.position.set(0.02, 0.72, 0.05);
  a.root.add(arm);
  cyl(arm, s, 0.045, 0.045, 0.1, 10, DARK, 0, 0, 0, { rx: Math.PI / 2 });
  box(arm, s, 0.2, 0.05, 0.07, STEEL_D, 0.1, 0, 0);
  const pad = new THREE.Group();
  pad.position.set(0.21, 0, 0);
  arm.add(pad);
  cyl(pad, s, 0.02, 0.02, 0.12, 8, STEEL, 0, -0.05, 0);
  box(pad, s, 0.13, 0.025, 0.1, BLACK, 0, -0.12, 0);                     // tamp pad
  box(pad, s, 0.1, 0.008, 0.075, WHITE, 0, -0.137, 0);                   // label siap tempel
  for (let i = 0; i < 4; i++) box(pad, s, 0.008, 0.004, 0.05, BLACK, -0.03 + i * 0.02, -0.143, 0); // barcode
  const eye = ball(a.root, s, 0.018, RED, 0.16, 0.6, 0.14, { emissive: 0xdc2626, emissiveIntensity: 1.4 });
  tube(a.root, s, -0.1, 0.66, -0.08, 0.08, 0.7, 0.02, 0.012, BLACK);     // kabel
  a.seekTo = (t) => {
    const cyc = tri(t * 1.5);
    arm.rotation.z = -0.12 - Math.pow(cyc, 2) * 0.5;                     // lengan turun menempel
    pad.position.x = 0.21 + Math.sin(t * 1.5) * 0.015;
    roll.rotation.z = -t * 0.9;
    eye.material.emissiveIntensity = Math.sin(t * 6) > 0 ? 2 : 0.4;
  };
  return a;
}

// ---------- 10. industrial_air_compressor (1.2 x 1.35 x 0.95, biru) ----------
function industrial_air_compressor() {
  const a = wrap('industrial_air_compressor');
  const s = seeder(a.id);
  const BLUE = 0x1d4ed8;
  const tank = cyl(a.root, s, 0.34, 0.34, 0.92, 16, BLUE, 0, 0.44, 0, { rz: Math.PI / 2 });
  tank.scale.set(1, 1, 1);
  for (const x of [-0.46, 0.46]) ball(a.root, s, 0.34, BLUE, x, 0.44, 0, { sx: 0.45 }); // tutup tangki
  for (const x of [-0.34, 0.34]) {
    box(a.root, s, 0.16, 0.16, 0.5, DARK, x, 0.1, 0);                    // saddle kaki
    box(a.root, s, 0.2, 0.04, 0.62, DARK, x, 0.02, 0);
  }
  cyl(a.root, s, 0.02, 0.02, 0.12, 6, BRASS, 0.3, 0.08, 0.2, { rx: 0.5 }); // drain valve
  box(a.root, s, 0.95, 0.05, 0.55, STEEL_D, 0, 0.8, 0);                  // dek atas tangki
  // motor bersirip kiri
  const motor = cyl(a.root, s, 0.17, 0.17, 0.42, 12, 0x334155, -0.28, 1.0, -0.08, { rz: Math.PI / 2 });
  for (let i = 0; i < 6; i++) torus(a.root, s, 0.175, 0.012, DARK, -0.44 + i * 0.065, 1.0, -0.08, { ry: Math.PI / 2 });
  box(a.root, s, 0.16, 0.1, 0.14, DARK, -0.28, 1.2, -0.08);              // terminal box motor
  // pompa: crankcase + dua silinder V + kepala
  box(a.root, s, 0.34, 0.3, 0.34, 0x1e40af, 0.3, 0.98, -0.05);
  for (const rz of [-0.45, 0.45]) {
    const cylBlock = cyl(a.root, s, 0.085, 0.1, 0.3, 10, DARK, 0.3 + Math.sin(rz) * -0.12, 1.22, -0.05, { rz });
    cylBlock.position.x = 0.3 - Math.sin(rz) * 0.13;
    for (let i = 0; i < 3; i++) {
      torus(a.root, s, 0.1, 0.01, BLACK, 0.3 - Math.sin(rz) * (0.06 + i * 0.07), 1.16 + i * 0.07, -0.05,
        { rx: Math.PI / 2, rz });
    }
  }
  box(a.root, s, 0.42, 0.07, 0.2, STEEL_D, 0.3, 1.36, -0.05);            // kepala silinder
  // flywheel / pulley depan berputar + sabuk ke motor
  const wheel = new THREE.Group();
  wheel.position.set(0.3, 0.98, 0.24);
  a.root.add(wheel);
  torus(wheel, s, 0.21, 0.035, DARK, 0, 0, 0);
  for (let i = 0; i < 4; i++) box(wheel, s, 0.4, 0.045, 0.04, STEEL_D, 0, 0, 0, { rz: i * Math.PI / 4 });
  cyl(wheel, s, 0.055, 0.055, 0.08, 10, STEEL, 0, 0, 0, { rx: Math.PI / 2 });
  cyl(a.root, s, 0.075, 0.075, 0.06, 12, STEEL_D, -0.28, 1.0, 0.24, { rx: Math.PI / 2 }); // pulley motor
  tube(a.root, s, -0.28, 1.07, 0.24, 0.3, 1.19, 0.24, 0.02, BLACK);     // sabuk atas
  tube(a.root, s, -0.28, 0.93, 0.24, 0.3, 0.77, 0.24, 0.02, BLACK);     // sabuk bawah
  // pipa tembaga pompa -> tangki, pressure switch, gauge
  tube(a.root, s, 0.42, 1.32, -0.05, 0.5, 0.95, 0.12, 0.022, 0xb45309, { metalness: 0.6 });
  tube(a.root, s, 0.5, 0.95, 0.12, 0.42, 0.72, 0.2, 0.022, 0xb45309, { metalness: 0.6 });
  box(a.root, s, 0.14, 0.18, 0.1, DARK, -0.02, 0.92, 0.3);               // pressure switch
  cyl(a.root, s, 0.07, 0.07, 0.035, 14, WHITE, -0.02, 1.08, 0.36, { rx: Math.PI / 2 });
  cyl(a.root, s, 0.078, 0.078, 0.02, 14, DARK, -0.02, 1.08, 0.35, { rx: Math.PI / 2 });
  const needle = box(a.root, s, 0.01, 0.05, 0.008, RED, -0.02, 1.095, 0.385);
  cyl(a.root, s, 0.018, 0.024, 0.07, 6, BRASS, 0.48, 0.82, -0.18);       // safety valve
  torus(a.root, s, 0.03, 0.007, STEEL, 0.48, 0.9, -0.18);
  const body = a.root;
  a.seekTo = (t) => {
    wheel.rotation.z = -t * 7;
    needle.rotation.z = -0.85 + Math.sin(t * 0.7) * 0.25 + Math.sin(t * 14) * 0.04;
    body.position.y = Math.sin(t * 28) * 0.0016;                         // getaran mesin halus
  };
  return a;
}

// ---------- 11. overhead_busbar_track (0.22 x 0.25 x 3.4, melayang) ----------
function overhead_busbar_track() {
  const a = wrap('overhead_busbar_track');
  const s = seeder(a.id);
  const Y = 2.6;                                                          // melayang di atas lantai
  box(a.root, s, 0.18, 0.16, 3.4, 0xd97706, 0, Y, 0);                    // kanal busbar
  box(a.root, s, 0.2, 0.04, 3.4, 0xb45309, 0, Y + 0.1, 0);
  box(a.root, s, 0.07, 0.05, 3.36, BLACK, 0, Y - 0.09, 0);               // slot bawah
  for (const x of [-0.055, 0.055]) box(a.root, s, 0.018, 0.03, 3.36, 0xf59e0b, x, Y - 0.075, 0, { metalness: 0.7 }); // konduktor tembaga
  for (const z of [-1.72, 1.72]) box(a.root, s, 0.22, 0.2, 0.06, DARK, 0, Y, z); // end cap
  for (let i = 0; i < 5; i++) {
    const z = -1.36 + i * 0.68;
    box(a.root, s, 0.26, 0.07, 0.12, STEEL_D, 0, Y + 0.13, z);           // klem hanger
    cyl(a.root, s, 0.016, 0.016, 0.5, 6, STEEL, 0, Y + 0.4, z);          // batang gantung
    box(a.root, s, 0.16, 0.03, 0.16, STEEL_D, 0, Y + 0.66, z);           // plat plafon
  }
  // troli kabel berjalan di slot
  const trolley = new THREE.Group();
  a.root.add(trolley);
  box(trolley, s, 0.13, 0.11, 0.3, DARK, 0, Y - 0.14, 0);
  for (const dz of [-0.1, 0.1]) for (const x of [-0.05, 0.05]) {
    cyl(trolley, s, 0.032, 0.032, 0.025, 10, BLACK, x, Y - 0.075, dz, { rz: Math.PI / 2 });
  }
  const lamp = ball(trolley, s, 0.02, 0x22c55e, 0, Y - 0.14, 0.17,
    { emissive: 0x16a34a, emissiveIntensity: 1.4 });
  const drop = new THREE.Group();
  drop.position.set(0, Y - 0.2, 0);
  trolley.add(drop);
  tube(drop, s, 0, 0, 0, 0.02, -0.55, 0.05, 0.016, BLACK);               // kabel turun
  tube(drop, s, 0.02, -0.55, 0.05, 0.05, -0.95, 0.1, 0.016, BLACK);
  box(drop, s, 0.09, 0.16, 0.07, YELLOW, 0.06, -1.05, 0.11);             // pendant / konektor
  cyl(drop, s, 0.022, 0.026, 0.035, 8, RED, 0.06, -0.99, 0.155, { rx: Math.PI / 2 });
  cyl(drop, s, 0.018, 0.018, 0.03, 8, 0x22c55e, 0.06, -1.08, 0.155, { rx: Math.PI / 2 });
  // festoon kabel menggantung di sepanjang rel
  for (let i = 0; i < 4; i++) {
    const z0 = -1.36 + i * 0.68;
    tube(a.root, s, 0.14, Y - 0.05, z0, 0.17, Y - 0.34, z0 + 0.34, 0.013, BLACK);
    tube(a.root, s, 0.17, Y - 0.34, z0 + 0.34, 0.14, Y - 0.05, z0 + 0.68, 0.013, BLACK);
  }
  a.seekTo = (t) => {
    trolley.position.z = Math.sin(t * 0.5) * 1.2;
    drop.rotation.x = Math.cos(t * 0.5) * 0.09;                          // ayunan kabel ikut gerak
    lamp.material.emissiveIntensity = 1 + Math.sin(t * 4) * 0.7;
  };
  return a;
}

// ---------- 12. steel_mezzanine_stairs (0.95 x 2.2 x 2.4, kuning) — statis ----------
function steel_mezzanine_stairs() {
  const a = wrap('steel_mezzanine_stairs');
  const s = seeder(a.id);
  const steps = 8, rise = 0.16, run = 0.2;
  const topY = steps * rise;                                              // 1.85
  const zBot = 1.05;
  // anak tangga grating + nosing
  for (let i = 0; i < steps; i++) {
    const y = (i + 1) * rise, z = zBot - i * run;
    box(a.root, s, 0.82, 0.04, 0.24, STEEL_D, 0, y - 0.02, z);
    box(a.root, s, 0.82, 0.045, 0.035, YELLOW, 0, y - 0.022, z + 0.11);  // nosing kuning
    for (let g = 0; g < 5; g++) box(a.root, s, 0.03, 0.012, 0.2, DARK, -0.32 + g * 0.16, y + 0.004, z);
  }
  // stringer miring dua sisi
  const sDy = topY - 0.18, sDz = -(steps * run + 0.1);
  const slopeLen = Math.hypot(sDy, sDz);
  for (const x of [-0.44, 0.44]) {
    box(a.root, s, 0.05, 0.28, slopeLen, YELLOW, x, 0.13 + sDy / 2, zBot + 0.05 + sDz / 2,
      { rx: Math.atan2(-sDy, sDz) });
  }
  // bordes atas + kaki + bracing X
  const landZ = zBot - steps * run - 0.28;
  box(a.root, s, 0.9, 0.05, 0.62, STEEL_D, 0, topY - 0.025, landZ);
  box(a.root, s, 0.9, 0.1, 0.03, YELLOW, 0, topY + 0.05, landZ - 0.3);   // kick plate bordes
  for (const x of [-0.4, 0.4]) for (const z of [landZ - 0.24, landZ + 0.24]) {
    box(a.root, s, 0.07, topY, 0.07, STEEL_D, x, topY / 2, z);
    box(a.root, s, 0.16, 0.03, 0.16, DARK, x, 0.015, z);
  }
  tube(a.root, s, -0.4, 0.15, landZ - 0.24, 0.4, topY - 0.2, landZ - 0.24, 0.022, STEEL_D);
  tube(a.root, s, 0.4, 0.15, landZ - 0.24, -0.4, topY - 0.2, landZ - 0.24, 0.022, STEEL_D);
  // railing tangga: tiang + rel atas/tengah mengikuti kemiringan
  for (const x of [-0.44, 0.44]) {
    for (let i = 0; i <= 4; i++) {
      const f = i / 4;
      const y = f * topY, z = zBot + 0.08 - f * (steps * run + 0.05);
      tube(a.root, s, x, y, z, x, y + 0.88, z, 0.024, YELLOW);
    }
    tube(a.root, s, x, 0.9, zBot + 0.1, x, topY + 0.9, landZ + 0.28, 0.028, YELLOW);
    tube(a.root, s, x, 0.52, zBot + 0.1, x, topY + 0.52, landZ + 0.28, 0.02, YELLOW);
    // railing bordes sisi + belakang
    tube(a.root, s, x, topY, landZ - 0.28, x, topY + 0.88, landZ - 0.28, 0.024, YELLOW);
    tube(a.root, s, x, topY + 0.88, landZ + 0.28, x, topY + 0.88, landZ - 0.28, 0.028, YELLOW);
    tube(a.root, s, x, topY + 0.5, landZ + 0.28, x, topY + 0.5, landZ - 0.28, 0.02, YELLOW);
  }
  tube(a.root, s, -0.44, topY + 0.88, landZ - 0.28, 0.44, topY + 0.88, landZ - 0.28, 0.028, YELLOW);
  tube(a.root, s, -0.44, topY + 0.5, landZ - 0.28, 0.44, topY + 0.5, landZ - 0.28, 0.02, YELLOW);
  return a;
}

// ---------- 13. parts_feeder_bowl (0.55 x 0.65 x 0.55) ----------
function parts_feeder_bowl() {
  const a = wrap('parts_feeder_bowl');
  const s = seeder(a.id);
  box(a.root, s, 0.44, 0.22, 0.44, STEEL_D, 0, 0.13, 0);                 // kabinet base
  for (const x of [-0.17, 0.17]) for (const z of [-0.17, 0.17]) {
    cyl(a.root, s, 0.035, 0.04, 0.045, 8, BLACK, x, 0.022, z);           // kaki karet
  }
  box(a.root, s, 0.2, 0.1, 0.03, DARK, 0, 0.14, 0.225);                  // panel kontrol
  cyl(a.root, s, 0.028, 0.028, 0.03, 10, 0x3b82f6, -0.05, 0.14, 0.24, { rx: Math.PI / 2 }); // knob kecepatan
  ball(a.root, s, 0.014, 0x22c55e, 0.05, 0.17, 0.24, { emissive: 0x16a34a, emissiveIntensity: 1.2 });
  const bowl = new THREE.Group();
  bowl.position.y = 0.24;
  a.root.add(bowl);
  cyl(bowl, s, 0.19, 0.23, 0.09, 14, DARK, 0, 0.045, 0);                 // unit drive vibratory
  cyl(bowl, s, 0.275, 0.21, 0.24, 18, STEEL, 0, 0.21, 0, { metalness: 0.45 }); // dinding mangkuk
  cyl(bowl, s, 0.255, 0.255, 0.02, 18, 0x64748b, 0, 0.14, 0);            // dasar dalam
  cone(bowl, s, 0.13, 0.12, 12, 0x8fa3ba, 0, 0.2, 0, { metalness: 0.4 }); // gundukan tengah
  torus(bowl, s, 0.275, 0.014, STEEL_D, 0, 0.33, 0, { rx: Math.PI / 2 }); // bibir mangkuk
  // track spiral naik di dinding dalam
  const turns = 1.6, segs = 42;
  for (let i = 0; i < segs; i++) {
    const f = i / segs;
    const an = f * turns * Math.PI * 2 + 0.6;
    const seg = box(bowl, s, 0.075, 0.012, 0.055, 0xb6c2d4,
      Math.cos(an) * 0.225, 0.16 + f * 0.15, Math.sin(an) * 0.225, { metalness: 0.5 });
    seg.rotation.y = -an;
    seg.rotation.z = 0.06;
  }
  // part kecil merambat di spiral
  const parts = [];
  for (let i = 0; i < 10; i++) {
    const p = i % 2
      ? cyl(bowl, s, 0.016, 0.016, 0.03, 6, BRASS, 0, 0, 0, { metalness: 0.6 })
      : box(bowl, s, 0.035, 0.02, 0.025, 0x38bdf8, 0, 0, 0);
    parts.push(p);
  }
  for (let i = 0; i < 7; i++) {                                           // part lepas di dasar
    const an = i * 2.2;
    box(bowl, s, 0.035, 0.02, 0.025, i % 2 ? BRASS : 0x38bdf8,
      Math.cos(an) * 0.15, 0.16, Math.sin(an) * 0.15, { ry: an });
  }
  // chute keluar lurus ke depan
  box(a.root, s, 0.09, 0.015, 0.24, 0xb6c2d4, 0.16, 0.55, 0.29, { rx: 0.1, metalness: 0.5 });
  for (const dx of [-0.045, 0.045]) box(a.root, s, 0.012, 0.04, 0.24, STEEL_D, 0.16 + dx, 0.57, 0.29, { rx: 0.1 });
  tube(a.root, s, 0.16, 0.52, 0.38, 0.16, 0.24, 0.2, 0.014, STEEL_D);    // penyangga chute
  a.seekTo = (t) => {
    bowl.position.y = 0.24 + Math.sin(t * 55) * 0.0016;                  // getar halus vibratory
    bowl.rotation.y = Math.sin(t * 55) * 0.004;
    parts.forEach((p, i) => {
      const f = ((t * 0.07 + i / parts.length) % 1);
      const an = f * turns * Math.PI * 2 + 0.6;
      p.position.set(Math.cos(an) * 0.225, 0.185 + f * 0.15, Math.sin(an) * 0.225);
      p.rotation.y = -an;
      const sc = Math.min(1, Math.min(f, 1 - f) * 14);                   // muncul/hilang di ujung spiral
      p.scale.set(sc, sc, sc);
    });
  };
  return a;
}

// ---------- 14. robot_safety_cage (2.4 x 1.9 x 2.4, kuning) — statis ----------
function robot_safety_cage() {
  const a = wrap('robot_safety_cage');
  const s = seeder(a.id);
  const H = 1.9, E = 1.12;                                                // setengah bentang
  for (const x of [-E, E]) for (const z of [-E, E]) {
    box(a.root, s, 0.08, H, 0.08, YELLOW, x, H / 2, z);                  // tiang sudut
    box(a.root, s, 0.16, 0.03, 0.16, STEEL_D, x, 0.015, z);
    for (const dx of [-0.06, 0.06]) cyl(a.root, s, 0.016, 0.016, 0.035, 6, DARK, x + dx, 0.045, z + dx);
  }
  // rel atas + tengah keliling
  for (const y of [H - 0.04, 0.98, 0.1]) {
    box(a.root, s, 2 * E + 0.08, 0.06, 0.05, YELLOW, 0, y, -E);
    box(a.root, s, 0.05, 0.06, 2 * E + 0.08, YELLOW, -E, y, 0);
    box(a.root, s, 0.05, 0.06, 2 * E + 0.08, YELLOW, E, y, 0);
    if (y !== 0.98) box(a.root, s, 2 * E + 0.08, 0.06, 0.05, YELLOW, 0, y, E);
  }
  // panel jaring: grid batang tipis (bukan kotak transparan)
  const meshPanel = (cx, cz, len, alongX) => {
    const n = Math.round(len / 0.19);
    for (let i = 0; i <= n; i++) {
      const off = -len / 2 + (i / n) * len;
      if (alongX) box(a.root, s, 0.014, H - 0.24, 0.014, 0x334155, cx + off, H / 2, cz);
      else box(a.root, s, 0.014, H - 0.24, 0.014, 0x334155, cx, H / 2, cz + off);
    }
    for (let i = 0; i < 7; i++) {
      const y = 0.24 + i * 0.24;
      if (alongX) box(a.root, s, len, 0.014, 0.014, 0x334155, cx, y, cz);
      else box(a.root, s, 0.014, 0.014, len, 0x334155, cx, y, cz);
    }
  };
  meshPanel(0, -E, 2 * E - 0.08, true);                                   // belakang
  meshPanel(-E, 0, 2 * E - 0.08, false);                                  // kiri
  meshPanel(E, 0, 2 * E - 0.08, false);                                   // kanan
  meshPanel(-0.72, E, 0.8, true);                                         // depan kiri (tetap)
  // pintu interlock depan kanan: frame + jaring + engsel + switch
  const doorX = 0.42, doorW = 1.36;
  box(a.root, s, doorW, 0.07, 0.06, YELLOW, doorX, H - 0.16, E);
  box(a.root, s, doorW, 0.07, 0.06, YELLOW, doorX, 0.16, E);
  for (const x of [doorX - doorW / 2, doorX + doorW / 2]) box(a.root, s, 0.07, H - 0.24, 0.06, YELLOW, x, H / 2, E);
  const dn = 7;
  for (let i = 1; i < dn; i++) {
    box(a.root, s, 0.014, H - 0.38, 0.014, 0x334155, doorX - doorW / 2 + (i / dn) * doorW, H / 2, E);
  }
  for (let i = 0; i < 6; i++) box(a.root, s, doorW - 0.1, 0.014, 0.014, 0x334155, doorX, 0.36 + i * 0.24, E);
  for (const y of [0.45, 1.45]) cyl(a.root, s, 0.028, 0.028, 0.16, 8, DARK, doorX + doorW / 2 + 0.03, y, E); // engsel
  box(a.root, s, 0.1, 0.22, 0.09, DARK, doorX - doorW / 2 - 0.02, 1.05, E + 0.03); // switch interlock
  ball(a.root, s, 0.02, 0x22c55e, doorX - doorW / 2 - 0.02, 1.13, E + 0.085,
    { emissive: 0x16a34a, emissiveIntensity: 1.5 });
  cyl(a.root, s, 0.016, 0.016, 0.3, 6, DARK, doorX - doorW / 2 + 0.14, 1.0, E + 0.07); // handle pintu
  box(a.root, s, 0.34, 0.24, 0.02, WHITE, -0.72, 1.35, E + 0.03);        // rambu peringatan
  box(a.root, s, 0.34, 0.07, 0.022, RED, -0.72, 1.435, E + 0.03);
  box(a.root, s, 0.26, 0.03, 0.022, BLACK, -0.72, 1.32, E + 0.03);
  box(a.root, s, 0.2, 0.03, 0.022, BLACK, -0.72, 1.26, E + 0.03);
  // kick plate bawah keliling
  box(a.root, s, 2 * E, 0.14, 0.025, STEEL_D, 0, 0.07, -E);
  box(a.root, s, 0.025, 0.14, 2 * E, STEEL_D, -E, 0.07, 0);
  box(a.root, s, 0.025, 0.14, 2 * E, STEEL_D, E, 0.07, 0);
  return a;
}

// ---------- 15. agv_transport_cart (0.75 x 0.32 x 1.05, merah) ----------
function agv_transport_cart() {
  const a = wrap('agv_transport_cart');
  const s = seeder(a.id);
  const cart = new THREE.Group();
  a.root.add(cart);
  box(cart, s, 0.72, 0.16, 1.02, RED, 0, 0.17, 0);                       // badan rendah
  box(cart, s, 0.76, 0.06, 1.06, DARK, 0, 0.08, 0);                      // bumper bawah
  box(cart, s, 0.66, 0.04, 0.9, 0x991b1b, 0, 0.27, -0.03);               // dek atas
  box(cart, s, 0.74, 0.05, 0.08, YELLOW, 0, 0.13, 0.52);                 // strip depan
  for (const x of [-0.24, 0.24]) {
    box(cart, s, 0.14, 0.06, 0.03, 0xfef9c3, x, 0.19, 0.525,
      { emissive: 0xfde68a, emissiveIntensity: 1.3 });                   // lampu depan
    box(cart, s, 0.14, 0.05, 0.03, 0x7f1d1d, x, 0.19, -0.525,
      { emissive: 0xdc2626, emissiveIntensity: 0.9 });                   // lampu belakang
  }
  const wheels = [];
  for (const x of [-0.34, 0.34]) for (const z of [-0.36, 0.36]) {
    const w = new THREE.Group();
    w.position.set(x, 0.085, z);
    cart.add(w);
    cyl(w, s, 0.085, 0.085, 0.06, 12, BLACK, 0, 0, 0, { rz: Math.PI / 2 });
    cyl(w, s, 0.04, 0.04, 0.07, 8, STEEL, 0, 0, 0, { rz: Math.PI / 2 });
    box(w, s, 0.075, 0.15, 0.03, STEEL_D, 0, 0, 0);
    wheels.push(w);
  }
  // muatan: tote biru terikat strap di dek
  box(cart, s, 0.54, 0.16, 0.68, 0x2563eb, 0, 0.37, -0.08);
  box(cart, s, 0.58, 0.04, 0.72, 0x1d4ed8, 0, 0.47, -0.08);
  for (const z of [-0.3, 0.14]) box(cart, s, 0.56, 0.18, 0.035, BLACK, 0, 0.38, z);
  box(cart, s, 0.3, 0.12, 0.02, WHITE, 0, 0.4, 0.27);                    // label muatan
  // lidar berputar + beacon + e-stop + antena
  const lidar = new THREE.Group();
  lidar.position.set(-0.26, 0.3, 0.38);
  cart.add(lidar);
  cyl(lidar, s, 0.055, 0.06, 0.07, 12, BLACK, 0, 0.035, 0);
  box(lidar, s, 0.03, 0.035, 0.02, 0x22d3ee, 0, 0.035, 0.055,
    { emissive: 0x06b6d4, emissiveIntensity: 1.6 });
  const beacon = cyl(cart, s, 0.032, 0.038, 0.06, 10, 0xf59e0b, 0.28, 0.33, 0.38,
    { transparent: true, opacity: 0.9, emissive: 0xd97706, emissiveIntensity: 1 });
  cyl(cart, s, 0.03, 0.035, 0.035, 10, RED, 0.28, 0.3, 0.12);
  tube(cart, s, 0.3, 0.29, -0.42, 0.33, 0.47, -0.47, 0.008, BLACK);      // antena
  ball(cart, s, 0.016, RED, 0.33, 0.48, -0.47, { emissive: 0xdc2626, emissiveIntensity: 1 });
  a.seekTo = (t) => {
    const z = Math.sin(t * 0.65) * 0.38;                                 // maju-mundur pendek
    cart.position.z = z;
    cart.rotation.x = Math.cos(t * 0.65) * 0.012;                        // anggukan akselerasi
    wheels.forEach((w) => { w.rotation.x = z / 0.085; });
    lidar.rotation.y = t * 6;
    beacon.material.emissiveIntensity = Math.sin(t * 7) > 0.2 ? 2.2 : 0.25;
  };
  return a;
}

// ---------- 16. batch_weighing_scale (0.95 x 1.15 x 0.95) ----------
function batch_weighing_scale() {
  const a = wrap('batch_weighing_scale');
  const s = seeder(a.id);
  for (const x of [-0.4, 0.4]) for (const z of [-0.4, 0.4]) {
    box(a.root, s, 0.07, 0.62, 0.07, STEEL_D, x, 0.31, z);               // kaki rangka
    box(a.root, s, 0.16, 0.03, 0.16, DARK, x, 0.015, z);
  }
  for (const z of [-0.4, 0.4]) box(a.root, s, 0.87, 0.06, 0.05, STEEL_D, 0, 0.18, z);
  for (const x of [-0.4, 0.4]) box(a.root, s, 0.05, 0.06, 0.87, STEEL_D, x, 0.18, 0);
  box(a.root, s, 0.9, 0.06, 0.9, 0x64748b, 0, 0.65, 0);                  // plat dudukan load cell
  for (const x of [-0.34, 0.34]) for (const z of [-0.34, 0.34]) {
    box(a.root, s, 0.12, 0.07, 0.09, STEEL, x, 0.715, z, { metalness: 0.6 }); // load cell
    cyl(a.root, s, 0.02, 0.02, 0.05, 6, DARK, x, 0.77, z);
  }
  // hopper timbang: corong segi empat (silinder 4 sisi diputar 45°)
  const hopperGeo = new THREE.CylinderGeometry(0.6, 0.17, 0.52, 4);
  hopperGeo.rotateY(Math.PI / 4);
  place(a.root, makeFacetedMesh(hopperGeo, 0x8fa3ba, { seed: s(), metalness: 0.4 }), 0, 0.97, 0);
  box(a.root, s, 0.88, 0.045, 0.88, STEEL_D, 0, 1.24, 0);                // rim atas hopper
  box(a.root, s, 0.78, 0.02, 0.78, 0x334155, 0, 1.235, 0);               // mulut gelap
  const heap = cone(a.root, s, 0.3, 0.16, 10, 0xd6c39a, 0, 1.24, 0);      // tumpukan material
  const neckGeo = new THREE.CylinderGeometry(0.13, 0.15, 0.14, 4);
  neckGeo.rotateY(Math.PI / 4);
  place(a.root, makeFacetedMesh(neckGeo, STEEL_D, { seed: s() }), 0, 0.72, 0); // leher keluar
  // flap gerbang buang berayun
  const gate = new THREE.Group();
  gate.position.set(0, 0.66, -0.11);
  a.root.add(gate);
  box(gate, s, 0.24, 0.025, 0.24, 0xb45309, 0, 0, 0.11);
  cyl(gate, s, 0.018, 0.018, 0.3, 6, DARK, 0, 0.01, 0, { rz: Math.PI / 2 });
  tube(a.root, s, 0.3, 0.95, 0.3, 0.14, 0.68, 0.05, 0.016, STEEL);       // tuas aktuator
  cyl(a.root, s, 0.035, 0.035, 0.16, 8, 0x3b82f6, 0.34, 1.02, 0.34, { rx: 0.6, rz: -0.6 }); // silinder pneumatik
  // display timbangan di tiang depan
  cyl(a.root, s, 0.022, 0.022, 0.5, 8, STEEL_D, 0.42, 0.55, 0.42);
  box(a.root, s, 0.3, 0.2, 0.06, DARK, 0.42, 0.88, 0.42, { ry: 0.5 });
  const bars = [];
  for (let i = 0; i < 5; i++) {
    const bar = box(a.root, s, 0.035, 0.09, 0.012, 0x4ade80,
      0.42 + Math.cos(0.5) * (-0.09 + i * 0.045) + Math.sin(0.5) * 0.035,
      0.88, 0.42 - Math.sin(0.5) * (-0.09 + i * 0.045) + Math.cos(0.5) * 0.035,
      { ry: 0.5, emissive: 0x22c55e, emissiveIntensity: 0.2 });
    bars.push(bar);
  }
  a.seekTo = (t) => {
    const cyc = tri(t * 0.8);
    gate.rotation.x = Math.pow(Math.max(0, cyc - 0.55) / 0.45, 1.5) * 1.05; // gerbang membuka di akhir siklus
    heap.scale.set(1, 0.55 + cyc * 0.6, 1);                              // material bertambah lalu terkuras
    heap.position.y = 1.2 + cyc * 0.05;
    bars.forEach((bar, i) => {
      bar.material.emissiveIntensity = cyc * 5 > i + 0.4 ? 1.8 : 0.15;   // indikator berat naik
    });
  };
  return a;
}

// ---------- 17. exhaust_scrubber_tower (1.1 x 2.9 x 1.1) ----------
function exhaust_scrubber_tower() {
  const a = wrap('exhaust_scrubber_tower');
  const s = seeder(a.id);
  cyl(a.root, s, 0.5, 0.54, 0.16, 16, STEEL_D, 0, 0.08, 0);              // skirt dasar
  cyl(a.root, s, 0.43, 0.46, 2.05, 16, STEEL, 0, 1.18, 0, { metalness: 0.35 }); // badan menara
  for (const y of [0.55, 1.15, 1.75]) torus(a.root, s, 0.455, 0.022, 0x64748b, 0, y, 0, { rx: Math.PI / 2 }); // cincin penguat
  cone(a.root, s, 0.43, 0.34, 16, 0x8fa3ba, 0, 2.37, 0, { metalness: 0.35 }); // atap kerucut
  cyl(a.root, s, 0.15, 0.17, 0.42, 12, STEEL_D, 0, 2.68, 0);             // cerobong keluar
  cyl(a.root, s, 0.19, 0.19, 0.05, 12, DARK, 0, 2.9, 0);
  // pipa masuk gas kotor dari samping bawah + flange
  cyl(a.root, s, 0.17, 0.17, 0.36, 12, 0x64748b, -0.48, 0.62, 0, { rz: Math.PI / 2 });
  cyl(a.root, s, 0.21, 0.21, 0.05, 12, STEEL_D, -0.65, 0.62, 0, { rz: Math.PI / 2 });
  for (let i = 0; i < 6; i++) {
    const an = i * Math.PI / 3;
    cyl(a.root, s, 0.016, 0.016, 0.08, 6, DARK, -0.65, 0.62 + Math.cos(an) * 0.18, Math.sin(an) * 0.18, { rz: Math.PI / 2 });
  }
  // pipa sirkulasi + pompa di kaki
  tube(a.root, s, 0.44, 1.9, 0.18, 0.52, 0.5, 0.3, 0.04, 0x0ea5e9);
  tube(a.root, s, 0.52, 0.5, 0.3, 0.3, 0.28, 0.42, 0.04, 0x0ea5e9);
  box(a.root, s, 0.34, 0.3, 0.3, 0x0284c7, 0.42, 0.15, 0.45);            // pompa sirkulasi
  cyl(a.root, s, 0.1, 0.1, 0.22, 10, DARK, 0.42, 0.38, 0.45, { rz: Math.PI / 2 });
  // sight glass level cairan
  tube(a.root, s, 0.3, 0.35, 0.36, 0.3, 1.0, 0.36, 0.022, 0x67e8f9,
    { transparent: true, opacity: 0.75, emissive: 0x06b6d4, emissiveIntensity: 0.5 });
  for (const y of [0.35, 1.0]) tube(a.root, s, 0.3, y, 0.36, 0.18, y, 0.28, 0.018, BRASS);
  // platform ring + railing di y 2.0
  cyl(a.root, s, 0.58, 0.58, 0.04, 18, STEEL_D, 0, 2.0, 0);
  for (let i = 0; i < 10; i++) {
    const an = i * Math.PI / 5;
    if (Math.abs(Math.sin(an)) < 0.2 && Math.cos(an) > 0) continue;      // celah tangga
    tube(a.root, s, Math.cos(an) * 0.55, 2.02, Math.sin(an) * 0.55,
      Math.cos(an) * 0.55, 2.42, Math.sin(an) * 0.55, 0.014, YELLOW);
  }
  torus(a.root, s, 0.55, 0.016, YELLOW, 0, 2.42, 0, { rx: Math.PI / 2 });
  torus(a.root, s, 0.55, 0.012, YELLOW, 0, 2.22, 0, { rx: Math.PI / 2 });
  // tangga vertikal + safety hoop ke platform
  for (const dx of [-0.16, 0.16]) tube(a.root, s, 0.52, 0.1, dx, 0.52, 2.05, dx, 0.02, STEEL_D);
  for (let i = 0; i < 9; i++) tube(a.root, s, 0.52, 0.3 + i * 0.2, -0.16, 0.52, 0.3 + i * 0.2, 0.16, 0.013, STEEL);
  for (const y of [1.1, 1.55, 2.0]) {
    torus(a.root, s, 0.21, 0.012, YELLOW, 0.5, y, 0, { rx: Math.PI / 2 }); // hoop pengaman
  }
  // manhole + plat nama
  cyl(a.root, s, 0.16, 0.16, 0.05, 12, STEEL_D, 0, 0.85, 0.45, { rx: Math.PI / 2 });
  for (let i = 0; i < 6; i++) {
    const an = i * Math.PI / 3;
    cyl(a.root, s, 0.014, 0.014, 0.07, 6, DARK, Math.cos(an) * 0.13, 0.85 + Math.sin(an) * 0.13, 0.46, { rx: Math.PI / 2 });
  }
  box(a.root, s, 0.3, 0.18, 0.02, WHITE, -0.28, 1.5, 0.37, { ry: -0.65 });
  box(a.root, s, 0.24, 0.04, 0.022, 0x0284c7, -0.28, 1.54, 0.37, { ry: -0.65 });
  // uap bersih keluar cerobong: kepulan naik loop
  const puffs = [];
  for (let i = 0; i < 6; i++) {
    const p = rock(a.root, s, 0.13, 0xf1f5f9, 0, 3.0, 0,
      { transparent: true, opacity: 0.55 });
    puffs.push(p);
  }
  a.seekTo = (t) => {
    puffs.forEach((p, i) => {
      const f = (t * 0.22 + i / puffs.length) % 1;
      p.position.set(Math.sin(f * 5 + i) * 0.07 * f, 2.94 + f * 0.5, Math.cos(f * 4 + i) * 0.05 * f);
      const sc = (0.3 + f * 0.9) * Math.min(1, (1 - f) * 5);
      p.scale.set(sc, sc * 0.8, sc);
      p.rotation.y = t * 0.3 + i;
      p.material.opacity = 0.6 * (1 - f * 0.75);
    });
  };
  return a;
}

export const DETAIL_EXTRA_B = {
  warning_beacon_light,
  factory_pillar_bay,
  cnc_milling_center,
  laser_cutter_bed,
  cooling_water_chiller,
  pneumatic_valve_bank,
  scrap_metal_bin,
  stretch_wrap_turntable,
  barcode_label_applicator,
  industrial_air_compressor,
  overhead_busbar_track,
  steel_mezzanine_stairs,
  parts_feeder_bowl,
  robot_safety_cage,
  agv_transport_cart,
  batch_weighing_scale,
  exhaust_scrubber_tower,
};
