// assets/hidden-systems/detail_motion.js
// Tahap C — override detail + animasi Batch 1 Hidden Systems.
// Koordinator memasang HS_DETAIL_OVERRIDES menggantikan build lama dan
// menandai animated; motion.js tetap menangani 5 aset lama (tidak disentuh
// di sini: hs_pipe_corroded_leak, hs_valve_gate_wheel, hs_fx_water_flow_pulses,
// hs_fx_electric_current_pulses, hs_fx_heat_thermal_wave).
// Tiap builder mengembalikan THREE.Group alas y=0 dengan userData.seek(t)
// (alias seekTo) murni deterministik dari t detik, loop mulus.
// Ukuran native + warna identitas mengikuti builder lama; geometri faceted
// dari core/compat/faceted_builder.js.

import * as THREE from 'three';
import {
  facetedBox, facetedCylinder, facetedCone, facetedRock,
  makeFacetedMesh, hashString,
} from '../../core/compat/faceted_builder.js';

// ---------- helper ----------
function root(id) {
  const g = new THREE.Group();
  g.name = id;
  g.userData = { assetId: id, module: 'hidden-systems' };
  return g;
}
function seeder(id) { let n = hashString(id); return () => ++n; }
function place(p, m, x, y, z, o = {}) {
  m.position.set(x, y, z);
  if (o.rx) m.rotation.x = o.rx;
  if (o.ry) m.rotation.y = o.ry;
  if (o.rz) m.rotation.z = o.rz;
  if (o.sx || o.sy || o.sz) m.scale.set(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1);
  p.add(m); return m;
}
const box = (p, s, w, h, d, c, x, y, z, o = {}) =>
  place(p, facetedBox(w, h, d, c, { seed: s(), ...o }), x, y, z, o);
const cyl = (p, s, rt, rb, h, seg, c, x, y, z, o = {}) =>
  place(p, facetedCylinder(rt, rb, h, seg, c, { seed: s(), ...o }), x, y, z, o);
const cone = (p, s, r, h, seg, c, x, y, z, o = {}) =>
  place(p, facetedCone(r, h, seg, c, { seed: s(), ...o }), x, y, z, o);
const ball = (p, s, r, c, x, y, z, o = {}) =>
  place(p, makeFacetedMesh(new THREE.IcosahedronGeometry(r, 1), c, { seed: s(), ...o }), x, y, z, o);
const rock = (p, s, r, c, x, y, z, o = {}) =>
  place(p, facetedRock(r, 0, c, { seed: s(), ...o }), x, y, z, o);
const torus = (p, s, r, tube, c, x, y, z, o = {}) =>
  place(p, makeFacetedMesh(new THREE.TorusGeometry(r, tube, 5, 18), c, { seed: s(), ...o }), x, y, z, o);
const geo = (p, s, g, c, x, y, z, o = {}) =>
  place(p, makeFacetedMesh(g, c, { seed: s(), ...o }), x, y, z, o);
// pipa sumbu X (rotasi z 90°)
const pipeX = (p, s, r, len, c, x, y, z, o = {}) =>
  cyl(p, s, r, r, len, o.seg ?? 10, c, x, y, z, { ...o, rz: Math.PI / 2 });
// tabung lurus antara dua titik (kabel, rod, strap)
function tube(p, s, a, b, r, c, o = {}) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const m = facetedCylinder(r, r, A.distanceTo(B), 6, c, { seed: s(), ...o });
  m.position.copy(A).add(B).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize());
  p.add(m); return m;
}
// flensa sumbu X + baut keliling
function flangeX(p, s, r, x, y, z, c, bolts = 6) {
  pipeX(p, s, r, 0.028, c, x, y, z, { seg: 12 });
  for (let i = 0; i < bolts; i++) {
    const a = (i / bolts) * Math.PI * 2;
    pipeX(p, s, 0.011, 0.04, DARK, x, y + Math.cos(a) * r * 0.78, z + Math.sin(a) * r * 0.78, { seg: 6 });
  }
}
// kaki penyangga pipa sampai tanah
function foot(p, s, x, topY, c = STEEL_D) {
  box(p, s, 0.045, topY, 0.06, c, x, topY / 2, 0);
  box(p, s, 0.11, 0.018, 0.11, c, x, 0.009, 0);
}
const led = (p, s, r, c, x, y, z, o = {}) =>
  ball(p, s, r, c, x, y, z, { emissive: c, emissiveIntensity: 1.2, ...o });
// denyut aliran air: kerucut kecil menunjuk +X, digerakkan di seek
function flowPulse(p, s, c = 0x38bdf8) {
  const m = cone(p, s, 0.026, 0.075, 6, c, 0, 0, 0,
    { emissive: 0x0284c7, emissiveIntensity: 0.9, transparent: true, opacity: 0.9 });
  m.rotation.z = -Math.PI / 2;
  return m;
}
const frac = v => v - Math.floor(v);
const osc = (t, period) => 0.5 - 0.5 * Math.cos((t / period) * Math.PI * 2); // 0..1..0 mulus
const clamp01 = v => Math.max(0, Math.min(1, v));

const DARK = 0x1e293b, BLACK = 0x0f172a, STEEL = 0x94a3b8, STEEL_D = 0x475569;
const WHITE = 0xf8fafc, BRASS = 0xd97706, BRASS_L = 0xfbbf24, COPPER = 0xea580c;
const RED = 0xef4444, GREEN = 0x22c55e, BLUE = 0x2563eb, SKY = 0x38bdf8, YELLOW = 0xfacc15;

// ---------- 1. hs_valve_ball_lever (0.35x0.24x0.19, kuningan + tuas kuning) ----------
function hs_valve_ball_lever() {
  const g = root('hs_valve_ball_lever'), s = seeder(g.name), cy = 0.16;
  pipeX(g, s, 0.052, 0.13, COPPER, -0.125, cy, 0);
  pipeX(g, s, 0.052, 0.13, COPPER, 0.125, cy, 0);
  for (const x of [-0.075, 0.075]) pipeX(g, s, 0.072, 0.045, BRASS, x, cy, 0, { seg: 6 }); // mur hex
  ball(g, s, 0.095, BRASS_L, 0, cy, 0, { sy: 0.92, metalness: 0.45 });                      // badan
  torus(g, s, 0.082, 0.012, BRASS, 0, cy, 0, { ry: Math.PI / 2 });                          // cincin badan
  cyl(g, s, 0.034, 0.042, 0.05, 8, BRASS, 0, cy + 0.095, 0);                                // leher stem
  foot(g, s, -0.13, cy - 0.05); foot(g, s, 0.13, cy - 0.05);
  const pulses = [0, 1, 2].map(() => flowPulse(g, s));
  const lever = new THREE.Group(); lever.position.set(0, cy + 0.125, 0); g.add(lever);
  cyl(lever, s, 0.02, 0.02, 0.035, 6, STEEL_D, 0, 0, 0);                                    // mur stem
  box(lever, s, 0.27, 0.022, 0.042, YELLOW, 0.085, 0.026, 0);                               // tuas vinyl
  box(lever, s, 0.05, 0.03, 0.05, 0xeab308, 0.205, 0.026, 0);                               // ujung tuas
  box(lever, s, 0.07, 0.012, 0.02, RED, 0, 0.045, 0);                                       // indikator arah
  g.userData.seek = t => {
    const k = osc(t, 5);                                  // buka -> tutup -> buka
    lever.rotation.y = -k * Math.PI / 2;                  // quarter-turn
    const open = 1 - k;
    pulses.forEach((p, i) => {
      const u = frac(t * 0.9 + i / 3);
      p.position.set(-0.17 + u * 0.34, cy, 0);
      p.scale.setScalar(Math.max(0.001, open * (0.6 + 0.4 * Math.sin(u * Math.PI))));
      p.visible = open > 0.08;
    });
  };
  return g;
}

