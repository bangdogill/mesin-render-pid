// 00_shared/detail_shared.js — Tahap C, kelompok SHARED (Batch 1 non-karakter).
// Override builder detail untuk 28 aset Shared; koordinator memasangnya ke
// SHARED_ASSETS dan menandai animated dari ada/tidaknya root.userData.seek.
// Orisinal prosedural faceted flat-shaded, alas y=0, ukuran native ~builder
// lama (faktor core/scale.js tetap), warna identitas dipertahankan.
// Animasi seek(t) murni deterministik hanya untuk gerak kerja fisik
// (bor berputar, berkas cahaya, beacon, getar generator/idle kendaraan,
// LED, angka multimeter, grafik tablet, kabel tiang bergoyang halus);
// aset yang memang diam tidak punya userData.seek (statis jujur).

import * as THREE from 'three';
import {
  facetedBox, facetedCylinder, facetedCone, facetedRock,
  makeFacetedMesh, hashString,
} from '../../core/compat/faceted_builder.js';

// ---------- kerangka umum ----------

function helpers(id) {
  let n = 0;
  const base = hashString(id);
  const seed = () => base + (++n) * 13;
  const place = (p, m, x, y, z, rx, ry, rz) => {
    m.position.set(x, y, z); m.rotation.set(rx, ry, rz); p.add(m); return m;
  };
  const MATTE = { roughness: 0.92, metalness: 0.04 };
  return {
    group(p, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
      return place(p, new THREE.Group(), x, y, z, rx, ry, rz);
    },
    box(p, w, h, d, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, o = {}) {
      return place(p, facetedBox(w, h, d, c, { seed: seed(), ...MATTE, ...o }), x, y, z, rx, ry, rz);
    },
    cyl(p, rt, rb, len, seg, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, o = {}) {
      return place(p, facetedCylinder(rt, rb, len, seg, c, { seed: seed(), ...MATTE, ...o }), x, y, z, rx, ry, rz);
    },
    cone(p, r, h, seg, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, o = {}) {
      return place(p, facetedCone(r, h, seg, c, { seed: seed(), ...MATTE, ...o }), x, y, z, rx, ry, rz);
    },
    rock(p, r, c, x = 0, y = 0, z = 0, o = {}) {
      return place(p, facetedRock(r, 0, c, { seed: seed(), ...MATTE, ...o }), x, y, z, 0, o.ry || 0, 0);
    },
    mesh(p, geo, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, o = {}) {
      return place(p, makeFacetedMesh(geo, c, { seed: seed(), ...MATTE, ...o }), x, y, z, rx, ry, rz);
    },
    torus(p, R, t, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, o = {}) {
      const arc = o.arc ?? Math.PI * 2;
      const { arc: _a, ...rest } = o;
      return place(p, makeFacetedMesh(new THREE.TorusGeometry(R, t, 6, 18, arc), c,
        { seed: seed(), ...MATTE, ...rest }), x, y, z, rx, ry, rz);
    },
    // Batang/kabel lurus antara dua titik.
    tube(p, ax, ay, az, bx, by, bz, r, c, o = {}) {
      const a = new THREE.Vector3(ax, ay, az), b = new THREE.Vector3(bx, by, bz);
      const m = facetedCylinder(r, r, a.distanceTo(b), o.seg ?? 7, c,
        { seed: seed(), ...MATTE, ...o });
      m.position.copy(a).add(b).multiplyScalar(0.5);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0),
        b.clone().sub(a).normalize());
      p.add(m); return m;
    },
    // Kabel melengkung (rangkaian segmen mengikuti kurva kuadratik).
    cable(p, pts, r, c, o = {}) {
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(...pts[0]), new THREE.Vector3(...pts[1]),
        new THREE.Vector3(...pts[2]));
      const sp = curve.getPoints(o.steps ?? 10);
      for (let i = 0; i < sp.length - 1; i++)
        this.tube(p, sp[i].x, sp[i].y, sp[i].z, sp[i + 1].x, sp[i + 1].y,
          sp[i + 1].z, r, c, { seg: 6, ...o });
    },
  };
}

const DARK = 0x1e293b, BLACK = 0x0f172a, STEEL = 0x94a3b8, CHROME = 0xcbd5e1;
const STEEL_MAT = { roughness: 0.5, metalness: 0.4 };
const GLASS = { roughness: 0.18, metalness: 0.1 };
const glow = (hex, i = 0.7) => ({ emissive: hex, emissiveIntensity: i, roughness: 0.4 });
const beamMat = (hex, op) => ({
  emissive: hex, emissiveIntensity: 0.55, transparent: true, opacity: op,
  roughness: 1, metalness: 0, side: THREE.DoubleSide, castShadow: false,
  receiveShadow: false,
});
const rootOf = (id) => {
  const g = new THREE.Group();
  g.name = id; g.userData = { assetId: id, module: '00_shared' };
  return g;
};
// Roda kendaraan: ban beralur + velg + jari-jari + hub, sumbu x.
function wheel(h, p, x, y, z, r, w) {
  const g = h.group(p, x, y, z);
  h.cyl(g, r, r, w, 14, 0x111827, 0, 0, 0, 0, 0, Math.PI / 2);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    h.box(g, w + 0.012, 0.045, 0.09, 0x1f2937,
      0, Math.cos(a) * (r - 0.012), Math.sin(a) * (r - 0.012), -a, 0, 0);
  }
  const side = Math.sign(x) || 1;
  h.cyl(g, r * 0.56, r * 0.56, w + 0.015, 10, CHROME, 0, 0, 0, 0, 0, Math.PI / 2, STEEL_MAT);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    h.box(g, 0.03, r * 0.42, r * 0.2, 0x64748b,
      side * (w / 2 + 0.008), Math.cos(a) * r * 0.3, Math.sin(a) * r * 0.3, -a, 0, 0, STEEL_MAT);
  }
  h.cyl(g, r * 0.2, r * 0.2, w + 0.05, 8, 0x475569, 0, 0, 0, 0, 0, Math.PI / 2, STEEL_MAT);
  return g;
}

// ---------- tools & props kecil ----------

function buildToolCase() {
  const id = 'prop_tool_case', h = helpers(id), g = rootOf(id);
  const Y = 0xeab308;
  h.box(g, 0.56, 0.34, 0.24, Y, 0, 0.19, 0, 0, 0, 0, { jitter: 0.004, segW: 3, segH: 2 });
  h.box(g, 0.58, 0.035, 0.26, DARK, 0, 0.255, 0);                    // seam tutup
  h.box(g, 0.52, 0.03, 0.2, 0xca8a04, 0, 0.375, 0);                  // panel atas
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {              // bumper sudut
    h.box(g, 0.07, 0.3, 0.05, DARK, sx * 0.26, 0.18, sz * 0.105);
    h.box(g, 0.09, 0.035, 0.07, BLACK, sx * 0.22, 0.018, sz * 0.08); // kaki
  }
  for (let i = -2; i <= 2; i++)                                      // rusuk shell depan
    if (i) h.box(g, 0.022, 0.26, 0.012, 0xca8a04, i * 0.095, 0.17, 0.122);
  for (const sx of [-1, 1]) {                                        // latch 2 tahap
    h.box(g, 0.06, 0.1, 0.025, BLACK, sx * 0.18, 0.25, 0.128);
    h.box(g, 0.045, 0.055, 0.02, STEEL, sx * 0.18, 0.235, 0.14, 0, 0, 0, STEEL_MAT);
    h.box(g, 0.05, 0.03, 0.02, DARK, sx * 0.18, 0.3, 0.132);
    h.box(g, 0.07, 0.05, 0.02, DARK, sx * 0.18, 0.24, -0.128);       // engsel belakang
  }
  h.box(g, 0.16, 0.07, 0.012, 0xf8fafc, 0, 0.14, 0.124);             // label
  h.box(g, 0.12, 0.018, 0.014, 0x06b6d4, 0, 0.155, 0.124);
  h.cyl(g, 0.016, 0.016, 0.02, 8, DARK, 0.24, 0.32, 0.122, Math.PI / 2); // katup tekanan
  for (const sx of [-1, 1]) h.box(g, 0.03, 0.06, 0.045, DARK, sx * 0.08, 0.4, 0);
  h.cyl(g, 0.02, 0.02, 0.19, 8, DARK, 0, 0.435, 0, 0, 0, Math.PI / 2); // grip handle
  for (let i = -2; i <= 2; i++)
    h.torus(g, 0.021, 0.004, BLACK, i * 0.032, 0.435, 0, 0, Math.PI / 2);
  return g;
}

function buildToolCaseOpen() {
  const id = 'prop_tool_case_open', h = helpers(id), g = rootOf(id);
  const Y = 0xeab308;
  h.box(g, 0.56, 0.2, 0.26, Y, 0, 0.1, 0, 0, 0, 0, { jitter: 0.004, segW: 3 });
  h.box(g, 0.58, 0.03, 0.28, DARK, 0, 0.205, 0);                     // bibir
  h.box(g, 0.5, 0.035, 0.2, 0x1e293b, 0, 0.21, 0);                   // foam dasar
  for (const sx of [-1, 1]) for (const sz of [-1, 1])
    h.box(g, 0.07, 0.18, 0.05, DARK, sx * 0.26, 0.1, sz * 0.11);
  // alat tertanam di foam: multimeter, obeng x2, kunci, tang
  h.box(g, 0.09, 0.025, 0.15, 0xf97316, -0.17, 0.235, 0, 0, 0.12);
  h.box(g, 0.06, 0.012, 0.05, 0xa7f3d0, -0.17, 0.25, -0.035, 0, 0.12, 0, glow(0x10b981, 0.3));
  h.cyl(g, 0.024, 0.024, 0.014, 8, DARK, -0.17, 0.25, 0.04);
  [[0xdc2626, -0.045], [0x2563eb, 0.005]].forEach(([c, x]) => {
    h.cyl(g, 0.014, 0.016, 0.09, 7, c, x, 0.238, -0.03, Math.PI / 2);
    h.cyl(g, 0.004, 0.004, 0.09, 6, CHROME, x, 0.238, 0.06, Math.PI / 2, 0, 0, STEEL_MAT);
  });
  h.box(g, 0.035, 0.018, 0.17, STEEL, 0.09, 0.235, 0, 0, -0.15, 0, STEEL_MAT); // kunci pas
  h.torus(g, 0.026, 0.009, STEEL, 0.103, 0.238, -0.085, Math.PI / 2, 0, 0, STEEL_MAT);
  h.box(g, 0.03, 0.02, 0.09, 0x06b6d4, 0.185, 0.235, 0.045, 0, 0.35);          // tang
  h.box(g, 0.03, 0.02, 0.09, 0x06b6d4, 0.2, 0.235, 0.03, 0, -0.2);
  h.cone(g, 0.02, 0.07, 6, STEEL, 0.175, 0.238, -0.045, -Math.PI / 2, 0, 0, STEEL_MAT);
  // tutup terbuka ke belakang + foam telur di sisi dalam
  const lid = h.group(g, 0, 0.21, -0.14, -1.82, 0, 0);
  h.box(lid, 0.56, 0.11, 0.26, Y, 0, 0.055, 0.13, 0, 0, 0, { jitter: 0.004, segW: 3 });
  h.box(lid, 0.5, 0.025, 0.2, DARK, 0, 0.012, 0.13);
  for (let ix = -4; ix <= 4; ix++) for (let iz = 0; iz < 4; iz++)
    h.cone(lid, 0.02, 0.035, 5, 0x334155, ix * 0.052, -0.012, 0.055 + iz * 0.05, Math.PI);
  for (const sx of [-1, 1]) {
    h.box(g, 0.07, 0.045, 0.03, DARK, sx * 0.18, 0.2, -0.14);        // engsel
    h.box(g, 0.055, 0.07, 0.02, BLACK, sx * 0.18, 0.16, 0.135, 0.5); // latch terbuka
    h.tube(g, sx * 0.27, 0.18, -0.05, sx * 0.27, 0.42, -0.24, 0.006, DARK); // tali penahan
  }
  return g;
}

