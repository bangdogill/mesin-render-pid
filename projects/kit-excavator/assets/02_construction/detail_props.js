// 02_construction/detail_props.js
// Builder pengganti detail untuk 23 props lokasi konstruksi (Tahap B kit final).
// Orisinal prosedural, faceted flat-shaded, tanah y=0, bbox native kurang lebih
// sama seperti builder lama di index.js, warna identitas dipertahankan.
// Animasi seek(t) hanya untuk gerak kerja fisik; sisanya NOOP_SEEK (statis jujur).
// Deterministik: fungsi murni dari t (detik), loop mulus.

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

// ---------- kerangka umum ----------

function asset(id) {
  const root = new THREE.Group();
  root.name = id;
  root.userData = { assetId: id, module: '02_construction', category: 'site_prop' };
  return { id, module: '02_construction', category: 'site_prop', root, seekTo: NOOP_SEEK };
}

// Helper bangun dengan seed deterministik per aset.
function helpers(id) {
  let n = 0;
  const base = hashString(id);
  const seed = () => base + (++n) * 13;
  const place = (p, m, x, y, z, rx, ry, rz) => {
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    p.add(m);
    return m;
  };
  const MATTE = { roughness: 0.92, metalness: 0.04 };
  return {
    seed,
    group(p, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
      const g = new THREE.Group();
      return place(p, g, x, y, z, rx, ry, rz);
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
      return place(p, makeFacetedMesh(new THREE.TorusGeometry(R, t, 6, 16, arc), c,
        { seed: seed(), ...MATTE, ...rest }), x, y, z, rx, ry, rz);
    },
    // Pipa/batang lurus antara dua titik.
    tube(p, ax, ay, az, bx, by, bz, r, c, o = {}) {
      const a = new THREE.Vector3(ax, ay, az);
      const b = new THREE.Vector3(bx, by, bz);
      const len = a.distanceTo(b);
      const m = facetedCylinder(r, r, len, 7, c, { seed: seed(), ...MATTE, ...o });
      m.position.copy(a).add(b).multiplyScalar(0.5);
      m.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
      p.add(m);
      return m;
    },
  };
}

const STEEL = { roughness: 0.55, metalness: 0.35 };
const DARK = 0x1e293b;
const smooth = (a, b, x) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};

// Roda berban: ban + velg + jari-jari, sumbu x.
function wheel(h, p, r, w, x, y, z, tire = 0x14181f, hub = 0x94a3b8) {
  const g = h.group(p, x, y, z);
  h.cyl(g, r, r, w, 12, tire, 0, 0, 0, 0, 0, Math.PI / 2);
  h.cyl(g, r * 0.52, r * 0.52, w * 1.04, 10, hub, 0, 0, 0, 0, 0, Math.PI / 2, STEEL);
  for (let i = 0; i < 3; i++) {
    h.box(g, w * 1.1, r * 1.72, r * 0.2, hub, 0, 0, 0, (i * Math.PI) / 3, 0, 0, STEEL);
  }
  h.cyl(g, r * 0.18, r * 0.18, w * 1.3, 8, 0x334155, 0, 0, 0, 0, 0, Math.PI / 2, STEEL);
  return g;
}

// Roda caster kecil: plat putar + garpu + roda.
function caster(h, p, x, z, ry = 0, r = 0.055) {
  const g = h.group(p, x, 0, z, 0, ry, 0);
  h.box(g, 0.09, 0.02, 0.09, 0x64748b, 0, r * 2 + 0.03, 0, 0, 0, 0, STEEL);
  for (const sx of [-1, 1]) {
    h.box(g, 0.015, r * 1.5, 0.07, 0x64748b, sx * 0.032, r + 0.01, 0.015, 0, 0, 0, STEEL);
  }
  wheel(h, g, r, 0.045, 0, r, 0.015);
  return g;
}

// ---------- 23 builder ----------

function blueprint_table() {
  const a = asset('blueprint_table');
  const h = helpers(a.id);
  const WOOD = 0xd97706, WOOD_D = 0x78350f;
  // Kaki: depan lebih pendek mengikuti kemiringan papan.
  for (const sx of [-1, 1]) {
    h.box(a.root, 0.07, 0.84, 0.07, WOOD_D, sx * 0.55, 0.42, 0.34);
    h.box(a.root, 0.07, 0.99, 0.07, WOOD_D, sx * 0.55, 0.495, -0.34);
    h.box(a.root, 0.05, 0.05, 0.62, WOOD_D, sx * 0.55, 0.28, 0); // palang samping
    h.box(a.root, 0.1, 0.03, 0.1, DARK, sx * 0.55, 0.015, 0.34); // sepatu kaki
    h.box(a.root, 0.1, 0.03, 0.1, DARK, sx * 0.55, 0.015, -0.34);
  }
  h.box(a.root, 1.04, 0.05, 0.05, WOOD_D, 0, 0.28, -0.34); // palang belakang
  // Rak bawah + gulungan gambar cadangan.
  h.box(a.root, 1.1, 0.035, 0.68, WOOD, 0, 0.31, 0);
  for (let i = 0; i < 3; i++) {
    h.cyl(a.root, 0.04, 0.04, 0.85, 9, i === 1 ? 0x93c5fd : 0xf1f5f9,
      -0.05 + i * 0.05, 0.37 + (i === 1 ? 0.06 : 0), -0.16 + i * 0.13, 0, 0, Math.PI / 2);
  }
  h.box(a.root, 0.34, 0.09, 0.26, 0x475569, 0.32, 0.375, 0.14); // kotak alat di rak
  // Papan miring + lembar blueprint bergaris denah.
  const top = h.group(a.root, 0, 0.915, 0, 0.18, 0, 0);
  h.box(top, 1.3, 0.06, 0.85, WOOD, 0, 0, 0);
  h.box(top, 1.3, 0.045, 0.04, WOOD_D, 0, 0.045, 0.42); // bibir penahan kertas
  h.box(top, 1.06, 0.015, 0.68, 0x1d4ed8, -0.04, 0.04, 0);
  const LINE = 0xdbeafe;
  // Bingkai + denah ruangan (garis putih tipis di atas lembar).
  h.box(top, 0.98, 0.006, 0.02, LINE, -0.04, 0.05, -0.29);
  h.box(top, 0.98, 0.006, 0.02, LINE, -0.04, 0.05, 0.29);
  h.box(top, 0.02, 0.006, 0.58, LINE, -0.53, 0.05, 0);
  h.box(top, 0.02, 0.006, 0.58, LINE, 0.45, 0.05, 0);
  h.box(top, 0.02, 0.006, 0.58, LINE, -0.12, 0.05, 0); // dinding dalam
  h.box(top, 0.55, 0.006, 0.02, LINE, -0.26, 0.05, 0.02);
  h.box(top, 0.34, 0.006, 0.02, LINE, 0.28, 0.05, -0.08);
  h.cyl(top, 0.09, 0.09, 0.006, 14, LINE, 0.28, 0.05, 0.14); // lingkaran detail
  h.cyl(top, 0.07, 0.07, 0.008, 14, 0x1d4ed8, 0.28, 0.05, 0.14);
  // Penggaris segitiga, pensil, gulungan di tepi papan.
  h.box(top, 0.3, 0.008, 0.035, 0xfacc15, -0.3, 0.055, 0.22, 0, 0.3, 0);
  h.box(top, 0.24, 0.008, 0.035, 0xfacc15, -0.36, 0.055, 0.13, 0, -0.9, 0);
  h.cyl(top, 0.012, 0.012, 0.24, 6, 0xf97316, 0.18, 0.06, 0.26, 0, 0.5, Math.PI / 2);
  h.cone(top, 0.012, 0.04, 6, 0xfde68a, 0.3, 0.06, 0.315, 0, 0, -Math.PI / 2);
  h.cyl(top, 0.045, 0.045, 0.7, 10, 0xf1f5f9, 0.58, 0.07, 0, Math.PI / 2, 0, 0);
  h.cyl(top, 0.046, 0.046, 0.05, 10, 0xdc2626, 0.58, 0.07, 0, Math.PI / 2, 0, 0); // karet pengikat
  return a;
}

function survey_transit_tripod() {
  const a = asset('survey_transit_tripod');
  const h = helpers(a.id);
  const LEG = 0xfacc15;
  for (let i = 0; i < 3; i++) {
    const ang = (i * Math.PI * 2) / 3 + 0.5;
    const cx = Math.cos(ang), sz = Math.sin(ang);
    const top = [cx * 0.07, 1.14, sz * 0.07];
    const mid = [cx * 0.24, 0.58, sz * 0.24];
    const foot = [cx * 0.4, 0.05, sz * 0.4];
    h.tube(a.root, ...top, ...mid, 0.032, LEG); // kaki atas
    h.tube(a.root, ...mid, ...foot, 0.024, 0xeab308); // kaki teleskopik bawah
    h.box(a.root, 0.09, 0.09, 0.09, DARK, ...mid, 0, -ang, 0); // klem pengunci
    h.cone(a.root, 0.035, 0.1, 7, 0x475569, cx * 0.41, 0.05, sz * 0.41, Math.PI, 0, 0, STEEL); // paku kaki
    h.box(a.root, 0.1, 0.12, 0.05, DARK, cx * 0.09, 1.16, sz * 0.09, 0, -ang, 0); // engsel kepala
  }
  h.cyl(a.root, 0.13, 0.15, 0.06, 10, 0x334155, 0, 1.2, 0, 0, 0, 0, STEEL); // plat kepala
  h.cyl(a.root, 0.1, 0.11, 0.05, 10, 0xf97316, 0, 1.255, 0); // tribrach
  for (let i = 0; i < 3; i++) {
    const ang = (i * Math.PI * 2) / 3;
    h.cyl(a.root, 0.022, 0.022, 0.045, 7, DARK, Math.cos(ang) * 0.085, 1.24, Math.sin(ang) * 0.085);
  }
  // Instrumen berputar memindai.
  const head = h.group(a.root, 0, 1.28, 0);
  h.cyl(head, 0.085, 0.095, 0.07, 10, 0xea580c, 0, 0.035, 0);
  for (const sx of [-1, 1]) {
    h.box(head, 0.035, 0.17, 0.11, 0xf97316, sx * 0.085, 0.13, 0); // standar penyangga scope
    h.cyl(head, 0.028, 0.028, 0.04, 8, DARK, sx * 0.115, 0.19, 0, 0, 0, Math.PI / 2); // knob
  }
  const scope = h.group(head, 0, 0.19, 0);
  h.box(scope, 0.11, 0.11, 0.2, 0xf97316, 0, 0, -0.02);
  h.cyl(scope, 0.052, 0.058, 0.22, 10, 0xea580c, 0, 0, 0.12, Math.PI / 2, 0, 0); // tabung lensa
  h.cyl(scope, 0.046, 0.046, 0.02, 10, 0x0f172a, 0, 0, 0.235, Math.PI / 2, 0, 0);
  h.cyl(scope, 0.034, 0.034, 0.012, 10, 0x38bdf8, 0, 0, 0.242, Math.PI / 2, 0, 0,
    { roughness: 0.2, metalness: 0.2 }); // kaca lensa
  h.cyl(scope, 0.026, 0.032, 0.09, 8, DARK, 0, 0, -0.16, Math.PI / 2, 0, 0); // eyepiece
  h.box(scope, 0.03, 0.035, 0.16, DARK, 0, 0.085, 0); // gagang atas
  h.cyl(head, 0.02, 0.02, 0.09, 7, 0xa3e635, 0, 0.085, 0.07, 0, 0, Math.PI / 2); // nivo tabung
  a.seekTo = (t) => {
    head.rotation.y = Math.sin(t * 0.45) * 0.95;
    scope.rotation.x = Math.sin(t * 0.7 + 1.2) * 0.09;
  };
  a.seekTo(0);
  return a;
}