// ---------- 2. hs_valve_check_nonreturn (0.34x0.24x0.20, kuningan) ----------
function hs_valve_check_nonreturn() {
  const g = root('hs_valve_check_nonreturn'), s = seeder(g.name), cy = 0.16;
  pipeX(g, s, 0.055, 0.1, COPPER, -0.14, cy, 0);
  pipeX(g, s, 0.055, 0.1, COPPER, 0.14, cy, 0);
  flangeX(g, s, 0.095, -0.095, cy, 0, BRASS); flangeX(g, s, 0.095, 0.095, cy, 0, BRASS);
  // ruang cutaway transparan supaya flapper terlihat
  pipeX(g, s, 0.1, 0.17, 0xf59e0b, 0, cy, 0, { seg: 12, transparent: true, opacity: 0.32, metalness: 0.3 });
  cyl(g, s, 0.055, 0.065, 0.07, 6, 0xb45309, 0, cy + 0.115, 0);                             // cap atas
  torus(g, s, 0.078, 0.01, BRASS, -0.045, cy, 0, { ry: Math.PI / 2 });                      // seat ring
  foot(g, s, -0.14, cy - 0.055); foot(g, s, 0.14, cy - 0.055);
  const hinge = new THREE.Group(); hinge.position.set(-0.045, cy + 0.07, 0); g.add(hinge);
  const flap = cyl(hinge, s, 0.072, 0.072, 0.014, 12, RED, 0, -0.07, 0, { rz: Math.PI / 2 });
  cyl(hinge, s, 0.014, 0.014, 0.13, 6, STEEL_D, 0, 0, 0, { rx: Math.PI / 2 });              // pin engsel
  box(hinge, s, 0.016, 0.075, 0.03, STEEL_D, 0, -0.035, 0);                                 // lengan flapper
  const pulses = [0, 1, 2, 3].map(() => flowPulse(g, s));
  g.userData.seek = t => {
    const surge = 0.55 + 0.45 * Math.sin(t * 1.7);        // aliran berdenyut membuka flapper
    hinge.rotation.z = -0.15 - clamp01(surge) * 0.95;     // terangkat ke hilir, tak bisa balik
    pulses.forEach((p, i) => {
      const u = frac(t * 0.75 + i / 4);
      p.position.set(-0.19 + u * 0.38, cy + Math.sin(u * 9 + i) * 0.012, 0);
      p.scale.setScalar(0.55 + 0.45 * clamp01(surge));
    });
  };
  return g;
}

// ---------- 3. hs_valve_solenoid_auto (0.30x0.31x0.15, kuningan + coil biru) ----------
function hs_valve_solenoid_auto() {
  const g = root('hs_valve_solenoid_auto'), s = seeder(g.name), cy = 0.14;
  pipeX(g, s, 0.048, 0.11, COPPER, -0.11, cy, 0);
  pipeX(g, s, 0.048, 0.11, COPPER, 0.11, cy, 0);
  for (const x of [-0.062, 0.062]) pipeX(g, s, 0.066, 0.04, BRASS, x, cy, 0, { seg: 6 });
  box(g, s, 0.11, 0.11, 0.11, BRASS, 0, cy, 0, { metalness: 0.4 });                         // badan katup
  cyl(g, s, 0.032, 0.04, 0.05, 8, STEEL_D, 0, cy + 0.075, 0);                               // stem housing
  foot(g, s, -0.12, cy - 0.048); foot(g, s, 0.12, cy - 0.048);
  const plunger = new THREE.Group(); plunger.position.set(0, cy + 0.1, 0); g.add(plunger);
  cyl(plunger, s, 0.016, 0.016, 0.09, 8, STEEL, 0, 0.02, 0, { metalness: 0.6 });            // rod plunger
  cyl(plunger, s, 0.03, 0.03, 0.025, 8, RED, 0, -0.02, 0);                                  // seal
  const coil = new THREE.Group(); coil.position.y = 0.29; g.add(coil);
  cyl(coil, s, 0.07, 0.07, 0.15, 10, BLUE, 0, 0, 0);                                        // coil biru
  for (let i = 0; i < 4; i++) torus(coil, s, 0.072, 0.008, 0x1d4ed8, 0, -0.055 + i * 0.037, 0, { rx: Math.PI / 2 });
  box(coil, s, 0.09, 0.035, 0.09, DARK, 0, 0.09, 0);                                        // konektor DIN
  const ledG = led(coil, s, 0.014, GREEN, 0.032, 0.09, 0.047);
  const ledR = led(coil, s, 0.014, RED, -0.032, 0.09, 0.047);
  tube(g, s, [0.03, 0.38, -0.03], [0.16, 0.3, -0.09], 0.011, BLACK);                        // kabel
  tube(g, s, [0.16, 0.3, -0.09], [0.17, 0.06, -0.09], 0.011, BLACK);
  const pulses = [0, 1, 2].map(() => flowPulse(g, s));
  g.userData.seek = t => {
    const k = osc(t, 4);                                  // energized -> plunger terangkat
    plunger.position.y = cy + 0.1 + k * 0.045;
    ledG.material.emissiveIntensity = 0.15 + k * 2.2;
    ledR.material.emissiveIntensity = 0.15 + (1 - k) * 1.6;
    pulses.forEach((p, i) => {
      const u = frac(t * 1.1 + i / 3);
      p.position.set(-0.16 + u * 0.32, cy, 0);
      p.scale.setScalar(Math.max(0.001, k));
      p.visible = k > 0.1;
    });
  };
  return g;
}

// ---------- 4. hs_pump_centrifugal (0.65x0.49x0.34, biru) ----------
function hs_pump_centrifugal() {
  const g = root('hs_pump_centrifugal'), s = seeder(g.name), cy = 0.22;
  box(g, s, 0.65, 0.05, 0.34, DARK, 0, 0.025, 0);                                           // skid
  for (const x of [-0.28, 0.28]) for (const z of [-0.13, 0.13])
    cyl(g, s, 0.016, 0.016, 0.025, 6, STEEL, x, 0.06, z);
  box(g, s, 0.2, 0.09, 0.2, STEEL_D, -0.13, 0.095, 0);                                      // kaki motor
  const motor = pipeX(g, s, 0.14, 0.34, 0x0284c7, -0.13, cy, 0, { seg: 12 });
  for (let i = 0; i < 7; i++) torus(g, s, 0.145, 0.012, 0x0369a1, -0.27 + i * 0.047, cy, 0, { ry: Math.PI / 2 }); // sirip
  pipeX(g, s, 0.1, 0.05, 0x075985, -0.325, cy, 0, { seg: 10 });                             // tutup kipas
  box(g, s, 0.13, 0.07, 0.11, DARK, -0.13, cy + 0.165, 0);                                  // terminal box
  pipeX(g, s, 0.045, 0.09, STEEL, 0.075, cy, 0, { seg: 8, metalness: 0.6 });                // poros + seal
  // volute cutaway: casing belakang + cincin depan terbuka, impeller terlihat
  pipeX(g, s, 0.175, 0.07, 0x0369a1, 0.15, cy, 0, { seg: 14 });
  torus(g, s, 0.165, 0.028, 0x0284c7, 0.205, cy, 0, { ry: Math.PI / 2 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    pipeX(g, s, 0.012, 0.03, STEEL, 0.21, cy + Math.cos(a) * 0.165, Math.sin(a) * 0.165, { seg: 6 });
  }
  const impeller = new THREE.Group(); impeller.position.set(0.195, cy, 0); g.add(impeller);
  pipeX(impeller, s, 0.045, 0.05, BRASS_L, 0, 0, 0, { seg: 8 });                            // hub
  for (let i = 0; i < 6; i++) {
    const blade = box(impeller, s, 0.03, 0.105, 0.018, BRASS, 0, 0.085, 0);
    const holder = new THREE.Group(); holder.rotation.x = (i / 6) * Math.PI * 2;
    impeller.remove(blade); blade.rotation.x = 0.5; holder.add(blade); impeller.add(holder); // sudu melengkung mundur
  }
  cyl(g, s, 0.055, 0.065, 0.17, 10, 0x0369a1, 0.16, cy + 0.2, 0);                           // outlet ke atas
  cyl(g, s, 0.085, 0.085, 0.03, 10, 0x0284c7, 0.16, cy + 0.29, 0);                          // flensa outlet
  const drops = [0, 1, 2].map(() => ball(g, s, 0.02, SKY, 0, 0, 0,
    { emissive: 0x0284c7, emissiveIntensity: 0.8, transparent: true, opacity: 0.9 }));
  g.userData.seek = t => {
    impeller.rotation.x = -t * 14;                        // putaran kerja
    drops.forEach((d, i) => {
      const u = frac(t * 1.6 + i / 3);
      d.position.set(0.16, cy + 0.3 + u * 0.07, 0);
      d.scale.set(0.7, 1.3, 0.7).multiplyScalar(0.5 + 0.5 * Math.sin(u * Math.PI));
    });
  };
  return g;
}

// ---------- 5. hs_pump_submersible (0.45x0.42x0.32, hijau + pelampung kuning) ----------
function hs_pump_submersible() {
  const g = root('hs_pump_submersible'), s = seeder(g.name);
  const body = new THREE.Group(); g.add(body);
  cyl(body, s, 0.15, 0.165, 0.05, 12, DARK, 0, 0.025, 0);                                   // saringan dasar
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    box(body, s, 0.02, 0.045, 0.05, STEEL_D, Math.cos(a) * 0.15, 0.028, Math.sin(a) * 0.15, { ry: -a });
  }
  cyl(body, s, 0.135, 0.155, 0.34, 12, 0x16a34a, 0, 0.22, 0);                               // badan hijau
  torus(body, s, 0.142, 0.014, 0x15803d, 0, 0.36, 0, { rx: Math.PI / 2 });
  cyl(body, s, 0.1, 0.13, 0.07, 12, 0x15803d, 0, 0.415, 0);                                 // tutup atas
  torus(body, s, 0.07, 0.013, STEEL_D, 0, 0.48, 0);                                         // handle
  cyl(body, s, 0.042, 0.042, 0.16, 8, STEEL_D, 0.13, 0.36, 0, { rz: -0.5 });                // discharge elbow
  cyl(body, s, 0.04, 0.04, 0.15, 8, STEEL, 0.19, 0.445, 0);                                   // pipa buang
  tube(body, s, [-0.06, 0.44, -0.05], [-0.18, 0.53, -0.11], 0.012, BLACK);                   // kabel daya
  const floatPivot = new THREE.Group(); floatPivot.position.set(0.12, 0.3, 0.06); g.add(floatPivot);
  tube(floatPivot, s, [0, 0, 0], [0.13, 0.03, 0.02], 0.009, BLACK);                         // tali pelampung
  ball(floatPivot, s, 0.062, YELLOW, 0.18, 0.035, 0.03, { sy: 0.85 });                      // pelampung
  box(floatPivot, s, 0.05, 0.02, 0.05, 0xeab308, 0.18, 0.09, 0.03);
  const bubbles = Array.from({ length: 7 }, (_, i) => ball(g, s, 0.014 + (i % 3) * 0.006, 0xbae6fd, 0, 0, 0,
    { transparent: true, opacity: 0.75, emissive: SKY, emissiveIntensity: 0.35 }));
  g.userData.seek = t => {
    body.position.x = Math.sin(t * 47) * 0.0025;          // getar motor halus
    body.position.z = Math.cos(t * 39) * 0.0025;
    floatPivot.rotation.z = Math.sin(t * 1.6) * 0.16;     // pelampung naik-turun di permukaan
    floatPivot.position.y = 0.3 + Math.sin(t * 1.6 + 0.6) * 0.02;
    bubbles.forEach((b, i) => {
      const u = frac(t * 0.55 + i / 7), a = i * 2.4;
      b.position.set(Math.cos(a) * 0.19 + Math.sin(t * 3 + i) * 0.012, 0.06 + u * 0.42, Math.sin(a) * 0.19);
      b.scale.setScalar(0.5 + u * 0.8);
    });
  };
  return g;
}