function buildPipeWrench() {
  const id = 'prop_pipe_wrench', h = helpers(id), g = rootOf(id);
  const RED = 0xdc2626;
  h.box(g, 0.055, 0.42, 0.032, RED, 0, 0.21, 0, 0, 0, 0, { jitter: 0.002 });
  h.box(g, 0.028, 0.34, 0.012, 0x991b1b, 0, 0.2, 0.014);             // alur I-beam
  h.box(g, 0.028, 0.34, 0.012, 0x991b1b, 0, 0.2, -0.014);
  h.torus(g, 0.026, 0.009, RED, 0, 0.035, 0);                        // lubang gantung
  h.box(g, 0.075, 0.09, 0.04, RED, 0.005, 0.44, 0);                  // kepala
  h.box(g, 0.115, 0.045, 0.038, STEEL, 0.028, 0.475, 0, 0, 0, 0, STEEL_MAT); // rahang tetap
  for (let i = 0; i < 5; i++)                                        // gigi rahang
    h.box(g, 0.014, 0.016, 0.036, 0x64748b, -0.005 + i * 0.02, 0.503, 0, 0, 0, 0.5, STEEL_MAT);
  // rahang kait melengkung (segmen)
  h.box(g, 0.045, 0.13, 0.036, 0x64748b, -0.012, 0.53, 0, 0, 0, 0, STEEL_MAT);
  h.box(g, 0.1, 0.04, 0.036, 0x64748b, 0.03, 0.585, 0, 0, 0, -0.12, STEEL_MAT);
  for (let i = 0; i < 5; i++)
    h.box(g, 0.014, 0.016, 0.034, STEEL, 0.0 + i * 0.02, 0.558 - i * 0.002, 0, 0, 0, -0.5, STEEL_MAT);
  const nut = h.group(g, 0, 0.5, 0);                                 // mur knurl
  h.cyl(nut, 0.03, 0.03, 0.045, 10, 0xfbbf24, 0, 0, 0, 0, 0, 0, STEEL_MAT);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    h.box(nut, 0.008, 0.047, 0.008, 0xd97706, Math.cos(a) * 0.03, 0, Math.sin(a) * 0.03, 0, -a);
  }
  h.box(g, 0.04, 0.05, 0.012, 0xf8fafc, 0, 0.3, 0.02);               // label ukuran
  return g;
}

function buildMultimeter() {
  const id = 'prop_multimeter', h = helpers(id), g = rootOf(id);
  const OR = 0xf97316;
  h.box(g, 0.14, 0.24, 0.05, OR, 0, 0.12, 0, 0, 0, 0, { jitter: 0.002 });
  h.box(g, 0.115, 0.215, 0.012, DARK, 0, 0.12, 0.024);               // muka
  for (const sx of [-1, 1]) for (const sy of [0.025, 0.215])         // bumper holster
    h.box(g, 0.035, 0.05, 0.058, 0xea580c, sx * 0.058, sy, 0);
  h.box(g, 0.092, 0.058, 0.01, 0xa7f3d0, 0, 0.185, 0.032, 0, 0, 0, glow(0x10b981, 0.3));
  const digits = [];
  for (let i = 0; i < 4; i++)                                        // batang angka LCD
    digits.push(h.box(g, 0.013, 0.03, 0.006, 0x064e3b, -0.03 + i * 0.02, 0.185, 0.038));
  h.box(g, 0.02, 0.008, 0.006, 0x064e3b, 0.038, 0.172, 0.038);
  for (let i = 0; i < 3; i++)                                        // tombol fungsi
    h.box(g, 0.024, 0.012, 0.01, [0xfacc15, 0x38bdf8, 0xf8fafc][i], -0.032 + i * 0.032, 0.142, 0.032);
  const dial = h.group(g, 0, 0.085, 0.03);
  h.cyl(dial, 0.037, 0.04, 0.022, 12, 0x334155, 0, 0, 0, Math.PI / 2);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    h.box(dial, 0.007, 0.014, 0.006, CHROME, Math.cos(a) * 0.033, Math.sin(a) * 0.033, 0.012, 0, 0, a + Math.PI / 2);
  }
  h.box(dial, 0.008, 0.03, 0.008, 0xfacc15, 0, 0.018, 0.013);        // penunjuk dial
  for (let i = 0; i < 8; i++) {                                      // skala keliling
    const a = Math.PI * 0.75 - i * (Math.PI * 1.5 / 7);
    h.box(g, 0.006, 0.012, 0.004, 0xf8fafc, Math.cos(a) * 0.052, 0.085 + Math.sin(a) * 0.052, 0.031, 0, 0, a + Math.PI / 2);
  }
  // jack + kabel probe merah/hitam melingkar ke probe di samping
  [[-0.032, 0x111827], [0.032, 0xdc2626]].forEach(([x, c], k) => {
    h.cyl(g, 0.011, 0.011, 0.02, 8, c, x, 0.012, 0.01, 0.4);
    const sx = k ? 1 : -1;
    h.cable(g, [[x, 0.015, 0.015], [sx * 0.17, 0.01, 0.1], [sx * 0.13, 0.02, 0.16]], 0.0045, c);
    const probe = h.group(g, sx * 0.13, 0.018, 0.17, Math.PI / 2 - 0.15, 0, sx * 0.2);
    h.cyl(probe, 0.009, 0.011, 0.075, 7, c, 0, 0, 0);
    h.cyl(probe, 0.013, 0.013, 0.012, 7, c, 0, 0.045, 0);            // guard jari
    h.cyl(probe, 0.0015, 0.004, 0.035, 6, CHROME, 0, 0.068, 0, 0, 0, 0, STEEL_MAT);
  });
  g.userData.seek = (t) => {                                         // angka berubah
    digits.forEach((d, i) => {
      const v = 0.45 + 0.55 * Math.abs(Math.sin(t * (1.7 + i * 0.9) + i * 2.1));
      d.scale.y = v; d.position.y = 0.17 + 0.015 * v;
    });
    dial.rotation.z = 0.35 * Math.sin(t * 0.6);
  };
  return g;
}

function buildCordlessDrill() {
  const id = 'prop_cordless_drill', h = helpers(id), g = rootOf(id);
  const Y = 0xfacc15;
  h.box(g, 0.095, 0.055, 0.13, DARK, 0, 0.028, 0.005);               // baterai
  h.box(g, 0.1, 0.018, 0.09, 0x334155, 0, 0.062, 0);
  for (let i = 0; i < 3; i++)                                        // indikator baterai
    h.box(g, 0.014, 0.008, 0.006, 0x22c55e, -0.02 + i * 0.02, 0.03, -0.062, 0, 0, 0, glow(0x22c55e, 0.6));
  h.box(g, 0.05, 0.02, 0.03, 0xeab308, 0, 0.045, 0.062);             // tombol lepas
  const grip = h.group(g, 0, 0.07, -0.015, 0.16, 0, 0);
  h.box(grip, 0.055, 0.14, 0.07, Y, 0, 0.07, 0, 0, 0, 0, { jitter: 0.002 });
  for (let i = 0; i < 4; i++)                                        // rusuk karet grip
    h.box(grip, 0.058, 0.012, 0.05, DARK, 0, 0.035 + i * 0.028, -0.012);
  h.box(g, 0.03, 0.045, 0.02, DARK, 0, 0.175, 0.028, 0.3);           // trigger
  h.cyl(g, 0.012, 0.012, 0.07, 7, 0x334155, 0, 0.2, 0.01, 0, 0, Math.PI / 2); // F/R switch
  const motor = h.group(g, 0, 0.225, 0.01);
  h.cyl(motor, 0.05, 0.052, 0.17, 10, Y, 0, 0, -0.01, Math.PI / 2, 0, 0, { jitter: 0.002 });
  h.cyl(motor, 0.052, 0.045, 0.035, 10, DARK, 0, 0, -0.105, Math.PI / 2);   // tutup belakang
  for (let i = 0; i < 6; i++) {                                      // ventilasi
    const a = (i / 6) * Math.PI * 2;
    h.box(motor, 0.008, 0.03, 0.05, 0xca8a04, Math.cos(a) * 0.05, Math.sin(a) * 0.05, -0.07, 0, 0, a);
  }
  h.box(motor, 0.07, 0.035, 0.09, 0xeab308, 0, 0.045, -0.02);        // punggung atas
  h.box(motor, 0.012, 0.03, 0.06, DARK, 0.052, 0, -0.01);            // label samping
  h.box(motor, 0.012, 0.03, 0.06, DARK, -0.052, 0, -0.01);
  h.cyl(motor, 0.042, 0.048, 0.045, 10, 0x64748b, 0, 0, 0.095, Math.PI / 2, 0, 0, STEEL_MAT); // gearbox
  for (let i = 0; i < 12; i++) {                                     // ring torsi bergerigi
    const a = (i / 12) * Math.PI * 2;
    h.box(motor, 0.009, 0.009, 0.03, 0x334155, Math.cos(a) * 0.046, Math.sin(a) * 0.046, 0.13);
  }
  const spin = h.group(motor, 0, 0, 0.145);                          // chuck + bit berputar
  h.cyl(spin, 0.02, 0.034, 0.055, 10, 0x1f2937, 0, 0, 0.02, Math.PI / 2, 0, 0, STEEL_MAT);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    h.box(spin, 0.007, 0.007, 0.045, STEEL, Math.cos(a) * 0.028, Math.sin(a) * 0.028, 0.02, 0, 0, 0, STEEL_MAT);
  }
  h.cyl(spin, 0.004, 0.004, 0.085, 6, CHROME, 0, 0, 0.09, Math.PI / 2, 0, 0, STEEL_MAT); // mata bor
  for (let i = 0; i < 5; i++)                                        // ulir bit
    h.torus(spin, 0.0045, 0.0016, 0x64748b, 0, 0, 0.06 + i * 0.015, 0, 0, 0, STEEL_MAT);
  h.cone(spin, 0.004, 0.014, 6, CHROME, 0, 0, 0.138, Math.PI / 2, 0, 0, STEEL_MAT);
  const led = h.box(g, 0.03, 0.018, 0.012, 0xfef9c3, 0, 0.155, 0.045, 0.4, 0, 0, glow(0xfef08a, 0.8));
  h.tube(g, 0.045, 0.16, -0.03, 0.065, 0.09, -0.05, 0.004, STEEL, STEEL_MAT); // belt hook
  g.userData.seek = (t) => {
    spin.rotation.z = t * 22;
    led.material.emissiveIntensity = 0.75 + 0.25 * Math.sin(t * 22);
  };
  return g;
}

function buildClipboardTablet() {
  const id = 'prop_clipboard_tablet', h = helpers(id), g = rootOf(id);
  h.box(g, 0.28, 0.36, 0.028, DARK, 0, 0.18, 0, 0, 0, 0, { jitter: 0.002 });
  for (const sx of [-1, 1]) for (const sy of [0.03, 0.33])           // bumper sudut
    h.box(g, 0.055, 0.055, 0.04, 0xf97316, sx * 0.122, sy, 0);
  h.box(g, 0.23, 0.29, 0.008, 0x0c4a6e, 0, 0.185, 0.016, 0, 0, 0, glow(0x0284c7, 0.35));
  h.box(g, 0.23, 0.035, 0.006, 0x38bdf8, 0, 0.312, 0.021, 0, 0, 0, glow(0x38bdf8, 0.5)); // header UI
  const bars = [];
  for (let i = 0; i < 6; i++)                                        // grafik batang hidup
    bars.push(h.box(g, 0.024, 0.08, 0.006, i % 2 ? 0x22d3ee : 0x4ade80,
      -0.085 + i * 0.034, 0.1, 0.021, 0, 0, 0, glow(0x22d3ee, 0.45)));
  for (let i = 0; i < 4; i++)                                        // garis skematik
    h.box(g, 0.17 - i * 0.03, 0.008, 0.005, 0xbae6fd, -0.01 + i * 0.012, 0.26 - i * 0.028, 0.021, 0, 0, 0, glow(0xbae6fd, 0.4));
  h.torus(g, 0.035, 0.006, 0xfacc15, 0.07, 0.235, 0.021, 0, 0, 0, glow(0xfacc15, 0.4)); // dial skema
  h.cyl(g, 0.008, 0.008, 0.008, 8, BLACK, 0, 0.345, 0.016, Math.PI / 2);  // kamera
  for (let i = 0; i < 3; i++)
    h.box(g, 0.03, 0.012, 0.01, 0x334155, -0.05 + i * 0.05, 0.022, 0.016);
  h.cyl(g, 0.007, 0.007, 0.24, 7, 0xfacc15, 0.128, 0.18, 0.012);     // stylus terjepit
  h.cone(g, 0.007, 0.03, 7, DARK, 0.128, 0.045, 0.012, Math.PI);
  h.box(g, 0.16, 0.05, 0.012, 0x334155, 0, 0.18, -0.02);             // tali tangan belakang
  h.box(g, 0.05, 0.014, 0.01, BLACK, -0.08, 0.008, 0);               // port bawah
  g.userData.seek = (t) => {
    bars.forEach((b, i) => {
      const v = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 2.2 + i * 1.15));
      b.scale.y = v; b.position.y = 0.06 + 0.04 * v;
    });
  };
  return g;
}

