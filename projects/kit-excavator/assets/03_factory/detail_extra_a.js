// assets/03_factory/detail_extra_a.js
// Builder pengganti detail kelompok EXTRA PABRIK A (18 aset warehouse_prop).
// Gaya faceted terrain: flat-shaded, matte, warna identitas asli dipertahankan,
// bbox native kurang lebih sama dengan EXTRA_FACTORY_ITEMS di index.js.
// Tanah y=0, kecuali overhead_vent_duct yang melayang (FLOATING).
// Animasi seek(t) deterministik murni dari t detik, hanya bila fisik masuk akal.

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

// ---------- kit pembantu ----------
function makeKit(id) {
  let seed = hashString(id);
  const next = () => (seed += 7);
  const root = new THREE.Group();
  root.name = id;
  root.userData = { assetId: id, module: '03_factory', category: 'warehouse_prop' };

  function place(parent, mesh, x, y, z, o = {}) {
    mesh.position.set(x, y, z);
    if (o.rx) mesh.rotation.x = o.rx;
    if (o.ry) mesh.rotation.y = o.ry;
    if (o.rz) mesh.rotation.z = o.rz;
    if (o.sx || o.sy || o.sz) mesh.scale.set(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1);
    parent.add(mesh);
    return mesh;
  }
  const mat = (o) => ({ roughness: 0.95, metalness: 0.02, seed: next(), ...o });
  return {
    root,
    group(parent, x = 0, y = 0, z = 0) {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      parent.add(g);
      return g;
    },
    b(parent, w, h, d, color, x, y, z, o = {}) {
      const { rx, ry, rz, sx, sy, sz, ...rest } = o;
      return place(parent, facetedBox(w, h, d, color, mat(rest)), x, y, z, o);
    },
    c(parent, rT, rB, h, seg, color, x, y, z, o = {}) {
      const { rx, ry, rz, sx, sy, sz, ...rest } = o;
      return place(parent, facetedCylinder(rT, rB, h, seg, color, mat(rest)), x, y, z, o);
    },
    cone(parent, r, h, seg, color, x, y, z, o = {}) {
      const { rx, ry, rz, sx, sy, sz, ...rest } = o;
      return place(parent, facetedCone(r, h, seg, color, mat(rest)), x, y, z, o);
    },
    rock(parent, r, color, x, y, z, o = {}) {
      const { rx, ry, rz, sx, sy, sz, ...rest } = o;
      return place(parent, facetedRock(r, 0, color, mat(rest)), x, y, z, o);
    },
    torus(parent, r, tube, color, x, y, z, o = {}) {
      const { rx, ry, rz, sx, sy, sz, ...rest } = o;
      const geo = new THREE.TorusGeometry(r, tube, 6, 14);
      return place(parent, makeFacetedMesh(geo, color, mat(rest)), x, y, z, o);
    },
  };
}

function wrap(id, k, seekTo = NOOP_SEEK) {
  return { id, module: '03_factory', category: 'warehouse_prop', root: k.root, seekTo };
}

// Palet kayu beneran: papan atas + 9 balok + papan bawah. Tinggi total 0.13.
function buildPallet(k, parent, w, d, x, y, z, tone = 0xb45309) {
  const g = k.group(parent, x, y, z);
  const tones = [tone, 0xc26a1b, 0xa34d08, 0xcd7a24, tone];
  for (let i = 0; i < 5; i++) {
    const zz = -d / 2 + (d / 5) * (i + 0.5);
    k.b(g, w, 0.025, d / 5 - 0.035, tones[i], 0, 0.1175, zz);
  }
  for (const bx of [-w / 2 + 0.09, 0, w / 2 - 0.09]) {
    for (const bz of [-d / 2 + 0.09, 0, d / 2 - 0.09]) {
      k.b(g, 0.15, 0.09, 0.15, 0x92400e, bx, 0.065, bz);
    }
  }
  for (const bz of [-d / 2 + 0.09, 0, d / 2 - 0.09]) {
    k.b(g, w, 0.02, 0.16, 0xa34d08, 0, 0.01, bz);
  }
  return g;
}

// Kotak kardus: badan + flap atas + tape + label.
function buildCardboard(k, parent, w, h, d, x, y, z, tone = 0xc98a3d, o = {}) {
  const g = k.group(parent, x, y, z);
  if (o.ry) g.rotation.y = o.ry;
  k.b(g, w, h, d, tone, 0, h / 2, 0);
  // dua flap atas bertemu di tengah, sedikit miring
  k.b(g, w * 0.99, 0.012, d * 0.5, tone, 0, h + 0.004, -d * 0.25, { rx: 0.03 });
  k.b(g, w * 0.99, 0.012, d * 0.5, tone, 0, h + 0.004, d * 0.25, { rx: -0.03 });
  // tape sepanjang sambungan, turun ke dua sisi
  k.b(g, w * 0.98, 0.014, 0.07, 0xe8dcc0, 0, h + 0.012, 0);
  k.b(g, 0.012, h * 0.34, 0.07, 0xe8dcc0, -w / 2 - 0.002, h * 0.83, 0);
  k.b(g, 0.012, h * 0.34, 0.07, 0xe8dcc0, w / 2 + 0.002, h * 0.83, 0);
  if (o.label !== false) {
    k.b(g, w * 0.42, h * 0.34, 0.008, 0xf8fafc, -w * 0.14, h * 0.58, d / 2 + 0.004);
    for (let i = 0; i < 5; i++) {
      k.b(g, 0.012 + (i % 2) * 0.01, h * 0.2, 0.01, 0x1e293b,
        -w * 0.28 + i * w * 0.07, h * 0.54, d / 2 + 0.006);
    }
  }
  return g;
}

const smooth = (x) => x * x * (3 - 2 * x);

// ---------- 1. raw_pellet_hopper (0.85 x 1.45 x 0.85, abu baja) ----------
function raw_pellet_hopper() {
  const k = makeKit('raw_pellet_hopper');
  const steel = 0x94a3b8, dark = 0x475569;
  for (const x of [-0.32, 0.32]) for (const z of [-0.32, 0.32]) {
    k.b(k.root, 0.06, 0.78, 0.06, dark, x, 0.39, z);
    k.b(k.root, 0.14, 0.03, 0.14, dark, x, 0.015, z); // pelat kaki
  }
  // palang penguat antar kaki
  for (const z of [-0.32, 0.32]) k.b(k.root, 0.64, 0.045, 0.04, dark, 0, 0.24, z);
  for (const x of [-0.32, 0.32]) k.b(k.root, 0.04, 0.045, 0.64, dark, x, 0.24, 0);
  k.b(k.root, 0.72, 0.05, 0.72, dark, 0, 0.76, 0); // rangka dudukan hopper
  // kerucut hopper + silinder penampung atas
  k.c(k.root, 0.40, 0.10, 0.52, 10, steel, 0, 1.04, 0, { metalness: 0.25 });
  k.c(k.root, 0.40, 0.40, 0.20, 10, steel, 0, 1.35, 0, { metalness: 0.25 });
  k.c(k.root, 0.425, 0.425, 0.045, 10, dark, 0, 1.44, 0); // bibir atas
  k.c(k.root, 0.415, 0.415, 0.04, 10, dark, 0, 1.26, 0); // ring penguat
  // pelet plastik terlihat di mulut hopper
  k.c(k.root, 0.37, 0.37, 0.03, 10, 0xfde68a, 0, 1.415, 0);
  const pelletTones = [0xf59e0b, 0xfbbf24, 0x38bdf8, 0xfde68a];
  for (let i = 0; i < 14; i++) {
    const a = i * 2.39996, r = 0.08 + (i % 5) * 0.06;
    k.rock(k.root, 0.032, pelletTones[i % 4], Math.cos(a) * r, 1.44, Math.sin(a) * r, { sy: 0.6 });
  }
  // pipa keluar bawah + flange + katup geser
  k.c(k.root, 0.075, 0.075, 0.30, 8, steel, 0, 0.64, 0, { metalness: 0.25 });
  k.c(k.root, 0.12, 0.12, 0.035, 8, dark, 0, 0.50, 0);
  k.b(k.root, 0.20, 0.035, 0.16, 0xdc2626, 0.10, 0.72, 0); // pelat katup merah
  k.c(k.root, 0.02, 0.02, 0.14, 6, dark, 0.20, 0.72, 0, { rz: Math.PI / 2 });
  // pipa isap samping miring
  k.c(k.root, 0.045, 0.045, 0.34, 8, dark, -0.33, 1.18, 0, { rz: 0.7 });
  return wrap('raw_pellet_hopper', k);
}