// ---------- 6. hs_tank_expansion_pressure (0.48x0.93x0.48, biru) ----------
function hs_tank_expansion_pressure() {
  const g = root('hs_tank_expansion_pressure'), s = seeder(g.name);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    tube(g, s, [Math.cos(a) * 0.13, 0.16, Math.sin(a) * 0.13], [Math.cos(a) * 0.19, 0.01, Math.sin(a) * 0.19], 0.018, DARK);
    cyl(g, s, 0.035, 0.04, 0.02, 8, DARK, Math.cos(a) * 0.19, 0.01, Math.sin(a) * 0.19);
  }
  // cangkang cutaway 255°: jendela depan memperlihatkan diafragma + air
  const shell = new THREE.CylinderGeometry(0.24, 0.24, 0.62, 18, 1, true, Math.PI * 0.62, Math.PI * 1.42);
  geo(g, s, shell, 0x0284c7, 0, 0.47, 0, { side: THREE.DoubleSide });
  cyl(g, s, 0.24, 0.2, 0.09, 14, 0x0369a1, 0, 0.155, 0);                                   // dasar tangki
  ball(g, s, 0.24, 0x0284c7, 0, 0.78, 0, { sy: 0.55 });                                    // dome atas
  torus(g, s, 0.242, 0.013, 0x0369a1, 0, 0.47, 0, { rx: Math.PI / 2 });                     // las keliling
  cyl(g, s, 0.028, 0.028, 0.07, 6, BRASS_L, 0, 0.93, 0);                                    // katup udara (Schrader)
  cyl(g, s, 0.02, 0.02, 0.035, 6, RED, 0, 0.975, 0);
  pipeX(g, s, 0.035, 0.14, COPPER, -0.27, 0.2, 0);                                          // sambungan sistem
  const water = cyl(g, s, 0.215, 0.215, 1, 14, 0x0284c7, 0, 0.3, 0,
    { transparent: true, opacity: 0.75, emissive: 0x075985, emissiveIntensity: 0.25 });
  const diaphragm = cyl(g, s, 0.22, 0.22, 0.035, 14, 0x334155, 0, 0.45, 0);                 // diafragma karet
  const diaDome = ball(g, s, 0.17, 0x334155, 0, 0.47, 0, { sy: 0.35 });
  g.userData.seek = t => {
    const k = osc(t, 6);                                  // tekanan naik: air masuk, diafragma naik
    const y = 0.34 + k * 0.24;
    diaphragm.position.y = y;
    diaDome.position.y = y + 0.02;
    diaDome.scale.y = 0.35 - k * 0.12;                    // kantung udara tertekan
    const h = Math.max(0.02, y - 0.19);
    water.scale.y = h; water.position.y = 0.19 + h / 2;
  };
  return g;
}

// ---------- 7. hs_tank_water_heater (0.65x1.60x0.65, putih) ----------
function hs_tank_water_heater() {
  const g = root('hs_tank_water_heater'), s = seeder(g.name);
  for (const x of [-0.22, 0.22]) for (const z of [-0.22, 0.22])
    box(g, s, 0.06, 0.07, 0.06, STEEL_D, x, 0.035, z);
  cyl(g, s, 0.32, 0.32, 1.28, 16, 0xf1f5f9, 0, 0.71, 0);                                    // badan insulasi
  for (const y of [0.28, 0.71, 1.14]) torus(g, s, 0.322, 0.01, 0xcbd5e1, 0, y, 0, { rx: Math.PI / 2 });
  cyl(g, s, 0.325, 0.325, 0.08, 16, 0x334155, 0, 1.39, 0);                                  // tutup atas
  cyl(g, s, 0.026, 0.026, 0.24, 8, RED, -0.11, 1.53, 0);                                    // riser panas
  cyl(g, s, 0.026, 0.026, 0.24, 8, 0x0284c7, 0.11, 1.53, 0);                                // riser dingin
  cyl(g, s, 0.045, 0.045, 0.04, 6, BRASS, -0.11, 1.44, 0); cyl(g, s, 0.045, 0.045, 0.04, 6, BRASS, 0.11, 1.44, 0);
  cyl(g, s, 0.035, 0.035, 0.12, 8, BRASS_L, 0.33, 1.18, 0, { rz: Math.PI / 2 });            // T&P relief
  tube(g, s, [0.38, 1.18, 0], [0.38, 0.35, 0], 0.016, COPPER);
  cyl(g, s, 0.03, 0.03, 0.09, 6, BRASS, 0, 0.16, 0.33, { rx: Math.PI / 2 });               // drain valve
  box(g, s, 0.3, 0.34, 0.03, 0xe2e8f0, 0, 0.85, 0.315);                                     // panel akses elemen
  for (const x of [-0.12, 0.12]) for (const y of [0.72, 0.98])
    cyl(g, s, 0.012, 0.012, 0.02, 6, STEEL_D, x, y, 0.335, { rx: Math.PI / 2 });
  // jendela burner bawah + api
  box(g, s, 0.34, 0.2, 0.04, DARK, 0, 0.2, 0.3);
  box(g, s, 0.28, 0.13, 0.02, BLACK, 0, 0.2, 0.325);
  const flames = [-0.09, -0.03, 0.03, 0.09].map((x, i) =>
    cone(g, s, 0.032, 0.11, 6, i % 2 ? 0xf97316 : 0xfacc15, x, 0.19, 0.335,
      { emissive: 0xea580c, emissiveIntensity: 1.6, transparent: true, opacity: 0.92 }));
  cyl(g, s, 0.05, 0.05, 0.035, 10, DARK, -0.17, 0.48, 0.3, { rx: Math.PI / 2 });           // kenop termostat
  box(g, s, 0.012, 0.04, 0.012, RED, -0.17, 0.505, 0.322);
  // termometer
  cyl(g, s, 0.062, 0.062, 0.03, 12, STEEL, 0.17, 0.52, 0.3, { rx: Math.PI / 2 });
  cyl(g, s, 0.052, 0.052, 0.012, 12, WHITE, 0.17, 0.52, 0.318, { rx: Math.PI / 2 });
  const needle = new THREE.Group(); needle.position.set(0.17, 0.52, 0.33); g.add(needle);
  box(needle, s, 0.008, 0.045, 0.006, RED, 0, 0.02, 0);
  const pilot = led(g, s, 0.013, 0xf97316, 0.13, 0.34, 0.325);
  g.userData.seek = t => {
    const heat = osc(t, 9);                               // siklus pemanasan
    flames.forEach((f, i) => {
      const fl = 0.75 + 0.35 * Math.sin(t * 13 + i * 1.9) * Math.sin(t * 7.3 + i);
      f.scale.set(1, Math.max(0.08, fl) * (0.25 + heat * 0.95), 1);
      f.material.emissiveIntensity = 0.4 + heat * 1.8;
    });
    needle.rotation.z = 2.1 - heat * 3.4;                 // suhu naik saat api menyala
    pilot.material.emissiveIntensity = 0.5 + heat * 2;
  };
  return g;
}