function buildFlashlightWork() {
  const id = 'prop_flashlight_work', h = helpers(id), g = rootOf(id);
  const OR = 0xf97316;
  h.box(g, 0.14, 0.15, 0.22, OR, 0, 0.085, -0.01, 0, 0, 0, { jitter: 0.003, segD: 2 });
  for (let i = 0; i < 4; i++)                                        // rusuk bodi
    h.box(g, 0.146, 0.02, 0.018, 0xea580c, 0, 0.04 + i * 0.032, -0.1);
  h.box(g, 0.15, 0.03, 0.16, DARK, 0, 0.015, -0.02);                 // alas karet
  h.cyl(g, 0.068, 0.06, 0.055, 10, DARK, 0, 0.095, 0.115, Math.PI / 2); // bezel
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    h.box(g, 0.012, 0.012, 0.04, 0x334155, Math.cos(a) * 0.066, 0.095 + Math.sin(a) * 0.066, 0.115);
  }
  const lens = h.cyl(g, 0.056, 0.056, 0.012, 10, 0xfef9c3, 0, 0.095, 0.145,
    Math.PI / 2, 0, 0, glow(0xfef08a, 0.9));
  for (let i = 0; i < 5; i++) {                                      // LED di balik lensa
    const a = (i / 5) * Math.PI * 2;
    h.cyl(g, 0.009, 0.009, 0.006, 6, 0xffffff, Math.cos(a) * 0.028, 0.095 + Math.sin(a) * 0.028, 0.152,
      Math.PI / 2, 0, 0, glow(0xffffff, 1));
  }
  h.cyl(g, 0.013, 0.013, 0.006, 6, 0xffffff, 0, 0.095, 0.152, Math.PI / 2, 0, 0, glow(0xffffff, 1));
  for (const sx of [-1, 1]) h.box(g, 0.025, 0.055, 0.03, DARK, sx * 0.045, 0.185, -0.06);
  h.cyl(g, 0.016, 0.016, 0.11, 8, DARK, 0, 0.215, -0.06, 0, 0, Math.PI / 2); // handle
  h.box(g, 0.04, 0.015, 0.06, DARK, 0, 0.165, 0.03);                 // saklar atas
  h.box(g, 0.05, 0.03, 0.012, 0x22c55e, 0, 0.09, -0.125, 0, 0, 0, glow(0x22c55e, 0.5)); // indikator
  const beam = h.cone(g, 0.15, 0.6, 12, 0xfef08a, 0, 0.155, 0.44, -Math.PI / 2, 0, 0,
    beamMat(0xfef08a, 0.16));
  g.userData.seek = (t) => {
    const f = 0.9 + 0.1 * Math.sin(t * 7.3) * Math.sin(t * 1.7);
    beam.material.opacity = 0.16 * f;
    beam.scale.set(f, 1, f);
    lens.material.emissiveIntensity = 0.9 * f;
  };
  return g;
}

function buildToolboxRed() {
  const id = 'prop_toolbox_red', h = helpers(id), g = rootOf(id);
  const RED = 0xdc2626, DRED = 0xb91c1c;
  h.box(g, 0.52, 0.19, 0.24, RED, 0, 0.105, 0, 0, 0, 0, { jitter: 0.003, segW: 3 });
  h.box(g, 0.53, 0.025, 0.25, DRED, 0, 0.205, 0);                    // bibir baki
  for (const sz of [-1, 1])                                          // tutup pelana 2 panel
    h.box(g, 0.52, 0.018, 0.155, RED, 0, 0.262, sz * 0.058, sz * 0.62);
  h.box(g, 0.52, 0.03, 0.05, DRED, 0, 0.305, 0);                     // bubungan
  for (const sx of [-1, 1]) {                                        // tutup ujung segitiga-ish
    h.box(g, 0.02, 0.11, 0.2, DRED, sx * 0.255, 0.25, 0);
    h.box(g, 0.02, 0.05, 0.1, DRED, sx * 0.255, 0.315, 0);
    h.box(g, 0.06, 0.025, 0.06, BLACK, sx * 0.21, 0.012, 0.08);      // kaki
    h.box(g, 0.06, 0.025, 0.06, BLACK, sx * 0.21, 0.012, -0.08);
  }
  for (let i = -3; i <= 3; i++)                                      // rusuk tekan bodi
    if (i) h.box(g, 0.02, 0.13, 0.01, DRED, i * 0.065, 0.11, 0.122);
  for (const sx of [-1, 1]) {                                        // latch + engsel
    h.box(g, 0.05, 0.075, 0.02, CHROME, sx * 0.16, 0.2, 0.128, 0, 0, 0, STEEL_MAT);
    h.box(g, 0.035, 0.04, 0.014, 0x64748b, sx * 0.16, 0.175, 0.135, 0, 0, 0, STEEL_MAT);
    h.cyl(g, 0.012, 0.012, 0.06, 7, STEEL, sx * 0.16, 0.21, -0.128, 0, 0, Math.PI / 2, STEEL_MAT);
  }
  h.box(g, 0.14, 0.06, 0.01, 0xf8fafc, 0, 0.11, 0.124);              // label
  h.box(g, 0.1, 0.016, 0.012, DARK, 0, 0.12, 0.124);
  for (const sx of [-1, 1]) h.box(g, 0.025, 0.045, 0.04, DARK, sx * 0.085, 0.33, 0);
  h.torus(g, 0.085, 0.013, CHROME, 0, 0.345, 0, 0, Math.PI / 2, 0,
    { arc: Math.PI, ...STEEL_MAT });                                 // handle lengkung
  h.cyl(g, 0.017, 0.017, 0.09, 8, DARK, 0, 0.43, 0, 0, 0, Math.PI / 2); // grip
  return g;
}

// ---------- jalan & lingkungan ----------

function buildRoadStraight() {
  const id = 'env_road_straight', h = helpers(id), g = rootOf(id);
  h.box(g, 4.0, 0.12, 4.0, 0x334155, 0, 0.06, 0, 0, 0, 0,
    { jitter: 0.008, segW: 5, segD: 5 });                            // aspal
  h.box(g, 1.1, 0.012, 1.4, 0x2b3648, -1.05, 0.122, -0.9);          // tambalan
  h.box(g, 0.8, 0.012, 0.9, 0x3d4c63, 1.15, 0.122, 1.05);
  for (let i = 0; i < 7; i++)                                        // retakan
    h.box(g, 0.03, 0.008, 0.34, 0x1e293b, -1.6 + i * 0.18, 0.124, 0.55 + Math.sin(i * 1.7) * 0.16, 0, 0.5 + i * 0.22);
  for (const sx of [-1, 1]) {
    h.box(g, 0.1, 0.014, 4.0, 0xf8fafc, sx * 1.78, 0.124, 0);       // garis tepi
    for (let i = 0; i < 5; i++)                                      // kerb bersegmen
      h.box(g, 0.3, 0.2, 0.78, i % 2 ? 0x94a3b8 : 0xa8b6c6, sx * 2.15, 0.1, -1.6 + i * 0.8, 0, 0, 0, { jitter: 0.006 });
    h.box(g, 0.34, 0.05, 4.0, 0x64748b, sx * 2.15, 0.215, 0);       // tutup kerb
    h.box(g, 0.16, 0.03, 4.0, 0x475569, sx * 1.94, 0.135, 0);       // talang air
  }
  for (const z of [-1.45, 0, 1.45])                                  // marka tengah putus
    h.box(g, 0.15, 0.016, 1.05, 0xfacc15, 0, 0.126, z);
  for (const z of [-0.72, 0.72])                                     // stud reflektor
    h.cyl(g, 0.045, 0.055, 0.03, 7, 0xf97316, 0, 0.135, z, 0, 0, 0, glow(0xf97316, 0.35));
  for (let i = 0; i < 14; i++)                                       // kerikil lepas
    h.rock(g, 0.03 + (i % 3) * 0.012, 0x64748b, -1.8 + (i * 0.53) % 3.6, 0.13, -1.8 + (i * 0.91) % 3.6);
  return g;
}

function buildRoadCorner() {
  const id = 'env_road_corner', h = helpers(id), g = rootOf(id);
  h.box(g, 4.3, 0.12, 4.3, 0x334155, 0, 0.06, 0, 0, 0, 0,
    { jitter: 0.008, segW: 5, segD: 5 });
  h.box(g, 1.3, 0.012, 1.1, 0x2b3648, -1.2, 0.122, -1.1);
  for (let i = -2; i <= 2; i++) {                                    // zebra dua sisi
    h.box(g, 0.34, 0.016, 0.9, 0xf8fafc, i * 0.68, 0.126, 1.5);
    h.box(g, 0.9, 0.016, 0.34, 0xf8fafc, 1.5, 0.126, i * 0.68);
  }
  h.box(g, 3.4, 0.016, 0.18, 0xf8fafc, -0.3, 0.126, 0.92);           // garis stop
  h.box(g, 0.15, 0.016, 1.6, 0xfacc15, -0.85, 0.126, -1.25);         // marka tengah L
  h.box(g, 1.6, 0.016, 0.15, 0xfacc15, -1.25, 0.126, -0.85);
  h.box(g, 0.15, 0.016, 0.7, 0xfacc15, 0.85, 0.126, -1.7);
  h.box(g, 0.7, 0.016, 0.15, 0xfacc15, -1.7, 0.126, 0.85);
  for (let i = 0; i < 6; i++) {                                      // kerb sudut melengkung
    const a = (i / 5) * Math.PI / 2;
    h.box(g, 0.62, 0.2, 0.3, i % 2 ? 0x94a3b8 : 0xa8b6c6,
      2.02 - Math.sin(a) * 0.0 + Math.cos(a) * 0.0 + (1 - Math.cos(a)) * 0,
      0.1, 0, 0, 0, 0, { jitter: 0.005 });
    const seg = g.children[g.children.length - 1];
    seg.position.set(1.35 + Math.cos(a) * 0.72, 0.1, 1.35 + Math.sin(a) * 0.72);
    seg.rotation.y = -a;
  }
  h.box(g, 1.5, 0.18, 0.32, 0x94a3b8, -1.35, 0.09, 2.02);            // kerb lurus
  h.box(g, 0.32, 0.18, 1.5, 0x94a3b8, 2.02, 0.09, -1.35);
  h.box(g, 0.85, 0.05, 0.85, 0xcbd5e1, 1.68, 0.145, 1.68);           // landasan sudut
  for (let ix = 0; ix < 4; ix++) for (let iz = 0; iz < 4; iz++)      // taktil sudut
    h.cyl(g, 0.032, 0.04, 0.025, 7, 0xfacc15, 1.45 + ix * 0.16, 0.18, 1.45 + iz * 0.16);
  h.cyl(g, 0.34, 0.36, 0.03, 12, 0x1e293b, -0.9, 0.13, 0.4, 0, 0, 0, STEEL_MAT); // manhole di aspal
  h.torus(g, 0.24, 0.018, 0x334155, -0.9, 0.148, 0.4, Math.PI / 2, 0, 0, STEEL_MAT);
  return g;
}