// ---------- 2. metal_ingot_stack (0.9 x 0.48 x 0.7, abu gelap) ----------
function metal_ingot_stack() {
  const k = makeKit('metal_ingot_stack');
  // ingot trapesium: silinder 4 sisi diskalakan jadi balok miring sisi
  const tones = [0x64748b, 0x71839c, 0x59697d, 0x7d8ea6];
  let n = 0;
  for (let layer = 0; layer < 4; layer++) {
    const y = 0.055 + layer * 0.115;
    const off = layer % 2 === 0 ? 0 : 0.035;
    for (const z of [-0.225, 0, 0.225]) {
      const ing = k.c(k.root, 0.40, 0.50, 0.11, 4, tones[n++ % 4],
        off * (z === 0 ? -1 : 1), y, z, { metalness: 0.45, roughness: 0.6 });
      ing.geometry.rotateY(Math.PI / 4); // sisi trapesium sejajar sumbu
      ing.scale.set(1.18, 1, 0.30); // panjang x ±0.83, lebar z ±0.21
    }
  }
  // cap/stempel di ingot lapisan atas
  for (const z of [-0.225, 0, 0.225]) {
    k.b(k.root, 0.30, 0.012, 0.09, 0x334155, 0, 0.468, z);
    k.b(k.root, 0.06, 0.014, 0.05, 0xfacc15, -0.28, 0.468, z);
  }
  return wrap('metal_ingot_stack', k);
}

// ---------- 3. sheet_metal_coil (0.95 x 0.95 x 0.75, abu baja) ----------
function sheet_metal_coil() {
  const k = makeKit('sheet_metal_coil');
  const cy = 0.48;
  // dudukan cradle: rel + ganjal miring
  for (const x of [-0.30, 0.30]) {
    k.b(k.root, 0.10, 0.07, 0.72, 0x475569, x, 0.035, 0);
    k.b(k.root, 0.16, 0.20, 0.60, 0x92400e, x, 0.13, 0, { rz: x < 0 ? -0.5 : 0.5 });
  }
  // gulungan berlapis: silinder bersusun, muka depan berundak seperti lilitan
  const wraps = [
    [0.445, 0.60, 0x94a3b8], [0.385, 0.615, 0x8496ad], [0.325, 0.63, 0x9fb0c4],
    [0.265, 0.645, 0x8496ad], [0.205, 0.66, 0x9fb0c4],
  ];
  for (const [r, d, tone] of wraps) {
    k.c(k.root, r, r, d, 18, tone, 0, cy, 0, { rx: Math.PI / 2, metalness: 0.5, roughness: 0.5 });
  }
  // mata coil: lubang gelap + inti karton
  k.c(k.root, 0.155, 0.155, 0.675, 14, 0x1e293b, 0, cy, 0, { rx: Math.PI / 2 });
  k.c(k.root, 0.115, 0.115, 0.69, 12, 0xb45309, 0, cy, 0, { rx: Math.PI / 2 });
  k.c(k.root, 0.07, 0.07, 0.70, 10, 0x0f172a, 0, cy, 0, { rx: Math.PI / 2 });
  // ekor lembaran terurai turun ke lantai lalu rata
  k.b(k.root, 0.30, 0.012, 0.56, 0xaebdd0, 0.38, 0.30, 0, { rz: 0.85, metalness: 0.5, roughness: 0.5 });
  k.b(k.root, 0.24, 0.012, 0.56, 0x9fb0c4, 0.37, 0.06, 0, { rz: 0.12, metalness: 0.5, roughness: 0.5 });
  // tali pengikat gulungan
  k.torus(k.root, 0.452, 0.014, 0x334155, 0, cy, -0.18);
  k.torus(k.root, 0.452, 0.014, 0x334155, 0, cy, 0.18);
  return wrap('sheet_metal_coil', k);
}

// ---------- 4. stamped_part_blank (0.42 x 0.08 x 0.34, perak) ----------
function stamped_part_blank() {
  const k = makeKit('stamped_part_blank');
  const steel = { metalness: 0.55, roughness: 0.45 };
  // blank bawah sedikit bergeser/berputar
  k.b(k.root, 0.40, 0.016, 0.32, 0xaebdd0, 0.012, 0.012, -0.01, { ry: 0.07, ...steel });
  // blank utama
  k.b(k.root, 0.40, 0.018, 0.32, 0xcbd5e1, 0, 0.032, 0, steel);
  // bibir hasil stamping keliling
  k.b(k.root, 0.40, 0.02, 0.025, 0xb6c2d4, 0, 0.048, -0.148, steel);
  k.b(k.root, 0.40, 0.02, 0.025, 0xb6c2d4, 0, 0.048, 0.148, steel);
  k.b(k.root, 0.025, 0.02, 0.32, 0xb6c2d4, -0.188, 0.048, 0, steel);
  // flange tekuk naik di sisi kanan
  k.b(k.root, 0.07, 0.014, 0.30, 0xcbd5e1, 0.205, 0.055, 0, { rz: -0.65, ...steel });
  // bos lingkaran tengah + lubang
  k.c(k.root, 0.095, 0.105, 0.026, 14, 0xb6c2d4, -0.05, 0.052, 0, steel);
  k.c(k.root, 0.042, 0.042, 0.03, 12, 0x1e293b, -0.05, 0.054, 0);
  // rusuk penguat hasil press + slot potongan
  k.b(k.root, 0.16, 0.016, 0.045, 0xb6c2d4, 0.10, 0.048, -0.08, steel);
  k.b(k.root, 0.16, 0.016, 0.045, 0xb6c2d4, 0.10, 0.048, 0.08, steel);
  k.b(k.root, 0.10, 0.02, 0.03, 0x334155, 0.10, 0.045, 0);
  for (const [x, z] of [[-0.16, -0.11], [-0.16, 0.11], [0.16, -0.11], [0.16, 0.11]]) {
    k.c(k.root, 0.018, 0.018, 0.022, 8, 0x334155, x, 0.045, z); // lubang baut
  }
  return wrap('stamped_part_blank', k);
}