// ---------- 8. hs_meter_water_flow (0.34x0.23x0.15, kuningan) ----------
function hs_meter_water_flow() {
  const g = root('hs_meter_water_flow'), s = seeder(g.name), cy = 0.12;
  pipeX(g, s, 0.045, 0.1, COPPER, -0.13, cy, 0);
  pipeX(g, s, 0.045, 0.1, COPPER, 0.13, cy, 0);
  for (const x of [-0.085, 0.085]) pipeX(g, s, 0.064, 0.04, BRASS, x, cy, 0, { seg: 6 });   // union nut
  ball(g, s, 0.082, BRASS, 0, cy, 0, { sx: 1.25, metalness: 0.45 });                        // badan meter
  foot(g, s, -0.14, cy - 0.045); foot(g, s, 0.14, cy - 0.045);
  cyl(g, s, 0.055, 0.065, 0.045, 10, 0xb45309, 0, cy + 0.075, 0);                           // leher register
  cyl(g, s, 0.072, 0.072, 0.05, 14, DARK, 0, cy + 0.115, 0);                                // rumah dial
  cyl(g, s, 0.064, 0.064, 0.012, 14, WHITE, 0, cy + 0.142, 0);                              // muka dial
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    box(g, s, 0.006, 0.006, 0.016, DARK, Math.cos(a) * 0.054, cy + 0.15, Math.sin(a) * 0.054, { ry: -a });
  }
  const dial = new THREE.Group(); dial.position.set(0, cy + 0.152, 0); g.add(dial);
  box(dial, s, 0.055, 0.006, 0.01, RED, 0.024, 0, 0);                                       // jarum utama
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    box(dial, s, 0.02, 0.005, 0.008, BLUE, Math.cos(a) * 0.03, -0.004, Math.sin(a) * 0.03, { ry: -a }); // bintang aliran
  }
  cyl(dial, s, 0.011, 0.011, 0.014, 8, DARK, 0, 0.002, 0);
  ball(g, s, 0.068, 0xbae6fd, 0, cy + 0.145, 0, { sy: 0.38, transparent: true, opacity: 0.35 }); // kaca
  const lid = cyl(g, s, 0.07, 0.07, 0.018, 12, BLUE, -0.085, cy + 0.13, 0, { rz: 1.15 });   // tutup terbuka
  const pulses = [0, 1].map(() => flowPulse(g, s));
  g.userData.seek = t => {
    dial.rotation.y = -t * 2.6;                           // dial berputar sebanding aliran
    pulses.forEach((p, i) => {
      const u = frac(t * 0.8 + i / 2);
      p.position.set(-0.17 + u * 0.34, cy, 0);
      p.scale.setScalar(0.7);
    });
  };
  return g;
}

// ---------- 9. hs_gauge_pressure_dial (0.22x0.33x0.06) ----------
function hs_gauge_pressure_dial() {
  const g = root('hs_gauge_pressure_dial'), s = seeder(g.name), cy = 0.22;
  cyl(g, s, 0.055, 0.065, 0.025, 10, STEEL_D, 0, 0.013, 0);                                 // alas
  cyl(g, s, 0.02, 0.02, 0.12, 8, BRASS_L, 0, 0.08, 0);                                     // stem kuningan
  cyl(g, s, 0.034, 0.034, 0.035, 6, BRASS, 0, 0.13, 0);                                    // mur hex
  cyl(g, s, 0.11, 0.11, 0.055, 16, 0xcbd5e1, 0, cy, 0, { rx: Math.PI / 2, metalness: 0.5 }); // casing
  torus(g, s, 0.104, 0.011, STEEL_D, 0, cy, 0.028);                                         // bezel
  cyl(g, s, 0.096, 0.096, 0.012, 16, WHITE, 0, cy, 0.026, { rx: Math.PI / 2 });            // muka
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 - (i / 10) * Math.PI * 1.5;
    const major = i % 5 === 0;
    box(g, s, 0.006, major ? 0.024 : 0.014, 0.005, i >= 8 ? RED : DARK,
      Math.cos(a) * 0.078, cy + Math.sin(a) * 0.078, 0.034, { rz: a - Math.PI / 2 });
  }
  for (let i = 0; i < 5; i++) {                                                             // zona merah
    const a = Math.PI * 0.75 - ((8 + i / 2.5) / 10) * Math.PI * 1.5;
    box(g, s, 0.016, 0.01, 0.004, RED, Math.cos(a) * 0.06, cy + Math.sin(a) * 0.06, 0.033, { rz: a });
  }
  const needle = new THREE.Group(); needle.position.set(0, cy, 0.038); g.add(needle);
  box(needle, s, 0.011, 0.082, 0.006, 0xdc2626, 0, 0.032, 0);
  box(needle, s, 0.014, 0.025, 0.006, DARK, 0, -0.014, 0);
  cyl(needle, s, 0.014, 0.014, 0.012, 8, DARK, 0, 0, 0, { rx: Math.PI / 2 });
  cyl(g, s, 0.098, 0.098, 0.006, 16, 0xbae6fd, 0, cy, 0.045, { rx: Math.PI / 2, transparent: true, opacity: 0.28 }); // kaca
  g.userData.seek = t => {
    const p = 0.45 + 0.3 * Math.sin(t * 0.9) + 0.06 * Math.sin(t * 6.7); // tekanan berayun + getar jarum
    needle.rotation.z = Math.PI * 0.25 - clamp01(p) * Math.PI * 1.5; // jarum +Y -> sudut tick
  };
  return g;
}

// ---------- 10. hs_panel_breaker_closed (0.54x0.78x0.21, abu) ----------
function hs_panel_breaker_closed() {
  const g = root('hs_panel_breaker_closed'), s = seeder(g.name);
  box(g, s, 0.54, 0.78, 0.18, STEEL, 0, 0.39, 0);                                           // enclosure
  box(g, s, 0.5, 0.72, 0.025, 0xcbd5e1, 0, 0.39, 0.1);                                      // pintu
  box(g, s, 0.44, 0.64, 0.008, 0xb6c2d2, 0, 0.39, 0.115);                                   // panel dalam pintu
  for (const y of [0.18, 0.6]) cyl(g, s, 0.018, 0.018, 0.09, 8, STEEL_D, -0.265, y, 0.1);   // engsel
  box(g, s, 0.035, 0.11, 0.03, DARK, 0.21, 0.39, 0.125);                                    // latch
  cyl(g, s, 0.016, 0.016, 0.025, 8, STEEL, 0.21, 0.39, 0.145, { rx: Math.PI / 2 });
  const warn = box(g, s, 0.1, 0.1, 0.008, YELLOW, -0.13, 0.58, 0.122, { rz: Math.PI / 4 }); // label peringatan
  box(g, s, 0.016, 0.055, 0.006, BLACK, -0.13, 0.585, 0.128);                               // petir label
  box(g, s, 0.03, 0.014, 0.006, BLACK, -0.122, 0.562, 0.128, { rz: 0.6 });
  box(g, s, 0.2, 0.045, 0.006, WHITE, 0.08, 0.58, 0.12);                                    // nameplate
  for (let i = 0; i < 5; i++) box(g, s, 0.16, 0.008, 0.005, STEEL_D, 0.08, 0.565 + i * 0.009, 0.124);
  for (let i = 0; i < 6; i++) box(g, s, 0.3, 0.014, 0.006, STEEL_D, -0.04, 0.12 + i * 0.032, 0.118); // ventilasi
  for (const x of [-0.16, 0, 0.16]) cyl(g, s, 0.032, 0.032, 0.09, 8, STEEL_D, x, 0.82, 0);  // conduit atas
  for (const x of [-0.16, 0.16]) cyl(g, s, 0.032, 0.032, 0.07, 8, STEEL_D, x, 0.035, -0.02);
  const ledP = led(g, s, 0.016, GREEN, 0.19, 0.68, 0.12);
  const ledA = led(g, s, 0.016, 0xf59e0b, 0.13, 0.68, 0.12);
  g.userData.seek = t => {
    ledP.material.emissiveIntensity = 1.4 + Math.sin(t * 2.2) * 0.5;   // power stabil berdenyut halus
    ledA.material.emissiveIntensity = frac(t * 0.5) < 0.12 ? 2.4 : 0.12; // kedip status berkala
  };
  return g;
}