function buildSidewalkSlab() {
  const id = 'env_sidewalk_slab', h = helpers(id), g = rootOf(id);
  for (const sx of [-1, 1]) for (const sz of [-1, 1])                // 4 ubin beton
    h.box(g, 0.97, 0.18, 0.97, (sx + sz) ? 0xcbd5e1 : 0xbcc9d8,
      sx * 0.5, 0.09, sz * 0.5, 0, 0, 0, { jitter: 0.006, segW: 2, segD: 2 });
  h.box(g, 2.0, 0.02, 0.045, 0x64748b, 0, 0.185, 0);                 // nat silang
  h.box(g, 0.045, 0.02, 2.0, 0x64748b, 0, 0.185, 0);
  h.box(g, 2.0, 0.16, 0.14, 0x94a3b8, 0, 0.08, 1.0);                 // muka kerb
  h.box(g, 2.0, 0.03, 0.34, 0xfacc15, 0, 0.19, 0.74);                // strip taktil
  for (let ix = 0; ix < 9; ix++) for (let iz = 0; iz < 2; iz++)      // tonjolan taktil
    h.cyl(g, 0.03, 0.042, 0.03, 7, 0xeab308, -0.88 + ix * 0.22, 0.21, 0.66 + iz * 0.16);
  for (let i = 0; i < 5; i++)                                        // retakan halus
    h.box(g, 0.025, 0.01, 0.3, 0x94a3b8, -0.7 + i * 0.16, 0.186, -0.55 + Math.sin(i * 2) * 0.12, 0, 0.6 + i * 0.3);
  h.rock(g, 0.07, 0x94a3b8, 0.78, 0.2, -0.8);                        // serpihan beton
  h.rock(g, 0.045, 0xa8b6c6, 0.62, 0.195, -0.66);
  for (let i = 0; i < 6; i++)                                        // rumput di nat
    h.cone(g, 0.035, 0.11, 5, 0x4d7c0f, -0.85 + i * 0.34, 0.22, 0.02 * ((i % 2) * 2 - 1), 0.15 * (i % 3 - 1));
  return g;
}

function buildManholeCover() {
  const id = 'env_manhole_cover', h = helpers(id), g = rootOf(id);
  h.cyl(g, 0.54, 0.58, 0.09, 14, 0x94a3b8, 0, 0.045, 0, 0, 0, 0, { jitter: 0.006 }); // collar beton
  h.cyl(g, 0.47, 0.47, 0.035, 14, 0x64748b, 0, 0.085, 0, 0, 0, 0, STEEL_MAT);        // rangka besi
  h.cyl(g, 0.43, 0.43, 0.05, 14, 0x1e293b, 0, 0.085, 0, 0, 0, 0, STEEL_MAT);         // tutup
  for (const r of [0.36, 0.27, 0.17])                                // cincin timbul
    h.torus(g, r, 0.016, 0x334155, 0, 0.112, 0, Math.PI / 2, 0, 0, STEEL_MAT);
  for (let i = 0; i < 12; i++) {                                     // rusuk radial anti-slip
    const a = (i / 12) * Math.PI * 2;
    h.box(g, 0.16, 0.018, 0.035, 0x334155, Math.cos(a) * 0.3, 0.113, Math.sin(a) * 0.3, 0, -a, 0, STEEL_MAT);
  }
  h.cyl(g, 0.09, 0.09, 0.025, 10, 0x334155, 0, 0.112, 0, 0, 0, 0, STEEL_MAT); // medali tengah
  for (const sx of [-1, 1])                                          // lubang congkel
    h.box(g, 0.09, 0.02, 0.035, BLACK, sx * 0.22, 0.114, 0);
  for (let i = 0; i < 6; i++) {                                      // baut collar
    const a = (i / 6) * Math.PI * 2 + 0.26;
    h.cyl(g, 0.028, 0.028, 0.03, 6, 0x475569, Math.cos(a) * 0.5, 0.095, Math.sin(a) * 0.5, 0, 0, 0, STEEL_MAT);
  }
  for (let i = 0; i < 8; i++)                                        // kerikil di tepi
    h.rock(g, 0.028, 0x64748b, Math.cos(i * 2.4) * 0.62, 0.02, Math.sin(i * 2.4) * 0.62);
  return g;
}

function buildStormDrain() {
  const id = 'env_storm_drain', h = helpers(id), g = rootOf(id);
  h.box(g, 0.82, 0.07, 0.6, 0x94a3b8, 0, 0.035, 0, 0, 0, 0, { jitter: 0.005 }); // apron beton
  h.box(g, 0.7, 0.1, 0.48, 0x0b1220, 0, 0.045, 0);                   // bak gelap
  for (const sz of [-1, 1]) h.box(g, 0.76, 0.045, 0.07, 0x475569, 0, 0.095, sz * 0.235, 0, 0, 0, STEEL_MAT);
  for (const sx of [-1, 1]) h.box(g, 0.07, 0.045, 0.54, 0x475569, sx * 0.345, 0.095, 0, 0, 0, 0, STEEL_MAT);
  for (let i = -3; i <= 3; i++)                                      // jeruji memanjang
    h.box(g, 0.045, 0.04, 0.42, 0x1e293b, i * 0.093, 0.1, 0, 0, 0, 0, STEEL_MAT);
  for (const z of [-0.14, 0.14])                                     // palang melintang
    h.box(g, 0.64, 0.03, 0.04, 0x334155, 0, 0.105, z, 0, 0, 0, STEEL_MAT);
  h.box(g, 0.6, 0.015, 0.36, 0x164e63, 0, 0.03, 0, 0, 0, 0,
    { roughness: 0.15, metalness: 0.1 });                            // air menggenang
  for (let i = 0; i < 5; i++)                                        // daun/sampah organik
    h.rock(g, 0.035, i % 2 ? 0x65a30d : 0xa16207, -0.3 + i * 0.15, 0.125, (i % 3 - 1) * 0.14);
  h.box(g, 0.82, 0.14, 0.1, 0x94a3b8, 0, 0.07, -0.34);               // kerb belakang
  h.box(g, 0.3, 0.07, 0.11, 0x1e293b, 0, 0.045, -0.34);              // mulut inlet kerb
  return g;
}

function buildConcreteBarrier() {
  const id = 'env_concrete_barrier', h = helpers(id), g = rootOf(id);
  h.box(g, 2.2, 0.2, 0.62, 0x94a3b8, 0, 0.1, 0, 0, 0, 0, { jitter: 0.008, segW: 4 });
  for (const sz of [-1, 1])                                          // bahu miring jersey
    h.box(g, 2.18, 0.34, 0.16, 0xa8b6c6, 0, 0.34, sz * 0.17, sz * 0.55, 0, 0, { jitter: 0.006 });
  h.box(g, 2.16, 0.36, 0.24, 0xcbd5e1, 0, 0.62, 0, 0, 0, 0, { jitter: 0.006, segW: 4 });
  h.box(g, 2.16, 0.05, 0.28, 0xe2e8f0, 0, 0.82, 0);                  // bibir atas
  for (let i = -1; i <= 1; i++) {                                    // strip reflektif
    h.box(g, 0.34, 0.12, 0.015, 0xf97316, i * 0.7, 0.64, 0.128, 0, 0, 0, glow(0xf97316, 0.25));
    h.box(g, 0.34, 0.12, 0.015, 0xf8fafc, i * 0.7, 0.64, -0.128);
    h.box(g, 0.03, 0.5, 0.015, 0x64748b, i * 0.72 + 0.36, 0.45, 0.125); // nat cetakan
  }
  for (const sx of [-1, 1]) {                                        // konektor ujung + pin
    h.torus(g, 0.07, 0.018, 0x475569, sx * 1.12, 0.55, 0, 0, Math.PI / 2, 0, STEEL_MAT);
    h.cyl(g, 0.02, 0.02, 0.3, 7, STEEL, sx * 1.12, 0.55, 0, 0, 0, 0, STEEL_MAT);
    h.box(g, 0.16, 0.06, 0.5, 0x64748b, sx * 0.95, 0.03, 0);         // bantalan kaki
  }
  h.torus(g, 0.055, 0.016, 0x475569, 0, 0.87, 0, 0, 0, 0, { arc: Math.PI, ...STEEL_MAT }); // mata angkat
  for (let i = 0; i < 6; i++)                                        // lecet/serpih bawah
    h.rock(g, 0.04, 0x94a3b8, -1 + i * 0.4, 0.03, 0.36 + (i % 2) * 0.05);
  return g;
}

function buildBollardSteel() {
  const id = 'env_bollard_steel', h = helpers(id), g = rootOf(id);
  h.cyl(g, 0.19, 0.22, 0.07, 10, 0x94a3b8, 0, 0.035, 0, 0, 0, 0, { jitter: 0.005 }); // dudukan beton
  h.cyl(g, 0.145, 0.16, 0.05, 10, 0x334155, 0, 0.09, 0, 0, 0, 0, STEEL_MAT);         // plat dasar
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    h.cyl(g, 0.018, 0.018, 0.035, 6, STEEL, Math.cos(a) * 0.125, 0.125, Math.sin(a) * 0.125, 0, 0, 0, STEEL_MAT);
  }
  h.cyl(g, 0.085, 0.09, 0.82, 10, 0xfacc15, 0, 0.52, 0, 0, 0, 0, { jitter: 0.003 });
  h.cyl(g, 0.09, 0.09, 0.15, 10, 0x0f172a, 0, 0.78, 0);              // pita hitam
  h.cyl(g, 0.091, 0.091, 0.045, 10, 0xf8fafc, 0, 0.66, 0, 0, 0, 0, glow(0xf8fafc, 0.2)); // reflektif
  h.cyl(g, 0.05, 0.085, 0.07, 10, 0xeab308, 0, 0.965, 0);            // bahu atas
  h.mesh(g, new THREE.SphereGeometry(0.052, 8, 5), 0xfacc15, 0, 1.0, 0); // kubah
  h.cyl(g, 0.092, 0.095, 0.09, 10, 0xca8a04, 0, 0.16, 0);            // ring lecet bawah
  h.torus(g, 0.035, 0.01, 0x475569, 0, 0.42, 0.088, 0, 0, 0, { arc: Math.PI, ...STEEL_MAT }); // mata rantai
  return g;
}