// ---------- 5. molded_housing_part (0.36 x 0.16 x 0.28, biru muda) ----------
function molded_housing_part() {
  const k = makeKit('molded_housing_part');
  const blue = 0x38bdf8, deep = 0x0284c7;
  k.b(k.root, 0.34, 0.025, 0.26, blue, 0, 0.013, 0); // dasar cangkang
  // dinding keliling (bak terbuka)
  k.b(k.root, 0.34, 0.13, 0.022, blue, 0, 0.085, 0.119);
  k.b(k.root, 0.34, 0.13, 0.022, blue, 0, 0.085, -0.119);
  k.b(k.root, 0.022, 0.13, 0.22, blue, -0.159, 0.085, 0);
  k.b(k.root, 0.022, 0.13, 0.22, blue, 0.159, 0.085, 0);
  // bibir atas
  k.b(k.root, 0.36, 0.018, 0.03, deep, 0, 0.153, 0.125);
  k.b(k.root, 0.36, 0.018, 0.03, deep, 0, 0.153, -0.125);
  k.b(k.root, 0.03, 0.018, 0.28, deep, -0.165, 0.153, 0);
  k.b(k.root, 0.03, 0.018, 0.28, deep, 0.165, 0.153, 0);
  // rusuk dalam + bos sekrup sudut berlubang
  for (const x of [-0.09, 0, 0.09]) k.b(k.root, 0.014, 0.09, 0.20, deep, x, 0.07, 0);
  for (const x of [-0.135, 0.135]) for (const z of [-0.095, 0.095]) {
    k.c(k.root, 0.026, 0.03, 0.11, 8, deep, x, 0.08, z);
    k.c(k.root, 0.011, 0.011, 0.115, 6, 0x0c4a6e, x, 0.082, z);
  }
  // slot ventilasi di dinding depan + tab pengunci samping
  for (let i = 0; i < 5; i++) k.b(k.root, 0.035, 0.012, 0.01, 0x0c4a6e, -0.11 + i * 0.055, 0.10, 0.132);
  k.b(k.root, 0.03, 0.04, 0.07, deep, -0.172, 0.11, 0);
  k.b(k.root, 0.03, 0.04, 0.07, deep, 0.172, 0.11, 0);
  return wrap('molded_housing_part', k);
}

// ---------- 6. finished_product_unit (0.38 x 0.22 x 0.30, hitam) ----------
function finished_product_unit() {
  const k = makeKit('finished_product_unit');
  for (const x of [-0.14, 0.14]) for (const z of [-0.10, 0.10]) {
    k.c(k.root, 0.022, 0.026, 0.025, 8, 0x020617, x, 0.013, z); // kaki karet
  }
  k.b(k.root, 0.36, 0.15, 0.28, 0x0f172a, 0, 0.10, 0); // badan unit
  k.b(k.root, 0.34, 0.02, 0.26, 0x1e293b, 0, 0.182, 0); // tutup atas
  // panel depan: layar + tombol + knob
  k.b(k.root, 0.17, 0.085, 0.012, 0x164e63, -0.07, 0.115, 0.143,
    { emissive: 0x06b6d4, emissiveIntensity: 0.55 });
  k.b(k.root, 0.13, 0.018, 0.014, 0xa5f3fc, -0.07, 0.135, 0.144,
    { emissive: 0x67e8f9, emissiveIntensity: 0.8 });
  k.c(k.root, 0.032, 0.036, 0.03, 10, 0x334155, 0.11, 0.115, 0.15, { rx: Math.PI / 2 });
  k.b(k.root, 0.008, 0.026, 0.012, 0xf8fafc, 0.11, 0.132, 0.166);
  for (let i = 0; i < 3; i++) {
    k.c(k.root, 0.013, 0.013, 0.016, 8, [0x22c55e, 0xfacc15, 0xef4444][i],
      0.045 + i * 0.045, 0.055, 0.145, { rx: Math.PI / 2 });
  }
  // ventilasi samping + label merek
  for (let i = 0; i < 4; i++) k.b(k.root, 0.01, 0.012, 0.16, 0x020617, 0.182, 0.07 + i * 0.03, 0);
  k.b(k.root, 0.12, 0.03, 0.008, 0xf59e0b, -0.08, 0.05, 0.143);
  // gagang jinjing atas
  k.b(k.root, 0.025, 0.045, 0.04, 0x1e293b, -0.11, 0.20, 0);
  k.b(k.root, 0.025, 0.045, 0.04, 0x1e293b, 0.11, 0.20, 0);
  k.b(k.root, 0.25, 0.022, 0.045, 0x334155, 0, 0.222, 0);
  return wrap('finished_product_unit', k);
}

// ---------- 7. cardboard_shipping_box (0.52 x 0.42 x 0.45, cokelat oranye) ----------
function cardboard_shipping_box() {
  const k = makeKit('cardboard_shipping_box');
  const g = buildCardboard(k, k.root, 0.52, 0.40, 0.45, 0, 0, 0, 0xd97706);
  // garis sambungan flap samping + lubang pegangan
  k.b(g, 0.008, 0.012, 0.44, 0x92400e, -0.262, 0.36, 0);
  k.b(g, 0.008, 0.012, 0.44, 0x92400e, 0.262, 0.36, 0);
  for (const x of [-0.263, 0.263]) {
    const hole = k.c(g, 0.045, 0.045, 0.01, 10, 0x451a03, x, 0.27, 0, { rz: Math.PI / 2 });
    hole.scale.set(1, 1, 1.9);
  }
  // stempel panah "atas" merah di muka depan
  k.b(g, 0.02, 0.09, 0.01, 0xdc2626, 0.16, 0.20, 0.228);
  k.cone(g, 0.035, 0.05, 4, 0xdc2626, 0.16, 0.27, 0.228, { ry: Math.PI / 4, sz: 0.25 });
  k.b(g, 0.14, 0.018, 0.01, 0xdc2626, 0.16, 0.13, 0.228);
  return wrap('cardboard_shipping_box', k);
}

// ---------- 8. wooden_pallet (1.1 x 0.14 x 1.1, cokelat kayu) ----------
function wooden_pallet() {
  const k = makeKit('wooden_pallet');
  const g = buildPallet(k, k.root, 1.1, 1.1, 0, 0, 0, 0xb45309);
  // paku di papan atas
  for (const x of [-0.46, 0, 0.46]) {
    for (let i = 0; i < 5; i++) {
      const z = -0.55 + (1.1 / 5) * (i + 0.5);
      k.c(g, 0.011, 0.011, 0.008, 6, 0x334155, x, 0.133, z);
    }
  }
  return wrap('wooden_pallet', k);
}