function cement_bag_pallet() {
  const a = asset('cement_bag_pallet');
  const h = helpers(a.id);
  const WOOD = 0xb45309, WOOD_D = 0x92400e;
  // Palet kayu berpalang: papan atas, balok, papan bawah.
  for (let i = 0; i < 5; i++) {
    h.box(a.root, 1.1, 0.028, 0.15, i % 2 ? WOOD : 0xc2610f, 0, 0.126, -0.46 + i * 0.23);
  }
  for (const bx of [-0.46, 0, 0.46]) {
    for (const bz of [-0.46, 0, 0.46]) {
      h.box(a.root, 0.14, 0.09, 0.14, WOOD_D, bx, 0.067, bz);
    }
  }
  for (let i = 0; i < 3; i++) {
    h.box(a.root, 1.1, 0.024, 0.15, WOOD_D, 0, 0.012, -0.46 + i * 0.46);
  }
  // Karung semen per karung, 4 lapis selang-seling arah.
  const rng = mulberry32(hashString(a.id));
  const BAG = [0xd6d3d1, 0xcfc9c2, 0xddd8d2, 0xcac2b8];
  const LABEL = [0x2563eb, 0xdc2626, 0x15803d, 0x2563eb];
  for (let layer = 0; layer < 4; layer++) {
    const y = 0.14 + 0.065 + layer * 0.13;
    const rot = layer % 2 === 0;
    for (let i = 0; i < 2; i++) {
      for (let j = 0; j < 3; j++) {
        const u = -0.27 + i * 0.54, v = -0.36 + j * 0.36;
        const x = rot ? u : v, z = rot ? v : u;
        const g = h.group(a.root, x + (rng() - 0.5) * 0.016, y, z + (rng() - 0.5) * 0.016,
          0, (rot ? 0 : Math.PI / 2) + (rng() - 0.5) * 0.04, 0);
        h.box(g, 0.52, 0.13, 0.34, BAG[(layer + i + j) % 4], 0, 0, 0, 0, 0, 0,
          { jitter: 0.009, lockAxes: 'y' });
        h.box(g, 0.3, 0.008, 0.16, LABEL[(layer + j) % 4], -0.04, 0.066, 0); // label merek
        h.box(g, 0.52, 0.02, 0.035, 0xa8a29e, 0, 0.045, 0.155); // lipatan jahitan
        h.box(g, 0.1, 0.008, 0.05, 0x78716c, 0.16, 0.066, 0.08); // cap berat
      }
    }
  }
  return a;
}

function rebar_bundle() {
  const a = asset('rebar_bundle');
  const h = helpers(a.id);
  for (const sx of [-0.8, 0.8]) {
    h.box(a.root, 0.13, 0.07, 0.44, 0x92400e, sx, 0.035, 0); // ganjal kayu
  }
  const RUST = [0x7f1d1d, 0x8a3324, 0x7c2d12, 0x991b1b];
  const rows = [[5, 0.095], [4, 0.137], [3, 0.179]];
  let k = 0;
  for (const [count, y] of rows) {
    for (let i = 0; i < count; i++) {
      const z = (i - (count - 1) / 2) * 0.05;
      const len = 2.34 + ((k * 37) % 5) * 0.025;
      const xoff = ((k * 53) % 5 - 2) * 0.018;
      h.cyl(a.root, 0.023, 0.023, len, 7, RUST[k % 4], xoff, y, z, 0, 0, Math.PI / 2, STEEL);
      h.cyl(a.root, 0.019, 0.019, 0.012, 7, 0xcbd5e1, xoff + len / 2, y, z, 0, 0, Math.PI / 2, STEEL); // ujung potong
      k++;
    }
  }
  // Kawat pengikat melingkari ikatan.
  for (const sx of [-0.8, 0.8]) {
    h.box(a.root, 0.025, 0.012, 0.32, 0x334155, sx, 0.212, 0, 0, 0, 0, STEEL);
    h.box(a.root, 0.025, 0.012, 0.32, 0x334155, sx, 0.062, 0, 0, 0, 0, STEEL);
    for (const sz of [-1, 1]) {
      h.box(a.root, 0.025, 0.16, 0.012, 0x334155, sx, 0.137, sz * 0.155, 0, 0, 0, STEEL);
    }
    h.torus(a.root, 0.035, 0.008, 0x475569, sx, 0.24, 0.1, 0, Math.PI / 2, 0, STEEL); // simpul kawat
  }
  // Dua batang atas ujungnya tertekuk (stirrup sisa).
  h.tube(a.root, 1.05, 0.179, -0.05, 1.28, 0.3, -0.05, 0.02, 0x991b1b, STEEL);
  h.tube(a.root, 1.02, 0.179, 0.05, 1.22, 0.27, 0.05, 0.02, 0x7f1d1d, STEEL);
  return a;
}

function wheelbarrow() {
  const a = asset('wheelbarrow');
  const h = helpers(a.id);
  const BLUE = 0x2563eb, BLUE_D = 0x1e40af;
  wheel(h, a.root, 0.18, 0.09, 0, 0.18, 0.52);
  h.cyl(a.root, 0.03, 0.03, 0.24, 8, 0x475569, 0, 0.18, 0.52, 0, 0, Math.PI / 2, STEEL); // as roda
  // Kelompok tuang berporos di as roda.
  const tip = h.group(a.root, 0, 0.18, 0.52);
  // Bak trapesium terbuka: dasar sempit + 4 dinding miring + bibir.
  h.box(tip, 0.46, 0.04, 0.62, BLUE_D, 0, 0.26, -0.42);
  for (const sx of [-1, 1]) {
    h.box(tip, 0.04, 0.36, 0.74, BLUE, sx * 0.29, 0.42, -0.42, 0, 0, -sx * 0.32);
    h.box(tip, 0.055, 0.04, 0.84, BLUE_D, sx * 0.365, 0.6, -0.42); // bibir samping
    h.box(tip, 0.03, 0.05, 0.6, BLUE_D, sx * 0.335, 0.44, -0.42, 0, 0, -sx * 0.32); // rusuk penguat
  }
  h.box(tip, 0.62, 0.36, 0.04, BLUE, 0, 0.42, -0.09, -0.35, 0, 0); // dinding depan
  h.box(tip, 0.62, 0.36, 0.04, BLUE, 0, 0.42, -0.75, 0.3, 0, 0); // dinding belakang
  h.box(tip, 0.74, 0.04, 0.055, BLUE_D, 0, 0.6, -0.015); // bibir depan
  h.box(tip, 0.74, 0.04, 0.055, BLUE_D, 0, 0.6, -0.825); // bibir belakang
  // Muatan kerikil.
  const load = h.group(tip, 0, 0.5, -0.42);
  h.rock(load, 0.3, 0x8a8f98, 0, 0, 0, { scaleX: 1.05, scaleY: 0.42, scaleZ: 1.25 });
  h.rock(load, 0.11, 0x78716c, -0.14, 0.06, 0.12, { scaleY: 0.6 });
  h.rock(load, 0.09, 0xa8a29e, 0.15, 0.05, -0.14, { scaleY: 0.6 });
  h.rock(load, 0.08, 0x6b7280, 0.05, 0.08, 0.02, { scaleY: 0.6 });
  // Garpu roda, rangka bawah, kaki, gagang.
  for (const sx of [-1, 1]) {
    h.tube(tip, sx * 0.09, 0, 0, sx * 0.23, 0.3, -0.34, 0.026, 0x334155, STEEL);
    h.tube(tip, sx * 0.23, 0.24, -0.68, sx * 0.27, 0.32, -1.24, 0.026, 0x92400e); // gagang kayu
    h.cyl(tip, 0.032, 0.032, 0.17, 8, DARK, sx * 0.27, 0.325, -1.28, Math.PI / 2 - 0.14, 0, 0); // grip
    h.tube(tip, sx * 0.23, 0.26, -0.72, sx * 0.26, -0.15, -0.84, 0.024, 0x334155, STEEL); // kaki
    h.box(tip, 0.11, 0.03, 0.13, 0x334155, sx * 0.26, -0.165, -0.85, 0, 0, 0, STEEL); // tapak kaki
  }
  h.tube(tip, -0.26, -0.02, -0.8, 0.26, -0.02, -0.8, 0.018, 0x334155, STEEL); // palang kaki
  // Siklus tuang 7 detik: diam -> miring -> tahan -> kembali.
  a.seekTo = (t) => {
    const p = ((t % 7) + 7) % 7 / 7;
    const ang = 0.6 * (smooth(0.3, 0.44, p) - smooth(0.64, 0.8, p));
    tip.rotation.x = ang;
    load.position.z = -0.42 + ang * 0.22;
    load.position.y = 0.5 - ang * 0.12;
  };
  a.seekTo(0);
  return a;
}

