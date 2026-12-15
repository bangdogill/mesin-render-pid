// 02_construction/detail_structural.js
// Builder pengganti detail kelompok STRUKTUR KONSTRUKSI (16 aset).
// Orisinal prosedural, faceted flat-shaded low-poly, tanah y=0,
// bbox native kurang lebih sama dengan builder lama (scale 1.4 di core/scale.js).
// Animasi build-up: fungsi murni t (detik), loop mulus bangun -> tahan -> reset halus.
// Pose awal builder = pose akhir (bbox benar sebelum seekTo dipanggil).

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

// ---------- helper umum ----------
let SEED = 1;
function wrap(id) {
  SEED = hashString(id);
  const root = new THREE.Group();
  root.name = id;
  root.userData = { assetId: id, module: '02_construction', category: 'structural_cutaway' };
  return { id, module: '02_construction', category: 'structural_cutaway', root, seekTo: NOOP_SEEK };
}
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const easeOut = (v) => 1 - Math.pow(1 - clamp01(v), 3);
const easeInOut = (v) => { v = clamp01(v); return v * v * (3 - 2 * v); };
// Siklus bangun: 0->1 selama 68% periode, tahan s.d. 86%, lalu reset halus ke 0.
function cycleU(t, period = 8) {
  const p = ((t % period) + period) % period;
  const b = period * 0.68, h = period * 0.86;
  if (p < b) return easeInOut(p / b);
  if (p < h) return 1;
  return 1 - easeInOut((p - h) / (period - h));
}
// Item bertahap: e lokal untuk item ke-i dari n item.
const stageE = (u, i, n) => easeOut(clamp01(u * (n + 1) - i));
// Terapkan pose drop-in (turun + membesar) dari pose akhir yang tersimpan.
function dropIn(obj, e, drop = 0.22) {
  obj.visible = e > 0.002;
  const s = Math.max(0.001, e);
  obj.scale.set(s, s, s);
  obj.position.y = obj.userData.baseY + (1 - e) * drop;
}
function markBase(obj) { obj.userData.baseY = obj.position.y; return obj; }

function bx(parent, w, h, d, color, x, y, z, o = {}) {
  const m = facetedBox(w, h, d, color, { seed: SEED++, ...o });
  m.position.set(x, y, z);
  if (o.rx) m.rotation.x = o.rx;
  if (o.ry) m.rotation.y = o.ry;
  if (o.rz) m.rotation.z = o.rz;
  parent.add(m);
  return m;
}
function cyl(parent, r, h, color, x, y, z, o = {}) {
  const m = facetedCylinder(o.rTop ?? r, o.rBot ?? r, h, o.seg ?? 8, color, { seed: SEED++, ...o });
  m.position.set(x, y, z);
  if (o.axis === 'x') m.rotation.z = Math.PI / 2;
  if (o.axis === 'z') m.rotation.x = Math.PI / 2;
  if (o.rx) m.rotation.x = o.rx;
  if (o.rz) m.rotation.z = o.rz;
  parent.add(m);
  return m;
}
// Pipa/batang antara dua titik.
function tube(parent, x1, y1, z1, x2, y2, z2, r, color, o = {}) {
  const a = new THREE.Vector3(x1, y1, z1), b = new THREE.Vector3(x2, y2, z2);
  const len = a.distanceTo(b);
  const m = facetedCylinder(r, r, len, o.seg ?? 7, color, { seed: SEED++, ...o });
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  parent.add(m);
  return m;
}
// Balok kayu/baja antara dua titik (penampang persegi, sumbu panjang = lokal X).
function beam(parent, x1, y1, x2, y2, thick, depth, color, z = 0, o = {}) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const m = bx(parent, len, thick, depth, color, (x1 + x2) / 2, (y1 + y2) / 2, z, o);
  m.rotation.z = Math.atan2(y2 - y1, x2 - x1);
  return m;
}
// Baut berkepala hex + washer + mur, sumbu X (kepala di +X).
function boltX(parent, x, y, z, len = 0.12, r = 0.022, color = 0xe2e8f0) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  cyl(g, r * 0.62, len, color, 0, 0, 0, { axis: 'x', seg: 6, metalness: 0.65, roughness: 0.35 });
  cyl(g, r * 1.25, 0.012, color, len / 2 - 0.006, 0, 0, { axis: 'x', seg: 10, metalness: 0.65, roughness: 0.35 });
  cyl(g, r, 0.024, color, len / 2 + 0.012, 0, 0, { axis: 'x', seg: 6, metalness: 0.65, roughness: 0.35 });
  cyl(g, r, 0.022, 0xcbd5e1, -len / 2 - 0.011, 0, 0, { axis: 'x', seg: 6, metalness: 0.65, roughness: 0.35 });
  return g;
}
// Lubang baut gelap (cakram) pada bidang XY menghadap +Z / bidang YZ menghadap +X.
function holeZ(parent, x, y, z, r = 0.02) {
  return cyl(parent, r, 0.012, 0x1e293b, x, y, z, { axis: 'z', seg: 8, roughness: 0.9 });
}
function holeX(parent, x, y, z, r = 0.02) {
  return cyl(parent, r, 0.012, 0x1e293b, x, y, z, { axis: 'x', seg: 8, roughness: 0.9 });
}

// Palet warna identitas (dari builder lama) + turunan
const C = {
  soilDark: 0x5b3a22, clay: 0x7c4a2d, subsoil: 0xa06838, topsoil: 0x6e4a2c,
  grass: 0x4d7c3f, grassLight: 0x65a34e, gravel: 0x94a3b8, gravelDark: 0x64748b,
  rebar: 0x991b1b, rebarDark: 0x7f1d1d, tieWire: 0x334155,
  plywood: 0xd97706, plywoodLight: 0xe8a33d, timber: 0xb45309, timberDark: 0x92400e,
  concrete: 0xcbd5e1, concreteMid: 0x94a3b8, concreteCol: 0xbec8d4, mortar: 0xd8dee6,
  steel: 0x475569, steelLight: 0xe2e8f0, scaffold: 0x2563eb,
  brick: 0xb45309, cmu: 0x94a3b8, glass: 0x7dd3fc, frameWhite: 0xf8fafc,
  insulation: 0xf472b6, drywall: 0xe2e8f0,
};