function buildUtilityPole() {
  const id = 'env_utility_pole', h = helpers(id), g = rootOf(id);
  const WOOD = 0x78350f;
  h.cyl(g, 0.13, 0.19, 6.2, 9, WOOD, 0, 3.1, 0, 0, 0, 0, { jitter: 0.01, heightSegs: 4 });
  h.cyl(g, 0.3, 0.38, 0.25, 9, 0x57534e, 0, 0.12, 0, 0, 0, 0, { jitter: 0.01 }); // gundukan tanah
  for (let i = 0; i < 5; i++)                                        // paku panjat
    h.cyl(g, 0.016, 0.016, 0.22, 6, STEEL, (i % 2 ? 1 : -1) * 0.1, 1.6 + i * 0.55, 0.1, 0, 0, Math.PI / 2, STEEL_MAT);
  h.box(g, 0.16, 0.22, 0.02, 0xfacc15, 0, 1.35, 0.17);               // papan peringatan
  h.box(g, 0.09, 0.09, 0.022, BLACK, 0, 1.38, 0.17, 0, 0, Math.PI / 4);
  const cables = h.group(g, 0, 5.8, 0);
  for (const [y, len] of [[5.68, 1.9], [5.15, 1.35]]) {             // dua crossarm
    h.box(g, len, 0.13, 0.13, 0x92400e, 0, y, 0.1, 0, 0, 0, { jitter: 0.005 });
    for (const sx of [-1, 1])                                        // brace diagonal
      h.tube(g, sx * (len / 2 - 0.12), y - 0.05, 0.1, sx * 0.08, y - 0.62, 0.08, 0.025, 0x64748b, STEEL_MAT);
  }
  const wireX = [-0.8, -0.28, 0.28, 0.8];
  for (const x of wireX) {                                           // insulator bertumpuk
    h.cyl(g, 0.02, 0.02, 0.1, 6, STEEL, x, 5.79, 0.1, 0, 0, 0, STEEL_MAT);
    for (let i = 0; i < 3; i++)
      h.cyl(g, 0.055 - i * 0.008, 0.06 - i * 0.008, 0.035, 8, 0x38bdf8, x, 5.86 + i * 0.045, 0.1);
  }
  for (const x of [-0.5, 0, 0.5])
    h.cyl(g, 0.045, 0.05, 0.11, 8, 0x7dd3fc, x, 5.28, 0.1);
  // trafo tabung + sirip + bushing
  const tr = h.group(g, 0.42, 4.35, 0.28);
  h.cyl(tr, 0.27, 0.27, 0.85, 12, 0x64748b, 0, 0, 0, 0, 0, 0, { jitter: 0.005, ...STEEL_MAT });
  h.cyl(tr, 0.29, 0.29, 0.06, 12, 0x475569, 0, 0.45, 0, 0, 0, 0, STEEL_MAT);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    h.box(tr, 0.03, 0.7, 0.09, 0x475569, Math.cos(a) * 0.29, 0, Math.sin(a) * 0.29, 0, -a, 0, STEEL_MAT);
  }
  for (const dx of [-0.14, 0, 0.14]) {
    h.cyl(tr, 0.03, 0.045, 0.16, 7, 0x38bdf8, dx, 0.56, 0);
    h.cyl(tr, 0.012, 0.012, 0.08, 6, CHROME, dx, 0.68, 0, 0, 0, 0, STEEL_MAT);
  }
  h.box(g, 0.7, 0.08, 0.08, 0x475569, 0.2, 3.95, 0.12, 0, 0, 0, STEEL_MAT); // dudukan trafo
  // kabel melorot dua arah (stub) — digoyang halus oleh seek
  for (const x of wireX) for (const sz of [-1, 1])
    h.cable(cables, [[x, 0.18, 0.1], [x, -0.12, sz * 0.85], [x, 0.1, sz * 1.7]], 0.014, 0x111827, { steps: 8 });
  for (const x of [-0.5, 0.5]) for (const sz of [-1, 1])
    h.cable(cables, [[x, -0.47, 0.1], [x, -0.72, sz * 0.8], [x, -0.55, sz * 1.6]], 0.011, 0x1f2937, { steps: 8 });
  h.cable(g, [[0.42, 5.05, 0.28], [0.3, 5.5, 0.18], [0.28, 5.95, 0.1]], 0.012, 0x111827); // jumper trafo
  g.userData.seek = (t) => { cables.rotation.z = 0.006 * Math.sin(t * 0.9); };
  return g;
}

// ---------- kendaraan ----------

function buildServiceVan() {
  const id = 'veh_service_van', h = helpers(id), g = rootOf(id);
  const body = h.group(g);                                           // bodi bergetar idle
  const WHITE = 0xf8fafc;
  h.box(body, 1.8, 0.3, 4.05, 0x334155, 0, 0.42, 0);                 // sasis
  h.box(body, 1.9, 1.32, 3.05, WHITE, 0, 1.26, -0.48, 0, 0, 0, { jitter: 0.008, segD: 3 });
  h.box(body, 1.84, 1.1, 1.12, WHITE, 0, 1.14, 1.44, 0, 0, 0, { jitter: 0.008 });
  h.box(body, 1.86, 0.5, 0.34, WHITE, 0, 0.82, 1.92, 0.18);          // hidung miring
  h.box(body, 1.66, 0.58, 0.07, 0x0ea5e9, 0, 1.38, 1.96, -0.3, 0, 0, GLASS); // kaca depan
  h.box(body, 0.05, 0.5, 0.06, DARK, 0, 1.38, 1.99, -0.3);           // pilar tengah kaca
  for (const sx of [-1, 1]) {
    h.box(body, 0.04, 0.46, 0.78, 0x38bdf8, sx * 0.93, 1.4, 1.42, 0, 0, 0, GLASS); // kaca samping kabin
    h.box(body, 0.04, 0.4, 0.62, 0x38bdf8, sx * 0.96, 1.45, 0.35, 0, 0, 0, GLASS); // jendela geser
    h.box(body, 0.03, 0.16, 4.0, 0x06b6d4, sx * 0.955, 0.9, 0.0);    // strip cyan
    h.box(body, 0.03, 0.05, 2.2, 0x94a3b8, sx * 0.955, 1.12, -0.75); // rel pintu geser
    h.box(body, 0.025, 0.85, 0.03, 0xcbd5e1, sx * 0.955, 1.15, 0.92); // garis pintu
    h.box(body, 0.04, 0.045, 0.2, DARK, sx * 0.96, 1.12, 1.05);      // handle pintu
    h.box(body, 0.04, 0.045, 0.16, DARK, sx * 0.96, 1.12, 0.72);
    h.tube(body, sx * 0.92, 1.52, 1.86, sx * 1.08, 1.56, 1.92, 0.02, DARK); // lengan spion
    h.box(body, 0.05, 0.24, 0.14, DARK, sx * 1.1, 1.46, 1.93);
    h.box(body, 0.02, 0.2, 0.11, 0xbae6fd, sx * 1.13, 1.46, 1.93, 0, 0, 0, GLASS);
    h.box(body, 0.34, 0.16, 0.06, 0xfef9c3, sx * 0.62, 0.86, 2.06, 0.1, 0, 0, glow(0xfef08a, 0.55)); // lampu depan
    h.box(body, 0.16, 0.1, 0.06, 0xf97316, sx * 0.82, 0.86, 2.05, 0.1, 0, 0, glow(0xf97316, 0.3));
    h.box(body, 0.14, 0.42, 0.05, 0xdc2626, sx * 0.82, 1.05, -2.02, 0, 0, 0, glow(0xdc2626, 0.4)); // lampu belakang
    h.box(body, 0.3, 0.42, 0.05, DARK, sx * 0.95, 0.42, 0.82);       // mudflap
    h.box(body, 0.3, 0.42, 0.05, DARK, sx * 0.95, 0.42, -1.72);
    for (const z of [1.3, -1.25])                                    // lengkung roda
      h.torus(body, 0.44, 0.055, 0x334155, sx * 0.94, 0.38, z, 0, Math.PI / 2, 0, { arc: Math.PI });
  }
  h.box(body, 1.7, 0.22, 0.08, 0x1e293b, 0, 0.52, 2.06);             // bumper depan
  h.box(body, 1.7, 0.2, 0.08, 0x1e293b, 0, 0.5, -2.04);              // bumper belakang
  h.box(body, 0.9, 0.16, 0.05, 0x334155, 0, 0.72, 2.08);             // grille
  for (let i = 0; i < 4; i++) h.box(body, 0.84, 0.02, 0.02, STEEL, 0, 0.66 + i * 0.04, 2.11, 0, 0, 0, STEEL_MAT);
  h.box(body, 0.44, 0.13, 0.03, 0xf8fafc, 0, 0.52, 2.11);            // plat nomor
  h.box(body, 0.44, 0.13, 0.03, 0xf8fafc, -0.45, 0.62, -2.09);
  h.box(body, 0.03, 1.25, 0.03, 0xcbd5e1, 0, 1.26, -2.01);           // seam pintu belakang
  for (const sx of [-1, 1]) {
    h.box(body, 0.55, 0.42, 0.03, 0x38bdf8, sx * 0.45, 1.55, -2.01, 0, 0, 0, GLASS);
    h.box(body, 0.16, 0.04, 0.04, DARK, sx * 0.12, 1.1, -2.03);
  }
  // rak atap + tangga + pipa muatan
  for (const sx of [-1, 1]) h.box(body, 0.06, 0.06, 2.6, 0x64748b, sx * 0.68, 2.0, -0.48, 0, 0, 0, STEEL_MAT);
  for (let i = 0; i < 6; i++)
    h.box(body, 1.42, 0.045, 0.06, 0x94a3b8, 0, 2.0, -1.68 + i * 0.48, 0, 0, 0, STEEL_MAT);
  for (const sx of [-1, 1]) for (const z of [-1.6, 0.6])
    h.box(body, 0.06, 0.1, 0.06, DARK, sx * 0.68, 1.94, z);
  for (const dx of [-0.3, -0.12])                                    // tangga di rak
    h.box(body, 0.05, 0.04, 2.3, 0xfacc15, dx, 2.06, -0.48);
  for (let i = 0; i < 7; i++)
    h.cyl(body, 0.018, 0.018, 0.18, 6, 0xeab308, -0.21, 2.06, -1.5 + i * 0.34, 0, 0, Math.PI / 2);
  for (const dx of [0.28, 0.45])                                     // pipa PVC muatan
    h.cyl(body, 0.055, 0.055, 2.45, 9, 0xe2e8f0, dx, 2.07, -0.48, Math.PI / 2);
  h.cyl(body, 0.045, 0.045, 0.3, 8, 0x475569, 0.7, 0.22, -2.05, Math.PI / 2, 0, 0, STEEL_MAT); // knalpot
  const hazards = [];
  for (const sx of [-1, 1])
    hazards.push(h.box(body, 0.12, 0.07, 0.04, 0xf59e0b, sx * 0.85, 0.68, 2.08, 0, 0, 0, glow(0xf59e0b, 0.2)));
  for (const [x, z] of [[-0.95, 1.3], [0.95, 1.3], [-0.95, -1.25], [0.95, -1.25]])
    wheel(h, g, x, 0.36, z, 0.36, 0.24);
  g.userData.seek = (t) => {                                         // idle parkir + hazard
    body.position.y = 0.004 * Math.sin(t * 31) + 0.002 * Math.sin(t * 47);
    const on = (t % 1.2) < 0.6 ? 0.95 : 0.12;
    hazards.forEach((m) => { m.material.emissiveIntensity = on; });
  };
  return g;
}