// ---------- 9. plastic_tote_bin (0.58 x 0.34 x 0.42, biru) ----------
function plastic_tote_bin() {
  const k = makeKit('plastic_tote_bin');
  const blue = 0x2563eb, deep = 0x1e40af;
  k.b(k.root, 0.46, 0.03, 0.32, deep, 0, 0.015, 0); // dasar
  // dinding trapesium miring keluar
  k.b(k.root, 0.52, 0.30, 0.025, blue, 0, 0.175, 0.175, { rx: 0.16 });
  k.b(k.root, 0.52, 0.30, 0.025, blue, 0, 0.175, -0.175, { rx: -0.16 });
  k.b(k.root, 0.025, 0.30, 0.36, blue, -0.255, 0.175, 0, { rz: -0.16 });
  k.b(k.root, 0.025, 0.30, 0.36, blue, 0.255, 0.175, 0, { rz: 0.16 });
  // permukaan dalam gelap (bak terbuka kosong)
  k.b(k.root, 0.50, 0.02, 0.34, 0x172554, 0, 0.27, 0);
  // bibir atas keliling
  k.b(k.root, 0.58, 0.035, 0.045, deep, 0, 0.322, 0.19);
  k.b(k.root, 0.58, 0.035, 0.045, deep, 0, 0.322, -0.19);
  k.b(k.root, 0.045, 0.035, 0.42, deep, -0.27, 0.322, 0);
  k.b(k.root, 0.045, 0.035, 0.42, deep, 0.27, 0.322, 0);
  // rusuk vertikal depan/belakang mengikuti kemiringan dinding
  for (let i = 0; i < 6; i++) {
    const x = -0.21 + i * 0.084;
    k.b(k.root, 0.03, 0.26, 0.02, deep, x, 0.17, 0.19, { rx: 0.16 });
    k.b(k.root, 0.03, 0.26, 0.02, deep, x, 0.17, -0.19, { rx: -0.16 });
  }
  for (let i = 0; i < 4; i++) {
    const z = -0.135 + i * 0.09;
    k.b(k.root, 0.02, 0.26, 0.03, deep, -0.266, 0.17, z, { rz: -0.16 });
    k.b(k.root, 0.02, 0.26, 0.03, deep, 0.266, 0.17, z, { rz: 0.16 });
  }
  // lubang pegangan di bawah bibir samping + label depan
  k.b(k.root, 0.015, 0.045, 0.16, 0x172554, -0.278, 0.27, 0);
  k.b(k.root, 0.015, 0.045, 0.16, 0x172554, 0.278, 0.27, 0);
  k.b(k.root, 0.20, 0.10, 0.01, 0xf8fafc, 0, 0.20, 0.207, { rx: 0.16 });
  return wrap('plastic_tote_bin', k);
}

// ---------- 10. pallet_rack_bay (2.4 x 2.8 x 1.05, beam oranye) ----------
function pallet_rack_bay() {
  const k = makeKit('pallet_rack_bay');
  const upright = 0x1d4ed8, beam = 0xea580c;
  for (const x of [-1.12, 1.12]) for (const z of [-0.46, 0.46]) {
    k.b(k.root, 0.10, 2.8, 0.10, upright, x, 1.4, z);
    k.b(k.root, 0.16, 0.04, 0.16, 0x334155, x, 0.02, z); // pelat kaki
    for (const dx of [-0.06, 0.06]) k.c(k.root, 0.016, 0.016, 0.05, 6, 0x94a3b8, x + dx, 0.05, z);
  }
  // lubang penyesuaian di upright depan
  for (const x of [-1.12, 1.12]) {
    for (let i = 0; i < 12; i++) k.b(k.root, 0.035, 0.05, 0.012, 0x172554, x, 0.25 + i * 0.22, 0.515);
  }
  // rangka samping: palang datar + diagonal antar upright
  for (const x of [-1.12, 1.12]) {
    for (const y of [0.35, 1.35, 2.35]) k.b(k.root, 0.045, 0.06, 0.92, upright, x, y, 0);
    k.b(k.root, 0.04, 0.05, 1.28, 0x2563eb, x, 0.85, 0, { rx: 0.72 });
    k.b(k.root, 0.04, 0.05, 1.28, 0x2563eb, x, 1.85, 0, { rx: -0.72 });
  }
  // beam oranye depan/belakang di dua tingkat + pengait ujung
  for (const y of [0.92, 1.82]) {
    for (const z of [-0.46, 0.46]) {
      k.b(k.root, 2.24, 0.14, 0.07, beam, 0, y, z);
      k.b(k.root, 0.06, 0.20, 0.09, 0xc2410c, -1.12, y, z);
      k.b(k.root, 0.06, 0.20, 0.09, 0xc2410c, 1.12, y, z);
    }
  }
  k.b(k.root, 2.24, 0.08, 0.06, beam, 0, 2.74, 0.46);
  k.b(k.root, 2.24, 0.08, 0.06, beam, 0, 2.74, -0.46);
  // muatan tiga tingkat: palet + kotak bertingkat
  const loads = [
    { y: 0, boxes: [[0.92, 0.62, 0.82, 0xc98a3d], [0.88, 0.58, 0.80, 0xb97e34]] },
    { y: 0.99, boxes: [[0.90, 0.60, 0.80, 0x94a3b8], [0.92, 0.64, 0.82, 0xc98a3d]] },
    { y: 1.89, boxes: [[0.88, 0.58, 0.78, 0xc98a3d], [0.80, 0.50, 0.72, 0x64748b]] },
  ];
  for (const lvl of loads) {
    [-0.56, 0.56].forEach((x, i) => {
      buildPallet(k, k.root, 1.02, 0.92, x, lvl.y, 0);
      const [w, h, d, tone] = lvl.boxes[i];
      buildCardboard(k, k.root, w, h, d, x, lvl.y + 0.13, 0, tone, { label: lvl.y === 0 });
    });
  }
  // gulungan stretch-wrap tembus cahaya di kotak tingkat tengah kiri
  k.b(k.root, 0.94, 0.50, 0.84, 0xe2e8f0, -0.56, 1.42, 0, { transparent: true, opacity: 0.30 });
  return wrap('pallet_rack_bay', k);
}