// ---------- 11. hs_panel_breaker_open (0.70x0.80x0.66, abu + MCB) ----------
function hs_panel_breaker_open() {
  const g = root('hs_panel_breaker_open'), s = seeder(g.name);
  box(g, s, 0.56, 0.8, 0.05, STEEL_D, 0, 0.4, -0.06);                                       // punggung enclosure
  box(g, s, 0.05, 0.8, 0.17, STEEL_D, -0.255, 0.4, 0); box(g, s, 0.05, 0.8, 0.17, STEEL_D, 0.255, 0.4, 0);
  box(g, s, 0.56, 0.05, 0.17, STEEL_D, 0, 0.775, 0); box(g, s, 0.56, 0.05, 0.17, STEEL_D, 0, 0.025, 0);
  box(g, s, 0.48, 0.72, 0.02, DARK, 0, 0.4, -0.03);                                         // backplate
  box(g, s, 0.44, 0.03, 0.015, COPPER, 0, 0.7, 0.01, { metalness: 0.6 });                   // busbar tembaga
  box(g, s, 0.44, 0.025, 0.015, BLUE, 0, 0.115, 0.01);                                      // neutral bar
  box(g, s, 0.44, 0.025, 0.015, GREEN, 0, 0.075, 0.01);                                     // earth bar
  const toggles = [], leds = [];
  for (let r = 0; r < 2; r++) {
    const y = 0.56 - r * 0.24;
    box(g, s, 0.46, 0.035, 0.02, STEEL, 0, y + 0.085, -0.005);                              // DIN rail
    for (let i = 0; i < 6; i++) {
      const x = -0.19 + i * 0.076, main = r === 0 && i === 0;
      box(g, s, 0.062, 0.15, 0.065, main ? 0xfde68a : WHITE, x, y, 0.025);                  // MCB / RCD utama
      box(g, s, 0.05, 0.03, 0.01, main ? RED : BLUE, x, y + 0.05, 0.062);                   // label rating
      const pivot = new THREE.Group(); pivot.position.set(x, y - 0.005, 0.058); g.add(pivot);
      box(pivot, s, 0.028, 0.045, 0.03, main ? RED : DARK, 0, -0.018, 0.008);               // tuas MCB
      toggles.push(pivot);
      leds.push(led(g, s, 0.008, GREEN, x + 0.018, y - 0.055, 0.06));
      tube(g, s, [x, y + 0.075, 0.02], [x + (i - 2.5) * 0.012, 0.7, 0.01], 0.007,
        [RED, 0xf59e0b, BLUE, BLACK, GREEN, RED][i]);                                       // kabel ke busbar
    }
  }
  const door = new THREE.Group(); door.position.set(-0.28, 0.4, 0.085); door.rotation.y = -1.95; g.add(door);
  box(door, s, 0.52, 0.74, 0.02, 0xcbd5e1, 0.26, 0, 0);                                     // pintu terbuka
  box(door, s, 0.44, 0.64, 0.008, 0xe2e8f0, 0.26, 0, -0.015);
  box(door, s, 0.09, 0.09, 0.006, YELLOW, 0.26, 0.18, -0.022, { rz: Math.PI / 4 });
  g.userData.seek = t => {
    const k = osc(t, 7);                                  // satu MCB trip lalu reset berkala
    toggles[3].rotation.x = -0.15 - k * 0.85;
    leds.forEach((l, i) => {
      l.material.emissiveIntensity = i === 3 ? (k > 0.6 ? 0.1 : 2) : 1.1 + Math.sin(t * 3 + i) * 0.5;
    });
    toggles[0].rotation.x = -0.15;                        // RCD utama tetap ON
  };
  return g;
}

// ---------- 12. hs_panel_smart_meter (0.28x0.38x0.15, putih + LCD biru) ----------
function hs_panel_smart_meter() {
  const g = root('hs_panel_smart_meter'), s = seeder(g.name);
  box(g, s, 0.28, 0.38, 0.13, 0xe2e8f0, 0, 0.21, 0);                                        // housing
  box(g, s, 0.24, 0.34, 0.02, WHITE, 0, 0.21, 0.07);                                        // muka
  box(g, s, 0.28, 0.05, 0.14, STEEL_D, 0, 0.025, 0);                                        // alas terminal
  for (const x of [-0.09, -0.03, 0.03, 0.09]) cyl(g, s, 0.02, 0.02, 0.07, 8, BLACK, x, 0.035, -0.02); // kabel bawah
  box(g, s, 0.18, 0.1, 0.015, DARK, 0, 0.3, 0.082);                                         // bezel LCD
  const lcd = box(g, s, 0.16, 0.08, 0.008, SKY, 0, 0.3, 0.09,
    { emissive: 0x0284c7, emissiveIntensity: 0.7 });                                       // layar
  const digits = [];
  for (let i = 0; i < 5; i++)
    digits.push(box(g, s, 0.02, 0.045, 0.005, 0x082f49, -0.058 + i * 0.029, 0.3, 0.096));
  box(g, s, 0.14, 0.012, 0.005, 0x082f49, 0, 0.262, 0.09);                                 // bar beban
  const loadBar = box(g, s, 0.13, 0.008, 0.006, GREEN, 0, 0.262, 0.094,
    { emissive: GREEN, emissiveIntensity: 1 });
  const ledPulse = led(g, s, 0.013, RED, 0.085, 0.205, 0.085);                              // LED pulsa kWh
  const ledCom = led(g, s, 0.013, GREEN, -0.085, 0.205, 0.085);
  for (const x of [-0.05, 0.05]) cyl(g, s, 0.02, 0.02, 0.018, 10, STEEL_D, x, 0.16, 0.082, { rx: Math.PI / 2 }); // tombol
  box(g, s, 0.16, 0.05, 0.006, 0xf1f5f9, 0, 0.085, 0.082);                                  // label
  for (let i = 0; i < 3; i++) box(g, s, 0.13, 0.007, 0.004, STEEL_D, 0, 0.072 + i * 0.013, 0.086);
  tube(g, s, [0.1, 0.4, -0.03], [0.15, 0.47, -0.05], 0.008, DARK);                          // antena komunikasi
  ball(g, s, 0.014, DARK, 0.15, 0.475, -0.05);
  g.userData.seek = t => {
    const load = 0.45 + 0.4 * Math.sin(t * 0.7) + 0.12 * Math.sin(t * 2.9);
    loadBar.scale.x = Math.max(0.05, clamp01(load));
    loadBar.position.x = -0.065 + 0.065 * clamp01(load);
    digits.forEach((d, i) => {                            // digit berganti seperti hitungan berjalan
      const v = Math.floor(t * (i === 4 ? 2 : 0.4) + i * 3) % 10;
      d.scale.y = 0.45 + (v % 5) * 0.16;
      d.visible = !(i === 0 && v === 0);
    });
    lcd.material.emissiveIntensity = 0.65 + 0.15 * Math.sin(t * 1.3);
    ledPulse.material.emissiveIntensity = frac(t * (0.6 + clamp01(load) * 1.6)) < 0.1 ? 2.6 : 0.1;
    ledCom.material.emissiveIntensity = frac(t * 0.33) < 0.15 ? 2.2 : 0.25;
  };
  return g;
}