function buildPickupUtility() {
  const id = 'veh_pickup_utility', h = helpers(id), g = rootOf(id);
  const body = h.group(g);
  const AMBER = 0xf59e0b;
  h.box(body, 1.8, 0.3, 4.25, 0x1e293b, 0, 0.46, 0);                 // rangka
  h.box(body, 1.86, 1.08, 1.5, AMBER, 0, 1.16, 0.72, 0, 0, 0, { jitter: 0.008 });
  h.box(body, 1.82, 0.62, 0.95, AMBER, 0, 0.94, 1.86, 0, 0, 0, { jitter: 0.008 }); // kap
  h.box(body, 1.7, 0.08, 0.8, 0xd97706, 0, 1.27, 1.88, 0.06);        // panel kap
  h.box(body, 1.66, 0.52, 0.07, 0x38bdf8, 0, 1.42, 1.47, -0.28, 0, 0, GLASS); // kaca depan
  for (const sx of [-1, 1]) {
    h.box(body, 0.04, 0.44, 0.95, 0x38bdf8, sx * 0.94, 1.42, 0.72, 0, 0, 0, GLASS);
    h.box(body, 0.03, 0.8, 0.03, 0xb45309, sx * 0.94, 1.1, 0.22);    // garis pintu
    h.box(body, 0.04, 0.045, 0.2, DARK, sx * 0.95, 1.14, 0.38);
    h.box(body, 0.05, 0.14, 1.5, 0x1e293b, sx * 0.94, 0.78, 0.72);   // strip bawah kabin
    h.tube(body, sx * 0.93, 1.5, 1.32, sx * 1.09, 1.54, 1.38, 0.02, DARK);
    h.box(body, 0.05, 0.26, 0.15, DARK, sx * 1.11, 1.44, 1.39);      // spion
    h.box(body, 0.02, 0.22, 0.12, 0xbae6fd, sx * 1.14, 1.44, 1.39, 0, 0, 0, GLASS);
    h.box(body, 0.36, 0.18, 0.06, 0xfef9c3, sx * 0.6, 0.98, 2.35, 0, 0, 0, glow(0xfef08a, 0.55));
    h.box(body, 0.14, 0.34, 0.05, 0xdc2626, sx * 0.84, 0.92, -2.14, 0, 0, 0, glow(0xdc2626, 0.4));
    h.box(body, 0.24, 0.06, 0.7, 0x334155, sx * 1.0, 0.52, 0.72);    // pijakan samping
    h.box(body, 0.3, 0.4, 0.05, DARK, sx * 0.96, 0.44, 0.95);
    h.box(body, 0.3, 0.4, 0.05, DARK, sx * 0.96, 0.44, -1.78);
    for (const z of [1.45, -1.3])
      h.torus(body, 0.46, 0.06, 0x92400e, sx * 0.94, 0.4, z, 0, Math.PI / 2, 0, { arc: Math.PI });
  }
  h.box(body, 1.74, 0.24, 0.09, 0x334155, 0, 0.56, 2.36);            // bumper + grille
  h.box(body, 0.95, 0.2, 0.05, 0x1e293b, 0, 0.94, 2.35);
  for (let i = 0; i < 3; i++) h.box(body, 0.88, 0.025, 0.02, CHROME, 0, 0.88 + i * 0.06, 2.38, 0, 0, 0, STEEL_MAT);
  h.box(body, 0.44, 0.13, 0.03, 0xf8fafc, 0, 0.56, 2.41);
  // bak terbuka: lantai berusuk + dinding + pintu belakang
  h.box(body, 1.92, 0.14, 2.1, 0x475569, 0, 0.72, -1.05);
  for (let i = 0; i < 7; i++)
    h.box(body, 1.8, 0.025, 0.09, 0x334155, 0, 0.8, -1.95 + i * 0.3);
  for (const sx of [-1, 1]) {
    h.box(body, 0.07, 0.42, 2.1, AMBER, sx * 0.925, 0.99, -1.05, 0, 0, 0, { jitter: 0.006 });
    h.box(body, 0.1, 0.05, 2.12, 0xd97706, sx * 0.925, 1.22, -1.05);
    h.box(body, 0.5, 0.34, 0.75, 0xcbd5e1, sx * 0.62, 0.98, -0.55, 0, 0, 0, STEEL_MAT); // toolbox bak
    h.box(body, 0.52, 0.05, 0.77, 0x94a3b8, sx * 0.62, 1.17, -0.55, 0, 0, 0, STEEL_MAT);
    h.box(body, 0.16, 0.04, 0.04, DARK, sx * 0.62, 1.08, -0.16);
  }
  h.box(body, 1.92, 0.42, 0.07, AMBER, 0, 0.99, -2.08);              // pintu bak
  h.box(body, 0.5, 0.06, 0.04, DARK, 0, 1.14, -2.13);
  h.box(body, 1.92, 0.5, 0.07, 0xd97706, 0, 1.02, -0.02);            // dinding depan bak
  for (const sx of [-1, 1])                                          // headache rack
    h.box(body, 0.06, 0.62, 0.06, 0x334155, sx * 0.85, 1.5, -0.06, 0, 0, 0, STEEL_MAT);
  h.box(body, 1.76, 0.06, 0.06, 0x334155, 0, 1.8, -0.06, 0, 0, 0, STEEL_MAT);
  for (let i = 0; i < 5; i++)
    h.box(body, 0.04, 0.55, 0.04, 0x475569, -0.64 + i * 0.32, 1.52, -0.06, 0, 0, 0, STEEL_MAT);
  // muatan bak: peti, cone, gulungan kabel, pipa
  h.box(body, 0.62, 0.45, 0.62, 0xb45309, -0.45, 1.03, -1.55, 0, 0.08, 0, { jitter: 0.006 });
  h.box(body, 0.66, 0.07, 0.66, 0x92400e, -0.45, 1.28, -1.55, 0, 0.08);
  h.box(body, 0.5, 0.36, 0.5, 0x06b6d4, 0.42, 0.99, -1.6, 0, -0.12);
  h.cone(body, 0.13, 0.5, 8, 0xf97316, 0.05, 1.06, -1.15);
  h.cyl(body, 0.07, 0.095, 0.11, 8, 0xf8fafc, 0.05, 1.08, -1.15);
  h.torus(body, 0.2, 0.055, 0x111827, -0.55, 0.87, -0.95, Math.PI / 2);
  for (const dx of [0.55, 0.72])
    h.cyl(body, 0.04, 0.04, 1.9, 8, 0xe2e8f0, dx, 1.28, -1.05, Math.PI / 2);
  // beacon atap berputar (reflektor di dalam kubah)
  h.cyl(body, 0.1, 0.12, 0.04, 9, DARK, 0, 1.73, 0.72);
  const beaconSpin = h.group(body, 0, 1.8, 0.72);
  h.box(beaconSpin, 0.05, 0.09, 0.1, 0xfef9c3, 0.035, 0, 0, 0, 0, 0, glow(0xfef08a, 0.9));
  const dome = h.cyl(body, 0.085, 0.1, 0.13, 9, 0xf97316, 0, 1.8, 0.72, 0, 0, 0,
    { ...glow(0xf97316, 0.55), transparent: true, opacity: 0.75 });
  h.cyl(body, 0.04, 0.04, 0.28, 8, 0x475569, 0.72, 0.24, -2.18, Math.PI / 2, 0, 0, STEEL_MAT);
  for (const [x, z] of [[-0.96, 1.45], [0.96, 1.45], [-0.96, -1.3], [0.96, -1.3]])
    wheel(h, g, x, 0.38, z, 0.38, 0.26);
  g.userData.seek = (t) => {
    body.position.y = 0.004 * Math.sin(t * 29) + 0.002 * Math.sin(t * 43);
    beaconSpin.rotation.y = t * 6.5;
    dome.material.emissiveIntensity = 0.45 + 0.4 * (0.5 + 0.5 * Math.sin(t * 6.5));
  };
  return g;
}

// ---------- props lokasi ----------

function buildTrafficCone() {
  const id = 'prop_traffic_cone', h = helpers(id), g = rootOf(id);
  h.box(g, 0.38, 0.035, 0.38, 0x1e293b, 0, 0.018, 0, 0, 0, 0, { jitter: 0.004 });
  h.box(g, 0.32, 0.025, 0.32, 0x334155, 0, 0.045, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1])                // lubang pegangan alas
    h.box(g, 0.07, 0.012, 0.07, BLACK, sx * 0.13, 0.04, sz * 0.13);
  h.cyl(g, 0.055, 0.16, 0.6, 10, 0xf97316, 0, 0.35, 0, 0, 0, 0, { jitter: 0.004 });
  h.cyl(g, 0.078, 0.108, 0.15, 10, 0xf8fafc, 0, 0.4, 0, 0, 0, 0, glow(0xf8fafc, 0.18)); // kerah reflektif
  h.cyl(g, 0.115, 0.14, 0.07, 10, 0xea580c, 0, 0.16, 0);
  h.torus(g, 0.052, 0.012, 0xea580c, 0, 0.65, 0, Math.PI / 2);       // bibir atas
  h.cyl(g, 0.042, 0.042, 0.02, 10, 0x9a3412, 0, 0.648, 0);           // lubang atas gelap
  for (let i = 0; i < 4; i++)                                        // lecet hitam
    h.box(g, 0.05, 0.02, 0.012, 0x1f2937, Math.cos(i * 1.9) * 0.13, 0.22 + i * 0.09, Math.sin(i * 1.9) * 0.13, 0, -i * 1.9 + Math.PI / 2, 0.4);
  return g;
}

function buildBarricadeSawhorse() {
  const id = 'prop_barricade_sawhorse', h = helpers(id), g = rootOf(id);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      h.box(g, 0.055, 0.95, 0.055, 0xcbd5e1, sx * 0.65, 0.46, sz * 0.13, -sz * 0.27, 0, 0, STEEL_MAT);
      h.box(g, 0.16, 0.035, 0.16, 0x475569, sx * 0.65, 0.018, sz * 0.26); // telapak kaki
    }
    h.box(g, 0.04, 0.04, 0.42, 0x94a3b8, sx * 0.65, 0.3, 0, 0, 0, 0, STEEL_MAT); // palang A
    h.cyl(g, 0.028, 0.028, 0.09, 7, 0x475569, sx * 0.65, 0.9, 0, Math.PI / 2, 0, 0, STEEL_MAT); // engsel
  }
  h.box(g, 1.56, 0.23, 0.045, 0xf97316, 0, 0.79, 0.02, 0, 0, 0, { jitter: 0.003 });
  h.box(g, 1.56, 0.19, 0.045, 0xf8fafc, 0, 0.52, 0.02, 0, 0, 0, { jitter: 0.003 });
  for (let i = 0; i < 6; i++) {                                      // garis diagonal hazard
    h.box(g, 0.11, 0.27, 0.012, 0xf8fafc, -0.64 + i * 0.26, 0.79, 0.048, 0, 0, 0.65);
    h.box(g, 0.11, 0.23, 0.012, 0xf97316, -0.51 + i * 0.26, 0.52, 0.048, 0, 0, 0.65);
  }
  const beacons = [];
  for (const sx of [-1, 1]) {                                        // dua beacon berkedip bergantian
    h.cyl(g, 0.045, 0.055, 0.04, 8, DARK, sx * 0.55, 0.93, 0.02);
    beacons.push(h.cyl(g, 0.055, 0.065, 0.1, 9, 0xfbbf24, sx * 0.55, 1.0, 0.02, 0, 0, 0,
      { ...glow(0xf59e0b, 0.6), transparent: true, opacity: 0.9 }));
    h.cyl(g, 0.02, 0.02, 0.05, 6, 0xfef9c3, sx * 0.55, 1.0, 0.02, 0, 0, 0, glow(0xfef08a, 0.8));
  }
  h.box(g, 0.3, 0.1, 0.02, 0x1e293b, 0, 0.79, 0.055);                // pelat tengah
  g.userData.seek = (t) => {
    beacons.forEach((b, i) => {
      const ph = (t * 1.4 + i * 0.5) % 1;
      b.material.emissiveIntensity = ph < 0.18 ? 1.5 : 0.18;
    });
  };
  return g;
}

function buildWorkTripodLight() {
  const id = 'prop_work_tripod_light', h = helpers(id), g = rootOf(id);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    h.tube(g, 0, 0.62, 0, Math.cos(a) * 0.42, 0.02, Math.sin(a) * 0.42, 0.022, 0x1e293b);
    h.box(g, 0.11, 0.03, 0.11, BLACK, Math.cos(a) * 0.43, 0.015, Math.sin(a) * 0.43);
    h.tube(g, 0, 0.34, 0, Math.cos(a) * 0.24, 0.3, Math.sin(a) * 0.24, 0.011, 0x475569, STEEL_MAT); // brace
  }
  h.cyl(g, 0.045, 0.05, 0.12, 8, DARK, 0, 0.62, 0);                  // hub kaki
  h.cyl(g, 0.03, 0.034, 0.75, 8, 0xfacc15, 0, 0.98, 0);              // mast bawah
  h.cyl(g, 0.042, 0.042, 0.07, 8, DARK, 0, 1.36, 0);                 // klem teleskop
  h.box(g, 0.1, 0.025, 0.025, DARK, 0.07, 1.36, 0);                  // tuas klem
  h.cyl(g, 0.022, 0.026, 0.5, 8, 0xeab308, 0, 1.58, 0);              // mast atas
  const head = h.group(g, 0, 1.82, 0);                               // kepala menyapu
  h.box(head, 0.58, 0.05, 0.05, DARK, 0, 0, 0);
  const beams = [], faces = [];
  for (const sx of [-1, 1]) {
    const lamp = h.group(head, sx * 0.21, 0.1, 0, 0.42, 0, 0);
    h.box(lamp, 0.23, 0.17, 0.11, 0xfacc15, 0, 0, 0, 0, 0, 0, { jitter: 0.002 });
    for (let i = 0; i < 4; i++)                                      // sirip pendingin
      h.box(lamp, 0.2, 0.018, 0.03, 0xca8a04, 0, -0.06 + i * 0.04, -0.065);
    faces.push(h.box(lamp, 0.19, 0.13, 0.02, 0xfef9c3, 0, 0, 0.06, 0, 0, 0, glow(0xfef08a, 0.95)));
    for (let ix = -1; ix <= 1; ix++) for (let iy = -1; iy <= 1; iy++)
      h.cyl(lamp, 0.016, 0.016, 0.01, 6, 0xffffff, ix * 0.055, iy * 0.04, 0.072, Math.PI / 2, 0, 0, glow(0xffffff, 1));
    h.box(lamp, 0.25, 0.03, 0.14, DARK, 0, 0.1, 0.01);               // tudung atas
    beams.push(h.cone(lamp, 0.42, 1.25, 12, 0xfef08a, 0, 0, 0.68, -Math.PI / 2, 0, 0,
      beamMat(0xfef08a, 0.1)));
  }
  h.cable(g, [[0.1, 1.78, -0.05], [0.3, 1.0, -0.22], [0.42, 0.03, -0.3]], 0.013, 0x111827); // kabel daya
  h.box(g, 0.09, 0.05, 0.14, DARK, 0.44, 0.028, -0.32);              // steker/blok
  g.userData.seek = (t) => {
    head.rotation.y = 0.55 * Math.sin(t * 0.7);
    const f = 0.92 + 0.08 * Math.sin(t * 9.1);
    beams.forEach((b) => { b.material.opacity = 0.1 * f; });
    faces.forEach((m) => { m.material.emissiveIntensity = 0.95 * f; });
  };
  return g;
}