// ---------- 11. forklift_vehicle (1.15 x 1.85 x 2.1, kuning amber) ----------
// Depan = +z (garpu + beban palet). Animasi: garpu naik-turun + mast tilt.
function forklift_vehicle() {
  const k = makeKit('forklift_vehicle');
  const amber = 0xf59e0b, dark = 0x1e293b, tire = 0x111827;
  // sasis + bodi + counterweight belakang melengkung
  k.b(k.root, 0.76, 0.34, 1.10, amber, 0, 0.42, -0.38);
  k.b(k.root, 0.72, 0.22, 0.55, 0xd97706, 0, 0.66, -0.62);
  k.c(k.root, 0.36, 0.36, 0.55, 10, amber, 0, 0.52, -0.86, { sz: 0.55 });
  k.b(k.root, 0.60, 0.10, 0.24, dark, 0, 0.30, -0.92); // bemper belakang
  k.c(k.root, 0.035, 0.035, 0.05, 8, 0xdc2626, -0.24, 0.55, -1.0, { rx: Math.PI / 2 });
  k.c(k.root, 0.035, 0.035, 0.05, 8, 0xdc2626, 0.24, 0.55, -1.0, { rx: Math.PI / 2 });
  // panel samping + tangga + tangki
  k.b(k.root, 0.03, 0.24, 0.60, 0xb45309, -0.395, 0.45, -0.35);
  k.b(k.root, 0.03, 0.24, 0.60, 0xb45309, 0.395, 0.45, -0.35);
  k.b(k.root, 0.20, 0.04, 0.30, dark, -0.46, 0.22, -0.15);
  k.c(k.root, 0.11, 0.11, 0.42, 10, 0x475569, 0.40, 0.38, -0.55, { rx: Math.PI / 2 });
  // roda berban: depan besar, belakang kecil, hub + baut
  const wheel = (x, y, z, r, w) => {
    k.c(k.root, r, r, w, 14, tire, x, y, z, { rz: Math.PI / 2 });
    k.c(k.root, r * 0.52, r * 0.52, w + 0.02, 10, 0xd97706, x, y, z, { rz: Math.PI / 2 });
    k.c(k.root, r * 0.20, r * 0.20, w + 0.04, 8, dark, x, y, z, { rz: Math.PI / 2 });
  };
  wheel(-0.42, 0.27, 0.08, 0.27, 0.17); wheel(0.42, 0.27, 0.08, 0.27, 0.17);
  wheel(-0.40, 0.205, -0.78, 0.205, 0.15); wheel(0.40, 0.205, -0.78, 0.205, 0.15);
  // spatbor depan
  k.b(k.root, 0.20, 0.05, 0.62, amber, -0.42, 0.57, 0.08);
  k.b(k.root, 0.20, 0.05, 0.62, amber, 0.42, 0.57, 0.08);
  // overhead guard: 4 tiang + atap rangka berpalang
  for (const x of [-0.40, 0.40]) for (const z of [-0.78, 0.10]) {
    k.b(k.root, 0.055, 1.12, 0.055, dark, x, 1.22, z);
  }
  k.b(k.root, 0.86, 0.05, 0.07, dark, 0, 1.80, 0.10);
  k.b(k.root, 0.86, 0.05, 0.07, dark, 0, 1.80, -0.78);
  k.b(k.root, 0.07, 0.05, 0.95, dark, -0.40, 1.80, -0.34);
  k.b(k.root, 0.07, 0.05, 0.95, dark, 0.40, 1.80, -0.34);
  for (const z of [-0.56, -0.34, -0.12]) k.b(k.root, 0.78, 0.035, 0.05, 0x334155, 0, 1.80, z);
  // kursi operator + sandaran
  k.b(k.root, 0.34, 0.28, 0.34, dark, 0, 0.72, -0.52);
  k.b(k.root, 0.44, 0.09, 0.42, 0x0f172a, 0, 0.90, -0.50);
  k.b(k.root, 0.44, 0.48, 0.09, 0x0f172a, 0, 1.16, -0.72, { rx: -0.10 });
  // dasbor + setir + tuas hidrolik
  k.b(k.root, 0.56, 0.20, 0.22, 0x334155, 0, 0.92, 0.02);
  k.c(k.root, 0.025, 0.025, 0.34, 8, dark, 0, 1.02, -0.08, { rx: 0.7 });
  k.torus(k.root, 0.135, 0.02, dark, 0, 1.13, -0.17, { rx: Math.PI / 2 - 0.7 });
  k.b(k.root, 0.24, 0.025, 0.025, dark, 0, 1.13, -0.17, { rx: -0.7 });
  for (let i = 0; i < 3; i++) {
    const x = 0.20 + i * 0.07;
    k.c(k.root, 0.012, 0.012, 0.20, 6, 0x94a3b8, x, 1.06, -0.02, { rx: -0.25 });
    k.rock(k.root, 0.028, 0x0f172a, x, 1.16, -0.045);
  }
  k.c(k.root, 0.03, 0.035, 0.30, 8, dark, -0.34, 0.95, -0.80); // knalpot
  // lampu kerja depan di guard
  for (const x of [-0.30, 0.30]) {
    k.b(k.root, 0.11, 0.09, 0.06, dark, x, 1.66, 0.13);
    k.b(k.root, 0.085, 0.065, 0.015, 0xfef9c3, x, 1.66, 0.165,
      { emissive: 0xfde68a, emissiveIntensity: 0.7 });
  }
  // --- mast dua tingkat (pivot tilt di bawah) ---
  const mast = k.group(k.root, 0, 0.16, 0.30);
  for (const x of [-0.37, 0.37]) k.b(mast, 0.08, 1.68, 0.09, dark, x, 0.84, 0);
  for (const x of [-0.27, 0.27]) k.b(mast, 0.055, 1.50, 0.06, 0x475569, x, 0.78, 0.045);
  k.b(mast, 0.82, 0.09, 0.08, dark, 0, 1.66, 0); // palang atas mast
  k.b(mast, 0.82, 0.07, 0.07, dark, 0, 0.10, 0);
  k.c(mast, 0.045, 0.05, 0.85, 8, 0x334155, 0, 0.48, -0.02); // silinder hidrolik
  k.c(mast, 0.026, 0.026, 0.70, 8, 0xe2e8f0, 0, 1.18, -0.02, { metalness: 0.6, roughness: 0.35 });
  for (const x of [-0.16, 0.16]) k.b(mast, 0.025, 1.35, 0.015, 0x020617, x, 0.85, 0.06); // rantai
  // --- carriage + garpu + beban (bergerak naik-turun) ---
  const carriage = k.group(mast, 0, 0.02, 0.10);
  k.b(carriage, 0.72, 0.07, 0.04, 0x475569, 0, 0.52, 0);
  k.b(carriage, 0.72, 0.07, 0.04, 0x475569, 0, 0.14, 0);
  for (const x of [-0.32, -0.11, 0.11, 0.32]) k.b(carriage, 0.05, 0.55, 0.035, 0x475569, x, 0.33, 0);
  for (const x of [-0.24, 0.24]) {
    k.b(carriage, 0.11, 0.34, 0.035, 0x64748b, x, 0.17, 0.03); // tumit garpu
    k.b(carriage, 0.11, 0.035, 0.62, 0x94a3b8, x, 0.018, 0.34,
      { metalness: 0.5, roughness: 0.45 }); // bilah garpu
  }
  buildPallet(k, carriage, 0.86, 0.58, 0, 0.036, 0.35);
  buildCardboard(k, carriage, 0.78, 0.46, 0.52, 0, 0.166, 0.35, 0xc98a3d);
  buildCardboard(k, carriage, 0.62, 0.34, 0.44, -0.04, 0.638, 0.35, 0xb97e34, { ry: 0.05 });
  k.b(carriage, 0.80, 0.03, 0.54, 0x334155, 0, 0.40, 0.35); // strap pengikat beban
  const seekTo = (t) => {
    const phase = smooth((Math.sin(t * 0.85 - Math.PI / 2) + 1) / 2);
    carriage.position.y = 0.02 + phase * 0.82;
    mast.rotation.x = 0.025 - phase * 0.075; // tilt ke belakang saat beban naik
  };
  seekTo(0);
  return wrap('forklift_vehicle', k, seekTo);
}