// ---------- 13. hs_transformer_stepdown (0.95x1.38x0.86, abu) ----------
function hs_transformer_stepdown() {
  const g = root('hs_transformer_stepdown'), s = seeder(g.name);
  const body = new THREE.Group(); g.add(body);              // bergetar hum halus
  box(body, s, 0.95, 0.08, 0.86, DARK, 0, 0.04, 0);                                         // plinth
  for (const z of [-0.3, 0.3]) box(body, s, 0.9, 0.06, 0.1, STEEL_D, 0, 0.11, z);           // rel roda
  for (const x of [-0.36, 0.36]) for (const z of [-0.3, 0.3])
    cyl(body, s, 0.07, 0.07, 0.05, 10, DARK, x, 0.1, z, { rx: Math.PI / 2 });              // roda
  box(body, s, 0.8, 0.92, 0.62, 0x475569, 0, 0.6, 0);                                       // tangki oli
  for (let i = 0; i < 6; i++) {                                                             // sirip radiator samping
    const x = -0.34 + i * 0.136;
    box(body, s, 0.045, 0.8, 0.1, 0x64748b, x, 0.6, 0.36);
    box(body, s, 0.045, 0.8, 0.1, 0x64748b, x, 0.6, -0.36);
  }
  box(body, s, 0.86, 0.06, 0.68, STEEL_D, 0, 1.09, 0);                                      // tutup tangki
  cyl(body, s, 0.12, 0.12, 0.62, 12, 0x64748b, 0, 1.24, -0.18, { rz: Math.PI / 2 });         // konservator
  tube(body, s, [0.15, 1.18, -0.18], [0.15, 1.1, -0.05], 0.025, STEEL_D);
  for (let i = 0; i < 3; i++) {                                                             // bushing HV keramik
    const x = -0.28 + i * 0.28;
    cyl(body, s, 0.055, 0.07, 0.05, 10, STEEL_D, x, 1.145, 0.16);
    for (let j = 0; j < 4; j++)
      cyl(body, s, 0.062 - j * 0.008, 0.062 - j * 0.008, 0.035, 10, 0x92400e, x, 1.185 + j * 0.045, 0.16);
    cyl(body, s, 0.016, 0.016, 0.09, 6, COPPER, x, 1.36, 0.16, { metalness: 0.6 });         // terminal
    ball(body, s, 0.026, BRASS_L, x, 1.42, 0.16);
  }
  for (let i = 0; i < 4; i++) {                                                             // bushing LV kecil
    const x = -0.3 + i * 0.2;
    cyl(body, s, 0.035, 0.045, 0.14, 8, 0x78350f, x, 1.19, -0.02);
    cyl(body, s, 0.012, 0.012, 0.07, 6, COPPER, x, 1.29, -0.02);
  }
  box(body, s, 0.16, 0.12, 0.01, YELLOW, -0.28, 0.82, 0.415, { rz: 0 });                    // papan peringatan
  box(body, s, 0.02, 0.07, 0.006, BLACK, -0.28, 0.83, 0.422);
  cyl(body, s, 0.045, 0.045, 0.03, 10, WHITE, 0.3, 0.9, 0.32, { rx: Math.PI / 2 });         // gauge oli/suhu
  const fans = [];
  for (const x of [-0.22, 0.22]) {                                                          // kipas pendingin depan
    torus(body, s, 0.13, 0.018, DARK, x, 0.42, 0.43);
    for (let i = 0; i < 4; i++)
      box(body, s, 0.27, 0.012, 0.01, STEEL_D, x, 0.42, 0.445, { rz: i * Math.PI / 4 });    // grille
    const fan = new THREE.Group(); fan.position.set(x, 0.42, 0.425); body.add(fan);
    for (let i = 0; i < 5; i++) {
      const holder = new THREE.Group(); holder.rotation.z = (i / 5) * Math.PI * 2; fan.add(holder);
      box(holder, s, 0.045, 0.1, 0.01, STEEL, 0, 0.075, 0, { ry: 0.55 });                   // bilah kipas
    }
    cyl(fan, s, 0.035, 0.035, 0.04, 8, DARK, 0, 0, 0, { rx: Math.PI / 2 });
    fans.push(fan);
  }
  tube(body, s, [0.42, 0.35, 0.2], [0.5, 0.02, 0.3], 0.014, GREEN);                         // strap grounding
  g.userData.seek = t => {
    fans.forEach((f, i) => { f.rotation.z = t * (11 + i * 1.7); });
    body.position.x = Math.sin(t * 100) * 0.0016;         // hum 50 Hz (visual halus)
    body.position.y = Math.abs(Math.sin(t * 100)) * 0.0012;
  };
  return g;
}

// ---------- 14. hs_sensor_leak_detector (0.24x0.07x0.24, putih) ----------
function hs_sensor_leak_detector() {
  const g = root('hs_sensor_leak_detector'), s = seeder(g.name);
  cyl(g, s, 0.12, 0.125, 0.018, 14, STEEL_D, 0, 0.009, 0);                                  // alas
  cyl(g, s, 0.105, 0.12, 0.055, 14, WHITE, 0, 0.045, 0);                                    // puck sensor
  torus(g, s, 0.082, 0.009, SKY, 0, 0.074, 0, { rx: Math.PI / 2 });                         // cincin status
  cyl(g, s, 0.045, 0.055, 0.02, 12, 0xe2e8f0, 0, 0.08, 0);
  for (let i = 0; i < 8; i++) {                                                             // lubang buzzer
    const a = (i / 8) * Math.PI * 2;
    cyl(g, s, 0.007, 0.007, 0.01, 6, DARK, Math.cos(a) * 0.068, 0.075, Math.sin(a) * 0.068);
  }
  for (const a of [0.6, 2.7, 4.8])                                                          // probe kelembapan
    cyl(g, s, 0.008, 0.005, 0.03, 6, BRASS_L, Math.cos(a) * 0.1, 0.015, Math.sin(a) * 0.1);
  const drop = ball(g, s, 0.028, SKY, 0.17, 0.026, 0.1,
    { sy: 0.75, transparent: true, opacity: 0.85, emissive: 0x0284c7, emissiveIntensity: 0.5 }); // tetes air
  const ledMain = led(g, s, 0.02, GREEN, 0, 0.095, 0);
  const waves = [0, 1, 2].map(() => torus(g, s, 0.1, 0.007, SKY, 0, 0.1, 0,
    { rx: Math.PI / 2, transparent: true, opacity: 0.6, emissive: SKY, emissiveIntensity: 1.2 }));
  g.userData.seek = t => {
    const alarm = osc(t, 8) > 0.72;                       // sesekali masuk mode alarm
    ledMain.material.emissive.setHex(alarm ? RED : GREEN);
    ledMain.material.emissiveIntensity = alarm
      ? (frac(t * 3) < 0.5 ? 2.6 : 0.2)
      : 0.8 + Math.sin(t * 2) * 0.4;
    waves.forEach((w, i) => {
      const u = frac(t * 0.45 + i / 3);
      w.scale.setScalar(0.7 + u * 1.15);                   // gelombang radio menyebar
      w.position.y = 0.1 + u * 0.16;
      w.material.opacity = (1 - u) * (alarm ? 0.95 : 0.55);
      w.material.emissive.setHex(alarm ? RED : SKY);
    });
    drop.scale.set(1, 0.75 + Math.sin(t * 2.4) * 0.12, 1);
  };
  return g;
}

// ---------- 15. hs_fx_pressure_arrows (0.46x0.10x0.62, merah) ----------
function hs_fx_pressure_arrows() {
  const g = root('hs_fx_pressure_arrows'), s = seeder(g.name);
  box(g, s, 0.52, 0.018, 0.68, 0xe2e8f0, 0, 0.009, 0, { transparent: true, opacity: 0.55 }); // alas bayangan FX
  const arrows = [];
  for (let i = 0; i < 3; i++) {
    const a = new THREE.Group(); a.position.set(0, 0.16, -0.21 + i * 0.21); g.add(a);
    box(a, s, 0.3, 0.045, 0.045, RED, -0.06, 0, 0, { emissive: 0xdc2626, emissiveIntensity: 0.35 });
    cone(a, s, 0.07, 0.16, 8, RED, 0.17, 0, 0,
      { rz: -Math.PI / 2, emissive: 0xdc2626, emissiveIntensity: 0.45 });
    box(a, s, 0.05, 0.09, 0.09, 0xb91c1c, -0.23, 0, 0);                                     // ekor vektor
    arrows.push(a);
  }
  g.userData.seek = t => {
    arrows.forEach((a, i) => {
      const u = frac(t * 0.55 + i / 3);                   // panah mengalir ke arah tekanan
      a.position.x = -0.07 + u * 0.14;
      const k = 0.75 + 0.45 * Math.sin(u * Math.PI);
      a.scale.set(k, 0.85 + 0.3 * Math.sin(u * Math.PI), 0.85 + 0.3 * Math.sin(u * Math.PI));
    });
  };
  return g;
}