function portable_generator() {
  const a = asset('portable_generator');
  const h = helpers(a.id);
  const RED = 0xdc2626, FRAME = 0x991b1b;
  // Rangka pipa pelindung.
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      h.tube(a.root, sx * 0.34, 0.12, sz * 0.24, sx * 0.34, 0.62, sz * 0.24, 0.026, FRAME, STEEL);
    }
    h.tube(a.root, sx * 0.34, 0.62, -0.24, sx * 0.34, 0.62, 0.24, 0.026, FRAME, STEEL);
    h.tube(a.root, sx * 0.34, 0.12, -0.24, sx * 0.34, 0.12, 0.24, 0.026, FRAME, STEEL);
    h.tube(a.root, sx * 0.34, 0.37, -0.24, sx * 0.34, 0.37, 0.24, 0.02, FRAME, STEEL);
  }
  for (const sz of [-1, 1]) {
    h.tube(a.root, -0.34, 0.62, sz * 0.24, 0.34, 0.62, sz * 0.24, 0.026, FRAME, STEEL);
    h.tube(a.root, -0.34, 0.12, sz * 0.24, 0.34, 0.12, sz * 0.24, 0.026, FRAME, STEEL);
  }
  h.cyl(a.root, 0.035, 0.035, 0.34, 8, DARK, 0, 0.665, 0, 0, 0, Math.PI / 2); // grip angkat atas
  // Roda belakang + kaki karet depan.
  wheel(h, a.root, 0.11, 0.06, -0.39, 0.11, -0.17);
  wheel(h, a.root, 0.11, 0.06, 0.39, 0.11, -0.17);
  for (const sx of [-1, 1]) {
    h.cyl(a.root, 0.045, 0.055, 0.12, 8, DARK, sx * 0.3, 0.06, 0.2);
  }
  // Mesin bergetar halus di dalam rangka.
  const vib = h.group(a.root, 0, 0, 0);
  h.box(vib, 0.52, 0.34, 0.4, 0x374151, -0.04, 0.33, -0.02); // blok mesin
  for (let i = 0; i < 4; i++) {
    h.box(vib, 0.4, 0.025, 0.34, 0x1f2937, -0.04, 0.42 + i * 0.045, -0.02); // sirip pendingin
  }
  h.cyl(vib, 0.13, 0.13, 0.07, 10, 0x4b5563, -0.33, 0.36, -0.02, 0, 0, Math.PI / 2); // recoil starter
  h.cyl(vib, 0.05, 0.05, 0.09, 8, DARK, -0.36, 0.36, -0.02, 0, 0, Math.PI / 2);
  h.box(vib, 0.54, 0.15, 0.38, RED, -0.04, 0.575, -0.02); // tangki bahan bakar
  h.cyl(vib, 0.05, 0.055, 0.045, 9, DARK, -0.16, 0.67, -0.02); // tutup tangki
  h.box(vib, 0.16, 0.2, 0.26, 0x111827, 0.24, 0.36, -0.14); // kotak filter udara
  h.cyl(vib, 0.07, 0.07, 0.3, 9, 0x9ca3af, 0.1, 0.44, -0.26, 0, 0, Math.PI / 2, STEEL); // knalpot
  h.cyl(vib, 0.028, 0.028, 0.12, 7, 0x6b7280, 0.28, 0.44, -0.26, 0, 0, Math.PI / 2, STEEL);
  // Panel soket depan.
  const panel = h.group(a.root, 0.02, 0.4, 0.245);
  h.box(panel, 0.58, 0.36, 0.045, 0x111827, 0, 0, 0);
  h.box(panel, 0.5, 0.06, 0.012, RED, 0, 0.13, 0.028); // strip merek
  for (const sx of [-0.15, 0.02]) {
    h.box(panel, 0.11, 0.11, 0.03, 0xf8fafc, sx, -0.04, 0.03); // soket AC
    h.box(panel, 0.045, 0.06, 0.014, DARK, sx, -0.04, 0.048);
  }
  h.cyl(panel, 0.045, 0.045, 0.03, 10, 0xf8fafc, 0.19, 0.02, 0.03, Math.PI / 2, 0, 0); // voltmeter
  h.cyl(panel, 0.033, 0.033, 0.014, 10, 0x38bdf8, 0.19, 0.02, 0.045, Math.PI / 2, 0, 0);
  h.box(panel, 0.05, 0.08, 0.035, RED, 0.19, -0.1, 0.03); // saklar utama
  h.cyl(panel, 0.02, 0.02, 0.03, 7, 0xfacc15, -0.24, -0.12, 0.03, Math.PI / 2, 0, 0); // terminal ground
  a.seekTo = (t) => {
    vib.position.y = Math.sin(t * 42) * 0.004;
    vib.position.x = Math.cos(t * 37) * 0.003;
    panel.position.y = 0.4 + Math.sin(t * 42 + 0.6) * 0.002;
  };
  a.seekTo(0);
  return a;
}

function floodlight_tower() {
  const a = asset('floodlight_tower');
  const h = helpers(a.id);
  const AMBER = 0xf59e0b, AMBER_D = 0xd97706;
  // Trailer: dek, boks generator, roda, hitch, outrigger.
  h.box(a.root, 0.8, 0.09, 1.15, 0x475569, 0, 0.46, 0, 0, 0, 0, STEEL);
  h.box(a.root, 0.68, 0.44, 0.82, AMBER, 0, 0.73, 0.08);
  h.box(a.root, 0.7, 0.05, 0.84, AMBER_D, 0, 0.97, 0.08); // tutup atas
  for (const sx of [-1, 1]) {
    h.box(a.root, 0.02, 0.3, 0.6, AMBER_D, sx * 0.35, 0.72, 0.08); // pintu samping
    for (let i = 0; i < 4; i++) {
      h.box(a.root, 0.014, 0.025, 0.44, 0x92400e, sx * 0.365, 0.6 + i * 0.07, 0.08); // kisi ventilasi
    }
    wheel(h, a.root, 0.26, 0.13, sx * 0.46, 0.26, -0.12);
    h.box(a.root, 0.16, 0.04, 0.62, 0x334155, sx * 0.46, 0.56, -0.12, 0, 0, 0, STEEL); // spatbor
    // Outrigger menyamping dengan tapak.
    h.tube(a.root, sx * 0.35, 0.44, 0.42, sx * 0.78, 0.1, 0.42, 0.03, 0x475569, STEEL);
    h.tube(a.root, sx * 0.35, 0.44, -0.42, sx * 0.78, 0.1, -0.42, 0.03, 0x475569, STEEL);
    h.box(a.root, 0.18, 0.035, 0.18, 0x334155, sx * 0.8, 0.02, 0.42, 0, 0, 0, STEEL);
    h.box(a.root, 0.18, 0.035, 0.18, 0x334155, sx * 0.8, 0.02, -0.42, 0, 0, 0, STEEL);
  }
  h.box(a.root, 0.4, 0.26, 0.03, 0x111827, 0, 0.72, 0.5); // panel kontrol belakang hitch
  h.cyl(a.root, 0.035, 0.035, 0.03, 8, 0x22c55e, -0.1, 0.78, 0.52, Math.PI / 2, 0, 0);
  h.box(a.root, 0.06, 0.09, 0.03, 0xdc2626, 0.1, 0.7, 0.52);
  // Hitch A-frame + roda joki.
  h.tube(a.root, -0.32, 0.44, 0.55, 0, 0.38, 1.08, 0.032, 0x475569, STEEL);
  h.tube(a.root, 0.32, 0.44, 0.55, 0, 0.38, 1.08, 0.032, 0x475569, STEEL);
  h.box(a.root, 0.12, 0.09, 0.2, 0x334155, 0, 0.38, 1.12, 0, 0, 0, STEEL); // coupler
  h.tube(a.root, 0.14, 0.5, 0.82, 0.14, 0.14, 0.82, 0.024, 0x64748b, STEEL);
  wheel(h, a.root, 0.09, 0.05, 0.14, 0.09, 0.82);
  // Mast teleskopik 3 tingkat + winch + kabel.
  const MZ = -0.28;
  h.box(a.root, 0.3, 0.34, 0.3, AMBER_D, 0, 0.66, MZ); // dudukan mast
  h.cyl(a.root, 0.058, 0.066, 1.05, 9, 0x94a3b8, 0, 1.32, MZ, 0, 0, 0, STEEL);
  h.cyl(a.root, 0.047, 0.047, 0.95, 9, 0xaab6c4, 0, 2.05, MZ, 0, 0, 0, STEEL);
  h.cyl(a.root, 0.037, 0.037, 0.85, 9, 0xc3ccd8, 0, 2.62, MZ, 0, 0, 0, STEEL);
  for (const y of [1.82, 2.48]) {
    h.cyl(a.root, 0.068, 0.068, 0.09, 9, 0x475569, 0, y, MZ, 0, 0, 0, STEEL); // klem tingkat
  }
  h.cyl(a.root, 0.075, 0.075, 0.1, 10, 0x334155, 0.17, 1.05, MZ, 0, 0, Math.PI / 2, STEEL); // drum winch
  h.tube(a.root, 0.23, 1.05, MZ, 0.23, 0.88, MZ + 0.1, 0.016, 0x334155, STEEL); // engkol
  h.cyl(a.root, 0.008, 0.008, 1.9, 5, DARK, 0.075, 2.0, MZ); // kabel baja
  h.tube(a.root, 0, 0.95, MZ, 0.3, 0.5, -0.5, 0.02, 0x475569, STEEL); // penopang mast
  h.tube(a.root, 0, 0.95, MZ, -0.3, 0.5, -0.5, 0.02, 0x475569, STEEL);
  // Kepala 4 lampu menyapu perlahan.
  const head = h.group(a.root, 0, 3.02, MZ);
  h.box(head, 0.84, 0.055, 0.055, 0x334155, 0, 0, 0, 0, 0, 0, STEEL); // palang lampu
  h.box(head, 0.12, 0.14, 0.12, 0x475569, 0, -0.06, 0, 0, 0, 0, STEEL);
  for (let i = 0; i < 4; i++) {
    const x = -0.315 + i * 0.21;
    const lamp = h.group(head, x, 0.02, 0.03, 0.38, (i - 1.5) * 0.22, 0);
    h.box(lamp, 0.17, 0.19, 0.11, 0x1f2937, 0, 0, 0); // rumah lampu
    h.box(lamp, 0.145, 0.165, 0.02, 0xfef08a, 0, 0, 0.06, 0, 0, 0,
      { emissive: 0xfde68a, emissiveIntensity: 0.9, roughness: 0.4 }); // lensa menyala
    h.box(lamp, 0.19, 0.03, 0.13, 0x111827, 0, 0.11, 0.01); // tudung atas
    h.tube(lamp, -0.1, -0.1, -0.02, 0.1, -0.1, -0.02, 0.014, 0x475569, STEEL); // yoke
  }
  a.seekTo = (t) => {
    head.rotation.y = Math.sin(t * 0.4) * 0.55;
    head.rotation.x = Math.sin(t * 0.27 + 0.8) * 0.04;
  };
  a.seekTo(0);
  return a;
}

function traffic_cone() {
  const a = asset('traffic_cone');
  const h = helpers(a.id);
  h.box(a.root, 0.37, 0.045, 0.37, DARK, 0, 0.023, 0, 0, 0.12, 0); // alas karet
  h.box(a.root, 0.3, 0.03, 0.3, 0xea580c, 0, 0.055, 0, 0, 0.12, 0);
  h.cyl(a.root, 0.04, 0.155, 0.54, 11, 0xf97316, 0, 0.33, 0, 0, 0, 0, { jitter: 0.004 });
  h.cyl(a.root, 0.163, 0.17, 0.05, 11, 0xea580c, 0, 0.09, 0); // kerah dasar
  // Strip reflektif putih mengikuti kemiringan kerucut.
  h.cyl(a.root, 0.094, 0.119, 0.13, 11, 0xf8fafc, 0, 0.31, 0, 0, 0, 0, { roughness: 0.5 });
  h.cyl(a.root, 0.06, 0.076, 0.07, 11, 0xf8fafc, 0, 0.475, 0, 0, 0, 0, { roughness: 0.5 });
  h.torus(a.root, 0.04, 0.012, 0xea580c, 0, 0.6, 0, Math.PI / 2, 0, 0); // bibir atas
  h.cyl(a.root, 0.031, 0.031, 0.012, 9, 0x7c2d12, 0, 0.598, 0); // lubang atas
  return a;
}