// ---------- 12. control_console_desk (1.1 x 1.15 x 0.65, slate) ----------
// Animasi: lampu status berkedip bergantian + layar berdenyut halus.
function control_console_desk() {
  const k = makeKit('control_console_desk');
  const slate = 0x334155, dark = 0x1e293b;
  for (const x of [-0.50, 0.50]) k.b(k.root, 0.05, 0.72, 0.58, slate, x, 0.36, 0);
  k.b(k.root, 0.96, 0.55, 0.04, dark, 0, 0.42, -0.26); // panel belakang
  k.b(k.root, 1.10, 0.045, 0.65, 0x475569, 0, 0.745, 0); // meja
  for (const x of [-0.48, 0.48]) for (const z of [-0.24, 0.24]) {
    k.c(k.root, 0.035, 0.035, 0.03, 8, 0x0f172a, x, 0.035, z, { rz: Math.PI / 2 }); // roda kastor
  }
  // laci kanan + pegangan
  k.b(k.root, 0.38, 0.52, 0.52, slate, 0.28, 0.44, 0.02);
  for (const y of [0.58, 0.36]) {
    k.b(k.root, 0.34, 0.18, 0.02, 0x3f5069, 0.28, y, 0.29);
    k.b(k.root, 0.16, 0.025, 0.03, 0x94a3b8, 0.28, y + 0.04, 0.31);
  }
  // panel konsol miring di belakang meja: tombol + lampu + e-stop
  const panel = k.group(k.root, -0.24, 0.80, -0.20);
  panel.rotation.x = -0.5;
  k.b(panel, 0.52, 0.05, 0.30, dark, 0, 0, 0);
  const lampTones = [0x22c55e, 0xfacc15, 0xef4444, 0x38bdf8];
  const lamps = lampTones.map((tone, i) =>
    k.rock(panel, 0.026, tone, -0.18 + i * 0.11, 0.045, -0.07,
      { emissive: tone, emissiveIntensity: 0.4 }));
  for (let i = 0; i < 4; i++) {
    k.c(panel, 0.024, 0.028, 0.03, 8, [0x0f172a, 0x2563eb, 0x0f172a, 0x16a34a][i],
      -0.18 + i * 0.11, 0.04, 0.05);
  }
  k.c(panel, 0.045, 0.05, 0.025, 10, 0xfacc15, 0.20, 0.035, 0.06);
  k.c(panel, 0.036, 0.042, 0.04, 10, 0xdc2626, 0.20, 0.06, 0.06); // e-stop jamur
  // monitor di tiang: bezel + layar grafik
  k.b(k.root, 0.30, 0.03, 0.22, dark, 0.18, 0.785, -0.16);
  k.b(k.root, 0.06, 0.14, 0.05, dark, 0.18, 0.86, -0.20);
  const mon = k.group(k.root, 0.18, 0.94, -0.16);
  mon.rotation.x = -0.08;
  k.b(mon, 0.66, 0.42, 0.04, 0x0f172a, 0, 0, 0);
  const screen = k.b(mon, 0.60, 0.36, 0.012, 0x0b3b4d, 0, 0, 0.024,
    { emissive: 0x0e7490, emissiveIntensity: 0.55 });
  const barTones = [0x22d3ee, 0x34d399, 0xfacc15, 0x22d3ee, 0xfb923c, 0x34d399];
  barTones.forEach((tone, i) => {
    const h = 0.08 + ((i * 37) % 5) * 0.035;
    k.b(mon, 0.055, h, 0.014, tone, -0.22 + i * 0.088, -0.15 + h / 2, 0.026,
      { emissive: tone, emissiveIntensity: 0.75 });
  });
  k.b(mon, 0.52, 0.02, 0.014, 0xa5f3fc, 0, 0.145, 0.026,
    { emissive: 0x67e8f9, emissiveIntensity: 0.8 });
  // keyboard + mouse + kertas
  k.b(k.root, 0.46, 0.025, 0.17, dark, 0.10, 0.78, 0.16, { ry: 0.04 });
  for (let r = 0; r < 3; r++) k.b(k.root, 0.42, 0.01, 0.035, 0x475569, 0.10, 0.796, 0.115 + r * 0.045, { ry: 0.04 });
  k.rock(k.root, 0.04, dark, 0.44, 0.785, 0.17, { sx: 0.8, sy: 0.45, sz: 1.2 });
  k.b(k.root, 0.24, 0.008, 0.32, 0xf8fafc, -0.36, 0.772, 0.12, { ry: -0.15 });
  k.b(k.root, 0.18, 0.01, 0.03, 0x38bdf8, -0.36, 0.778, 0.05, { ry: -0.15 });
  const seekTo = (t) => {
    lamps.forEach((lamp, i) => {
      const on = Math.sin(t * 3.2 + i * Math.PI / 2) > 0.25;
      lamp.material.emissiveIntensity = on ? 1.5 : 0.12;
    });
    screen.material.emissiveIntensity = 0.55 + Math.sin(t * 1.7) * 0.14;
  };
  seekTo(0);
  return wrap('control_console_desk', k, seekTo);
}

// ---------- 13. safety_bollard (0.18 x 0.95 x 0.18, kuning) ----------
function safety_bollard() {
  const k = makeKit('safety_bollard');
  k.b(k.root, 0.18, 0.03, 0.18, 0x334155, 0, 0.015, 0); // pelat dasar
  for (const x of [-0.065, 0.065]) for (const z of [-0.065, 0.065]) {
    k.c(k.root, 0.014, 0.014, 0.03, 6, 0x94a3b8, x, 0.04, z); // baut angkur
  }
  k.c(k.root, 0.085, 0.09, 0.88, 12, 0xfacc15, 0, 0.47, 0);
  k.rock(k.root, 0.085, 0xfacc15, 0, 0.905, 0, { sy: 0.55 }); // tutup kubah
  k.c(k.root, 0.089, 0.089, 0.13, 12, 0xf8fafc, 0, 0.72, 0,
    { emissive: 0xe2e8f0, emissiveIntensity: 0.25 }); // strip reflektif
  k.c(k.root, 0.089, 0.089, 0.05, 12, 0x1e293b, 0, 0.615, 0);
  k.c(k.root, 0.092, 0.095, 0.07, 12, 0xeab308, 0, 0.065, 0); // kerah bawah
  return wrap('safety_bollard', k);
}

// ---------- 14. floor_hazard_strip (0.18 x 0.015 x 2.6, kuning) ----------
function floor_hazard_strip() {
  const k = makeKit('floor_hazard_strip');
  k.b(k.root, 0.18, 0.01, 2.6, 0xfacc15, 0, 0.005, 0);
  for (let i = 0; i < 16; i++) {
    k.b(k.root, 0.16, 0.006, 0.07, 0x111827, 0, 0.012, -1.20 + i * 0.16, { ry: 0.7 });
  }
  k.b(k.root, 0.18, 0.012, 0.04, 0x111827, 0, 0.006, -1.28);
  k.b(k.root, 0.18, 0.012, 0.04, 0x111827, 0, 0.006, 1.28);
  return wrap('floor_hazard_strip', k);
}

// ---------- 15. overhead_vent_duct (0.65 x 0.45 x 3.2, abu) ----------
// Melayang (FLOATING): duct di ketinggian, digantung rod ke pelat langit-langit.
function overhead_vent_duct() {
  const k = makeKit('overhead_vent_duct');
  const steel = 0x94a3b8, dark = 0x64748b, cy = 2.45;
  const metal = { metalness: 0.35, roughness: 0.55 };
  k.c(k.root, 0.22, 0.22, 3.05, 14, steel, 0, cy, 0, { rx: Math.PI / 2, ...metal });
  // flange sambungan + baut keliling
  for (const z of [-1.52, -0.52, 0.52, 1.52]) {
    k.c(k.root, 0.26, 0.26, 0.07, 14, dark, 0, cy, z, { rx: Math.PI / 2, ...metal });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      k.rock(k.root, 0.018, 0x334155, Math.cos(a) * 0.24, cy + Math.sin(a) * 0.24, z + 0.045);
    }
  }
  // rusuk spiral penguat + garis seam memanjang
  for (const z of [-1.15, -0.85, -0.15, 0.15, 0.85, 1.15]) {
    k.torus(k.root, 0.225, 0.012, dark, 0, cy, z);
  }
  k.b(k.root, 0.03, 0.02, 3.0, dark, 0, cy + 0.222, 0);
  // cabang turun + grille ventilasi di ujung depan
  k.c(k.root, 0.13, 0.13, 0.42, 10, steel, 0, cy - 0.36, 1.18, metal);
  k.c(k.root, 0.16, 0.19, 0.10, 10, dark, 0, cy - 0.60, 1.18, metal);
  for (let i = 0; i < 4; i++) {
    k.b(k.root, 0.26, 0.015, 0.035, 0x334155, 0, cy - 0.66, 1.09 + i * 0.06, { rx: 0.5 });
  }
  // panel akses + pegangan
  k.b(k.root, 0.02, 0.24, 0.34, dark, 0.222, cy, -0.9);
  k.b(k.root, 0.03, 0.03, 0.14, 0x334155, 0.24, cy, -0.9);
  // gantungan: strap keliling + rod + pelat langit-langit
  for (const z of [-1.2, 0, 1.2]) {
    k.torus(k.root, 0.235, 0.016, 0x334155, 0, cy, z);
    k.c(k.root, 0.016, 0.016, 0.62, 6, 0x475569, 0, cy + 0.52, z);
    k.b(k.root, 0.22, 0.035, 0.22, 0x475569, 0, cy + 0.85, z);
  }
  return wrap('overhead_vent_duct', k);
}