function buildStreetLamp() {
  const id = 'prop_street_lamp', h = helpers(id), g = rootOf(id);
  h.cyl(g, 0.26, 0.32, 0.18, 10, 0x94a3b8, 0, 0.09, 0, 0, 0, 0, { jitter: 0.006 }); // fondasi
  h.cyl(g, 0.17, 0.22, 0.5, 10, 0x334155, 0, 0.4, 0, 0, 0, 0, STEEL_MAT);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    h.cyl(g, 0.022, 0.022, 0.06, 6, STEEL, Math.cos(a) * 0.2, 0.2, Math.sin(a) * 0.2, 0, 0, 0, STEEL_MAT);
  }
  h.box(g, 0.14, 0.3, 0.03, 0x475569, 0, 0.42, 0.19, 0, 0, 0, STEEL_MAT); // pintu inspeksi
  h.cyl(g, 0.055, 0.1, 4.25, 10, 0x64748b, 0, 2.72, 0, 0, 0, 0, { jitter: 0.006, heightSegs: 3, ...STEEL_MAT });
  h.cyl(g, 0.075, 0.075, 0.09, 10, 0x475569, 0, 1.6, 0, 0, 0, 0, STEEL_MAT); // cincin sambungan
  h.cable(g, [[0, 4.82, 0], [0, 5.02, 0.55], [0, 4.86, 1.05]], 0.042, 0x64748b, { steps: 8, ...STEEL_MAT }); // lengan melengkung
  h.box(g, 0.26, 0.09, 0.48, 0x334155, 0, 4.82, 1.08, 0, 0, 0, STEEL_MAT);   // rumah luminer
  for (let i = 0; i < 5; i++)                                        // sirip atas
    h.box(g, 0.2, 0.035, 0.035, 0x475569, 0, 4.885, 0.92 + i * 0.08, 0, 0, 0, STEEL_MAT);
  const emitter = h.box(g, 0.19, 0.025, 0.36, 0xfef9c3, 0, 4.765, 1.08, 0, 0, 0, glow(0xfde047, 0.95));
  for (let ix = -1; ix <= 1; ix++) for (let iz = 0; iz < 4; iz++)    // modul LED
    h.cyl(g, 0.02, 0.02, 0.012, 6, 0xffffff, ix * 0.055, 4.75, 0.96 + iz * 0.08, 0, 0, 0, glow(0xffffff, 1));
  h.cyl(g, 0.03, 0.04, 0.06, 8, 0x38bdf8, 0, 4.93, 0.92);            // sensor cahaya
  const cone = h.cone(g, 0.68, 4.55, 14, 0xfde047, 0, 2.45, 1.08, Math.PI, 0, 0,
    beamMat(0xfde047, 0.07));
  const pool = h.cyl(g, 0.72, 0.78, 0.015, 14, 0xfde047, 0, 0.012, 1.08, 0, 0, 0,
    beamMat(0xfde047, 0.14));
  g.userData.seek = (t) => {                                         // kedip sangat halus
    const f = 0.94 + 0.06 * Math.sin(t * 13.7) * Math.sin(t * 2.3);
    emitter.material.emissiveIntensity = 0.95 * f;
    cone.material.opacity = 0.07 * f;
    pool.material.opacity = 0.14 * f;
  };
  return g;
}

function buildChainlinkFence() {
  const id = 'prop_chainlink_fence', h = helpers(id), g = rootOf(id);
  for (const sx of [-1, 1]) {
    h.box(g, 0.28, 0.18, 0.44, 0x94a3b8, sx * 1.15, 0.09, 0, 0, 0, 0, { jitter: 0.006 });
    h.box(g, 0.32, 0.05, 0.48, 0x64748b, sx * 1.15, 0.2, 0);
    h.cyl(g, 0.032, 0.032, 1.78, 8, CHROME, sx * 1.15, 1.02, 0, 0, 0, 0, STEEL_MAT);
    h.mesh(g, new THREE.SphereGeometry(0.042, 8, 5), 0x94a3b8, sx * 1.15, 1.93, 0, 0, 0, 0, STEEL_MAT);
    h.tube(g, sx * 1.15, 1.88, 0, sx * 1.15, 2.08, 0.22, 0.016, CHROME, STEEL_MAT); // lengan kawat duri
    for (const y of [0.35, 1.0, 1.65])                               // klem panel
      h.torus(g, 0.04, 0.012, 0x475569, sx * 1.15, y, 0, Math.PI / 2, 0, 0, STEEL_MAT);
  }
  h.cyl(g, 0.026, 0.026, 2.3, 8, CHROME, 0, 1.88, 0, 0, 0, Math.PI / 2, STEEL_MAT);
  h.cyl(g, 0.022, 0.022, 2.3, 8, CHROME, 0, 0.28, 0, 0, 0, Math.PI / 2, STEEL_MAT);
  h.cyl(g, 0.018, 0.018, 1.6, 7, CHROME, 0, 1.08, 0, 0, 0, 0, STEEL_MAT); // tiang tengah
  // anyaman kawat: diagonal dua arah terpotong panel (x -1.12..1.12, y 0.3..1.86)
  const wire = { seg: 5, ...STEEL_MAT };
  for (let c = -2.6; c <= 2.6; c += 0.19) {
    // garis y = x + c dan y = -x + c, klip ke kotak panel
    for (const s of [1, -1]) {
      const pts = [];
      for (const x of [-1.12, 1.12]) {
        const y = s * x + c;
        if (y >= 0.3 && y <= 1.86) pts.push([x, y]);
      }
      for (const y of [0.3, 1.86]) {
        const x = s * (y - c);
        if (x > -1.12 && x < 1.12) pts.push([x, y]);
      }
      if (pts.length >= 2)
        h.tube(g, pts[0][0], pts[0][1], 0, pts[1][0], pts[1][1], 0, 0.0055, 0xa8b6c6, wire);
    }
  }
  for (let i = 0; i < 3; i++) {                                      // 3 untai kawat duri
    const z = 0.08 + i * 0.07, y = 1.97 + i * 0.055;
    h.cyl(g, 0.006, 0.006, 2.3, 5, 0x64748b, 0, y, z, 0, 0, Math.PI / 2, STEEL_MAT);
    for (let k = 0; k < 9; k++)
      h.box(g, 0.035, 0.006, 0.006, 0x475569, -1.05 + k * 0.26, y, z, 0, 0, 0.7, STEEL_MAT);
  }
  h.box(g, 0.34, 0.24, 0.015, 0xfacc15, 0.55, 1.45, 0.02);           // papan peringatan
  h.box(g, 0.12, 0.12, 0.018, BLACK, 0.55, 1.48, 0.02, 0, 0, Math.PI / 4);
  return g;
}

function buildWarningSignTripod() {
  const id = 'prop_warning_sign_tripod', h = helpers(id), g = rootOf(id);
  for (const sz of [-1, 1]) {
    const panel = h.group(g, 0, 0.008, sz * 0.17, sz * 0.24, 0, 0);
    h.box(panel, 0.36, 0.66, 0.025, sz > 0 ? 0xfacc15 : 0xeab308, 0, 0.33, 0, 0, 0, 0, { jitter: 0.002 });
    h.box(panel, 0.3, 0.58, 0.01, sz > 0 ? 0xfde047 : 0xfacc15, 0, 0.33, sz * 0.016);
    for (const sx of [-1, 1])                                        // rusuk tepi
      h.box(panel, 0.03, 0.62, 0.035, 0xca8a04, sx * 0.165, 0.33, 0);
    h.box(panel, 0.38, 0.045, 0.06, 0x1e293b, 0, 0.022, 0);          // alas karet
    // segitiga peringatan + tanda seru (kedua sisi)
    const f = sz * 0.026;
    h.box(panel, 0.2, 0.035, 0.012, BLACK, 0, 0.32, f);
    h.box(panel, 0.2, 0.035, 0.012, BLACK, -0.052, 0.42, f, 0, 0, 1.05);
    h.box(panel, 0.2, 0.035, 0.012, BLACK, 0.052, 0.42, f, 0, 0, -1.05);
    h.box(panel, 0.032, 0.11, 0.014, BLACK, 0, 0.415, f);
    h.cyl(panel, 0.018, 0.018, 0.014, 8, BLACK, 0, 0.345, f, Math.PI / 2);
    h.box(panel, 0.2, 0.03, 0.012, BLACK, 0, 0.2, f);                // garis teks
    h.box(panel, 0.14, 0.03, 0.012, BLACK, 0, 0.145, f);
    h.box(panel, 0.14, 0.035, 0.012, 0xca8a04, 0, 0.575, f);         // lubang pegangan
  }
  h.cyl(g, 0.022, 0.022, 0.3, 8, 0x475569, 0, 0.685, 0, 0, 0, Math.PI / 2, STEEL_MAT); // engsel atas
  for (const sx of [-1, 1])
    h.tube(g, sx * 0.15, 0.3, 0.13, sx * 0.15, 0.3, -0.13, 0.008, DARK); // rantai pembatas
  return g;
}