function safety_barrier() {
  const a = asset('safety_barrier');
  const h = helpers(a.id);
  const OR = 0xf97316, OR_D = 0xea580c;
  h.box(a.root, 1.62, 0.07, 0.46, OR_D, 0, 0.035, 0); // flens dasar
  for (const sx of [-0.6, 0.6]) {
    h.box(a.root, 0.24, 0.045, 0.56, OR_D, sx, 0.023, 0); // kaki melebar
  }
  // Badan trapesium: panel miring bawah + badan atas + tutup membulat.
  h.box(a.root, 1.58, 0.36, 0.045, OR, 0, 0.24, 0.155, -0.42, 0, 0);
  h.box(a.root, 1.58, 0.36, 0.045, OR, 0, 0.24, -0.155, 0.42, 0, 0);
  h.box(a.root, 1.58, 0.4, 0.2, OR, 0, 0.57, 0);
  const cap = h.cyl(a.root, 0.1, 0.1, 1.58, 10, OR, 0, 0.77, 0, 0, 0, Math.PI / 2);
  cap.scale.set(1, 1, 0.62); // tutup atas pipih mengikuti lebar badan
  for (const sx of [-1, 1]) {
    h.box(a.root, 0.045, 0.62, 0.3, OR_D, sx * 0.79, 0.42, 0, 0, 0, sx * 0.1); // tutup ujung
    h.torus(a.root, 0.07, 0.02, OR_D, sx * 0.84, 0.55, 0, 0, Math.PI / 2, 0); // kait sambung antar-barrier
  }
  // Rusuk vertikal depan-belakang.
  for (let i = 0; i < 7; i++) {
    const x = -0.66 + i * 0.22;
    h.box(a.root, 0.06, 0.36, 0.03, OR_D, x, 0.57, 0.11);
    h.box(a.root, 0.06, 0.36, 0.03, OR_D, x, 0.57, -0.11);
    h.box(a.root, 0.06, 0.34, 0.03, OR_D, x, 0.24, 0.185, -0.42, 0, 0);
  }
  // Pita reflektif putih-merah.
  h.box(a.root, 1.5, 0.11, 0.016, 0xf8fafc, 0, 0.68, 0.112);
  for (let i = 0; i < 6; i++) {
    h.box(a.root, 0.07, 0.13, 0.018, 0xdc2626, -0.62 + i * 0.25, 0.68, 0.114, 0, 0, 0.6);
  }
  h.cyl(a.root, 0.06, 0.065, 0.05, 9, 0x111827, 0.55, 0.845, 0); // tutup lubang isi air
  h.cyl(a.root, 0.035, 0.035, 0.04, 8, 0x111827, -0.62, 0.14, 0.21, Math.PI / 2 - 0.42, 0, 0); // sumbat buang
  return a;
}

function site_warning_sign() {
  const a = asset('site_warning_sign');
  const h = helpers(a.id);
  const YEL = 0xfacc15;
  // Papan A-frame dua sisi berengsel di atas.
  const front = h.group(a.root, 0, 0.43, 0.13, -0.3, 0, 0);
  h.box(front, 0.56, 0.84, 0.04, YEL, 0, 0, 0);
  const back = h.group(a.root, 0, 0.43, -0.13, 0.3, 0, 0);
  h.box(back, 0.56, 0.84, 0.04, 0xeab308, 0, 0, 0);
  h.box(back, 0.44, 0.68, 0.015, 0xca8a04, 0, 0, -0.028); // panel belakang polos
  h.cyl(a.root, 0.028, 0.028, 0.5, 8, 0x475569, 0, 0.855, 0, 0, 0, Math.PI / 2, STEEL); // engsel
  for (const sx of [-1, 1]) {
    h.tube(a.root, sx * 0.24, 0.3, 0.19, sx * 0.24, 0.3, -0.19, 0.012, 0x64748b, STEEL); // rantai penahan
    h.box(a.root, 0.12, 0.03, 0.1, DARK, sx * 0.2, 0.015, 0.26);
    h.box(a.root, 0.12, 0.03, 0.1, DARK, sx * 0.2, 0.015, -0.26);
  }
  // Wajah depan: bingkai hitam, segitiga peringatan, baris teks.
  const FZ = 0.028;
  h.box(front, 0.5, 0.035, 0.012, DARK, 0, 0.375, FZ);
  h.box(front, 0.5, 0.035, 0.012, DARK, 0, -0.375, FZ);
  h.box(front, 0.035, 0.72, 0.012, DARK, -0.25, 0, FZ);
  h.box(front, 0.035, 0.72, 0.012, DARK, 0.25, 0, FZ);
  // Segitiga merah dari 3 batang + tanda seru.
  h.box(front, 0.34, 0.045, 0.014, 0xdc2626, 0, 0.02, FZ);
  h.box(front, 0.045, 0.34, 0.014, 0xdc2626, -0.085, 0.17, FZ, 0, 0, -0.52);
  h.box(front, 0.045, 0.34, 0.014, 0xdc2626, 0.085, 0.17, FZ, 0, 0, 0.52);
  h.box(front, 0.04, 0.13, 0.016, DARK, 0, 0.16, FZ);
  h.cyl(front, 0.024, 0.024, 0.016, 8, DARK, 0, 0.065, FZ, Math.PI / 2, 0, 0);
  h.box(front, 0.36, 0.05, 0.012, DARK, 0, -0.14, FZ); // baris judul
  h.box(front, 0.3, 0.032, 0.012, 0x374151, 0, -0.23, FZ);
  h.box(front, 0.34, 0.032, 0.012, 0x374151, 0, -0.3, FZ);
  return a;
}

function tool_chest() {
  const a = asset('tool_chest');
  const h = helpers(a.id);
  const RED = 0xb91c1c, RED_D = 0x991b1b;
  for (const sx of [-0.38, 0.38]) {
    for (const sz of [-0.18, 0.18]) caster(h, a.root, sx, sz, sx * sz > 0 ? 0.4 : -0.3);
  }
  h.box(a.root, 0.95, 0.8, 0.52, RED, 0, 0.55, 0); // badan
  h.box(a.root, 0.99, 0.06, 0.56, RED_D, 0, 0.17, 0); // plinth bawah
  h.box(a.root, 0.99, 0.05, 0.56, RED_D, 0, 0.975, 0); // tutup atas
  h.box(a.root, 0.9, 0.025, 0.48, 0x1f2937, 0, 1.01, 0); // alas karet atas
  // Laci-laci depan dengan handle batang + label.
  const drawers = [[0.86, 0.13], [0.69, 0.16], [0.5, 0.16], [0.3, 0.19]];
  for (const [y, dh] of drawers) {
    h.box(a.root, 0.84, dh, 0.03, 0xc22626, 0, y, 0.265);
    h.box(a.root, 0.76, dh - 0.05, 0.012, RED_D, 0, y, 0.282);
    h.tube(a.root, -0.26, y, 0.325, 0.26, y, 0.325, 0.016, 0xd6d3d1, STEEL); // handle laci
    for (const sx of [-0.26, 0.26]) {
      h.tube(a.root, sx, y, 0.285, sx, y, 0.325, 0.012, 0xa8a29e, STEEL);
    }
    h.box(a.root, 0.14, 0.035, 0.01, 0xf8fafc, 0.3, y + dh / 2 - 0.045, 0.29); // label laci
  }
  h.cyl(a.root, 0.028, 0.028, 0.03, 8, 0xd6d3d1, 0.38, 0.92, 0.27, Math.PI / 2, 0, 0, STEEL); // kunci
  // Handle dorong samping + kisi ventilasi + pelindung sudut.
  h.tube(a.root, 0.5, 0.88, -0.18, 0.58, 0.88, -0.18, 0.018, 0x374151, STEEL);
  h.tube(a.root, 0.5, 0.88, 0.18, 0.58, 0.88, 0.18, 0.018, 0x374151, STEEL);
  h.tube(a.root, 0.58, 0.88, -0.18, 0.58, 0.88, 0.18, 0.02, DARK);
  for (let i = 0; i < 5; i++) {
    h.box(a.root, 0.014, 0.022, 0.3, RED_D, -0.48, 0.42 + i * 0.06, 0);
  }
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      h.box(a.root, 0.05, 0.78, 0.05, 0x7f1d1d, sx * 0.465, 0.55, sz * 0.25);
    }
  }
  return a;
}

function ladder_step() {
  const a = asset('ladder_step');
  const h = helpers(a.id);
  const YEL = 0xfacc15, ALU = 0xcbd5e1;
  // Rel depan miring + anak tangga.
  for (const sx of [-1, 1]) {
    h.box(a.root, 0.07, 1.46, 0.03, YEL, sx * 0.2, 0.73, 0.2, -0.24, 0, 0);
    h.box(a.root, 0.07, 1.46, 0.03, 0xeab308, sx * 0.2, 0.73, -0.2, 0.24, 0, 0); // rel belakang
    h.box(a.root, 0.09, 0.05, 0.09, DARK, sx * 0.2, 0.025, 0.385); // sepatu depan
    h.box(a.root, 0.09, 0.05, 0.09, DARK, sx * 0.2, 0.025, -0.385);
    h.cyl(a.root, 0.05, 0.05, 0.035, 10, 0x475569, sx * 0.245, 1.42, 0, 0, 0, Math.PI / 2, STEEL); // engsel
    // Spreader bar dua segmen di sisi.
    h.tube(a.root, sx * 0.245, 0.62, 0.24, sx * 0.245, 0.56, 0, 0.013, 0x64748b, STEEL);
    h.tube(a.root, sx * 0.245, 0.56, 0, sx * 0.245, 0.62, -0.24, 0.013, 0x64748b, STEEL);
    h.cyl(a.root, 0.022, 0.022, 0.03, 8, 0x334155, sx * 0.245, 0.56, 0, 0, 0, Math.PI / 2, STEEL);
  }
  const stepY = [0.3, 0.58, 0.86, 1.14];
  for (const y of stepY) {
    const z = 0.2 + (0.72 - y) * 0.245;
    h.box(a.root, 0.4, 0.035, 0.12, ALU, 0, y, z, 0, 0, 0, STEEL);
    for (let i = 0; i < 3; i++) {
      h.box(a.root, 0.36, 0.008, 0.018, 0x64748b, 0, y + 0.02, z - 0.035 + i * 0.035, 0, 0, 0, STEEL); // gerigi pijakan
    }
  }
  for (const y of [0.38, 0.72, 1.06]) {
    const z = -0.2 - (0.72 - y) * 0.245;
    h.box(a.root, 0.4, 0.04, 0.025, 0xeab308, 0, y, z); // palang belakang
  }
  // Platform atas + baki alat.
  h.box(a.root, 0.46, 0.045, 0.3, ALU, 0, 1.4, 0, 0, 0, 0, STEEL);
  h.box(a.root, 0.46, 0.09, 0.04, YEL, 0, 1.46, -0.15);
  h.box(a.root, 0.4, 0.03, 0.2, 0xca8a04, 0, 1.435, -0.03);
  h.cyl(a.root, 0.045, 0.045, 0.02, 10, 0x713f12, -0.12, 1.45, -0.03); // lubang kaleng cat
  h.cyl(a.root, 0.03, 0.03, 0.02, 9, 0x713f12, 0.1, 1.45, -0.03);
  return a;
}