// ---------- 16. compressed_air_manifold (0.3 x 0.35 x 1.4, biru) ----------
// Animasi: jarum gauge berayun mengikuti tekanan.
function compressed_air_manifold() {
  const k = makeKit('compressed_air_manifold');
  const blue = 0x0284c7, brass = 0xd97706, cy = 0.17;
  // kaki dudukan saddle
  for (const z of [-0.5, 0.5]) {
    k.b(k.root, 0.24, 0.03, 0.16, 0x334155, 0, 0.015, z);
    k.b(k.root, 0.06, 0.10, 0.06, 0x334155, 0, 0.07, z);
  }
  // pipa utama + tutup ujung
  k.c(k.root, 0.09, 0.09, 1.30, 12, blue, 0, cy, 0, { rx: Math.PI / 2, metalness: 0.3, roughness: 0.55 });
  k.rock(k.root, 0.09, blue, 0, cy, -0.66, { sz: 0.5 });
  k.c(k.root, 0.105, 0.105, 0.06, 12, 0x0369a1, 0, cy, 0.66, { rx: Math.PI / 2 });
  // port keluar samping: kopler kuningan + katup bola bergagang merah
  for (const z of [-0.45, -0.15, 0.15]) {
    k.c(k.root, 0.032, 0.038, 0.12, 8, brass, 0.13, cy, z, { rz: Math.PI / 2, metalness: 0.5, roughness: 0.4 });
    k.c(k.root, 0.045, 0.045, 0.05, 8, 0x0369a1, 0.09, cy, z, { rz: Math.PI / 2 });
    k.b(k.root, 0.025, 0.025, 0.13, 0xdc2626, 0.10, cy + 0.075, z, { ry: z * 1.4 });
    k.c(k.root, 0.016, 0.016, 0.05, 6, 0x334155, 0.10, cy + 0.045, z);
  }
  // filter/regulator: mangkuk bening di bawah + knob atas
  k.c(k.root, 0.055, 0.04, 0.11, 10, 0xbae6fd, 0, 0.068, -0.60,
    { transparent: true, opacity: 0.45 });
  k.c(k.root, 0.06, 0.06, 0.045, 10, 0x334155, 0, 0.145, -0.60);
  k.c(k.root, 0.045, 0.05, 0.06, 10, 0x0f172a, 0, 0.29, -0.60);
  // katup buang bawah
  k.c(k.root, 0.018, 0.018, 0.07, 6, brass, 0, 0.05, 0.55);
  k.torus(k.root, 0.035, 0.01, 0xdc2626, 0, 0.035, 0.55, { rx: Math.PI / 2 });
  // gauge tekanan menghadap +x di ujung depan
  const gauge = k.group(k.root, 0.10, 0.26, 0.48);
  k.c(gauge, 0.02, 0.02, 0.10, 6, brass, -0.04, -0.05, 0, { rz: 0.5 });
  k.c(gauge, 0.088, 0.088, 0.045, 16, 0x0f172a, 0, 0, 0, { rz: Math.PI / 2 });
  k.c(gauge, 0.076, 0.076, 0.05, 16, 0xf8fafc, 0.004, 0, 0, { rz: Math.PI / 2 });
  for (let i = 0; i < 9; i++) {
    const a = -2.2 + i * 0.55;
    k.b(gauge, 0.008, 0.02, 0.008, i > 6 ? 0xdc2626 : 0x334155,
      0.032, Math.sin(a) * 0.058, Math.cos(a) * 0.058, { rx: -a });
  }
  const needle = k.group(gauge, 0.034, 0, 0);
  k.b(needle, 0.008, 0.062, 0.01, 0xdc2626, 0, 0.026, 0);
  k.c(gauge, 0.014, 0.014, 0.02, 8, 0x0f172a, 0.034, 0, 0, { rz: Math.PI / 2 });
  const seekTo = (t) => {
    needle.rotation.x = 0.55 + Math.sin(t * 2.1) * 0.38 + Math.sin(t * 5.7) * 0.05;
  };
  seekTo(0);
  return wrap('compressed_air_manifold', k, seekTo);
}