function buildGeneratorPortable() {
  const id = 'prop_generator_portable', h = helpers(id), g = rootOf(id);
  const shake = h.group(g);                                          // rangka bergetar
  // rangka pipa tubular
  for (const sx of [-1, 1]) for (const sz of [-1, 1])
    h.tube(shake, sx * 0.3, 0.08, sz * 0.21, sx * 0.3, 0.62, sz * 0.21, 0.021, 0x1e293b, STEEL_MAT);
  for (const y of [0.1, 0.62]) {
    for (const sz of [-1, 1]) h.tube(shake, -0.3, y, sz * 0.21, 0.3, y, sz * 0.21, 0.021, 0x1e293b, STEEL_MAT);
    for (const sx of [-1, 1]) h.tube(shake, sx * 0.3, y, -0.21, sx * 0.3, y, 0.21, 0.021, 0x1e293b, STEEL_MAT);
  }
  h.box(shake, 0.52, 0.4, 0.36, 0xdc2626, -0.03, 0.32, 0, 0, 0, 0, { jitter: 0.005 }); // mesin
  for (let i = 0; i < 5; i++)                                        // sirip blok mesin
    h.box(shake, 0.46, 0.025, 0.375, 0xb91c1c, -0.03, 0.18 + i * 0.07, 0);
  h.cyl(shake, 0.13, 0.13, 0.07, 10, 0x991b1b, -0.32, 0.34, 0, 0, 0, Math.PI / 2); // recoil starter
  h.cyl(shake, 0.045, 0.045, 0.09, 8, DARK, -0.33, 0.34, 0, 0, 0, Math.PI / 2);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    h.box(shake, 0.02, 0.05, 0.02, DARK, -0.36, 0.34 + Math.sin(a) * 0.085, Math.cos(a) * 0.085);
  }
  h.box(shake, 0.5, 0.13, 0.34, 0x1e293b, -0.03, 0.575, 0, 0, 0, 0, { jitter: 0.004 }); // tangki
  h.cyl(shake, 0.045, 0.05, 0.04, 9, 0xfacc15, -0.16, 0.655, 0);     // tutup tangki
  h.box(shake, 0.16, 0.02, 0.05, 0xf8fafc, 0.08, 0.645, 0);          // label tangki
  // panel kontrol sisi +x: soket, saklar, voltmeter
  h.box(shake, 0.05, 0.36, 0.34, 0xcbd5e1, 0.26, 0.34, 0, 0, 0, 0, STEEL_MAT);
  for (const dz of [-0.085, 0.085]) {
    h.cyl(shake, 0.042, 0.042, 0.03, 10, DARK, 0.29, 0.28, dz, 0, 0, Math.PI / 2);
    h.cyl(shake, 0.02, 0.02, 0.035, 8, 0x2563eb, 0.295, 0.28, dz, 0, 0, Math.PI / 2);
  }
  h.box(shake, 0.03, 0.09, 0.12, 0xf8fafc, 0.29, 0.46, -0.07);       // voltmeter
  h.box(shake, 0.032, 0.012, 0.07, 0xdc2626, 0.29, 0.46, -0.07, 0.6);
  h.box(shake, 0.035, 0.05, 0.04, 0x22c55e, 0.29, 0.46, 0.08, 0, 0, 0, glow(0x22c55e, 0.5)); // saklar
  h.cyl(shake, 0.018, 0.018, 0.03, 8, 0xdc2626, 0.29, 0.38, 0.1, 0, 0, Math.PI / 2);
  // knalpot + saringan udara sisi belakang
  h.box(shake, 0.3, 0.22, 0.07, 0x94a3b8, -0.05, 0.4, -0.22, 0, 0, 0, STEEL_MAT);
  for (let i = 0; i < 4; i++) h.box(shake, 0.26, 0.02, 0.02, 0x475569, -0.05, 0.33 + i * 0.05, -0.26);
  h.cyl(shake, 0.028, 0.028, 0.16, 8, 0x334155, 0.12, 0.52, -0.24, 0.5, 0, 0, STEEL_MAT);
  h.box(shake, 0.2, 0.24, 0.06, DARK, -0.05, 0.3, 0.21);             // box filter udara
  for (let i = 0; i < 4; i++) h.box(shake, 0.16, 0.018, 0.02, 0x334155, -0.05, 0.22 + i * 0.05, 0.245);
  // roda + kaki + handle tarik
  const wheels = [];
  for (const sz of [-1, 1]) {
    const w = h.group(g, -0.26, 0.11, sz * 0.24);
    h.cyl(w, 0.11, 0.11, 0.055, 12, 0x111827, 0, 0, 0, Math.PI / 2);
    h.cyl(w, 0.05, 0.05, 0.065, 8, 0xfacc15, 0, 0, 0, Math.PI / 2);
    wheels.push(w);
    h.box(g, 0.09, 0.09, 0.09, BLACK, 0.27, 0.045, sz * 0.19);       // kaki karet
  }
  h.tube(shake, 0.3, 0.55, -0.14, 0.44, 0.62, -0.14, 0.018, 0x1e293b, STEEL_MAT);
  h.tube(shake, 0.3, 0.55, 0.14, 0.44, 0.62, 0.14, 0.018, 0x1e293b, STEEL_MAT);
  h.tube(shake, 0.44, 0.62, -0.14, 0.44, 0.62, 0.14, 0.02, DARK);
  const puffs = [];
  for (let i = 0; i < 4; i++)
    puffs.push(h.rock(g, 0.05, 0xcbd5e1, 0.12, 0.62, -0.3,
      { transparent: true, opacity: 0.35, castShadow: false }));
  g.userData.seek = (t) => {
    shake.position.y = 0.005 * Math.sin(t * 55);
    shake.rotation.z = 0.006 * Math.sin(t * 55 + 1.2);
    puffs.forEach((p, i) => {
      const u = ((t * 0.9 + i * 0.25) % 1);
      p.position.set(0.12 + u * 0.1, 0.6 + u * 0.42, -0.3 - u * 0.16);
      const s = 0.5 + u * 1.5;
      p.scale.set(s, s, s);
      p.material.opacity = 0.35 * (1 - u);
    });
  };
  return g;
}

function buildCableRamp() {
  const id = 'prop_cable_ramp', h = helpers(id), g = rootOf(id);
  h.box(g, 1.0, 0.045, 0.44, 0x1e293b, 0, 0.023, 0, 0, 0, 0, { jitter: 0.003 });
  for (const sz of [-1, 1])                                          // bahu miring
    h.box(g, 1.0, 0.03, 0.16, 0x334155, 0, 0.045, sz * 0.155, sz * 0.42);
  for (let i = 0; i < 3; i++) {                                      // tutup 3 segmen berengsel
    const x = -0.33 + i * 0.33;
    h.box(g, 0.31, 0.035, 0.24, 0xfacc15, x, 0.072, 0, 0, 0, 0, { jitter: 0.002 });
    for (let k = 0; k < 3; k++)                                      // rusuk anti-slip
      h.box(g, 0.035, 0.014, 0.2, 0xeab308, x - 0.09 + k * 0.09, 0.094, 0);
    h.box(g, 0.1, 0.012, 0.05, 0x1e293b, x, 0.092, 0, 0, 0, 0.6);    // chevron
  }
  for (const sx of [-1, 1]) {                                        // mulut kanal kabel
    h.box(g, 0.03, 0.06, 0.3, 0x0f172a, sx * 0.505, 0.04, 0);
    for (const dz of [-0.075, 0.075]) {
      h.cyl(g, 0.032, 0.032, 0.05, 9, sx > 0 ? 0xdc2626 : 0x111827, sx * 0.52, 0.04, dz, 0, 0, Math.PI / 2);
      h.box(g, 0.05, 0.025, 0.07, 0x475569, sx * 0.52, 0.085, dz * 2.2); // tab interlock
    }
  }
  for (let i = 0; i < 4; i++)                                        // reflektor mata kucing
    h.box(g, 0.05, 0.02, 0.02, 0xf8fafc, -0.38 + i * 0.25, 0.055, 0.205, 0.42, 0, 0, glow(0xf8fafc, 0.3));
  return g;
}

function buildPalletWood() {
  const id = 'prop_pallet_wood', h = helpers(id), g = rootOf(id);
  const tones = [0xb45309, 0xa16207, 0x92400e, 0xb45309, 0x9a6a2f];
  for (let i = 0; i < 5; i++) {                                      // papan atas
    h.box(g, 1.2, 0.028, 0.145, tones[i], 0, 0.122, -0.42 + i * 0.21, 0, 0, 0,
      { jitter: 0.004, segW: 3 });
    h.box(g, 1.1, 0.008, 0.02, 0x78350f, 0, 0.138, -0.42 + i * 0.21); // serat kayu
  }
  for (const x of [-0.52, 0, 0.52]) for (const z of [-0.42, 0, 0.42]) // 9 balok
    h.box(g, 0.13, 0.085, 0.13, 0x92400e, x, 0.065, z, 0, (x + z) * 0.04, 0, { jitter: 0.005 });
  for (const z of [-0.42, 0, 0.42])                                  // papan bawah
    h.box(g, 1.2, 0.025, 0.14, 0x9a6a2f, 0, 0.013, z, 0, 0, 0, { jitter: 0.004, segW: 3 });
  for (const x of [-0.52, 0, 0.52]) for (let i = 0; i < 5; i++)      // paku
    h.cyl(g, 0.009, 0.009, 0.01, 6, 0x475569, x, 0.14, -0.42 + i * 0.21, 0, 0, 0, STEEL_MAT);
  h.box(g, 0.22, 0.07, 0.012, 0x78350f, 0, 0.065, 0.49);             // stempel balok tengah
  h.box(g, 0.14, 0.03, 0.014, 0xf8fafc, 0, 0.065, 0.49);
  return g;
}

function buildWalkieTalkie() {
  const id = 'prop_walkie_talkie', h = helpers(id), g = rootOf(id);
  h.box(g, 0.082, 0.175, 0.048, 0x1e293b, 0, 0.088, 0, 0, 0, 0, { jitter: 0.0015 });
  h.box(g, 0.07, 0.16, 0.01, 0x334155, 0, 0.088, 0.024);
  for (const sx of [-1, 1])                                          // bumper samping
    h.box(g, 0.012, 0.15, 0.052, 0xf97316, sx * 0.042, 0.085, 0);
  h.box(g, 0.045, 0.032, 0.008, 0xa7f3d0, 0, 0.138, 0.03, 0, 0, 0, glow(0x10b981, 0.45)); // layar
  h.box(g, 0.03, 0.008, 0.009, 0x064e3b, 0, 0.14, 0.03);
  for (let ix = 0; ix < 4; ix++) for (let iy = 0; iy < 3; iy++)      // lubang speaker
    h.cyl(g, 0.0035, 0.0035, 0.008, 6, BLACK, -0.024 + ix * 0.016, 0.098 - iy * 0.014, 0.03, Math.PI / 2);
  for (let ix = 0; ix < 3; ix++) for (let iy = 0; iy < 2; iy++)      // keypad
    h.box(g, 0.016, 0.011, 0.008, 0x475569, -0.022 + ix * 0.022, 0.052 - iy * 0.02, 0.03);
  h.box(g, 0.014, 0.05, 0.02, 0xf97316, -0.05, 0.13, 0);             // tombol PTT
  h.box(g, 0.012, 0.025, 0.016, DARK, -0.05, 0.09, 0);
  h.cyl(g, 0.013, 0.015, 0.025, 8, DARK, 0.026, 0.188, 0);           // knob volume
  h.cyl(g, 0.011, 0.013, 0.02, 8, 0x334155, 0.002, 0.185, 0);        // knob kanal
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    h.box(g, 0.004, 0.026, 0.004, BLACK, 0.026 + Math.cos(a) * 0.014, 0.188, Math.sin(a) * 0.014);
  }
  h.cyl(g, 0.006, 0.011, 0.17, 7, 0x0f172a, -0.026, 0.26, 0);        // antena cambuk
  h.cyl(g, 0.011, 0.013, 0.03, 7, DARK, -0.026, 0.185, 0);
  h.mesh(g, new THREE.SphereGeometry(0.009, 7, 5), 0xf97316, -0.026, 0.348, 0);
  const led = h.box(g, 0.016, 0.012, 0.01, 0x22c55e, 0.026, 0.163, 0.026, 0, 0, 0, glow(0x22c55e, 0.7));
  h.box(g, 0.05, 0.11, 0.008, 0x334155, 0, 0.09, -0.03);             // klip sabuk
  h.box(g, 0.05, 0.02, 0.02, 0x334155, 0, 0.03, -0.036);
  h.torus(g, 0.02, 0.005, DARK, 0.045, 0.02, 0, 0, Math.PI / 2, 0, { arc: Math.PI }); // lubang lanyard
  g.userData.seek = (t) => {                                         // LED TX berkedip
    led.material.emissiveIntensity = (t % 1.6) < 0.25 ? 1.6 : 0.15;
  };
  return g;
}

// ---------- registry override ----------

export const SHARED_DETAIL_OVERRIDES = {
  prop_tool_case: buildToolCase,
  prop_tool_case_open: buildToolCaseOpen,
  prop_pipe_wrench: buildPipeWrench,
  prop_multimeter: buildMultimeter,
  prop_cordless_drill: buildCordlessDrill,
  prop_clipboard_tablet: buildClipboardTablet,
  prop_flashlight_work: buildFlashlightWork,
  prop_toolbox_red: buildToolboxRed,
  env_road_straight: buildRoadStraight,
  env_road_corner: buildRoadCorner,
  env_sidewalk_slab: buildSidewalkSlab,
  env_manhole_cover: buildManholeCover,
  env_storm_drain: buildStormDrain,
  env_concrete_barrier: buildConcreteBarrier,
  env_bollard_steel: buildBollardSteel,
  env_utility_pole: buildUtilityPole,
  veh_service_van: buildServiceVan,
  veh_pickup_utility: buildPickupUtility,
  prop_traffic_cone: buildTrafficCone,
  prop_barricade_sawhorse: buildBarricadeSawhorse,
  prop_work_tripod_light: buildWorkTripodLight,
  prop_street_lamp: buildStreetLamp,
  prop_chainlink_fence: buildChainlinkFence,
  prop_warning_sign_tripod: buildWarningSignTripod,
  prop_generator_portable: buildGeneratorPortable,
  prop_cable_ramp: buildCableRamp,
  prop_pallet_wood: buildPalletWood,
  prop_walkie_talkie: buildWalkieTalkie,
};