function mortar_bucket() {
  const a = asset('mortar_bucket');
  const h = helpers(a.id);
  const BODY = 0x1e293b;
  // Dinding ember terbuka (silinder tanpa tutup, dua sisi).
  h.mesh(a.root, new THREE.CylinderGeometry(0.19, 0.145, 0.34, 12, 1, true), BODY,
    0, 0.17, 0, 0, 0, 0, { side: THREE.DoubleSide });
  h.cyl(a.root, 0.148, 0.152, 0.03, 12, 0x111827, 0, 0.015, 0); // dasar
  h.torus(a.root, 0.19, 0.018, 0xf97316, 0, 0.345, 0, Math.PI / 2, 0, 0); // bibir oranye
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * Math.PI * 2;
    h.box(a.root, 0.028, 0.3, 0.016, 0x334155,
      Math.cos(ang) * 0.172, 0.17, Math.sin(ang) * 0.172, 0, -ang + Math.PI / 2, 0); // rusuk dinding
  }
  // Isi mortar + sendok semen melintang di bibir.
  h.cyl(a.root, 0.172, 0.172, 0.035, 12, 0x9ca3af, 0, 0.3, 0, 0, 0, 0, { jitter: 0.008 });
  h.rock(a.root, 0.07, 0x8a8f98, -0.06, 0.325, 0.04, { scaleY: 0.45 });
  const trowel = h.group(a.root, 0.02, 0.37, 0, 0, 0.5, 0.06);
  h.box(trowel, 0.12, 0.014, 0.2, 0xcbd5e1, 0, 0, 0.05, 0, 0, 0, STEEL); // bilah
  h.tube(trowel, 0, 0.01, -0.04, 0, 0.055, -0.1, 0.013, 0x64748b, STEEL); // leher
  h.cyl(trowel, 0.024, 0.024, 0.13, 8, 0xb45309, 0, 0.065, -0.16, Math.PI / 2, 0, 0); // gagang kayu
  // Gagang kawat melengkung + grip.
  h.torus(a.root, 0.195, 0.011, 0x94a3b8, 0, 0.34, 0, 0, 0.5, 0, { arc: Math.PI, ...STEEL });
  h.cyl(a.root, 0.02, 0.02, 0.11, 8, DARK, Math.sin(0.5) * 0, 0.535, 0, 0, 0.5, Math.PI / 2);
  // Cipratan mortar di tanah.
  h.rock(a.root, 0.06, 0x9ca3af, 0.26, 0.022, 0.14, { scaleY: 0.3 });
  h.rock(a.root, 0.04, 0x8a8f98, -0.24, 0.018, -0.1, { scaleY: 0.3 });
  return a;
}

function level_tool() {
  const a = asset('level_tool');
  const h = helpers(a.id);
  const YEL = 0xfacc15;
  const g = h.group(a.root, 0, 0.051, 0);
  // Profil I-beam: flens atas-bawah + web.
  h.box(g, 0.95, 0.02, 0.034, YEL, 0, 0.038, 0);
  h.box(g, 0.95, 0.02, 0.034, YEL, 0, -0.038, 0);
  h.box(g, 0.95, 0.058, 0.016, 0xeab308, 0, 0, 0);
  for (const sx of [-1, 1]) {
    h.box(g, 0.055, 0.1, 0.045, DARK, sx * 0.49, 0, 0); // tutup ujung karet
  }
  // Tiga vial: horizontal di tengah, vertikal di ujung.
  const vial = (x, vertical) => {
    h.box(g, vertical ? 0.075 : 0.19, 0.062, 0.012, 0x713f12, x, 0, 0.014); // jendela
    if (vertical) {
      h.cyl(g, 0.016, 0.016, 0.042, 8, 0xa3e635, x, 0, 0.024, 0, 0, 0, { roughness: 0.3 });
    } else {
      h.cyl(g, 0.016, 0.016, 0.13, 8, 0xa3e635, x, 0, 0.024, 0, 0, Math.PI / 2, { roughness: 0.3 });
      h.cyl(g, 0.017, 0.017, 0.03, 8, 0xecfccb, x, 0, 0.024, 0, 0, Math.PI / 2); // gelembung
      for (const dx of [-0.035, 0.035]) {
        h.torus(g, 0.017, 0.0035, DARK, x + dx, 0, 0.024, 0, Math.PI / 2, 0); // garis bidik
      }
    }
  };
  vial(0, false); vial(-0.34, true); vial(0.34, true);
  for (const sx of [-0.18, 0.18]) {
    h.box(g, 0.11, 0.038, 0.01, 0x854d0e, sx, 0, 0.012); // lubang genggam
  }
  for (let i = 0; i < 9; i++) {
    h.box(g, 0.008, 0.016, 0.006, DARK, -0.4 + i * 0.1, 0.038, 0.019); // skala ukur
  }
  return a;
}

function cinder_block_stack() {
  const a = asset('cinder_block_stack');
  const h = helpers(a.id);
  const GREY = [0x94a3b8, 0x8b98a9, 0x9fabb9, 0x8794a5];
  for (const sz of [-0.25, 0.25]) {
    h.box(a.root, 0.98, 0.07, 0.13, 0x92400e, 0, 0.035, sz); // ganjal kayu
  }
  const hollowBlock = (x, y, z, ry, c) => {
    const g = h.group(a.root, x, y, z, 0, ry, 0);
    for (const sz of [-1, 1]) h.box(g, 0.44, 0.19, 0.032, c, 0, 0, sz * 0.084, 0, 0, 0, { jitter: 0.003 });
    for (const wx of [-0.204, 0, 0.204]) h.box(g, 0.032, 0.19, 0.136, c, wx, 0, 0, 0, 0, 0, { jitter: 0.003 });
  };
  for (let layer = 0; layer < 4; layer++) {
    const y = 0.07 + 0.095 + layer * 0.2;
    const rot = layer % 2 === 1;
    for (let i = 0; i < 2; i++) {
      for (let j = 0; j < 2; j++) {
        const u = -0.23 + i * 0.46, v = -0.215 + j * 0.43;
        const x = rot ? v : u, z = rot ? u : v;
        const c = GREY[(layer + i + j) % 4];
        if (layer === 3) {
          hollowBlock(x, y, z, rot ? Math.PI / 2 : 0, c); // lapis atas berongga terlihat
        } else {
          h.box(a.root, rot ? 0.2 : 0.44, 0.19, rot ? 0.44 : 0.2, c, x, y, z, 0, 0, 0, { jitter: 0.004 });
        }
      }
    }
  }
  // Tali strapping melingkari tumpukan.
  const topY = 0.07 + 4 * 0.2 - 0.005;
  h.box(a.root, 0.05, 0.012, 0.94, 0x1f2937, 0, topY, 0);
  h.box(a.root, 0.94, 0.012, 0.05, 0x1f2937, 0, topY, 0);
  for (const s of [-1, 1]) {
    h.box(a.root, 0.05, 0.79, 0.012, 0x1f2937, 0, 0.465, s * 0.462);
    h.box(a.root, 0.012, 0.79, 0.05, 0x1f2937, s * 0.462, 0.465, 0);
  }
  return a;
}

function plywood_sheet_stack() {
  const a = asset('plywood_sheet_stack');
  const h = helpers(a.id);
  for (const z of [-0.9, 0, 0.9]) {
    h.box(a.root, 1.26, 0.09, 0.13, 0x92400e, 0, 0.045, z); // balok ganjal
  }
  const rng = mulberry32(hashString(a.id));
  const SHEET = [0xd97706, 0xe08a2e, 0xc96f10, 0xda8433];
  for (let i = 0; i < 9; i++) {
    const y = 0.09 + 0.017 + i * 0.035;
    const g = h.group(a.root, (rng() - 0.5) * 0.024, y, (rng() - 0.5) * 0.024, 0, (rng() - 0.5) * 0.012, 0);
    h.box(g, 1.22, 0.034, 2.44, SHEET[i % 4], 0, 0, 0, 0, 0, 0, { jitter: 0.002 });
    h.box(g, 1.22, 0.012, 0.012, 0x92400e, 0, 0, 1.222); // garis lapisan tepi
    h.box(g, 0.012, 0.012, 2.44, 0xa85a0d, 0.612, 0, 0);
  }
  // Serat + cap pabrik di lembar atas.
  const topY = 0.09 + 9 * 0.035 + 0.004;
  for (let i = 0; i < 5; i++) {
    h.box(a.root, 0.02, 0.005, 2.3, 0xb45309, -0.44 + i * 0.22, topY, 0);
  }
  h.box(a.root, 0.34, 0.006, 0.24, 0x1d4ed8, 0.28, topY, -0.8);
  h.box(a.root, 0.26, 0.008, 0.05, 0xf8fafc, 0.28, topY, -0.84);
  h.box(a.root, 0.2, 0.008, 0.04, 0xf8fafc, 0.28, topY, -0.75);
  return a;
}