// ---------- 16. hs_hvac_duct_cutaway (1.30x0.40x0.55, galvanis) ----------
function hs_hvac_duct_cutaway() {
  const g = root('hs_hvac_duct_cutaway'), s = seeder(g.name);
  box(g, s, 1.3, 0.03, 0.55, 0xcbd5e1, 0, 0.065, 0, { metalness: 0.45 });                   // dasar duct
  box(g, s, 1.3, 0.03, 0.55, 0xcbd5e1, 0, 0.425, 0, { metalness: 0.45 });                   // atap duct
  box(g, s, 1.3, 0.39, 0.03, STEEL, 0, 0.245, -0.26, { metalness: 0.45 });                  // dinding belakang
  for (const x of [-0.45, 0, 0.45]) box(g, s, 0.035, 0.39, 0.02, STEEL_D, x, 0.245, -0.24); // rusuk pengaku
  for (const x of [-0.66, 0.66]) {                                                          // flensa ujung
    box(g, s, 0.03, 0.44, 0.6, STEEL_D, x, 0.245, 0);
    box(g, s, 0.035, 0.34, 0.5, DARK, x, 0.245, 0);
  }
  for (const x of [-0.5, 0.5]) {                                                            // kaki dudukan
    box(g, s, 0.05, 0.05, 0.5, STEEL_D, x, 0.025, 0);
  }
  for (let i = 0; i < 7; i++)                                                               // filter slat inlet
    box(g, s, 0.015, 0.32, 0.045, 0xbae6fd, -0.58, 0.245, -0.18 + i * 0.06, { transparent: true, opacity: 0.7 });
  const damper = new THREE.Group(); damper.position.set(0.18, 0.245, 0); g.add(damper);
  box(damper, s, 0.02, 0.33, 0.48, SKY, 0, 0, 0, { metalness: 0.3 });                       // bilah damper
  for (let i = 0; i < 4; i++) box(damper, s, 0.012, 0.05, 0.44, 0x0284c7, 0.014, -0.12 + i * 0.08, 0);
  cyl(g, s, 0.016, 0.016, 0.56, 8, STEEL_D, 0.18, 0.245, 0, { rx: Math.PI / 2 });           // poros damper
  box(g, s, 0.11, 0.11, 0.09, DARK, 0.18, 0.245, 0.33);                                     // aktuator
  const actLed = led(g, s, 0.013, GREEN, 0.18, 0.275, 0.38);
  const streams = [];
  for (let i = 0; i < 6; i++) {
    const c = cone(g, s, 0.035, 0.11, 6, 0x7dd3fc, 0, 0, 0,
      { rz: -Math.PI / 2, transparent: true, opacity: 0.85, emissive: SKY, emissiveIntensity: 0.7 });
    streams.push(c);
  }
  g.userData.seek = t => {
    const open = 0.25 + osc(t, 8) * 0.75;                 // damper membuka-menutup perlahan
    damper.rotation.z = -(1 - open) * 1.25;
    actLed.material.emissiveIntensity = 0.6 + open * 1.8;
    streams.forEach((c, i) => {
      const u = frac(t * (0.35 + open * 0.55) + i / 6);
      c.position.set(-0.6 + u * 1.2, 0.16 + (i % 3) * 0.09 + Math.sin(t * 4 + i * 2) * 0.012, -0.12 + (i % 2) * 0.24);
      c.scale.setScalar((0.5 + open * 0.7) * (0.6 + 0.4 * Math.sin(u * Math.PI)));
      c.material.opacity = 0.25 + open * 0.65;
    });
  };
  return g;
}

// ---------- 17. hs_pipe_clogged_cutaway (1.30x0.21x0.22, abu transparan) ----------
function hs_pipe_clogged_cutaway() {
  const g = root('hs_pipe_clogged_cutaway'), s = seeder(g.name), cy = 0.2;
  pipeX(g, s, 0.11, 1.3, STEEL, 0, cy, 0, { seg: 14, transparent: true, opacity: 0.4, metalness: 0.3 });
  for (const x of [-0.63, 0.63]) torus(g, s, 0.11, 0.016, STEEL_D, x, cy, 0, { ry: Math.PI / 2 });
  for (const x of [-0.45, 0.45]) {                                                          // saddle clamp + kaki
    torus(g, s, 0.115, 0.013, BRASS_L, x, cy, 0, { ry: Math.PI / 2 });
    foot(g, s, x, cy - 0.1);
  }
  // kerak mineral menempel dinding dalam
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, x = -0.28 + (i % 5) * 0.13;
    rock(g, s, 0.032, 0xa16207, x, cy + Math.cos(a) * 0.082, Math.sin(a) * 0.082, { sy: 0.7 });
  }
  const clog = new THREE.Group(); clog.position.set(0.02, cy - 0.01, 0); g.add(clog);
  rock(clog, s, 0.095, 0x713f12, 0, 0, 0, { sx: 1.25 });                                    // sumbatan utama
  rock(clog, s, 0.06, 0x854d0e, -0.09, 0.03, 0.03);
  rock(clog, s, 0.055, 0x713f12, 0.1, -0.03, -0.02);
  rock(clog, s, 0.04, 0x65a30d, 0.03, 0.06, -0.04);                                         // lumut/organik
  const upstream = pipeX(g, s, 0.088, 0.52, 0x0284c7, -0.36, cy, 0,
    { seg: 12, transparent: true, opacity: 0.72, emissive: 0x075985, emissiveIntensity: 0.3 }); // air tertekan hulu
  const trickle = [0, 1, 2].map(() => ball(g, s, 0.02, SKY, 0, 0, 0,
    { transparent: true, opacity: 0.9, emissive: 0x0284c7, emissiveIntensity: 0.7 }));
  const press = [0, 1, 2].map(() => flowPulse(g, s, 0xf59e0b));
  g.userData.seek = t => {
    const push = 0.5 + 0.5 * Math.sin(t * 2.6);           // tekanan hulu berdenyut menekan sumbatan
    upstream.scale.set(1, 0.92 + push * 0.1, 0.92 + push * 0.1);
    upstream.material.opacity = 0.55 + push * 0.3;
    clog.position.x = 0.02 + push * 0.012;                // sumbatan bergeser sangat sedikit, tetap menyumbat
    clog.scale.setScalar(1 + push * 0.03);
    press.forEach((p, i) => {
      const u = frac(t * 1.3 + i / 3);
      p.position.set(-0.6 + u * 0.42, cy, 0);             // panah tekanan berhenti di sumbatan
      p.scale.setScalar(0.5 + push * 0.6);
      p.material.opacity = 1 - u * 0.5;
    });
    trickle.forEach((d, i) => {                           // rembesan kecil lolos ke hilir
      const u = frac(t * 0.5 + i / 3);
      d.position.set(0.16 + u * 0.44, cy - 0.045 + Math.sin(u * 7 + i) * 0.008, 0);
      d.scale.set(1.5, 0.65, 0.65).multiplyScalar(0.6 + 0.4 * Math.sin(u * Math.PI));
    });
  };
  return g;
}

// ---------- 18. hs_junction_box_open (0.28x0.12x0.28, abu oktagonal) ----------
function hs_junction_box_open() {
  const g = root('hs_junction_box_open'), s = seeder(g.name);
  cyl(g, s, 0.145, 0.15, 0.025, 8, STEEL_D, 0, 0.013, 0);                                   // dasar kotak
  const wall = new THREE.CylinderGeometry(0.14, 0.14, 0.1, 8, 1, true);
  geo(g, s, wall, STEEL, 0, 0.075, 0, { side: THREE.DoubleSide, metalness: 0.45 });         // dinding oktagon terbuka
  torus(g, s, 0.14, 0.01, STEEL_D, 0, 0.125, 0, { rx: Math.PI / 2 });
  for (let i = 0; i < 4; i++) {                                                             // knockout + conduit masuk
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    cyl(g, s, 0.028, 0.028, 0.05, 8, STEEL_D, Math.cos(a) * 0.15, 0.06, Math.sin(a) * 0.15,
      { rz: Math.PI / 2, ry: -a });
  }
  const wireCols = [RED, BLUE, GREEN, BLACK];
  wireCols.forEach((c, i) => {                                                              // kabel melengkung ke sambungan
    const a = i * Math.PI / 2 + 0.4;
    tube(g, s, [Math.cos(a) * 0.12, 0.05, Math.sin(a) * 0.12], [Math.cos(a) * 0.04, 0.115, Math.sin(a) * 0.04], 0.012, c);
    cone(g, s, 0.026, 0.05, 8, [YELLOW, 0xf97316, GREEN, RED][i],
      Math.cos(a) * 0.045, 0.125, Math.sin(a) * 0.045);                                     // wire nut
  });
  tube(g, s, [-0.05, 0.1, 0.03], [0.05, 0.13, -0.03], 0.01, COPPER, { metalness: 0.6 });    // kawat tembaga telanjang
  const cover = cyl(g, s, 0.145, 0.145, 0.016, 8, 0xcbd5e1, 0.25, 0.135, 0.14, { rz: 1.25, ry: 0.5 }); // tutup disandarkan
  cyl(g, s, 0.014, 0.014, 0.02, 6, STEEL_D, 0.19, 0.02, 0.2);
  const spark = new THREE.Group(); spark.position.set(0, 0.145, 0); g.add(spark);
  for (let i = 0; i < 6; i++) {
    const holder = new THREE.Group(); holder.rotation.y = (i / 6) * Math.PI * 2; spark.add(holder);
    box(holder, s, 0.07, 0.008, 0.008, 0xfef08a, 0.04, 0.01, 0,
      { emissive: 0xf59e0b, emissiveIntensity: 2.4, rz: 0.35 });                            // percik bintang
  }
  ball(spark, s, 0.018, 0xfff7ed, 0, 0.012, 0, { emissive: 0xfacc15, emissiveIntensity: 2.6 });
  g.userData.seek = t => {
    const u = frac(t * 0.28);                             // percik kecil sesekali saja
    const k = u < 0.045 ? Math.sin((u / 0.045) * Math.PI) : 0;
    spark.scale.setScalar(Math.max(0.001, k));
    spark.visible = k > 0.02;
    spark.rotation.y = t * 2.1;
  };
  return g;
}