// ---------- 17. industrial_worktable (1.6 x 0.88 x 0.8, cokelat) ----------
function industrial_worktable() {
  const k = makeKit('industrial_worktable');
  const steel = 0x334155;
  for (const x of [-0.72, 0.72]) for (const z of [-0.32, 0.32]) {
    k.b(k.root, 0.07, 0.80, 0.07, steel, x, 0.40, z);
    k.b(k.root, 0.13, 0.03, 0.13, steel, x, 0.015, z);
  }
  for (const z of [-0.32, 0.32]) k.b(k.root, 1.44, 0.06, 0.05, steel, 0, 0.18, z);
  k.b(k.root, 1.40, 0.035, 0.62, 0x475569, 0, 0.24, 0); // rak bawah
  buildCardboard(k, k.root, 0.44, 0.30, 0.36, -0.42, 0.26, 0, 0xc98a3d, { label: false });
  k.c(k.root, 0.11, 0.11, 0.30, 10, 0x2563eb, 0.35, 0.41, 0); // ember di rak
  // daun meja kayu tebal + bibir belakang
  k.b(k.root, 1.6, 0.07, 0.8, 0x92400e, 0, 0.845, 0);
  k.b(k.root, 1.6, 0.025, 0.8, 0xa85a18, 0, 0.892, 0);
  k.b(k.root, 1.6, 0.09, 0.035, steel, 0, 0.93, -0.382);
  // unit laci bawah kanan
  k.b(k.root, 0.52, 0.52, 0.62, 0x475569, 0.46, 0.52, 0);
  for (const y of [0.66, 0.42]) {
    k.b(k.root, 0.46, 0.19, 0.02, 0x5b6b82, 0.46, y, 0.32);
    k.b(k.root, 0.20, 0.03, 0.035, 0x94a3b8, 0.46, y + 0.05, 0.34);
  }
  // ragum meja kiri: alas, rahang tetap/bergerak, sekrup + gagang, benda terjepit
  const vise = k.group(k.root, -0.58, 0.905, 0.18);
  vise.scale.setScalar(0.85);
  k.c(vise, 0.11, 0.13, 0.04, 10, steel, 0, 0.02, 0);
  k.b(vise, 0.30, 0.06, 0.11, 0x1d4ed8, 0, 0.07, 0);
  k.b(vise, 0.05, 0.14, 0.13, 0x1e40af, -0.13, 0.15, 0);
  k.b(vise, 0.05, 0.14, 0.13, 0x2563eb, 0.03, 0.15, 0);
  k.b(vise, 0.015, 0.10, 0.12, 0x94a3b8, -0.10, 0.17, 0, { metalness: 0.5, roughness: 0.4 });
  k.b(vise, 0.015, 0.10, 0.12, 0x94a3b8, 0.0, 0.17, 0, { metalness: 0.5, roughness: 0.4 });
  k.b(vise, 0.07, 0.11, 0.07, 0xd97706, -0.05, 0.185, 0); // balok terjepit
  k.c(vise, 0.022, 0.022, 0.20, 8, 0x94a3b8, 0.16, 0.09, 0, { rz: Math.PI / 2 });
  k.c(vise, 0.011, 0.011, 0.26, 6, 0x64748b, 0.26, 0.09, 0, { rx: Math.PI / 2 });
  k.rock(vise, 0.024, 0x0f172a, 0.26, 0.09, -0.14);
  k.rock(vise, 0.024, 0x0f172a, 0.26, 0.09, 0.14);
  // lampu kerja lengan artikulasi rendah
  k.c(k.root, 0.09, 0.11, 0.04, 10, steel, 0.66, 0.925, -0.26);
  k.c(k.root, 0.018, 0.018, 0.24, 6, steel, 0.61, 1.0, -0.26, { rz: 0.35 });
  k.c(k.root, 0.018, 0.018, 0.26, 6, steel, 0.44, 1.07, -0.26, { rz: 1.15 });
  k.cone(k.root, 0.10, 0.13, 10, 0x16a34a, 0.30, 1.03, -0.26, { rz: -0.9 });
  k.rock(k.root, 0.035, 0xfef9c3, 0.26, 1.0, -0.26,
    { emissive: 0xfde68a, emissiveIntensity: 1.1 });
  // perkakas di meja: kunci pas, obeng, nampan baut, blueprint
  k.b(k.root, 0.26, 0.015, 0.045, 0x94a3b8, -0.05, 0.912, 0.22, { ry: 0.4, metalness: 0.5, roughness: 0.4 });
  k.torus(k.root, 0.04, 0.014, 0x94a3b8, 0.08, 0.912, 0.27, { rx: Math.PI / 2 });
  k.c(k.root, 0.012, 0.012, 0.16, 6, 0xcbd5e1, 0.16, 0.912, 0.10, { rz: Math.PI / 2, ry: 0.3 });
  k.c(k.root, 0.026, 0.03, 0.10, 8, 0xdc2626, 0.27, 0.915, 0.065, { rz: Math.PI / 2, ry: 0.3 });
  k.b(k.root, 0.24, 0.03, 0.16, 0x64748b, -0.18, 0.92, -0.18);
  for (let i = 0; i < 6; i++) {
    k.c(k.root, 0.016, 0.016, 0.03, 6, 0x94a3b8,
      -0.25 + (i % 3) * 0.07, 0.945, -0.21 + Math.floor(i / 3) * 0.06);
  }
  k.b(k.root, 0.42, 0.008, 0.30, 0xf8fafc, 0.18, 0.91, -0.12, { ry: -0.08 });
  k.b(k.root, 0.34, 0.01, 0.03, 0x2563eb, 0.18, 0.915, -0.18, { ry: -0.08 });
  k.b(k.root, 0.20, 0.01, 0.16, 0x93c5fd, 0.14, 0.915, -0.06, { ry: -0.08 });
  return wrap('industrial_worktable', k);
}

// ---------- 18. quality_gauge_caliper (0.34 x 0.04 x 0.12, perak) ----------
// Animasi: rahang geser buka-tutup + batang kedalaman ikut bergerak.
function quality_gauge_caliper() {
  const k = makeKit('quality_gauge_caliper');
  const steel = { metalness: 0.55, roughness: 0.4 };
  // batang utama + skala
  k.b(k.root, 0.32, 0.012, 0.034, 0xcbd5e1, 0, 0.014, -0.02, steel);
  for (let i = 0; i < 13; i++) {
    k.b(k.root, 0.003, 0.014, i % 5 === 0 ? 0.02 : 0.011, 0x334155,
      -0.13 + i * 0.02, 0.016, -0.026);
  }
  // rahang tetap kiri: rahang luar (+z) + rahang dalam (-z), ujung meruncing
  k.b(k.root, 0.022, 0.014, 0.07, 0xb6c2d4, -0.155, 0.014, 0.008, steel);
  const tipF = k.c(k.root, 0.004, 0.013, 0.03, 4, 0xb6c2d4, -0.155, 0.014, 0.055,
    { rx: Math.PI / 2, ry: Math.PI / 4, ...steel });
  tipF.scale.set(1, 1, 0.55);
  k.b(k.root, 0.02, 0.014, 0.032, 0xb6c2d4, -0.155, 0.014, -0.046, steel);
  // --- slider bergerak ---
  const slider = k.group(k.root, -0.03, 0, 0);
  k.b(slider, 0.085, 0.026, 0.052, 0x334155, 0, 0.02, -0.02); // badan slider
  k.b(slider, 0.06, 0.012, 0.036, 0x0b3b4d, -0.005, 0.036, -0.02,
    { emissive: 0x06b6d4, emissiveIntensity: 0.5 }); // layar digital
  k.b(slider, 0.04, 0.014, 0.012, 0xa5f3fc, -0.005, 0.037, -0.02,
    { emissive: 0x67e8f9, emissiveIntensity: 0.8 });
  k.b(slider, 0.022, 0.014, 0.07, 0xcbd5e1, -0.045, 0.014, 0.008, steel); // rahang geser
  const tipS = k.c(slider, 0.004, 0.013, 0.03, 4, 0xcbd5e1, -0.045, 0.014, 0.055,
    { rx: Math.PI / 2, ry: Math.PI / 4, ...steel });
  tipS.scale.set(1, 1, 0.55);
  k.b(slider, 0.02, 0.014, 0.032, 0xcbd5e1, -0.045, 0.014, -0.046, steel);
  k.c(slider, 0.018, 0.018, 0.016, 10, 0x64748b, 0.028, 0.012, 0.012); // roda ibu jari
  k.c(slider, 0.011, 0.011, 0.016, 8, 0x0f172a, 0.032, 0.034, -0.038); // sekrup kunci
  k.b(slider, 0.16, 0.006, 0.012, 0x94a3b8, 0.12, 0.01, -0.02, steel); // batang kedalaman
  const seekTo = (t) => {
    slider.position.x = -0.03 + smooth((Math.sin(t * 1.4 - Math.PI / 2) + 1) / 2) * 0.075;
  };
  seekTo(0);
  return wrap('quality_gauge_caliper', k, seekTo);
}

export const DETAIL_EXTRA_A = {
  raw_pellet_hopper,
  metal_ingot_stack,
  sheet_metal_coil,
  stamped_part_blank,
  molded_housing_part,
  finished_product_unit,
  cardboard_shipping_box,
  wooden_pallet,
  plastic_tote_bin,
  pallet_rack_bay,
  forklift_vehicle,
  control_console_desk,
  safety_bollard,
  floor_hazard_strip,
  overhead_vent_duct,
  compressed_air_manifold,
  industrial_worktable,
  quality_gauge_caliper,
};