function steel_pipe_rack() {
  const a = asset('steel_pipe_rack');
  const h = helpers(a.id);
  const BLUE = 0x2563eb, BLUE_D = 0x1e40af;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      h.box(a.root, 0.065, 1.16, 0.065, BLUE, sx * 0.38, 0.58, sz * 0.72); // tiang
      h.box(a.root, 0.14, 0.035, 0.14, BLUE_D, sx * 0.38, 0.018, sz * 0.72); // tapak
    }
    h.box(a.root, 0.06, 0.07, 1.5, BLUE, sx * 0.38, 0.1, 0); // rel dasar
    h.box(a.root, 0.06, 0.07, 1.5, BLUE, sx * 0.38, 1.14, 0); // rel atas
    h.box(a.root, 0.05, 0.06, 1.5, BLUE_D, sx * 0.38, 0.66, 0); // rel tengah
  }
  for (const sz of [-1, 1]) {
    h.box(a.root, 0.82, 0.07, 0.06, BLUE, 0, 1.14, sz * 0.72);
    h.box(a.root, 0.82, 0.06, 0.06, BLUE_D, 0, 0.18, sz * 0.6); // palang penopang tingkat bawah
    h.box(a.root, 0.82, 0.06, 0.06, BLUE_D, 0, 0.68, sz * 0.6); // palang tingkat atas
    h.tube(a.root, -0.38, 0.14, sz * 0.72, 0.38, 1.1, sz * 0.72, 0.022, BLUE_D, STEEL); // diagonal ujung
  }
  const PIPE = [0x9aa7b5, 0x8b98a9, 0xaab6c4, 0x7c8a9c];
  const pipe = (x, y, r, len, c) => {
    h.cyl(a.root, r, r, len, 11, c, x, y, 0, Math.PI / 2, 0, 0, STEEL);
    h.cyl(a.root, r * 0.76, r * 0.76, 0.016, 10, 0x1f2937, x, y, len / 2, Math.PI / 2, 0, 0); // lubang ujung
    h.torus(a.root, r * 0.88, r * 0.13, c, x, y, len / 2, 0, 0, 0, STEEL); // bibir pipa
  };
  // Tingkat bawah: pipa besar bertumpuk piramida.
  [-0.285, -0.095, 0.095, 0.285].forEach((x, i) => pipe(x, 0.315, 0.095, 1.56, PIPE[i % 4]));
  [-0.19, 0, 0.19].forEach((x, i) => pipe(x, 0.48, 0.095, 1.56, PIPE[(i + 1) % 4]));
  // Tingkat atas: pipa kecil.
  [-0.25, -0.125, 0, 0.125, 0.25].forEach((x, i) => pipe(x, 0.775, 0.06, 1.5, i === 3 ? 0x9a5b3c : PIPE[i % 4]));
  [-0.1875, -0.0625, 0.0625, 0.1875].forEach((x, i) => pipe(x, 0.88, 0.06, 1.5, PIPE[(i + 2) % 4]));
  return a;
}

function welding_cart() {
  const a = asset('welding_cart');
  const h = helpers(a.id);
  const BLUE = 0x0284c7, BLUE_D = 0x0369a1;
  // Rangka troli + roda.
  h.box(a.root, 0.56, 0.05, 0.9, 0x334155, 0, 0.2, 0, 0, 0, 0, STEEL);
  wheel(h, a.root, 0.16, 0.07, -0.33, 0.16, -0.28);
  wheel(h, a.root, 0.16, 0.07, 0.33, 0.16, -0.28);
  caster(h, a.root, -0.22, 0.36, 0.3, 0.06);
  caster(h, a.root, 0.22, 0.36, -0.3, 0.06);
  for (const sx of [-1, 1]) {
    h.tube(a.root, sx * 0.24, 0.22, -0.4, sx * 0.24, 1.02, -0.44, 0.024, 0x475569, STEEL); // tiang belakang
  }
  h.tube(a.root, -0.24, 1.02, -0.44, 0.24, 1.02, -0.44, 0.026, DARK); // handle dorong
  // Unit las + panel depan.
  h.box(a.root, 0.5, 0.56, 0.62, BLUE, 0, 0.51, 0.1);
  h.box(a.root, 0.52, 0.05, 0.64, BLUE_D, 0, 0.815, 0.1);
  h.tube(a.root, -0.14, 0.84, 0.1, 0.14, 0.84, 0.1, 0.02, DARK); // gagang atas unit
  const panel = h.group(a.root, 0, 0.55, 0.42);
  h.box(panel, 0.44, 0.44, 0.03, 0x0c4a6e, 0, 0, 0);
  h.cyl(panel, 0.065, 0.065, 0.05, 11, DARK, -0.11, 0.08, 0.03, Math.PI / 2, 0, 0); // kenop arus
  h.box(panel, 0.02, 0.05, 0.02, 0xfacc15, -0.11, 0.13, 0.055);
  h.cyl(panel, 0.05, 0.05, 0.03, 10, 0xf8fafc, 0.12, 0.1, 0.025, Math.PI / 2, 0, 0); // meter
  h.box(panel, 0.06, 0.09, 0.035, 0xdc2626, 0.12, -0.08, 0.03); // saklar daya
  h.cyl(panel, 0.028, 0.028, 0.04, 8, 0x111827, -0.13, -0.12, 0.03, Math.PI / 2, 0, 0); // soket kabel
  h.cyl(panel, 0.028, 0.028, 0.04, 8, 0xdc2626, -0.04, -0.12, 0.03, Math.PI / 2, 0, 0);
  for (let i = 0; i < 4; i++) {
    h.box(a.root, 0.014, 0.025, 0.4, BLUE_D, -0.258, 0.42 + i * 0.07, 0.1); // kisi samping
  }
  // Tabung gas + regulator + rantai pengikat.
  const tank = h.group(a.root, 0, 0, -0.3);
  h.cyl(tank, 0.115, 0.115, 0.82, 12, 0x15803d, 0, 0.64, 0, 0, 0, 0, STEEL);
  h.mesh(tank, new THREE.SphereGeometry(0.115, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2),
    0x166534, 0, 1.05, 0, 0, 0, 0, STEEL); // bahu tabung
  h.cyl(tank, 0.045, 0.06, 0.09, 9, 0x14532d, 0, 1.16, 0);
  h.box(tank, 0.09, 0.07, 0.09, 0xb45309, 0, 1.23, 0, 0, 0, 0, STEEL); // katup
  h.torus(tank, 0.045, 0.012, 0xdc2626, 0, 1.3, 0, Math.PI / 2, 0, 0); // roda katup
  h.box(tank, 0.07, 0.06, 0.1, 0x9ca3af, 0, 1.22, 0.1, 0, 0, 0, STEEL); // regulator
  for (const sx of [-1, 1]) {
    h.cyl(tank, 0.038, 0.038, 0.025, 10, 0xf8fafc, sx * 0.07, 1.27, 0.12, Math.PI / 2, 0, 0, STEEL); // gauge
    h.cyl(tank, 0.042, 0.042, 0.018, 10, 0x334155, sx * 0.07, 1.27, 0.105, Math.PI / 2, 0, 0, STEEL);
  }
  h.torus(a.root, 0.14, 0.014, 0x64748b, 0, 0.85, -0.3, Math.PI / 2, 0, 0, STEEL); // rantai/strap tabung
  h.box(a.root, 0.3, 0.05, 0.03, 0x475569, 0, 0.85, -0.44, 0, 0, 0, STEEL);
  // Selang melingkar di gantungan samping + torch.
  for (let i = 0; i < 3; i++) {
    h.torus(a.root, 0.17 - i * 0.012, 0.021, 0x111827, 0.3 + i * 0.035, 0.55, 0.08, 0, Math.PI / 2, 0);
  }
  h.tube(a.root, 0.26, 0.78, 0.08, 0.36, 0.78, 0.08, 0.016, 0x475569, STEEL); // kait selang
  const torch = h.group(a.root, 0.3, 0.62, 0.38, 0.7, 0, -0.25);
  h.cyl(torch, 0.026, 0.03, 0.2, 8, 0xdc2626, 0, 0, 0); // gagang torch
  h.cone(torch, 0.022, 0.09, 8, 0xb45309, 0, 0.14, 0, 0, 0, 0, STEEL); // nosel tembaga
  h.tube(a.root, 0.28, 0.5, 0.34, 0.34, 0.3, 0.2, 0.016, 0x111827); // kabel torch turun
  h.box(a.root, 0.1, 0.04, 0.06, 0x9ca3af, 0.34, 0.26, 0.18, 0, 0.4, 0, STEEL); // klem ground
  return a;
}

function portable_site_office() {
  const a = asset('portable_site_office');
  const h = helpers(a.id);
  const WALL = 0xe2e8f0, RIB = 0xcbd5e1, TRIM = 0x64748b;
  // Blok beton penopang + rangka lantai.
  for (const bx of [-0.95, 0.95]) {
    for (const bz of [-2.3, -0.8, 0.8, 2.3]) {
      h.box(a.root, 0.44, 0.2, 0.24, 0x94a3b8, bx, 0.1, bz, 0, 0, 0, { jitter: 0.005, lockAxes: 'y' });
    }
  }
  h.box(a.root, 2.44, 0.12, 5.24, 0x475569, 0, 0.26, 0, 0, 0, 0, STEEL);
  // Badan kontainer berusuk.
  h.box(a.root, 2.4, 2.3, 5.2, WALL, 0, 1.47, 0);
  for (let i = 0; i < 13; i++) {
    const z = -2.4 + i * 0.4;
    h.box(a.root, 0.045, 2.26, 0.1, RIB, 1.21, 1.47, z);
    h.box(a.root, 0.045, 2.26, 0.1, RIB, -1.21, 1.47, z);
  }
  for (let i = 0; i < 6; i++) {
    const x = -1 + i * 0.4;
    h.box(a.root, 0.1, 2.26, 0.045, RIB, x, 1.47, 2.61);
    h.box(a.root, 0.1, 2.26, 0.045, RIB, x, 1.47, -2.61);
  }
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      h.box(a.root, 0.14, 2.36, 0.14, TRIM, sx * 1.18, 1.47, sz * 2.58); // tiang sudut
      h.box(a.root, 0.18, 0.14, 0.18, 0x334155, sx * 1.18, 2.68, sz * 2.58, 0, 0, 0, STEEL); // corner casting
    }
  }
  h.box(a.root, 2.52, 0.09, 5.32, 0x94a3b8, 0, 2.665, 0, 0, 0, 0, STEEL); // atap
  for (let i = 0; i < 7; i++) {
    h.box(a.root, 2.44, 0.035, 0.09, 0x8494a7, 0, 2.72, -2.4 + i * 0.8, 0, 0, 0, STEEL); // rusuk atap
  }
  h.tube(a.root, 1.3, 2.58, -2.6, 1.3, 2.58, 2.6, 0.035, TRIM, STEEL); // talang
  // Jendela berbingkai + kaca + palang.
  const window_ = (x, z, ry) => {
    const g = h.group(a.root, x, 1.78, z, 0, ry, 0);
    h.box(g, 0.07, 1.0, 1.3, 0xf8fafc, 0, 0, 0);
    h.box(g, 0.05, 0.88, 1.18, 0x7dd3fc, 0.02, 0, 0, 0, 0, 0,
      { roughness: 0.18, metalness: 0.25, opacity: 0.9, transparent: true });
    h.box(g, 0.06, 0.88, 0.045, 0xf8fafc, 0.03, 0, 0);
    h.box(g, 0.06, 0.045, 1.18, 0xf8fafc, 0.03, 0, 0);
    h.box(g, 0.12, 0.05, 1.4, TRIM, 0.02, -0.53, 0); // ambang
  };
  window_(1.23, -1.55, 0);
  window_(1.23, 0.15, 0);
  window_(-1.23, -0.7, Math.PI);
  // Pintu samping + tangga + lampu teras + papan nama.
  const door = h.group(a.root, 1.23, 1.32, 1.75);
  h.box(door, 0.08, 2.04, 0.96, 0xf8fafc, 0, 0, 0);
  h.box(door, 0.06, 1.92, 0.84, 0x2563eb, 0.02, 0, 0);
  h.box(door, 0.04, 0.55, 0.5, 0x7dd3fc, 0.055, 0.5, 0, 0, 0, 0, { roughness: 0.18, metalness: 0.25 });
  h.box(door, 0.04, 0.5, 0.62, 0x1e40af, 0.055, -0.45, 0);
  h.cyl(door, 0.028, 0.028, 0.05, 8, 0xd6d3d1, 0.07, 0, -0.32, 0, 0, Math.PI / 2, STEEL); // gagang
  for (const hy of [-0.7, 0, 0.7]) {
    h.box(door, 0.04, 0.14, 0.05, 0x334155, 0.04, hy, 0.44, 0, 0, 0, STEEL); // engsel
  }
  h.box(a.root, 0.5, 0.06, 1.0, 0x64748b, 1.48, 0.3, 1.75, 0, 0, 0, STEEL); // bordes tangga
  h.box(a.root, 0.34, 0.06, 1.0, 0x64748b, 1.62, 0.15, 1.75, 0, 0, 0, STEEL);
  for (const sz of [1.32, 2.18]) {
    h.tube(a.root, 1.68, 0.18, sz, 1.68, 0.95, sz, 0.02, 0x475569, STEEL);
  }
  h.tube(a.root, 1.68, 0.95, 1.32, 1.68, 0.95, 2.18, 0.02, 0x475569, STEEL); // railing tangga
  h.box(a.root, 0.1, 0.14, 0.18, 0xfef08a, 1.3, 2.48, 1.75, 0, 0, 0,
    { emissive: 0xfde68a, emissiveIntensity: 0.7 }); // lampu teras
  h.box(a.root, 0.04, 0.34, 0.7, 0xf8fafc, 1.26, 1.9, 2.45); // papan nama
  h.box(a.root, 0.02, 0.07, 0.54, 0x2563eb, 1.29, 1.97, 2.45);
  h.box(a.root, 0.02, 0.045, 0.44, 0x64748b, 1.29, 1.85, 2.45);
  // AC outdoor di ujung belakang + kisi ventilasi.
  const ac = h.group(a.root, -0.55, 1.85, -2.74);
  h.box(ac, 0.85, 0.68, 0.24, 0xe5e7eb, 0, 0, 0);
  h.cyl(ac, 0.24, 0.24, 0.03, 14, 0x334155, -0.14, 0, -0.13, Math.PI / 2, 0, 0); // kipas
  for (const R of [0.1, 0.17, 0.23]) {
    h.torus(ac, R, 0.008, 0x64748b, -0.14, 0, -0.145, 0, 0, 0, STEEL); // jeruji kipas
  }
  for (let i = 0; i < 5; i++) {
    h.box(ac, 0.26, 0.03, 0.02, 0x9ca3af, 0.26, -0.18 + i * 0.09, -0.125);
  }
  for (let i = 0; i < 4; i++) {
    h.box(a.root, 0.03, 0.035, 0.5, TRIM, -1.24, 2.25 + i * 0.07, 1.6); // ventilasi dinding
  }
  return a;
}