// ---------- 19. hs_cable_fiber_optic (1.40x0.14x0.15, hitam/kuning/biru) ----------
function hs_cable_fiber_optic() {
  const g = root('hs_cable_fiber_optic'), s = seeder(g.name), cy = 0.1;
  pipeX(g, s, 0.075, 0.55, BLACK, -0.425, cy, 0, { seg: 12 });                              // jaket luar
  pipeX(g, s, 0.078, 0.05, 0xf97316, -0.68, cy, 0, { seg: 12 });                            // band identifikasi
  pipeX(g, s, 0.056, 0.42, YELLOW, -0.02, cy, 0, { seg: 10 });                              // aramid kevlar
  for (let i = 0; i < 6; i++) {                                                             // serat aramid terurai
    const a = (i / 6) * Math.PI * 2;
    tube(g, s, [0.18, cy + Math.cos(a) * 0.045, Math.sin(a) * 0.045],
      [0.3, cy + Math.cos(a) * 0.065, Math.sin(a) * 0.065], 0.007, 0xfde047);
  }
  const strands = [];
  for (let i = 0; i < 5; i++) {                                                             // strand kaca bercahaya
    const a = (i / 5) * Math.PI * 2, y = cy + Math.cos(a) * 0.03, z = Math.sin(a) * 0.03;
    pipeX(g, s, 0.009, 0.52, SKY, 0.42, y, z,
      { seg: 6, emissive: 0x06b6d4, emissiveIntensity: 0.9, transparent: true, opacity: 0.9 });
    strands.push([y, z]);
  }
  pipeX(g, s, 0.009, 0.52, 0xa5f3fc, 0.42, cy, 0, { seg: 6, emissive: 0x06b6d4, emissiveIntensity: 1.2 });
  strands.push([cy, 0]);
  box(g, s, 0.09, 0.11, 0.11, BLUE, 0.7, cy, 0);                                            // konektor LC
  box(g, s, 0.04, 0.05, 0.05, WHITE, 0.76, cy, 0);
  foot(g, s, -0.5, cy - 0.07); foot(g, s, 0.05, cy - 0.05);
  const pulses = Array.from({ length: 8 }, () => ball(g, s, 0.016, 0xecfeff, 0, 0, 0,
    { emissive: 0x22d3ee, emissiveIntensity: 2.4, transparent: true, opacity: 0.95 }));
  g.userData.seek = t => {
    pulses.forEach((p, i) => {                            // cahaya merambat di dalam strand
      const u = frac(t * 1.15 + i / 8);
      const [y, z] = strands[i % strands.length];
      p.position.set(0.17 + u * 0.5, y, z);
      p.scale.set(2.2, 0.8, 0.8).multiplyScalar(0.45 + 0.55 * Math.sin(u * Math.PI));
    });
  };
  return g;
}

// ---------- 20. hs_grounding_rod_clamp (0.68x0.96x0.65, tanah + tembaga) ----------
function hs_grounding_rod_clamp() {
  const g = root('hs_grounding_rod_clamp'), s = seeder(g.name);
  box(g, s, 0.65, 0.5, 0.65, 0x78350f, 0, 0.25, 0);                                         // blok tanah cutaway
  box(g, s, 0.65, 0.14, 0.65, 0x92400e, 0, 0.57, 0);                                        // lapisan atas
  box(g, s, 0.67, 0.045, 0.67, 0x65a30d, 0, 0.66, 0);                                       // rumput
  for (let i = 0; i < 12; i++) {                                                            // batu + akar di tanah
    const x = -0.26 + (i % 4) * 0.17, y = 0.12 + Math.floor(i / 4) * 0.16;
    rock(g, s, 0.035, i % 3 ? 0x78716c : 0xa8a29e, x, y, 0.31, { sz: 0.55 });
  }
  for (let i = 0; i < 7; i++)                                                               // rumput tegak
    cone(g, s, 0.02, 0.09, 5, 0x84cc16, -0.26 + i * 0.085, 0.72, (i % 2 ? 0.2 : -0.18));
  cyl(g, s, 0.022, 0.014, 0.92, 8, COPPER, 0, 0.5, 0, { metalness: 0.6 });                  // rod tembaga menancap
  cone(g, s, 0.016, 0.07, 8, COPPER, 0, 0.035, 0, { rx: Math.PI });
  box(g, s, 0.075, 0.065, 0.075, BRASS_L, 0, 0.82, 0);                                      // clamp kuningan
  cyl(g, s, 0.02, 0.02, 0.05, 6, STEEL_D, 0.055, 0.82, 0, { rz: Math.PI / 2 });             // baut clamp
  tube(g, s, [0.03, 0.85, 0], [0.2, 0.93, 0.12], 0.014, GREEN);                             // kabel ground
  tube(g, s, [0.2, 0.93, 0.12], [0.36, 1.0, 0.2], 0.014, GREEN);
  tube(g, s, [0.1, 0.9, 0.06], [0.24, 0.97, 0.15], 0.008, YELLOW);                          // strip kuning-hijau
  const pulses = Array.from({ length: 5 }, () => ball(g, s, 0.02, 0xfef08a, 0, 0, 0,
    { emissive: 0xf59e0b, emissiveIntensity: 2.2, transparent: true, opacity: 0.95 }));
  const rings = [0, 1, 2].map(() => torus(g, s, 0.09, 0.008, 0xfacc15, 0, 0.3, 0.335,
    { transparent: true, opacity: 0.6, emissive: 0xf59e0b, emissiveIntensity: 1.4 }));
  g.userData.seek = t => {
    pulses.forEach((p, i) => {                            // arus mengalir turun rod ke tanah
      const u = frac(t * 0.85 + i / 5);
      p.position.set(0, 0.95 - u * 0.82, 0.03);
      p.scale.set(0.8, 1.7, 0.8).multiplyScalar(0.5 + 0.5 * Math.sin(u * Math.PI));
    });
    rings.forEach((r, i) => {                             // gelombang arus menyebar di tanah
      const u = frac(t * 0.5 + i / 3);
      r.scale.setScalar(0.5 + u * 1.1);
      r.position.y = 0.32 - u * 0.08;
      r.material.opacity = (1 - u) * 0.75;
    });
  };
  return g;
}

// ---------- registry override ----------
const BUILDERS = {
  hs_valve_ball_lever, hs_valve_check_nonreturn, hs_valve_solenoid_auto,
  hs_pump_centrifugal, hs_pump_submersible, hs_tank_expansion_pressure,
  hs_tank_water_heater, hs_meter_water_flow, hs_gauge_pressure_dial,
  hs_panel_breaker_closed, hs_panel_breaker_open, hs_panel_smart_meter,
  hs_transformer_stepdown, hs_sensor_leak_detector, hs_fx_pressure_arrows,
  hs_hvac_duct_cutaway, hs_pipe_clogged_cutaway, hs_junction_box_open,
  hs_cable_fiber_optic, hs_grounding_rod_clamp,
};

export const HS_DETAIL_OVERRIDES = Object.fromEntries(
  Object.entries(BUILDERS).map(([id, build]) => [id, () => {
    const g = build();
    g.userData.seekTo = g.userData.seek;                  // alias untuk koordinator
    g.userData.seek(0);
    return g;
  }])
);
export const HS_DETAIL_IDS = Object.keys(HS_DETAIL_OVERRIDES);