export const DETAIL_STRUCTURAL = {

  // ================= soil_trench_cutaway (statis) =================
  // bbox lama 3.4 x 1.1 x 2.4; parit di tengah, lapisan tanah bertingkat.
  soil_trench_cutaway() {
    const a = wrap('soil_trench_cutaway');
    const rng = mulberry32(SEED + 500);
    // Lapisan bawah: lempung padat (dasar parit di y=0.42)
    bx(a.root, 3.4, 0.42, 2.4, C.clay, 0, 0.21, 0, { jitter: 0.02, lockAxes: 'y', segW: 5, segD: 4, shadeVariance: 0.09 });
    // Dinding parit kiri/kanan: subsoil lalu topsoil lalu rumput (bertangga masuk)
    for (const sgn of [-1, 1]) {
      bx(a.root, 1.12, 0.26, 2.4, C.subsoil, sgn * 1.14, 0.55, 0, { jitter: 0.018, lockAxes: 'xz', segD: 4, shadeVariance: 0.09 });
      bx(a.root, 1.04, 0.2, 2.4, C.topsoil, sgn * 1.18, 0.78, 0, { jitter: 0.018, lockAxes: 'xz', segD: 4, shadeVariance: 0.09 });
      bx(a.root, 1.0, 0.14, 2.4, C.grass, sgn * 1.2, 0.95, 0, { jitter: 0.02, lockAxes: 'xz', segW: 3, segD: 6, shadeVariance: 0.1 });
      // akar menjuntai dari tepi rumput ke dinding parit
      for (let i = 0; i < 5; i++) {
        const z = -1.0 + i * 0.5 + rng() * 0.2;
        tube(a.root, sgn * 0.72, 0.9, z, sgn * (0.62 + rng() * 0.08), 0.62 + rng() * 0.12, z + 0.05, 0.012, 0x8a6a42, { seg: 5 });
      }
      // rumpun rumput di permukaan
      for (let i = 0; i < 14; i++) {
        const x = sgn * (0.82 + rng() * 0.8), z = -1.1 + rng() * 2.2;
        const tuft = facetedCone(0.05 + rng() * 0.03, 0.13 + rng() * 0.09, 6,
          rng() > 0.5 ? C.grassLight : C.grass, { seed: SEED++ });
        tuft.position.set(x, 1.06, z);
        tuft.rotation.z = (rng() - 0.5) * 0.35;
        a.root.add(tuft);
      }
    }
    // Hamparan kerikil dasar parit + pipa drainase berlubang
    bx(a.root, 1.24, 0.1, 2.4, C.gravelDark, 0, 0.47, 0, { jitter: 0.015, lockAxes: 'xz', segW: 4, segD: 8, shadeVariance: 0.12 });
    for (let i = 0; i < 26; i++) {
      const rock = facetedRock(0.035 + rng() * 0.035, 0, rng() > 0.5 ? C.gravel : 0xb6c2d1, { seed: SEED++ });
      rock.position.set((rng() - 0.5) * 1.05, 0.53, (rng() - 0.5) * 2.25);
      rock.rotation.y = rng() * Math.PI;
      a.root.add(rock);
    }
    const pipe = cyl(a.root, 0.13, 2.38, 0x334155, 0, 0.6, 0, { axis: 'z', seg: 10, roughness: 0.6 });
    pipe.scale.y = 1;
    for (let i = 0; i < 7; i++) { // rusuk pipa + lubang perforasi atas
      const z = -1.02 + i * 0.34;
      cyl(a.root, 0.142, 0.045, 0x475569, 0, 0.6, z, { axis: 'z', seg: 10 });
      cyl(a.root, 0.028, 0.03, 0x0f172a, 0, 0.725, z + 0.15, { seg: 6 });
    }
    // Batu tertanam di muka potongan depan (z=+1.2) tiap lapisan
    for (let i = 0; i < 16; i++) {
      const layer = i % 3;
      const y = [0.2, 0.55, 0.78][layer];
      const x = (rng() - 0.5) * 3.1;
      if (Math.abs(x) < 0.68 && y > 0.42) continue; // jangan di mulut parit
      const rock = facetedRock(0.045 + rng() * 0.05, 0, [0x8d99ae, 0xa68a64, 0x7c6a52][layer], { seed: SEED++ });
      rock.position.set(x, y + (rng() - 0.5) * 0.12, 1.18);
      a.root.add(rock);
    }
    return a;
  },

  // ================= gravel_subbase_layer (animasi menyebar) =================
  // bbox lama 1.3 x 0.22 x 2.2.
  gravel_subbase_layer() {
    const a = wrap('gravel_subbase_layer');
    const rng = mulberry32(SEED + 700);
    // Lapisan tanah dasar terpadatkan + alas kerikil halus
    bx(a.root, 1.3, 0.07, 2.2, C.topsoil, 0, 0.035, 0, { jitter: 0.01, lockAxes: 'y', segW: 4, segD: 7, shadeVariance: 0.1 });
    bx(a.root, 1.26, 0.06, 2.16, 0x7d8aa0, 0, 0.1, 0, { jitter: 0.012, lockAxes: 'xz', segW: 5, segD: 9, shadeVariance: 0.13 });
    // Kerikil faceted satu-satu, dua lapis, muncul menyebar dari ujung -Z ke +Z
    const rocks = [];
    const palette = [0x94a3b8, 0xaebccf, 0x7d8aa0, 0xb6c2d1, 0x8d99ae, 0xc3cedd];
    for (let layer = 0; layer < 2; layer++) {
      const rows = 11, cols = 6;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (layer === 1 && rng() < 0.25) continue;
          const rad = 0.055 + rng() * 0.04;
          const rock = facetedRock(rad, 0, palette[Math.floor(rng() * palette.length)], { seed: SEED++ });
          rock.position.set(
            -0.52 + c * 0.21 + (rng() - 0.5) * 0.09 + layer * 0.07,
            0.135 + layer * 0.055 + rng() * 0.015,
            -1.0 + r * 0.2 + (rng() - 0.5) * 0.08);
          rock.rotation.set(rng() * 0.6, rng() * Math.PI, rng() * 0.6);
          a.root.add(markBase(rock));
          rocks.push({ obj: rock, row: r + layer * 2 });
        }
      }
    }
    const maxRow = 13;
    a.seekTo = (t) => {
      const u = cycleU(t, 7);
      for (const { obj, row } of rocks) dropIn(obj, stageE(u, row, maxRow), 0.16);
    };
    return a;
  },

  // ================= steel_rebar_cage (animasi sengkang naik) =================
  // bbox lama ~0.7 x 2.1 x 0.7.
  steel_rebar_cage() {
    const a = wrap('steel_rebar_cage');
    const H = 2.1, half = 0.3;
    // Blok spacer beton di kaki
    for (const x of [-half, half]) for (const z of [-half, half])
      bx(a.root, 0.11, 0.07, 0.11, C.concreteMid, x, 0.035, z, { jitter: 0.006 });
    // 8 batang vertikal: 4 sudut + 4 tengah sisi; tumbuh dari bawah
    const bars = [];
    const barPos = [[-half, -half], [half, -half], [-half, half], [half, half],
                    [0, -half], [0, half], [-half, 0], [half, 0]];
    for (const [x, z] of barPos) {
      const bar = cyl(a.root, 0.024, H, C.rebar, x, H / 2 + 0.05, z,
        { seg: 7, metalness: 0.45, roughness: 0.5, heightSegs: 6, shadeVariance: 0.05 });
      // rusuk ulir sederhana: cincin tipis berkala
      const g = new THREE.Group(); g.position.set(x, 0, z); a.root.add(g);
      for (let y = 0.25; y < H; y += 0.34)
        cyl(g, 0.029, 0.018, C.rebarDark, 0, y + 0.05, 0, { seg: 7, metalness: 0.45, roughness: 0.5 });
      bars.push({ bar, ribs: g });
    }
    // Sengkang persegi: 4 sisi batang + kait 135° di satu sudut + kawat ikat
    const stirrups = [];
    const nSt = 7;
    for (let i = 0; i < nSt; i++) {
      const y = 0.28 + i * 0.29;
      const g = new THREE.Group(); g.position.y = y; a.root.add(g);
      const r = 0.016, ext = half + 0.035;
      tube(g, -ext, 0, -ext, ext, 0, -ext, r, C.rebarDark, { seg: 6, metalness: 0.45, roughness: 0.5 });
      tube(g, -ext, 0, ext, ext, 0, ext, r, C.rebarDark, { seg: 6, metalness: 0.45, roughness: 0.5 });
      tube(g, -ext, 0, -ext, -ext, 0, ext, r, C.rebarDark, { seg: 6, metalness: 0.45, roughness: 0.5 });
      tube(g, ext, 0, -ext, ext, 0, ext, r, C.rebarDark, { seg: 6, metalness: 0.45, roughness: 0.5 });
      // kait miring masuk ke inti
      tube(g, ext, 0, ext, ext - 0.11, 0.07, ext - 0.11, r, C.rebarDark, { seg: 6 });
      tube(g, ext, 0, ext - 0.02, ext - 0.11, -0.07, ext - 0.13, r, C.rebarDark, { seg: 6 });
      // kawat ikat silang di 4 sudut
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        tube(g, sx * half - 0.035, 0.03, sz * half, sx * half + 0.035, -0.03, sz * half, 0.007, C.tieWire, { seg: 5 });
        tube(g, sx * half, 0.03, sz * half - 0.035, sx * half, -0.03, sz * half + 0.035, 0.007, C.tieWire, { seg: 5 });
      }
      g.userData.finalY = y;
      stirrups.push(g);
    }
    a.seekTo = (t) => {
      const u = cycleU(t, 8);
      // fase 1 (u 0..0.35): batang vertikal tumbuh
      const grow = easeOut(clamp01(u / 0.35));
      for (const { bar, ribs } of bars) {
        bar.visible = ribs.visible = grow > 0.002;
        bar.scale.y = Math.max(0.001, grow);
        bar.position.y = 0.05 + (H * grow) / 2;
        ribs.scale.y = Math.max(0.001, grow);
      }
      // fase 2: sengkang naik satu-satu dari bawah ke posisinya
      stirrups.forEach((g, i) => {
        const e = stageE(clamp01((u - 0.3) / 0.7), i, nSt);
        g.visible = e > 0.002;
        g.position.y = 0.12 + (g.userData.finalY - 0.12) * e;
        const s = Math.max(0.001, Math.min(1, e * 3));
        g.scale.set(s, 1, s);
      });
    };
    return a;
  },

  // ================= concrete_formwork_panel (animasi panel menutup) =================
  // bbox lama 1.2 x 1.5 x ~0.15; versi detail dua panel + rangka, kedalaman ~0.62.
  concrete_formwork_panel() {
    const a = wrap('concrete_formwork_panel');
    const W = 1.2, H = 1.5, gap = 0.3; // celah cor antar panel
    function panelAssembly(zFace, dir) {
      // dir=+1 panel depan (muka di zFace, rangka ke +Z), dir=-1 panel belakang
      const g = new THREE.Group(); a.root.add(g);
      // plywood muka dengan garis sambungan lembar + sekrup
      bx(g, W, H, 0.035, C.plywood, 0, H / 2, zFace + dir * 0.0175, { jitter: 0.004, segW: 3, segH: 4, shadeVariance: 0.07 });
      bx(g, W, 0.018, 0.006, C.timberDark, 0, H * 0.5, zFace - dir * 0.002);
      bx(g, 0.018, H, 0.006, C.timberDark, 0, H / 2, zFace - dir * 0.002);
      for (const x of [-0.45, -0.15, 0.15, 0.45]) for (const y of [0.25, 0.75, 1.25])
        cyl(g, 0.014, 0.01, 0x334155, x, y, zFace - dir * 0.004, { axis: 'z', seg: 6 });
      // stud kayu vertikal di belakang plywood
      for (const x of [-0.5, -0.25, 0, 0.25, 0.5])
        bx(g, 0.07, H, 0.09, C.timber, x, H / 2, zFace + dir * 0.08, { jitter: 0.004 });
      // waler baja horizontal ganda
      for (const y of [0.32, 0.78, 1.24]) {
        bx(g, W + 0.08, 0.07, 0.045, C.steel, 0, y, zFace + dir * 0.15, { metalness: 0.45, roughness: 0.45 });
        bx(g, W + 0.08, 0.07, 0.045, C.steel, 0, y, zFace + dir * 0.21, { metalness: 0.45, roughness: 0.45 });
      }
      return g;
    }
    const back = panelAssembly(-gap / 2, -1);
    const front = panelAssembly(gap / 2, 1);
    // Tulangan dinding terlihat di celah cor
    for (let i = 0; i < 6; i++)
      cyl(a.root, 0.016, H - 0.12, C.rebar, -0.5 + i * 0.2, H / 2, 0, { seg: 6, metalness: 0.45, roughness: 0.5 });
    for (let i = 0; i < 5; i++)
      cyl(a.root, 0.013, W - 0.12, C.rebarDark, 0, 0.22 + i * 0.3, 0.045, { axis: 'x', seg: 6, metalness: 0.45, roughness: 0.5 });
    // Tie rod menembus kedua panel + pelat washer & mur kupu di muka waler
    const tieEnds = [];
    for (const x of [-0.38, 0, 0.38]) for (const y of [0.32, 0.78, 1.24]) {
      cyl(a.root, 0.013, gap + 0.52, 0x9aa7ba, x, y, 0, { axis: 'z', seg: 6, metalness: 0.6, roughness: 0.35 });
      bx(back, 0.11, 0.11, 0.02, C.steel, x, y, -gap / 2 - 0.245, { metalness: 0.5 });
      const nut = new THREE.Group(); nut.position.set(x, y, gap / 2 + 0.245); front.add(nut);
      bx(nut, 0.11, 0.11, 0.02, C.steel, 0, 0, 0, { metalness: 0.5 });
      bx(nut, 0.13, 0.035, 0.035, 0x334155, 0, 0, 0.035, { rz: 0.5, metalness: 0.5 }); // sayap mur kupu
      tieEnds.push(nut);
    }
    // Prop diagonal penopang panel belakang + sepatu dasar
    for (const x of [-0.42, 0.42]) {
      tube(a.root, x, 1.18, -gap / 2 - 0.24, x, 0.04, -0.78, 0.028, C.scaffold, { seg: 7, metalness: 0.4 });
      bx(a.root, 0.16, 0.04, 0.16, C.steel, x, 0.02, -0.78);
      bx(a.root, 0.16, 0.04, 0.3, C.timber, x, 0.02, gap / 2 + 0.2);
    }
    a.seekTo = (t) => {
      const u = cycleU(t, 8);
      // panel depan meluncur menutup dari +Z, sedikit miring saat terbuka
      front.position.z = (1 - u) * 0.55;
      front.rotation.x = (1 - u) * -0.06;
    };
    return a;
  },

  // ================= poured_concrete_footing (statis) =================
  // bbox lama 1.4 x 0.81 x 1.4.
  poured_concrete_footing() {
    const a = wrap('poured_concrete_footing');
    const rng = mulberry32(SEED + 900);
    // alas kerikil pemadat
    bx(a.root, 1.52, 0.08, 1.52, C.gravelDark, 0, 0.04, 0, { jitter: 0.012, lockAxes: 'y', segW: 5, segD: 5, shadeVariance: 0.12 });
    for (let i = 0; i < 18; i++) {
      const rock = facetedRock(0.04 + rng() * 0.035, 0, rng() > 0.5 ? C.gravel : 0xb6c2d1, { seed: SEED++ });
      const ang = rng() * Math.PI * 2;
      rock.position.set(Math.cos(ang) * (0.62 + rng() * 0.12), 0.09, Math.sin(ang) * (0.62 + rng() * 0.12));
      a.root.add(rock);
    }
    // pad beton bertingkat dengan chamfer atas (kerucut terpancung 4 sisi)
    bx(a.root, 1.4, 0.3, 1.4, C.concrete, 0, 0.23, 0, { jitter: 0.008, segW: 3, segD: 3, shadeVariance: 0.05 });
    const chamfer = facetedCylinder(0.36, 0.62, 0.16, 4, 0xb9c6d6, { seed: SEED++, jitter: 0.006 });
    chamfer.position.y = 0.46;
    a.root.add(chamfer);
    // garis bekas bekisting + lubang tie pada muka pad
    bx(a.root, 1.41, 0.016, 1.41, 0xaebccf, 0, 0.3, 0);
    for (const x of [-0.42, 0.42]) holeZ(a.root, x, 0.23, 0.705, 0.026);
    // pier / pedestal kolom
    bx(a.root, 0.62, 0.34, 0.62, C.concreteMid, 0, 0.7, 0, { jitter: 0.007, segH: 2, shadeVariance: 0.05 });
    bx(a.root, 0.64, 0.03, 0.64, 0x7d8aa0, 0, 0.88, 0); // garis sambungan cor
    // tulangan starter menonjol: 8 batang + 2 sengkang pengikat di atas pier
    const half = 0.21;
    const pos = [[-half, -half], [half, -half], [-half, half], [half, half], [0, -half], [0, half], [-half, 0], [half, 0]];
    for (const [x, z] of pos) {
      cyl(a.root, 0.02, 0.44, C.rebar, x, 1.05, z, { seg: 7, metalness: 0.45, roughness: 0.5 });
      cyl(a.root, 0.026, 0.05, C.rebarDark, x, 1.29, z, { seg: 7 }); // ujung bengkok tanda
    }
    for (const y of [0.96, 1.18]) {
      const ext = half + 0.03, r = 0.013;
      tube(a.root, -ext, y, -ext, ext, y, -ext, r, C.rebarDark, { seg: 6 });
      tube(a.root, -ext, y, ext, ext, y, ext, r, C.rebarDark, { seg: 6 });
      tube(a.root, -ext, y, -ext, -ext, y, ext, r, C.rebarDark, { seg: 6 });
      tube(a.root, ext, y, -ext, ext, y, ext, r, C.rebarDark, { seg: 6 });
    }
    // angkur baut di sudut pier
    for (const x of [-0.24, 0.24]) for (const z of [-0.24, 0.24]) {
      cyl(a.root, 0.016, 0.14, 0x9aa7ba, x, 0.93, z, { seg: 6, metalness: 0.6 });
      cyl(a.root, 0.03, 0.028, C.steelLight, x, 0.99, z, { seg: 6, metalness: 0.65 });
    }
    return a;
  },

  // ================= concrete_column_segment (statis) =================
  // bbox lama 0.55 x 2.78 x 0.55 (termasuk dowel).
  concrete_column_segment() {
    const a = wrap('concrete_column_segment');
    // alas sepatu grout
    bx(a.root, 0.68, 0.07, 0.68, C.concreteMid, 0, 0.035, 0, { jitter: 0.006 });
    // badan kolom beton s.d. y=1.92, garis bekisting per 0.48 + lubang tie
    bx(a.root, 0.55, 1.85, 0.55, C.concreteCol, 0, 0.07 + 0.925, 0,
      { jitter: 0.006, segH: 4, shadeVariance: 0.045 });
    for (let i = 1; i < 4; i++)
      bx(a.root, 0.558, 0.014, 0.558, 0xa3b2c4, 0, 0.07 + i * 0.4625, 0);
    for (const y of [0.55, 1.45]) for (const x of [-0.16, 0.16]) {
      holeZ(a.root, x, y, 0.278, 0.024);
      holeX(a.root, 0.278, y, x, 0.024);
    }
    // sudut kolom chamfer strip terang
    for (const sx of [-1, 1]) for (const sz of [-1, 1])
      bx(a.root, 0.035, 1.85, 0.035, 0xd3dce8, sx * 0.262, 0.995, sz * 0.262, { ry: Math.PI / 4 });
    // ujung atas: beton berhenti, sangkar tulangan terbuka (lap splice)
    bx(a.root, 0.56, 0.035, 0.56, 0x9fb0c2, 0, 1.94, 0); // muka sambungan cor kasar
    const half = 0.19;
    const pos = [[-half, -half], [half, -half], [-half, half], [half, half], [0, -half], [0, half], [-half, 0], [half, 0]];
    for (const [x, z] of pos) {
      cyl(a.root, 0.021, 0.78, C.rebar, x, 2.3, z, { seg: 7, metalness: 0.45, roughness: 0.5 });
      // batang pasangan splice di samping batang utama (4 sudut)
      if (Math.abs(x) === half && Math.abs(z) === half)
        cyl(a.root, 0.021, 0.55, C.rebarDark, x * 0.78, 2.18, z * 0.78, { seg: 7, metalness: 0.45, roughness: 0.5 });
    }
    for (const y of [2.05, 2.3, 2.55]) {
      const ext = half + 0.032, r = 0.013;
      tube(a.root, -ext, y, -ext, ext, y, -ext, r, C.rebarDark, { seg: 6 });
      tube(a.root, -ext, y, ext, ext, y, ext, r, C.rebarDark, { seg: 6 });
      tube(a.root, -ext, y, -ext, -ext, y, ext, r, C.rebarDark, { seg: 6 });
      tube(a.root, ext, y, -ext, ext, y, ext, r, C.rebarDark, { seg: 6 });
      // kawat ikat sudut
      tube(a.root, -half - 0.03, y + 0.025, -half, -half + 0.03, y - 0.025, -half, 0.006, C.tieWire, { seg: 5 });
    }
    return a;
  },

  // ================= structural_i_beam (statis) =================
  // bbox lama 0.24 x 0.43 x 2.8 (sumbu panjang Z).
  structural_i_beam() {
    const a = wrap('structural_i_beam');
    const L = 2.8, H = 0.43, flangeW = 0.24, flangeT = 0.045, webT = 0.04;
    const primer = 0x991b1b, primerDark = 0x7f1d1d;
    // flens atas/bawah + web: profil I beneran
    bx(a.root, flangeW, flangeT, L, primer, 0, flangeT / 2, 0, { metalness: 0.4, roughness: 0.5, segD: 6, shadeVariance: 0.04 });
    bx(a.root, flangeW, flangeT, L, primer, 0, H - flangeT / 2, 0, { metalness: 0.4, roughness: 0.5, segD: 6, shadeVariance: 0.04 });
    bx(a.root, webT, H - flangeT * 2, L, primerDark, 0, H / 2, 0, { metalness: 0.4, roughness: 0.52, segD: 6, shadeVariance: 0.04 });
    // fillet sudut web-flens (strip miring)
    for (const sy of [flangeT + 0.016, H - flangeT - 0.016]) for (const sx of [-1, 1])
      bx(a.root, 0.045, 0.045, L, primerDark, sx * (webT / 2 + 0.014), sy, 0, { rz: Math.PI / 4, metalness: 0.4 });
    // pelat pengaku (stiffener) melintang di 3 titik
    for (const z of [-0.95, 0, 0.95]) for (const sx of [-1, 1])
      bx(a.root, (flangeW - webT) / 2 - 0.01, H - flangeT * 2, 0.03, primer,
        sx * (webT / 2 + (flangeW - webT) / 4), H / 2, z, { metalness: 0.4, roughness: 0.5 });
    // pelat ujung sambungan + lubang baut (ujung +Z), pelat tumpu ujung -Z
    bx(a.root, 0.34, 0.47, 0.035, C.steel, 0, 0.235, L / 2 + 0.017, { metalness: 0.5, roughness: 0.42 });
    for (const x of [-0.11, 0.11]) for (const y of [0.09, 0.215, 0.34])
      holeZ(a.root, x, y, L / 2 + 0.037, 0.026);
    bx(a.root, 0.32, 0.04, 0.4, C.steel, 0, 0.02, -L / 2 + 0.2, { metalness: 0.5, roughness: 0.42 });
    // shear stud di flens atas (untuk komposit lantai)
    for (let i = 0; i < 7; i++) {
      const z = -1.15 + i * 0.38;
      cyl(a.root, 0.016, 0.075, 0x9aa7ba, 0, H + 0.037, z, { seg: 7, metalness: 0.6, roughness: 0.35 });
      cyl(a.root, 0.03, 0.02, 0x9aa7ba, 0, H + 0.08, z, { seg: 8, metalness: 0.6, roughness: 0.35 });
    }
    // lubang baut di web dekat ujung (sambungan geser)
    for (const z of [L / 2 - 0.18, L / 2 - 0.38]) for (const y of [0.14, 0.29])
      holeX(a.root, webT / 2 + 0.002, y, z, 0.024);
    return a;
  },

  // ================= bolted_gusset_joint (statis) =================
  // bbox lama pelat 0.65; versi detail dua batang kanal + gusset segitiga ganda.
  bolted_gusset_joint() {
    const a = wrap('bolted_gusset_joint');
    // Batang horizontal (kanal: web + 2 flens) dari kiri ke titik buhul
    function channel(parent, x1, y1, x2, y2, color) {
      const g = new THREE.Group(); parent.add(g);
      const len = Math.hypot(x2 - x1, y2 - y1), ang = Math.atan2(y2 - y1, x2 - x1);
      g.position.set(x1, y1, 0); g.rotation.z = ang;
      bx(g, len, 0.2, 0.035, color, len / 2, 0, 0, { metalness: 0.45, roughness: 0.45 }); // web
      bx(g, len, 0.035, 0.11, color, len / 2, 0.1, 0.038, { metalness: 0.45, roughness: 0.45 }); // flens atas
      bx(g, len, 0.035, 0.11, color, len / 2, -0.1, 0.038, { metalness: 0.45, roughness: 0.45 }); // flens bawah
      return g;
    }
    const nodeX = 0.18, nodeY = 0.34;
    channel(a.root, -0.72, nodeY, nodeX + 0.12, nodeY, 0x7f1d1d);            // batang mendatar
    channel(a.root, nodeX, nodeY, 0.66, 0.94, 0x991b1b);                      // batang diagonal naik
    channel(a.root, nodeX, nodeY, 0.6, 0.15, 0x7f1d1d);                      // batang diagonal turun (kaki)
    // Pelat gusset segitiga di dua sisi buhul
    const shape = new THREE.Shape();
    shape.moveTo(-0.34, 0.1); shape.lineTo(0.62, 0.1); shape.lineTo(0.55, 0.78);
    shape.lineTo(0.05, 0.62); shape.lineTo(-0.34, 0.58); shape.closePath();
    for (const zOff of [0.045, -0.075]) {
      const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.03, bevelEnabled: false });
      const plate = makeFacetedMesh(geo, C.steel, { seed: SEED++, metalness: 0.5, roughness: 0.42, shadeVariance: 0.04 });
      plate.position.z = zOff;
      a.root.add(plate);
    }
    // Kelompok baut per batang: mendatar 4, diagonal naik 3, diagonal turun 3
    const boltPts = [
      [-0.2, nodeY], [-0.02, nodeY], [-0.2, nodeY + 0.0], // (dirapikan di bawah)
    ];
    boltPts.length = 0;
    for (const x of [-0.24, -0.08]) for (const dy of [-0.055, 0.055]) boltPts.push([x, nodeY + dy]);
    for (let i = 0; i < 3; i++) {
      const f = 0.32 + i * 0.24;
      boltPts.push([nodeX + (0.66 - nodeX) * f, nodeY + (0.94 - nodeY) * f]);
      const f2 = 0.3 + i * 0.26;
      boltPts.push([nodeX + (0.6 - nodeX) * f2, nodeY + (0.15 - nodeY) * f2]);
    }
    for (const [x, y] of boltPts) boltX(a.root, x, y, 0, 0.19, 0.03);
    // pelat tumpu kaki + angkur
    bx(a.root, 0.34, 0.035, 0.3, C.steel, 0.6, 0.018, 0, { metalness: 0.5 });
    for (const dx of [-0.12, 0.12]) for (const dz of [-0.1, 0.1]) {
      cyl(a.root, 0.015, 0.09, 0x9aa7ba, 0.6 + dx, 0.07, dz, { seg: 6, metalness: 0.6 });
      cyl(a.root, 0.028, 0.026, C.steelLight, 0.6 + dx, 0.1, dz, { seg: 6, metalness: 0.65 });
    }
    return a;
  },

  // ================= precast_floor_slab (statis) =================
  // bbox lama 1.2 x 0.24 x 2.6; hollow-core beneran: rongga terlihat di ujung.
  precast_floor_slab() {
    const a = wrap('precast_floor_slab');
    const W = 1.2, H = 0.24, L = 2.6;
    const conc = 0xcbd5e1, concSide = 0xb9c6d6;
    // flens atas & bawah
    bx(a.root, W, 0.055, L, conc, 0, H - 0.0275, 0, { jitter: 0.005, segW: 3, segD: 6, shadeVariance: 0.04 });
    bx(a.root, W, 0.055, L, conc, 0, 0.0275, 0, { jitter: 0.005, segW: 3, segD: 6, shadeVariance: 0.04 });
    // web antar rongga: 6 web membentuk 5 rongga memanjang
    const cores = 5, webW = 0.075;
    const coreW = (W - webW * (cores + 1)) / cores;
    for (let i = 0; i <= cores; i++) {
      const x = -W / 2 + webW / 2 + i * (webW + coreW);
      bx(a.root, webW, H - 0.11, L, concSide, x, H / 2, 0, { jitter: 0.004, segD: 6, shadeVariance: 0.04 });
    }
    // dinding dalam rongga gelap (tabung terbuka terlihat dari ujung)
    for (let i = 0; i < cores; i++) {
      const x = -W / 2 + webW + coreW / 2 + i * (webW + coreW);
      const tubeIn = cyl(a.root, coreW * 0.52, L - 0.04, 0x475569, x, H / 2, 0,
        { axis: 'z', seg: 9, roughness: 0.95, side: THREE.DoubleSide });
      tubeIn.scale.x = 1.0; tubeIn.scale.z = 1.0;
    }
    // strand prategang: titik baja di muka ujung bawah tiap web
    for (let i = 0; i <= cores; i++) {
      const x = -W / 2 + webW / 2 + i * (webW + coreW);
      for (const zFace of [L / 2, -L / 2])
        cyl(a.root, 0.016, 0.02, 0x334155, x, 0.045, zFace + Math.sign(zFace) * 0.004,
          { axis: 'z', seg: 6, metalness: 0.6, roughness: 0.35 });
    }
    // alur kunci grout di sisi panjang (notch memanjang)
    for (const sx of [-1, 1]) {
      bx(a.root, 0.025, 0.07, L, 0x9fb0c2, sx * (W / 2 - 0.006), H / 2, 0, { segD: 6 });
      bx(a.root, 0.03, 0.035, L, conc, sx * (W / 2 - 0.004), H - 0.035, 0);
      bx(a.root, 0.03, 0.035, L, conc, sx * (W / 2 - 0.004), 0.035, 0);
    }
    // loop angkat baja di permukaan atas
    for (const z of [-0.85, 0.85]) {
      tube(a.root, -0.09, H, z, -0.09, H + 0.11, z, 0.014, 0x475569, { seg: 6, metalness: 0.55 });
      tube(a.root, 0.09, H, z, 0.09, H + 0.11, z, 0.014, 0x475569, { seg: 6, metalness: 0.55 });
      tube(a.root, -0.09, H + 0.11, z, 0.09, H + 0.11, z, 0.014, 0x475569, { seg: 6, metalness: 0.55 });
    }
    // tanda cat identifikasi di atas
    bx(a.root, 0.3, 0.008, 0.12, 0x2563eb, -0.3, H + 0.004, 0.2);
    return a;
  },

  // ================= brick_wall_course (animasi bata per lapis) =================
  // bbox lama 1.6 x 1.1 x 0.21.
  brick_wall_course() {
    const a = wrap('brick_wall_course');
    const rng = mulberry32(SEED + 1100);
    const W = 1.6, wallH = 1.1, depth = 0.2;
    // fondasi strip beton + lapisan anti-lembap (DPC) hitam
    bx(a.root, W + 0.06, 0.09, depth + 0.08, C.concreteMid, 0, 0.045, 0, { jitter: 0.006 });
    bx(a.root, W, 0.025, depth + 0.01, 0x1e293b, 0, 0.102, 0);
    // alas mortar penuh di belakang (nat terlihat di celah antar bata)
    bx(a.root, W, wallH - 0.11, depth - 0.05, C.mortar, 0, 0.115 + (wallH - 0.11) / 2, -0.012,
      { jitter: 0.004, segW: 4, segH: 5, shadeVariance: 0.05 });
    // bata per bata, stretcher bond: lapis ganjil geser setengah bata + bata potong di ujung
    const brickL = 0.365, brickH = 0.105, joint = 0.018;
    const rows = 8;
    const palette = [0xb45309, 0xa64a1f, 0xc05a24, 0x9c3f1c, 0xb85c2e, 0xa8502a];
    const bricks = [];
    for (let row = 0; row < rows; row++) {
      const y = 0.115 + brickH / 2 + row * (brickH + joint);
      const offset = (row % 2) * (brickL + joint) / 2;
      let x = -W / 2 - offset;
      while (x < W / 2 - 0.02) {
        const x0 = Math.max(x, -W / 2), x1 = Math.min(x + brickL, W / 2);
        const len = x1 - x0;
        if (len > 0.05) {
          const col = palette[Math.floor(rng() * palette.length)];
          const b = bx(a.root, len - joint * 0.7, brickH, depth, col,
            (x0 + x1) / 2, y, 0, { jitter: 0.004, shadeVariance: 0.07 });
          // lekukan frog di muka bata utuh
          if (len > brickL * 0.8)
            bx(b, len * 0.55, brickH * 0.45, 0.012, 0x8f3d17, 0, 0, depth / 2 - 0.002);
          bricks.push({ obj: markBase(b), row });
        }
        x += brickL + joint;
      }
    }
    // lapis penutup (coping) beton miring dua sisi
    const cope = bx(a.root, W + 0.08, 0.07, depth + 0.1, C.concrete, 0, wallH + 0.035, 0, { jitter: 0.005 });
    cope.rotation.x = 0.0;
    bx(a.root, W + 0.08, 0.05, 0.16, 0xb9c6d6, 0, wallH + 0.085, 0.045, { rx: 0.42 });
    bx(a.root, W + 0.08, 0.05, 0.16, 0xb9c6d6, 0, wallH + 0.085, -0.045, { rx: -0.42 });
    a.seekTo = (t) => {
      const u = cycleU(t, 8.5);
      for (const { obj, row } of bricks) dropIn(obj, stageE(u, row, rows), 0.2);
    };
    return a;
  },

  // ================= cmu_block_wall (animasi blok per lapis) =================
  // bbox lama ~1.6 x 1.19 x 0.24.
  cmu_block_wall() {
    const a = wrap('cmu_block_wall');
    const rng = mulberry32(SEED + 1300);
    const W = 1.6, depth = 0.24;
    bx(a.root, W + 0.06, 0.08, depth + 0.08, C.concreteMid, 0, 0.04, 0, { jitter: 0.006 });
    // alas mortar belakang tipis agar nat terbaca
    bx(a.root, W, 1.06, 0.03, C.mortar, 0, 0.08 + 0.53, -depth / 2 + 0.015, { shadeVariance: 0.05 });
    // Blok berongga dua sel: 2 kulit muka + 3 web (ujung & tengah)
    const blkL = 0.5, blkH = 0.2, joint = 0.02, shell = 0.035, web = 0.04;
    const rows = 5;
    const palette = [0x94a3b8, 0x8d99ae, 0x9fb0c2, 0x8795ab];
    const blocks = [];
    function makeBlock(len, x, y, row) {
      const g = new THREE.Group(); g.position.set(x, y, 0); a.root.add(g);
      const col = palette[Math.floor(rng() * palette.length)];
      const o = { jitter: 0.004, shadeVariance: 0.06 };
      bx(g, len, blkH, shell, col, 0, 0, depth / 2 - shell / 2, o);          // kulit depan
      bx(g, len, blkH, shell, col, 0, 0, -depth / 2 + shell / 2, o);         // kulit belakang
      const inner = depth - shell * 2;
      bx(g, web, blkH, inner, col, -len / 2 + web / 2, 0, 0, o);             // web ujung kiri
      bx(g, web, blkH, inner, col, len / 2 - web / 2, 0, 0, o);              // web ujung kanan
      if (len > blkL * 0.7) bx(g, web, blkH, inner, col, 0, 0, 0, o);        // web tengah -> dua rongga
      // bibir mortar di atas blok
      bx(g, len, 0.014, depth - 0.02, C.mortar, 0, blkH / 2 + 0.004, 0);
      blocks.push({ obj: markBase(g), row });
      return g;
    }
    for (let row = 0; row < rows; row++) {
      const y = 0.08 + blkH / 2 + row * (blkH + joint);
      const offset = (row % 2) * (blkL + joint) / 2;
      let x = -W / 2 - offset;
      while (x < W / 2 - 0.02) {
        const x0 = Math.max(x, -W / 2), x1 = Math.min(x + blkL, W / 2);
        if (x1 - x0 > 0.06) makeBlock(x1 - x0 - joint * 0.7, (x0 + x1) / 2, y, row);
        x += blkL + joint;
      }
    }
    // tulangan vertikal + grout terlihat di rongga lapis teratas (satu sel terisi)
    const topY = 0.08 + rows * (blkH + joint);
    cyl(a.root, 0.016, 0.22, C.rebar, -0.38, topY + 0.05, 0, { seg: 7, metalness: 0.45, roughness: 0.5 });
    bx(a.root, 0.17, 0.05, depth - 0.09, 0x7d8aa0, -0.38, topY - 0.02, 0); // grout penuh di sel itu
    // balok ring / bond beam di puncak sebagian panjang
    bx(a.root, 0.78, 0.09, depth, C.concrete, 0.4, topY + 0.045, 0, { jitter: 0.005 });
    cyl(a.root, 0.013, 0.7, C.rebarDark, 0.4, topY + 0.045, 0.06, { axis: 'x', seg: 6 });
    cyl(a.root, 0.013, 0.7, C.rebarDark, 0.4, topY + 0.045, -0.06, { axis: 'x', seg: 6 });
    a.seekTo = (t) => {
      const u = cycleU(t, 8.5);
      for (const { obj, row } of blocks) dropIn(obj, stageE(u, row, rows), 0.2);
    };
    return a;
  },

  // ================= wooden_roof_truss (animasi web terpasang) =================
  // bbox lama 2.8 x ~0.95 x 0.1.
  wooden_roof_truss() {
    const a = wrap('wooden_roof_truss');
    const span = 2.8, apexY = 0.92, chordY = 0.14, thick = 0.11, depth = 0.09;
    const wood = 0xd97706, woodDark = 0xb45309;
    // tumpuan dinding di dua ujung
    for (const sx of [-1, 1]) {
      bx(a.root, 0.34, 0.08, 0.3, C.cmu, sx * (span / 2 - 0.1), 0.04, 0, { jitter: 0.005 });
      bx(a.root, 0.3, 0.035, 0.24, C.timberDark, sx * (span / 2 - 0.1), 0.098, 0); // wall plate
    }
    // chord bawah + chord atas (rafter) — rangka utama selalu ada
    bx(a.root, span, thick, depth, wood, 0, chordY, 0, { jitter: 0.003, segW: 6, shadeVariance: 0.06 });
    beam(a.root, -span / 2, chordY + 0.03, 0, apexY, thick, depth, woodDark);
    beam(a.root, span / 2, chordY + 0.03, 0, apexY, thick, depth, woodDark);
    // web segitiga: king post tengah, queen post, diagonal strut
    const webs = [];
    const webDefs = [
      [0, chordY, 0, apexY - 0.05],                       // king post
      [-0.7, chordY, -0.7, 0.52], [0.7, chordY, 0.7, 0.52], // queen post
      [-0.7, chordY + 0.02, 0, 0.55], [0.7, chordY + 0.02, 0, 0.55], // diagonal ke tengah
      [-1.28, chordY + 0.05, -0.7, 0.52], [1.28, chordY + 0.05, 0.7, 0.52], // strut tepi
    ];
    webDefs.forEach(([x1, y1, x2, y2], i) => {
      const w = beam(a.root, x1, y1, x2, y2, 0.085, depth - 0.015, i % 2 ? wood : woodDark);
      webs.push(markBase(w));
    });
    // pelat sambung logam bergigi (nail plate) di tiap buhul, dua sisi
    const joints = [[0, apexY - 0.04], [0, chordY], [-0.7, chordY], [0.7, chordY],
                    [-0.7, 0.52], [0.7, 0.52], [-1.3, chordY + 0.05], [1.3, chordY + 0.05]];
    const plates = [];
    for (const [x, y] of joints) for (const sz of [-1, 1]) {
      const p = bx(a.root, 0.17, 0.17, 0.012, 0x9aa7ba, x, y, sz * (depth / 2 + 0.008),
        { metalness: 0.55, roughness: 0.4, shadeVariance: 0.1, segW: 3, segH: 3 });
      plates.push(markBase(p));
    }
    // gording (purlin) melintang di atas rafter — petunjuk arah atap
    for (const f of [0.3, 0.62, 0.94]) for (const sx of [-1, 1]) {
      const x = sx * (span / 2) * (1 - f), y = chordY + 0.09 + (apexY - chordY) * f;
      bx(a.root, 0.07, 0.09, 0.62, C.timber, x, y, 0, { rz: sx * -0.5, jitter: 0.003 });
    }
    a.seekTo = (t) => {
      const u = cycleU(t, 8);
      webs.forEach((w, i) => dropIn(w, stageE(u, i, webs.length), 0.18));
      plates.forEach((p, i) => {
        const e = stageE(clamp01((u - 0.45) / 0.55), Math.floor(i / 2), joints.length);
        p.visible = e > 0.002;
        const s = Math.max(0.001, e); p.scale.set(s, s, 1);
      });
    };
    return a;
  },

  // ================= corrugated_roof_panel (statis) =================
  // bbox lama 1.4 x 0.07 x 2.2; gelombang trapesium beneran di atas gording.
  corrugated_roof_panel() {
    const a = wrap('corrugated_roof_panel');
    const W = 1.4, L = 2.2, sheetY = 0.16;
    const metal = 0x64748b, metalLight = 0x7d8fa8;
    // gording baja C di bawah lembaran
    for (const z of [-0.85, 0, 0.85]) {
      bx(a.root, W, 0.11, 0.04, C.steel, 0, 0.075, z, { metalness: 0.45, roughness: 0.45 });
      bx(a.root, W, 0.03, 0.09, C.steel, 0, 0.135, z + 0.025, { metalness: 0.45, roughness: 0.45 });
      bx(a.root, W, 0.03, 0.09, C.steel, 0, 0.015, z + 0.025, { metalness: 0.45, roughness: 0.45 });
    }
    // Profil trapesium: puncak datar - lereng - lembah datar - lereng, berulang.
    // Tiap segmen profil = strip tipis miring/datar sepanjang L.
    const ribH = 0.055, pitch = 0.28;
    const prof = []; // [x, y] titik profil dari kiri ke kanan
    let x = -W / 2;
    prof.push([x, 0]);
    while (x < W / 2 - 0.01) {
      prof.push([x + pitch * 0.32, 0]);            // lembah
      prof.push([x + pitch * 0.48, ribH]);        // naik
      prof.push([x + pitch * 0.8, ribH]);         // puncak
      prof.push([x + pitch, 0]);                  // turun
      x += pitch;
    }
    for (let i = 0; i < prof.length - 1; i++) {
      const [x1, y1] = prof[i], [x2, y2] = prof[i + 1];
      const len = Math.hypot(x2 - x1, y2 - y1);
      const seg = bx(a.root, len + 0.004, 0.014, L, (y1 + y2) / 2 > ribH * 0.6 ? metalLight : metal,
        (x1 + x2) / 2, sheetY + (y1 + y2) / 2, 0,
        { metalness: 0.55, roughness: 0.38, segD: 5, shadeVariance: 0.05 });
      seg.rotation.z = Math.atan2(y2 - y1, x2 - x1);
    }
    // sekrup self-drilling + washer karet di puncak gelombang, baris di tiap gording
    for (let r = 0; r < 5; r++) {
      const cx = -W / 2 + pitch * (0.64 + r);
      if (cx > W / 2 - 0.05) continue;
      for (const z of [-0.85, 0, 0.85]) {
        cyl(a.root, 0.026, 0.012, 0x1e293b, cx, sheetY + ribH + 0.012, z, { seg: 8 }); // washer
        cyl(a.root, 0.017, 0.024, C.steelLight, cx, sheetY + ribH + 0.026, z, { seg: 6, metalness: 0.65, roughness: 0.3 }); // kepala hex
      }
    }
    // lipatan tepi (edge fold) + strip penutup sambungan memanjang
    bx(a.root, 0.02, 0.07, L, metal, -W / 2 + 0.005, sheetY - 0.028, 0, { metalness: 0.55, roughness: 0.38 });
    bx(a.root, 0.02, 0.07, L, metal, W / 2 - 0.005, sheetY - 0.028, 0, { metalness: 0.55, roughness: 0.38 });
    return a;
  },

  // ================= scaffolding_bay (animasi tingkat naik) =================
  // bbox lama 1.8 x 2.4 x 0.9, pipa biru.
  scaffolding_bay() {
    const a = wrap('scaffolding_bay');
    const X = 0.9, Z = 0.45, H = 2.4, pipe = C.scaffold;
    const o = { seg: 8, metalness: 0.4, roughness: 0.42 };
    const parts = []; // {obj, level}
    function addPart(obj, level) { parts.push({ obj: markBase(obj), level }); return obj; }
    // sepatu dasar + screw jack (level 0, selalu ada)
    for (const x of [-X, X]) for (const z of [-Z, Z]) {
      bx(a.root, 0.17, 0.03, 0.17, C.steel, x, 0.015, z, { metalness: 0.5 });
      cyl(a.root, 0.026, 0.14, 0x9aa7ba, x, 0.1, z, { seg: 7, metalness: 0.6 });
      bx(a.root, 0.3, 0.05, 0.24, C.timber, x, 0.025, z); // papan alas
    }
    // standar vertikal per tingkat (2 tingkat @1.2)
    for (let lvl = 0; lvl < 2; lvl++) {
      const y0 = 0.14 + lvl * 1.06, y1 = y0 + 1.06;
      for (const x of [-X, X]) for (const z of [-Z, Z])
        addPart(tube(a.root, x, y0, z, x, y1, z, 0.033, pipe, o), lvl);
      // ledger mendatar depan-belakang + transom melintang di puncak tingkat
      for (const z of [-Z, Z]) addPart(tube(a.root, -X, y1 - 0.06, z, X, y1 - 0.06, z, 0.03, pipe, o), lvl);
      for (const x of [-X, X]) addPart(tube(a.root, x, y1 - 0.06, -Z, x, y1 - 0.06, Z, 0.03, pipe, o), lvl);
      // ledger tengah (guardrail tengah tingkat atas / pengaku tingkat bawah)
      for (const z of [-Z, Z]) addPart(tube(a.root, -X, y0 + 0.55, z, X, y0 + 0.55, z, 0.026, pipe, o), lvl);
      // diagonal brace muka depan + sisi
      addPart(tube(a.root, -X, y0 + 0.05, Z, X, y1 - 0.1, Z, 0.024, 0x1d4ed8, o), lvl);
      addPart(tube(a.root, X, y0 + 0.05, -Z, X, y1 - 0.1, Z, 0.024, 0x1d4ed8, o), lvl);
      // coupler di tiap sambungan standar-ledger
      for (const x of [-X, X]) for (const z of [-Z, Z]) {
        addPart(bx(a.root, 0.095, 0.095, 0.095, 0x334155, x, y1 - 0.06, z, { metalness: 0.5, roughness: 0.4 }), lvl);
        addPart(cyl(a.root, 0.02, 0.05, C.steelLight, x, y1 - 0.06, z + Math.sign(z) * 0.06,
          { axis: 'z', seg: 6, metalness: 0.6 }), lvl);
      }
      // papan plank 3 lembar + toe board di puncak tingkat
      for (let i = 0; i < 3; i++)
        addPart(bx(a.root, 1.86, 0.045, 0.27, i % 2 ? C.plywoodLight : C.plywood,
          0, y1 + 0.02, -0.29 + i * 0.29, { jitter: 0.004, segW: 5, shadeVariance: 0.07 }), lvl);
      addPart(bx(a.root, 1.86, 0.16, 0.03, C.timber, 0, y1 + 0.12, Z - 0.015, { jitter: 0.003 }), lvl);
    }
    // tangga akses di sisi kiri (level 1)
    for (const dz of [-0.18, 0.18])
      addPart(tube(a.root, -X - 0.02, 0.05, dz, -X - 0.02, 1.26, dz, 0.024, 0xfacc15, o), 1);
    for (let i = 0; i < 5; i++)
      addPart(tube(a.root, -X - 0.02, 0.28 + i * 0.26, -0.18, -X - 0.02, 0.28 + i * 0.26, 0.18, 0.018, 0xfacc15, o), 1);
    // jaring pengaman sebagian di muka belakang tingkat atas
    const net = bx(a.root, 1.7, 0.9, 0.012, 0x22c55e, 0, 1.72, -Z - 0.02,
      { transparent: true, opacity: 0.32, segW: 8, segH: 5, shadeVariance: 0.15 });
    addPart(net, 1);
    a.seekTo = (t) => {
      const u = cycleU(t, 8.5);
      // tingkat 0 bangun u 0..0.5, tingkat 1 u 0.45..1, per bagian berurutan
      const perLevel = [parts.filter(p => p.level === 0), parts.filter(p => p.level === 1)];
      perLevel.forEach((list, lvl) => {
        const lu = clamp01((u - lvl * 0.45) / 0.55);
        list.forEach((p, i) => dropIn(p.obj, stageE(lu, i, list.length), 0.16));
      });
    };
    return a;
  },

  // ================= window_frame_assembly (animasi daun membuka) =================
  // bbox lama 1.1 x 1.3 x 0.16.
  window_frame_assembly() {
    const a = wrap('window_frame_assembly');
    const W = 1.1, H = 1.3, frame = C.frameWhite, seal = 0x334155;
    const glassO = { transparent: true, opacity: 0.45, roughness: 0.12, metalness: 0.15, side: THREE.DoubleSide };
    // kusen luar: jamb kiri/kanan, head, sill miring + ambang bawah
    bx(a.root, 0.09, H, 0.13, frame, -W / 2 + 0.045, H / 2, 0, { jitter: 0.002 });
    bx(a.root, 0.09, H, 0.13, frame, W / 2 - 0.045, H / 2, 0, { jitter: 0.002 });
    bx(a.root, W, 0.09, 0.13, frame, 0, H - 0.045, 0, { jitter: 0.002 });
    bx(a.root, W + 0.1, 0.07, 0.22, frame, 0, 0.055, 0.03, { rx: 0.1, jitter: 0.002 }); // sill
    bx(a.root, W, 0.05, 0.13, frame, 0, 0.025, 0);
    // mullion tengah membagi: kiri kaca mati, kanan daun casement
    bx(a.root, 0.07, H - 0.14, 0.11, frame, -0.06, H / 2 + 0.01, 0);
    // ventilasi trickle di head
    bx(a.root, 0.5, 0.035, 0.02, seal, -0.15, H - 0.045, 0.07);
    for (let i = 0; i < 5; i++) bx(a.root, 0.07, 0.012, 0.012, 0x64748b, -0.35 + i * 0.1, H - 0.045, 0.082);
    // kaca mati kiri + bead penahan + seal karet
    bx(a.root, 0.4, H - 0.2, 0.018, C.glass, -0.315, H / 2 + 0.01, 0, glassO);
    bx(a.root, 0.44, 0.035, 0.03, frame, -0.315, H - 0.115, 0.045);
    bx(a.root, 0.44, 0.035, 0.03, frame, -0.315, 0.135, 0.045);
    bx(a.root, 0.035, H - 0.2, 0.03, frame, -0.515, H / 2 + 0.01, 0.045);
    bx(a.root, 0.035, H - 0.2, 0.03, frame, -0.115, H / 2 + 0.01, 0.045);
    // pantulan diagonal tipis di kaca mati
    const shine = bx(a.root, 0.1, H - 0.35, 0.004, 0xe0f2fe, -0.38, H / 2, 0.014,
      { transparent: true, opacity: 0.5, roughness: 0.1 });
    shine.rotation.z = 0.35;
    // Daun casement kanan: pivot engsel di jamb kanan, membuka keluar (+Z)
    const sashW = 0.46, sashH = H - 0.18;
    const pivot = new THREE.Group();
    pivot.position.set(W / 2 - 0.09, 0.1, 0.02);
    a.root.add(pivot);
    const sg = new THREE.Group(); sg.position.x = -sashW / 2; pivot.add(sg);
    bx(sg, sashW, 0.07, 0.07, frame, 0, sashH - 0.035, 0);              // rel atas daun
    bx(sg, sashW, 0.09, 0.07, frame, 0, 0.045, 0);                      // rel bawah daun
    bx(sg, 0.07, sashH, 0.07, frame, -sashW / 2 + 0.035, sashH / 2, 0); // stile kunci
    bx(sg, 0.07, sashH, 0.07, frame, sashW / 2 - 0.035, sashH / 2, 0);  // stile engsel
    bx(sg, sashW - 0.1, sashH - 0.13, 0.016, C.glass, 0, sashH / 2 + 0.01, 0, glassO);
    // seal karet keliling daun
    bx(sg, sashW - 0.04, 0.02, 0.02, seal, 0, sashH - 0.085, -0.04);
    bx(sg, sashW - 0.04, 0.02, 0.02, seal, 0, 0.1, -0.04);
    // handle tuas + roset di stile kunci
    cyl(sg, 0.032, 0.025, 0x9aa7ba, -sashW / 2 + 0.035, sashH * 0.48, 0.05,
      { axis: 'z', seg: 9, metalness: 0.65, roughness: 0.3 });
    const lever = bx(sg, 0.035, 0.17, 0.028, 0xcbd5e1, -sashW / 2 + 0.035, sashH * 0.48 - 0.07, 0.075,
      { metalness: 0.65, roughness: 0.3 });
    lever.rotation.x = 0.25;
    // engsel friction stay di sisi engsel (terlihat saat membuka)
    for (const fy of [0.16, sashH - 0.16]) {
      bx(a.root, 0.05, 0.09, 0.03, 0x9aa7ba, W / 2 - 0.075, 0.1 + fy, 0.055, { metalness: 0.6 });
      cyl(a.root, 0.016, 0.1, C.steel, W / 2 - 0.075, 0.1 + fy, 0.075, { seg: 7, metalness: 0.6 });
    }
    // lubang drainase sill
    for (const x of [-0.3, 0.25]) bx(a.root, 0.09, 0.018, 0.02, seal, x, 0.045, 0.135);
    a.seekTo = (t) => {
      const u = cycleU(t, 7);
      pivot.rotation.y = u * 1.85; // membuka ~106° keluar, tahan, menutup halus
    };
    return a;
  },

  // ================= wall_insulation_cutaway (statis) =================
  // bbox lama 1.4 x 1.6 x ~0.16.
  wall_insulation_cutaway() {
    const a = wrap('wall_insulation_cutaway');
    const W = 1.4, H = 1.6, studD = 0.14;
    // pelat bawah & atas (bottom/top plate) kayu
    bx(a.root, W, 0.07, studD, C.timber, 0, 0.035, 0, { jitter: 0.003 });
    bx(a.root, W, 0.07, studD, C.timber, 0, H - 0.035, 0, { jitter: 0.003 });
    // stud vertikal 4 batang
    const studX = [-0.64, -0.215, 0.215, 0.64];
    for (const x of studX)
      bx(a.root, 0.07, H - 0.14, studD, C.plywood, x, H / 2, 0, { jitter: 0.003, segH: 4, shadeVariance: 0.06 });
    // nogging horizontal antar stud
    for (let i = 0; i < 3; i++)
      bx(a.root, 0.36, 0.06, studD - 0.02, C.timber, (studX[i] + studX[i + 1]) / 2, H * 0.52, 0);
    // insulasi batt pink bergelombang mengisi rongga (segmen jitter)
    for (let i = 0; i < 3; i++) {
      const cx = (studX[i] + studX[i + 1]) / 2;
      bx(a.root, 0.37, H - 0.16, 0.1, C.insulation, cx, H / 2, -0.01,
        { jitter: 0.02, segW: 3, segH: 7, segD: 2, shadeVariance: 0.11 });
      // garis lipatan batt
      for (let r = 0; r < 4; r++)
        bx(a.root, 0.36, 0.018, 0.02, 0xec4899, cx, 0.32 + r * 0.34, 0.045);
    }
    // sheathing OSB di belakang, hanya separuh kanan (cutaway berlapis)
    bx(a.root, 0.72, H - 0.06, 0.03, 0xc98a3d, 0.34, H / 2, -studD / 2 - 0.015,
      { jitter: 0.006, segW: 3, segH: 5, shadeVariance: 0.12 });
    // membran penghalang uap transparan terkelupas di tepi kanan depan
    const membrane = bx(a.root, 0.34, H - 0.2, 0.008, 0xbae6fd, 0.52, H / 2, studD / 2 + 0.05,
      { transparent: true, opacity: 0.4, roughness: 0.25, segH: 6, jitter: 0.008 });
    membrane.rotation.y = -0.38;
    // drywall menutup separuh kiri muka depan + sekrup + sambungan tape
    bx(a.root, 0.74, H - 0.04, 0.035, C.drywall, -0.33, H / 2, studD / 2 + 0.018,
      { jitter: 0.003, segH: 4, shadeVariance: 0.035 });
    bx(a.root, 0.05, H - 0.1, 0.008, 0xf1f5f9, -0.02, H / 2, studD / 2 + 0.038); // tape sambungan
    for (const x of [-0.64, -0.215]) for (let i = 0; i < 5; i++)
      cyl(a.root, 0.011, 0.01, 0x64748b, x, 0.22 + i * 0.32, studD / 2 + 0.04, { axis: 'z', seg: 6 });
    // kabel listrik kuning menembus stud + kotak outlet di rongga tengah
    const cablePts = [[-0.68, 0.42], [-0.215, 0.42], [0.0, 0.46], [0.215, 0.42], [0.55, 0.42]];
    for (let i = 0; i < cablePts.length - 1; i++)
      tube(a.root, cablePts[i][0], cablePts[i][1], 0.03, cablePts[i + 1][0], cablePts[i + 1][1], 0.03,
        0.016, 0xfacc15, { seg: 6, roughness: 0.55 });
    bx(a.root, 0.11, 0.16, 0.07, 0x2563eb, 0.02, 0.42, 0.045); // kotak outlet biru
    bx(a.root, 0.075, 0.12, 0.015, C.frameWhite, 0.02, 0.42, 0.085); // pelat muka
    for (const dy of [-0.028, 0.028]) bx(a.root, 0.03, 0.012, 0.008, 0x1e293b, 0.02, 0.42 + dy, 0.095);
    // pipa tembaga vertikal + elbow di rongga kanan
    cyl(a.root, 0.024, H - 0.3, 0xb87333, 0.44, H / 2, 0.02, { seg: 8, metalness: 0.65, roughness: 0.32 });
    cyl(a.root, 0.024, 0.3, 0xb87333, 0.44, 0.16, 0.12, { axis: 'z', seg: 8, metalness: 0.65, roughness: 0.32 });
    const elbow = facetedRock(0.038, 1, 0xa5622a, { seed: SEED++, scaleX: 1, scaleY: 1, scaleZ: 1 });
    elbow.position.set(0.44, 0.16, 0.02); a.root.add(elbow);
    for (const y of [0.6, 1.15]) // klem pipa ke stud
      bx(a.root, 0.1, 0.03, 0.06, 0x9aa7ba, 0.5, y, 0.02, { metalness: 0.55 });
    return a;
  },
};