function dumpster_skip() {
  const a = asset('dumpster_skip');
  const h = helpers(a.id);
  const GREEN = 0x15803d, GREEN_D = 0x166534;
  // Roda caster + kantong forklift + dasar bak.
  for (const sx of [-0.62, 0.62]) {
    for (const sz of [-1.22, 1.22]) caster(h, a.root, sx, sz, 0.2, 0.13);
  }
  for (const sx of [-0.4, 0.4]) {
    h.box(a.root, 0.22, 0.14, 2.5, 0x14532d, sx, 0.24, 0, 0, 0, 0, STEEL); // kanal forklift
  }
  h.box(a.root, 1.42, 0.06, 2.72, GREEN_D, 0, 0.33, 0);
  // Dinding trapesium terbuka: samping + ujung miring keluar.
  for (const sx of [-1, 1]) {
    h.box(a.root, 0.05, 0.95, 2.98, GREEN, sx * 0.8, 0.78, 0, 0, 0, -sx * 0.21);
    h.box(a.root, 0.07, 0.07, 3.24, GREEN_D, sx * 0.9, 1.24, 0); // bibir samping
    for (let i = 0; i < 6; i++) {
      const z = -1.3 + i * 0.52;
      h.box(a.root, 0.045, 0.92, 0.1, GREEN_D, sx * 0.845, 0.78, z, 0, 0, -sx * 0.21); // rusuk samping
    }
    h.box(a.root, 0.04, 0.09, 3.0, GREEN_D, sx * 0.865, 0.82, 0, 0, 0, -sx * 0.21); // sabuk horizontal
  }
  for (const sz of [-1, 1]) {
    h.box(a.root, 1.62, 0.95, 0.05, GREEN, 0, 0.78, sz * 1.48, sz * 0.26, 0, 0);
    h.box(a.root, 1.86, 0.07, 0.07, GREEN_D, 0, 1.24, sz * 1.6); // bibir ujung
    for (let i = 0; i < 3; i++) {
      h.box(a.root, 0.1, 0.92, 0.045, GREEN_D, -0.5 + i * 0.5, 0.78, sz * 1.53, sz * 0.26, 0, 0);
    }
  }
  // Lug angkat di sudut atas.
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      h.box(a.root, 0.05, 0.2, 0.16, 0x14532d, sx * 0.88, 1.32, sz * 1.42, 0, 0, 0, STEEL);
      h.cyl(a.root, 0.035, 0.035, 0.06, 8, 0x052e16, sx * 0.88, 1.36, sz * 1.42, 0, 0, Math.PI / 2);
    }
  }
  // Isi puing di separuh depan yang terbuka.
  h.box(a.root, 1.5, 0.3, 1.4, 0x57534e, 0, 0.85, 0.75, 0, 0, 0, { jitter: 0.03 });
  h.rock(a.root, 0.24, 0x78716c, -0.35, 1.05, 0.6, { scaleY: 0.65 });
  h.rock(a.root, 0.19, 0x9ca3af, 0.3, 1.02, 0.95, { scaleY: 0.65 });
  h.box(a.root, 0.44, 0.19, 0.2, 0x94a3b8, 0.25, 1.08, 0.45, 0.2, 0.5, 0.1); // blok bekas
  h.box(a.root, 0.16, 0.04, 1.1, 0xb45309, -0.2, 1.12, 0.85, 0.15, 0.35, 0); // papan bekas
  h.box(a.root, 0.16, 0.04, 0.9, 0x92400e, 0.42, 1.06, 0.7, -0.1, -0.3, 0.08);
  // Tutup belah: separuh belakang tertutup, separuh depan terlipat di atasnya.
  const lid = h.group(a.root, 0, 1.28, -0.82);
  h.box(lid, 1.8, 0.045, 1.56, GREEN_D, 0, 0, 0);
  for (let i = 0; i < 4; i++) {
    h.box(lid, 1.7, 0.035, 0.09, GREEN, 0, 0.04, -0.6 + i * 0.4); // rusuk tutup
  }
  h.box(lid, 1.76, 0.04, 1.3, 0x1d7a44, 0, 0.085, -0.08, 0, 0.015, 0); // daun tutup terlipat
  for (let i = 0; i < 3; i++) {
    h.box(lid, 1.66, 0.03, 0.08, GREEN_D, 0, 0.12, -0.55 + i * 0.45);
  }
  h.tube(lid, -0.3, 0.16, 0.45, 0.3, 0.16, 0.45, 0.02, 0x334155, STEEL); // handle tutup
  h.cyl(a.root, 0.035, 0.035, 1.8, 8, 0x334155, 0, 1.28, -0.02, 0, 0, Math.PI / 2, STEEL); // engsel tengah
  // Bercak karat.
  h.box(a.root, 0.02, 0.22, 0.34, 0x9a5b3c, 0.875, 0.55, -0.7, 0, 0, -0.21);
  h.box(a.root, 0.02, 0.16, 0.26, 0x8a4b2a, -0.875, 0.68, 0.9, 0, 0, 0.21);
  return a;
}

function rebar_bender_stand() {
  const a = asset('rebar_bender_stand');
  const h = helpers(a.id);
  const OR = 0xd97706, OR_D = 0xb45309;
  // Kaki rangka menyebar + palang.
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      h.tube(a.root, sx * 0.2, 0.78, sz * 0.2, sx * 0.3, 0.03, sz * 0.3, 0.03, OR_D, STEEL);
      h.box(a.root, 0.13, 0.03, 0.13, 0x7c4a12, sx * 0.31, 0.015, sz * 0.31, 0, 0, 0, STEEL);
    }
    h.tube(a.root, sx * 0.28, 0.22, -0.28, sx * 0.28, 0.22, 0.28, 0.018, OR_D, STEEL);
  }
  h.tube(a.root, -0.28, 0.22, 0.28, 0.28, 0.22, 0.28, 0.018, OR_D, STEEL);
  h.box(a.root, 0.42, 0.34, 0.42, 0x92400e, 0, 0.56, 0); // gearbox bawah meja
  h.cyl(a.root, 0.11, 0.11, 0.3, 10, 0x374151, 0, 0.34, 0); // motor
  h.box(a.root, 0.58, 0.06, 0.58, OR, 0, 0.81, 0); // meja kerja
  h.box(a.root, 0.62, 0.03, 0.62, OR_D, 0, 0.765, 0);
  // Die pembengkok + pin tengah + blok penahan.
  h.cyl(a.root, 0.115, 0.115, 0.055, 14, 0x9ca3af, 0, 0.87, 0, 0, 0, 0, STEEL);
  h.cyl(a.root, 0.035, 0.035, 0.11, 9, 0x475569, 0, 0.9, 0, 0, 0, 0, STEEL);
  h.box(a.root, 0.14, 0.09, 0.07, 0x334155, -0.24, 0.885, 0.12, 0, 0, 0, STEEL); // stop block
  h.cyl(a.root, 0.028, 0.028, 0.09, 8, 0x64748b, -0.13, 0.89, 0.12, 0, 0, 0, STEEL); // pin penahan
  // Batang besi tetap (sisi kiri) menempel die.
  h.tube(a.root, -0.78, 0.9, 0.12, 0.02, 0.9, 0.12, 0.019, 0x991b1b, STEEL);
  for (let i = 0; i < 6; i++) {
    h.torus(a.root, 0.021, 0.005, 0x7f1d1d, -0.68 + i * 0.11, 0.9, 0.12, 0, Math.PI / 2, 0, STEEL); // ulir besi
  }
  // Lengan pembengkok berayun + ujung besi yang ikut tertekuk.
  const lever = h.group(a.root, 0, 0.9, 0);
  h.tube(lever, 0, 0, 0.12, 0.58, 0, 0.12, 0.019, 0xb91c1c, STEEL); // ujung besi tertekuk
  h.cyl(lever, 0.045, 0.045, 0.09, 10, 0x64748b, 0.17, 0, 0.12, 0, 0, 0, STEEL); // roller penekan
  h.tube(lever, 0, 0.02, -0.02, 0.72, 0.06, -0.2, 0.026, OR, STEEL); // lengan tuas
  h.cyl(lever, 0.035, 0.035, 0.2, 8, DARK, 0.78, 0.07, -0.23, 0, 0, Math.PI / 2 - 0.24); // grip tuas
  h.box(lever, 0.2, 0.05, 0.3, OR_D, 0.08, 0.01, 0.02, 0, 0, 0, STEEL); // plat lengan
  // Pedal kaki + panel saklar.
  h.tube(a.root, 0.1, 0.3, 0.24, 0.3, 0.06, 0.48, 0.016, 0x475569, STEEL);
  h.box(a.root, 0.16, 0.03, 0.11, DARK, 0.32, 0.05, 0.5, -0.2, 0, 0);
  h.box(a.root, 0.16, 0.2, 0.05, 0x111827, 0.24, 0.62, 0.24);
  h.cyl(a.root, 0.025, 0.025, 0.03, 8, 0x22c55e, 0.24, 0.66, 0.27, Math.PI / 2, 0, 0);
  h.cyl(a.root, 0.025, 0.025, 0.03, 8, 0xdc2626, 0.24, 0.57, 0.27, Math.PI / 2, 0, 0);
  a.seekTo = (t) => {
    const u = Math.sin(t * 0.85 - Math.PI / 2) * 0.5 + 0.5;
    lever.rotation.y = -0.05 - u * 0.85; // ayun membengkok lalu kembali
  };
  a.seekTo(0);
  return a;
}

function concrete_vibrator_unit() {
  const a = asset('concrete_vibrator_unit');
  const h = helpers(a.id);
  const YEL = 0xfacc15;
  // Rangka skid + mesin penggerak.
  for (const sz of [-0.14, 0.14]) {
    h.tube(a.root, -0.48, 0.04, sz, 0.02, 0.04, sz, 0.024, 0x475569, STEEL);
  }
  const motor = h.group(a.root, -0.24, 0, 0);
  h.box(motor, 0.36, 0.32, 0.34, YEL, 0, 0.24, 0);
  h.box(motor, 0.3, 0.1, 0.28, 0xeab308, 0, 0.45, 0); // tangki atas
  h.cyl(motor, 0.045, 0.05, 0.04, 9, DARK, -0.07, 0.52, 0); // tutup bahan bakar
  h.cyl(motor, 0.11, 0.11, 0.06, 11, 0x374151, -0.2, 0.26, 0, 0, 0, Math.PI / 2); // recoil
  for (let i = 0; i < 4; i++) {
    h.box(motor, 0.26, 0.022, 0.02, 0xca8a04, 0, 0.16 + i * 0.06, 0.18); // kisi depan
  }
  h.box(motor, 0.2, 0.07, 0.02, 0x111827, 0.02, 0.34, 0.18); // label
  h.box(motor, 0.14, 0.035, 0.012, 0xf8fafc, 0.02, 0.34, 0.195);
  h.tube(motor, -0.16, 0.4, -0.12, -0.16, 0.58, -0.12, 0.02, 0x334155, STEEL); // gagang angkat
  h.tube(motor, 0.16, 0.4, -0.12, 0.16, 0.58, -0.12, 0.02, 0x334155, STEEL);
  h.tube(motor, -0.16, 0.58, -0.12, 0.16, 0.58, -0.12, 0.022, DARK);
  h.cyl(motor, 0.05, 0.05, 0.16, 8, 0x9ca3af, 0.12, 0.36, -0.2, Math.PI / 2, 0, 0, STEEL); // knalpot
  h.box(motor, 0.05, 0.08, 0.04, 0xdc2626, 0.19, 0.3, 0.1); // saklar
  // Selang fleksibel melingkar di tanah.
  h.tube(a.root, -0.05, 0.18, 0.05, 0.16, 0.06, 0.12, 0.03, 0x111827); // dari mesin ke gulungan
  h.torus(a.root, 0.27, 0.032, 0x111827, 0.42, 0.035, -0.02, Math.PI / 2, 0, 0);
  h.torus(a.root, 0.21, 0.032, 0x1f2937, 0.42, 0.085, -0.02, Math.PI / 2, 0, 0);
  h.torus(a.root, 0.15, 0.03, 0x111827, 0.42, 0.13, -0.02, Math.PI / 2, 0, 0);
  // Poker (kepala vibrator) bergetar di ujung selang.
  const poker = h.group(a.root, 0.18, 0.05, 0.42, 0, -0.35, 0);
  h.tube(poker, -0.42, 0.03, -0.1, -0.14, 0, 0, 0.03, 0x111827); // ekor selang
  h.cyl(poker, 0.042, 0.046, 0.12, 9, 0x475569, -0.08, 0, 0, 0, 0, Math.PI / 2, STEEL); // kopling
  h.cyl(poker, 0.037, 0.037, 0.52, 11, 0xb6c0cc, 0.24, 0, 0, 0, 0, Math.PI / 2, STEEL); // badan poker
  h.cone(poker, 0.037, 0.1, 11, 0x94a3b8, 0.55, 0, 0, 0, 0, -Math.PI / 2, STEEL); // ujung runcing
  h.cyl(poker, 0.04, 0.04, 0.05, 11, 0xfacc15, 0.02, 0, 0, 0, 0, Math.PI / 2); // cincin penanda
  a.seekTo = (t) => {
    poker.position.y = 0.05 + Math.sin(t * 46) * 0.006;
    poker.rotation.z = Math.sin(t * 39) * 0.02;
    motor.position.y = Math.sin(t * 44 + 1) * 0.0025;
  };
  a.seekTo(0);
  return a;
}

function safety_harness_stand() {
  const a = asset('safety_harness_stand');
  const h = helpers(a.id);
  const FRAME = 0x475569;
  // Rangka rak: kaki, tiang, palang atas-tengah, papan tanda.
  for (const sx of [-1, 1]) {
    h.box(a.root, 0.07, 0.05, 0.52, FRAME, sx * 0.37, 0.025, 0, 0, 0, 0, STEEL); // kaki
    h.box(a.root, 0.06, 1.62, 0.06, FRAME, sx * 0.37, 0.86, -0.08, 0, 0, 0, STEEL); // tiang
    h.tube(a.root, sx * 0.37, 0.05, 0.22, sx * 0.37, 0.55, -0.08, 0.018, FRAME, STEEL); // penopang kaki
  }
  h.tube(a.root, -0.42, 1.64, -0.08, 0.42, 1.64, -0.08, 0.028, FRAME, STEEL); // palang gantung
  h.tube(a.root, -0.37, 0.92, -0.08, 0.37, 0.92, -0.08, 0.02, FRAME, STEEL);
  h.tube(a.root, -0.37, 0.18, -0.08, 0.37, 0.18, -0.08, 0.02, FRAME, STEEL);
  h.box(a.root, 0.44, 0.16, 0.03, 0xfacc15, 0, 1.52, -0.045); // papan tanda
  h.box(a.root, 0.34, 0.045, 0.012, DARK, 0, 1.55, -0.025);
  h.box(a.root, 0.26, 0.032, 0.012, 0x374151, 0, 1.47, -0.025);
  // Helm proyek tergantung di pasak ujung palang.
  const helmet = (x, c) => {
    h.tube(a.root, x, 1.64, -0.08, x, 1.64, 0.06, 0.014, 0x64748b, STEEL);
    const g = h.group(a.root, x, 1.47, 0.1, 0.25, 0, 0);
    h.mesh(g, new THREE.SphereGeometry(0.125, 11, 6, 0, Math.PI * 2, 0, Math.PI / 2), c, 0, 0, 0);
    h.cyl(g, 0.16, 0.165, 0.022, 12, c, 0, 0, 0); // brim helm
    h.box(g, 0.05, 0.035, 0.2, c, 0, 0.115, 0); // rusuk atas helm
  };
  helmet(-0.37, 0xfacc15);
  helmet(0.37, 0xf8fafc);
  // Dua harness tergantung: tali bahu, dada, pinggang, kaki, D-ring.
  const harness = (x, web, webD) => {
    const g = h.group(a.root, x, 0, 0.02);
    h.torus(g, 0.045, 0.012, 0x9ca3af, 0, 1.6, 0, 0, 0, 0, STEEL); // kait gantung
    for (const sx of [-1, 1]) {
      h.box(g, 0.055, 0.52, 0.016, web, sx * 0.085, 1.3, 0.02, 0, 0, sx * 0.16); // tali bahu
      h.box(g, 0.055, 0.3, 0.016, webD, sx * 0.11, 0.82, 0.02, 0, 0, -sx * 0.22); // tali kaki
      h.torus(g, 0.075, 0.014, web, sx * 0.09, 0.63, 0.02, 0, 0, sx * 0.15); // loop kaki
      h.box(g, 0.07, 0.05, 0.03, 0x9ca3af, sx * 0.13, 0.98, 0.03, 0, 0, 0, STEEL); // gesper samping
    }
    h.box(g, 0.26, 0.05, 0.018, webD, 0, 1.24, 0.035); // tali dada
    h.box(g, 0.07, 0.06, 0.032, 0xd6d3d1, 0, 1.24, 0.045, 0, 0, 0, STEEL); // gesper dada
    h.box(g, 0.32, 0.07, 0.02, web, 0, 0.99, 0.03); // sabuk pinggang
    h.box(g, 0.09, 0.08, 0.035, 0x9ca3af, 0, 0.99, 0.045, 0, 0, 0, STEEL); // gesper pinggang
    h.torus(g, 0.05, 0.013, 0xd6d3d1, 0, 1.42, -0.015, 0, 0, 0, STEEL); // D-ring punggung
    h.box(g, 0.05, 0.16, 0.014, webD, 0, 1.1, 0.028); // tali tengah
  };
  harness(-0.18, 0xf97316, 0x111827);
  harness(0.18, 0xa3e635, 0x365314);
  return a;
}

export const DETAIL_PROPS = {
  blueprint_table,
  survey_transit_tripod,
  cement_bag_pallet,
  rebar_bundle,
  wheelbarrow,
  portable_generator,
  floodlight_tower,
  traffic_cone,
  safety_barrier,
  site_warning_sign,
  tool_chest,
  ladder_step,
  mortar_bucket,
  level_tool,
  cinder_block_stack,
  plywood_sheet_stack,
  steel_pipe_rack,
  welding_cart,
  portable_site_office,
  dumpster_skip,
  rebar_bender_stand,
  concrete_vibrator_unit,
  safety_harness_stand,
};
