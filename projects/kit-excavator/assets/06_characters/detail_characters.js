// assets/06_characters/detail_characters.js — Tahap C: upgrade karakter gaya terrain.
//
// enhanceCharacterTerrain(rig, key, opts?) menempelkan detail faceted (alis, mulut,
// telinga, rambut berlapis, kerah, kantong, gesper, tali sepatu, jahitan rompi,
// cuff sarung tangan, detail helm/topi/ransel/toolbelt) ke JOINTS rig v3 yang
// sudah ada. Rig core (core/compat/rig_v3.js, gait_ik.js) dan parameter proporsi
// roster v2.11 TIDAK diubah: semua ukuran tempelan diturunkan dari
// rig.config.proportions + preset roster, dalam satuan mentah rig (root sudah
// diskalakan HUMAN_SCALE oleh rig_v3). Karena menempel ke joint, detail ikut
// bergerak benar di semua clip.
//
// makeRosterBuilder(key, defaultClip, opts?) -> INSTANCE siap pakai
//   { id, module, category:'character_rig', root, rig, seekTo }
// (bukan fungsi builder; untuk peta builder bungkus: () => makeRosterBuilder(...),
//  atau pakai rosterBuilder(key, defaultClip, opts) yang mengembalikan fungsi.)
// opts: { id, module, overrides (diteruskan ke createCharacter: proportions/props/
//         warna/id), attach(rig) untuk properti ekstra, initialT }
import * as THREE from 'three';
import { buildCharacterRig } from '../../core/compat/rig_v3.js';
import { facetedBox, facetedCylinder, facetedCone, hashString } from '../../core/compat/faceted_builder.js';
import { makeCharacterFactory, CHARACTER_PRESETS } from '../../core/compat/roster_v3.js';
import { resolveClip } from '../../core/animate.js';

const { createCharacter, givePropToRig } = makeCharacterFactory({ buildCharacterRig, facetedBox, facetedCylinder });
export { createCharacter, givePropToRig };

/** Gelapkan (f<1) / terangkan (f>1, lerp ke putih) warna hex. */
function shade(hex, f) {
  const c = new THREE.Color(hex);
  if (f < 1) c.multiplyScalar(f);
  else c.lerp(new THREE.Color(0xffffff), Math.min(1, f - 1));
  return c.getHex();
}

// Ciri wajah per preset (di luar preset roster; murni tempelan).
const TRAITS = {
  villager_elder: { beard: 0x94a3b8, glasses: true, cheek: 0xd98a6a },
  elder_f:        { glasses: true, cheek: 0xe0a184 },
  foreman:        { beard: 0x4a3423 },
  farmer:         { mustache: 0x6b543a },
  construction_worker: { stubble: 0x5a4230 },
  child:          { cheek: 0xf0a58a },
  villager:       { cheek: 0xd98a6a },
  villager_f:     { cheek: 0xe0a184 },
};
const BADGE_KEYS = new Set(['maintenance_tech', 'technician_f', 'site_engineer', 'qa_inspector',
  'factory_worker', 'forklift_operator', 'courier', 'construction_worker']);
const KNEE_PAD_KEYS = new Set(['construction_worker', 'welder', 'courier', 'maintenance_tech', 'technician_f', 'site_engineer']);
const CARGO_KEYS = new Set(['construction_worker', 'factory_worker', 'maintenance_tech', 'technician_f',
  'site_engineer', 'welder', 'forklift_operator', 'courier', 'villager', 'farmer', 'foreman']);

export function enhanceCharacterTerrain(rig, key, opts = {}) {
  if (!rig || !rig.joints) throw new Error('enhanceCharacterTerrain: rig v3 tidak valid');
  if (rig.root.userData.terrainEnhanced) return rig;
  const preset = CHARACTER_PRESETS[key] || {};
  const cfg = { ...preset, ...opts };
  const P = { leg: 1, torso: 1, arm: 1, head: 1, width: 1, shoulder: 1, hips: 1, belly: 1, depth: 1, limb: 1, neck: 1,
    ...(rig.config?.proportions || {}) };
  const skin = cfg.skinColor ?? 0xe8b48a;
  const shirt = cfg.shirtColor ?? 0x3b6ea5;
  const vest = cfg.vestColor ?? null;
  const pants = cfg.pantsColor ?? 0x2d3748;
  const boot = cfg.bootColor ?? 0x1e2022;
  const glove = cfg.gloveColor ?? 0xd99b26;
  const hair = cfg.hairColor ?? 0x3b2f2f;
  const headgear = cfg.headgear ?? 'none';
  const headgearColor = cfg.headgearColor ?? 0xf59e0b;
  const hairStyle = cfg.hairStyle ?? 'short';
  // Preset sipil memakai gloveColor sewarna kulit = tangan telanjang.
  const bareHands = ['villager', 'villager_elder', 'villager_f', 'elder_f', 'child'].includes(key) || glove === skin;
  const trait = TRAITS[key] || {};
  const J = rig.joints;
  const s0 = hashString('terrain:' + (opts.id || key));
  let n = 0;
  const W = P.width, SH = P.shoulder, HP = P.hips, BL = P.belly, DP = P.depth, LB = P.limb;
  const T = P.torso, hm = P.head, AK = P.arm, leg = P.leg;
  const torsoW = 0.46 * W * SH, torsoD = 0.28 * DP, frontZ = torsoD / 2;
  const accent = vest ?? headgearColor ?? shirt;

  function add(parent, mesh, x, y, z, rx = 0, ry = 0, rz = 0, name = 'detail') {
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.name = 'terrain_' + name;
    mesh.userData.terrainDetail = true;
    parent.add(mesh);
    return mesh;
  }
  const box = (parent, w, h, d, color, x, y, z, o = {}) =>
    add(parent, facetedBox(w, h, d, color, { seed: s0 + (++n) * 7, jitter: o.jitter ?? 0.003, ...(o.mat || {}) }),
      x, y, z, o.rx || 0, o.ry || 0, o.rz || 0, o.name || 'detail');
  const cyl = (parent, rT, rB, h, seg, color, x, y, z, o = {}) =>
    add(parent, facetedCylinder(rT, rB, h, seg, color, { seed: s0 + (++n) * 7, jitter: o.jitter ?? 0.002, ...(o.mat || {}) }),
      x, y, z, o.rx || 0, o.ry || 0, o.rz || 0, o.name || 'detail');

  // ================= KEPALA =================
  const head = J.head, top = 0.30 * hm, faceZ = 0.14 * hm;
  const visor = headgear === 'visor_helmet';
  if (!visor) {
    // telinga
    for (const sg of [-1, 1])
      box(head, 0.026, 0.072 * hm, 0.052 * hm, shade(skin, 0.92), sg * (0.146 * hm), 0.15 * hm, 0.005, { name: 'ear' });
    // alis (di atas kacamata pelindung -> diganti tali goggles di bawah)
    if (!cfg.hasGoggles) {
      const browColor = (key === 'villager_elder' || key === 'elder_f') ? 0xb6c2cf : shade(hair, 0.75);
      const browTilt = (key === 'villager_elder' || key === 'elder_f' || key === 'child') ? -0.05 : 0.09;
      for (const sg of [-1, 1])
        box(head, 0.058 * hm, 0.015 * hm, 0.02, browColor, sg * 0.065 * hm, 0.212 * hm, faceZ + 0.006,
          { rz: sg * browTilt, jitter: 0.001, name: 'brow' });
    }
    // pipi faceted halus (karakter sipil/anak/lansia)
    if (trait.cheek) for (const sg of [-1, 1])
      box(head, 0.05 * hm, 0.032 * hm, 0.012, trait.cheek, sg * 0.092 * hm, 0.105 * hm, faceZ + 0.002,
        { rz: sg * 0.2, jitter: 0.001, name: 'cheek' });
    // mulut: dua segmen miring (senyum tipis; lansia datar) — tertutup janggut/kumis bila ada
    if (!trait.beard && !trait.mustache) {
      const mouthY = 0.072 * hm, smile = key.startsWith('elder') || key === 'villager_elder' ? -0.06 : 0.22;
      for (const sg of [-1, 1])
        box(head, 0.042 * hm, 0.011 * hm, 0.014, 0x8a4b3a, sg * 0.02 * hm, mouthY, faceZ + 0.004,
          { rz: sg * smile, jitter: 0.0008, name: 'mouth' });
    }
    // janggut / kumis / stubble berlapis
    if (trait.beard) {
      box(head, 0.19 * hm, 0.055 * hm, 0.05, trait.beard, 0, 0.098 * hm, faceZ - 0.01, { name: 'mustache' });
      box(head, 0.2 * hm, 0.13 * hm, 0.075, trait.beard, 0, 0.028 * hm, 0.1 * hm, { rx: 0.16, jitter: 0.008, name: 'beard' });
      box(head, 0.15 * hm, 0.09 * hm, 0.06, shade(trait.beard, 0.88), 0, -0.018 * hm, 0.085 * hm, { rx: 0.3, jitter: 0.008, name: 'beard_tip' });
      for (const sg of [-1, 1])
        box(head, 0.045, 0.15 * hm, 0.16 * hm, trait.beard, sg * 0.128 * hm, 0.07 * hm, 0.03 * hm, { jitter: 0.006, name: 'beard_side' });
    } else if (trait.mustache) {
      for (const sg of [-1, 1])
        box(head, 0.07 * hm, 0.028 * hm, 0.035, trait.mustache, sg * 0.038 * hm, 0.095 * hm, faceZ + 0.008,
          { rz: sg * -0.18, name: 'mustache' });
      box(head, 0.05 * hm, 0.01 * hm, 0.012, 0x8a4b3a, 0, 0.062 * hm, faceZ + 0.003, { jitter: 0.0008, name: 'mouth' });
    } else if (trait.stubble) {
      box(head, 0.21 * hm, 0.055 * hm, 0.026, shade(trait.stubble, 1.18), 0, 0.032 * hm, faceZ - 0.02, { jitter: 0.006, name: 'stubble' });
    }
    // kacamata baca lansia: bingkai tipis + jembatan + gagang ke telinga
    if (trait.glasses) {
      for (const sg of [-1, 1]) {
        const cx = sg * 0.065 * hm, cy = 0.175 * hm, gz = faceZ + 0.022;
        box(head, 0.085 * hm, 0.01, 0.012, 0x334155, cx, cy + 0.034 * hm, gz, { jitter: 0.0005, name: 'glasses' });
        box(head, 0.085 * hm, 0.01, 0.012, 0x334155, cx, cy - 0.034 * hm, gz, { jitter: 0.0005, name: 'glasses' });
        box(head, 0.01, 0.068 * hm, 0.012, 0x334155, cx + sg * 0.042 * hm, cy, gz, { jitter: 0.0005, name: 'glasses' });
        box(head, 0.014, 0.012, 0.2 * hm, 0x334155, sg * 0.145 * hm, cy + 0.02 * hm, 0.04 * hm, { jitter: 0.0005, name: 'glasses_arm' });
      }
      box(head, 0.045 * hm, 0.01, 0.012, 0x334155, 0, 0.195 * hm, faceZ + 0.022, { jitter: 0.0005, name: 'glasses_bridge' });
    }
    if (cfg.hasGoggles) { // tali kacamata pelindung melingkari kepala
      for (const sg of [-1, 1])
        box(head, 0.02, 0.045, 0.24 * hm, 0x1e293b, sg * 0.145 * hm, 0.18 * hm, -0.02 * hm, { name: 'goggle_strap' });
      box(head, 0.27 * hm, 0.045, 0.02, 0x1e293b, 0, 0.18 * hm, -0.145 * hm, { name: 'goggle_strap_back' });
    }
  }

  // ---- rambut berlapis / detail penutup kepala ----
  const fringe = (color) => {
    for (let i = -1; i <= 1; i++)
      box(head, 0.095 * hm, 0.07 * hm, 0.045, shade(color, 1 - Math.abs(i) * 0.07),
        i * 0.09 * hm, top - 0.018 * hm, 0.125 * hm, { rx: 0.42, rz: i * 0.1, jitter: 0.006, name: 'hair_fringe' });
  };
  const sideburns = (color) => {
    for (const sg of [-1, 1])
      box(head, 0.03, 0.11 * hm, 0.07 * hm, color, sg * 0.142 * hm, 0.225 * hm, 0.07 * hm, { name: 'sideburn' });
  };
  const nape = (color) =>
    box(head, 0.24 * hm, 0.13 * hm, 0.045, color, 0, 0.2 * hm, -0.142 * hm, { rx: -0.1, jitter: 0.006, name: 'hair_nape' });

  if (visor) {
    // helm visor: bingkai visor, penutup telinga, ridge atas, pelindung dagu, stripe
    const shellZ = 0.17 * hm;
    box(head, 0.34 * hm, 0.035, 0.05, shade(headgearColor, 0.82), 0, 0.262 * hm, shellZ + 0.01, { name: 'visor_frame_top' });
    box(head, 0.34 * hm, 0.035, 0.05, shade(headgearColor, 0.82), 0, 0.078 * hm, shellZ + 0.01, { name: 'visor_frame_bot' });
    box(head, 0.05, 0.035, 0.3 * hm, shade(headgearColor, 0.88), 0, top + 0.062 * hm, -0.01, { name: 'helmet_ridge' });
    box(head, 0.24 * hm, 0.05, 0.06, shade(headgearColor, 0.8), 0, -0.005 * hm, 0.13 * hm, { rx: 0.25, name: 'chin_guard' });
    for (const sg of [-1, 1]) {
      cyl(head, 0.058 * hm, 0.058 * hm, 0.032, 8, shade(headgearColor, 0.78), sg * 0.185 * hm, 0.15 * hm, 0,
        { rz: Math.PI / 2, name: 'ear_cover' });
      box(head, 0.02, 0.05, 0.26 * hm, accent === headgearColor ? 0x06b6d4 : accent, sg * 0.182 * hm, 0.27 * hm, -0.01, { name: 'helmet_stripe' });
    }
  } else if (headgear === 'hardhat') {
    box(head, 0.055, 0.034, 0.27 * hm, shade(headgearColor, 0.9), 0, top + 0.092 * hm, 0, { name: 'hardhat_ridge' });
    cyl(head, 0.192, 0.198, 0.014, 8, shade(headgearColor, 0.85), 0, top - 0.042, 0.02, { jitter: 0.001, name: 'hardhat_brim_band' });
    for (const sg of [-1, 1]) // tali dagu
      box(head, 0.014, 0.19 * hm, 0.03, 0x334155, sg * 0.152 * hm, 0.15 * hm, 0.055 * hm, { jitter: 0.001, name: 'chin_strap' });
    box(head, 0.09 * hm, 0.025, 0.05, 0x334155, 0, 0.012 * hm, 0.1 * hm, { jitter: 0.001, name: 'chin_cup' });
    if (hairStyle !== 'bald') { nape(hair); sideburns(hair); }
  } else if (headgear === 'workcap') {
    cyl(head, 0.028, 0.032, 0.025, 7, shade(headgearColor, 0.8), 0, top + 0.068 * hm, -0.005, { name: 'cap_button' });
    for (const sg of [-1, 1])
      box(head, 0.016, 0.02, 0.26 * hm, shade(headgearColor, 0.82), sg * 0.075 * hm, top + 0.058 * hm, -0.005,
        { rz: sg * -0.18, jitter: 0.001, name: 'cap_seam' });
    box(head, 0.24, 0.016, 0.035, shade(headgearColor, 0.75), 0, top - 0.048, 0.235 * hm, { jitter: 0.001, name: 'cap_visor_edge' });
    if (hairStyle !== 'bald') { nape(hair); sideburns(hair); }
  } else if (headgear === 'strawhat') {
    cyl(head, 0.153, 0.158, 0.05, 9, 0x92400e, 0, top + 0.012, 0, { name: 'straw_band' });
    cyl(head, 0.262, 0.262, 0.007, 10, shade(headgearColor, 0.92), 0, top - 0.002, 0, { jitter: 0.001, name: 'straw_weave' });
    for (const sg of [-1, 1]) // jambul uban di sisi (petani plontos)
      box(head, 0.035, 0.07 * hm, 0.12 * hm, 0x9aa5b1, sg * 0.145 * hm, 0.24 * hm, -0.02, { jitter: 0.006, name: 'side_tuft' });
  } else if (hairStyle === 'long') {
    fringe(hair); sideburns(hair);
    for (const sg of [-1, 1]) {
      box(head, 0.055, 0.3 * hm, 0.13 * hm, hair, sg * 0.155 * hm, 0.03 * hm, -0.01, { jitter: 0.008, name: 'hair_lock' });
      box(head, 0.045, 0.16 * hm, 0.1 * hm, shade(hair, 0.9), sg * 0.16 * hm, -0.1 * hm, -0.015, { jitter: 0.008, name: 'hair_lock_tip' });
    }
    box(head, 0.31 * hm, 0.14 * hm, 0.05, shade(hair, 0.92), 0, -0.08 * hm, -0.155 * hm, { jitter: 0.008, name: 'hair_back_tier' });
  } else if (hairStyle === 'bun') {
    fringe(hair); sideburns(hair);
    cyl(head, 0.078, 0.085, 0.042, 8, shade(accent, 0.95), 0, top + 0.045, -0.105, { rx: 0.55, name: 'bun_band' });
    box(head, 0.085, 0.075, 0.085, shade(hair, 1.06), 0, top + 0.125, -0.13, { jitter: 0.008, name: 'bun_top' });
    nape(hair);
  } else if (hairStyle === 'bald') {
    for (const sg of [-1, 1])
      box(head, 0.035, 0.07 * hm, 0.13 * hm, shade(hair, 1.15), sg * 0.145 * hm, 0.24 * hm, -0.02, { jitter: 0.006, name: 'side_tuft' });
  } else { // short, tanpa penutup kepala
    fringe(hair); sideburns(hair); nape(hair);
    box(head, 0.29 * hm, 0.06 * hm, 0.29 * hm, shade(hair, 1.07), 0, top + 0.045 * hm, -0.015, { jitter: 0.01, name: 'hair_crown' });
  }

  // ================= DADA / PERUT =================
  const chest = J.chest, spine = J.spine, pelvis = J.pelvis;
  // kerah V + kerah belakang
  for (const sg of [-1, 1])
    box(chest, 0.13 * SH, 0.045, 0.03, shade(shirt, 0.82), sg * 0.062 * SH, 0.318 * T, frontZ - 0.01,
      { rz: sg * 0.55, rx: -0.15, name: 'collar' });
  box(chest, 0.2 * SH, 0.055, 0.035, shade(shirt, 0.82), 0, 0.33 * T, -frontZ + 0.005, { name: 'collar_back' });
  // placket / ritsleting tengah + kancing
  box(chest, 0.028, 0.3 * T, 0.018, shade(vest ?? shirt, 0.72), 0, 0.16 * T, frontZ + 0.004, { jitter: 0.001, name: 'placket' });
  if (!vest) for (let i = 0; i < 3; i++)
    cyl(chest, 0.013, 0.013, 0.014, 7, shade(shirt, 0.55), 0, (0.27 - i * 0.09) * T, frontZ + 0.012,
      { rx: Math.PI / 2, jitter: 0.0005, name: 'button' });
  if (vest) {
    // pita reflektif horizontal + jahitan rompi (strip vertikal sudah ada dari rig)
    box(chest, torsoW + 0.014, 0.042, torsoD + 0.014, 0xe2e8f0, 0, 0.05 * T, 0,
      { jitter: 0.001, mat: { emissive: 0x222222, emissiveIntensity: 0.2 }, name: 'vest_reflective' });
    for (const sg of [-1, 1]) for (let i = 0; i < 4; i++)
      box(chest, 0.012, 0.03, 0.01, shade(vest, 0.65), sg * 0.045 * W * SH, (0.08 + i * 0.075) * T, frontZ + 0.006,
        { jitter: 0.0005, name: 'vest_stitch' });
    // kantong dada rompi (di luar strip reflektif vertikal)
    for (const sg of [-1, 1]) {
      box(chest, 0.085 * SH, 0.09 * T, 0.025, shade(vest, 0.9), sg * 0.175 * W * SH, 0.13 * T, frontZ + 0.002, { name: 'vest_pocket' });
      box(chest, 0.09 * SH, 0.028, 0.03, shade(vest, 0.78), sg * 0.175 * W * SH, 0.182 * T, frontZ + 0.004, { name: 'vest_pocket_flap' });
    }
  } else {
    // kantong dada kiri + flap
    box(chest, 0.1 * SH, 0.11 * T, 0.025, shade(shirt, 0.92), -0.12 * W * SH, 0.2 * T, frontZ + 0.002, { name: 'chest_pocket' });
    box(chest, 0.105 * SH, 0.03, 0.03, shade(shirt, 0.8), -0.12 * W * SH, 0.262 * T, frontZ + 0.004, { name: 'chest_pocket_flap' });
  }
  // badge nama / kartu ID peran kerja; anak: patch belah ketupat
  if (BADGE_KEYS.has(key)) {
    box(chest, 0.075, 0.095, 0.014, 0xf8fafc, 0.085 * W * SH, 0.235 * T, frontZ + 0.01, { rz: 0.05, jitter: 0.001, name: 'id_badge' });
    box(chest, 0.06, 0.02, 0.016, accent, 0.085 * W * SH, 0.262 * T, frontZ + 0.011, { rz: 0.05, jitter: 0.001, name: 'id_badge_stripe' });
  } else if (key === 'child') {
    box(chest, 0.07, 0.07, 0.02, 0xea580c, 0.11 * W * SH, 0.22 * T, frontZ + 0.006, { rz: Math.PI / 4, jitter: 0.001, name: 'chest_patch' });
  }
  // ransel: flap, kantong belakang, botol samping, tali bahu depan, handle
  if (cfg.backpack) {
    const packColor = cfg.backpackColor ?? 0x475569;
    const packZ = -(0.06 + 0.14 * DP), packBack = packZ - 0.08;
    box(chest, 0.3 * W * SH, 0.09 * T, 0.17, shade(packColor, 0.85), 0, 0.31 * T, packZ, { name: 'pack_flap' });
    box(chest, 0.22 * W * SH, 0.18 * T, 0.045, shade(packColor, 1.08), 0, 0.1 * T, packBack - 0.012, { name: 'pack_pocket' });
    box(chest, 0.12, 0.035, 0.03, shade(packColor, 0.7), 0, 0.375 * T, packZ, { name: 'pack_handle' });
    cyl(chest, 0.035, 0.035, 0.16, 7, 0x38bdf8, 0.2 * W * SH, 0.08 * T, packZ, { name: 'pack_bottle' });
    for (const sg of [-1, 1])
      box(chest, 0.055, 0.3 * T, 0.02, shade(packColor, 0.75), sg * 0.145 * W * SH, 0.17 * T, frontZ + 0.006, { name: 'pack_strap' });
  }
  // perut: kantong depan bawah + hem (bila tanpa toolbelt)
  const abdFront = 0.12 * DP * BL;
  for (const sg of [-1, 1]) {
    box(spine, 0.1 * BL, 0.09 * T, 0.025, shade(shirt, 0.9), sg * 0.11 * W * BL, 0.075 * T, abdFront + 0.002, { name: 'hip_pocket' });
    box(spine, 0.105 * BL, 0.026, 0.03, shade(shirt, 0.78), sg * 0.11 * W * BL, 0.128 * T, abdFront + 0.004, { name: 'hip_pocket_flap' });
  }
  if (!cfg.hasToolbelt)
    box(spine, 0.395 * W * BL, 0.045, 0.255 * DP * BL, shade(shirt, 0.8), 0, 0.018 * T, 0, { jitter: 0.002, name: 'shirt_hem' });

  // ================= PINGGUL / SABUK =================
  if (cfg.hasToolbelt) {
    box(pelvis, 0.095, 0.058, 0.022, 0xb6c2cf, 0, 0.07, 0.145 * DP + 0.006,
      { mat: { metalness: 0.45, roughness: 0.4 }, jitter: 0.001, name: 'belt_buckle' });
    for (const sg of [-1, 1]) {
      box(pelvis, 0.035, 0.09, 0.3 * DP, 0x4a2f1a, sg * 0.15 * W * HP, 0.07, 0, { jitter: 0.001, name: 'belt_loop' });
      box(pelvis, 0.1, 0.03, 0.11, 0x64401f, sg * 0.24 * W * HP, 0.102, 0.04 * DP, { name: 'pouch_flap' });
    }
    // gagang obeng + meteran di sabuk
    cyl(pelvis, 0.016, 0.019, 0.09, 7, 0xdc2626, 0.24 * W * HP, 0.14, 0.04 * DP, { rz: -0.18, name: 'screwdriver' });
    box(pelvis, 0.07, 0.07, 0.045, 0xfacc15, -0.16 * W * HP, 0.045, 0.145 * DP, { name: 'tape_measure' });
  } else {
    box(pelvis, 0.435 * W * HP, 0.05, 0.275 * DP, shade(pants, 0.82), 0, 0.085, 0, { jitter: 0.002, name: 'waistband' });
    cyl(pelvis, 0.016, 0.016, 0.016, 7, 0xb6c2cf, 0, 0.085, 0.14 * DP, { rx: Math.PI / 2, jitter: 0.0005, name: 'waist_button' });
  }
  // bukaan kantong celana diagonal + jahitan fly
  for (const sg of [-1, 1])
    box(pelvis, 0.11, 0.022, 0.018, shade(pants, 0.7), sg * 0.145 * W * HP, 0.015, 0.128 * DP,
      { rz: sg * -0.5, jitter: 0.001, name: 'pants_pocket_opening' });
  box(pelvis, 0.014, 0.11, 0.012, shade(pants, 0.72), 0, -0.03, 0.132 * DP, { jitter: 0.0005, name: 'fly_stitch' });

  // ================= LENGAN =================
  for (const side of ['L', 'R']) {
    const shoulder = J['shoulder_' + side], elbow = J['elbow_' + side], hand = J['hand_' + side];
    box(shoulder, 0.17 * LB, 0.055, 0.17 * LB, shade(vest ?? shirt, 0.92), 0, 0.018, 0, { name: 'shoulder_pad' });
    box(elbow, 0.145 * LB, 0.07, 0.145 * LB, shade(shirt, 0.8), 0, 0.02, 0, { name: 'sleeve_cuff' });
    if (!KNEE_PAD_KEYS.has(key) && key !== 'qa_inspector') // tambalan siku sipil
      box(elbow, 0.095 * LB, 0.1, 0.022, shade(shirt, 1.12), 0, -0.03, -0.062 * LB, { name: 'elbow_patch' });
    // cuff sarung tangan / manset pergelangan (tangan telanjang: warna baju)
    box(hand, 0.13, 0.052, 0.13, bareHands ? shade(shirt, 0.85) : shade(glove, 0.78), 0, 0.018, 0, { name: 'glove_cuff' });
    // ibu jari kecil di sisi dalam tangan
    const sg = side === 'L' ? 1 : -1;
    box(hand, 0.035, 0.07, 0.04, glove, sg * 0.062, -0.055, 0.035, { rz: sg * 0.35, name: 'thumb' });
  }

  // ================= KAKI / SEPATU =================
  for (const side of ['L', 'R']) {
    const sg = side === 'L' ? -1 : 1;
    const hip = J['hip_' + side], knee = J['knee_' + side], foot = J['foot_' + side];
    if (CARGO_KEYS.has(key)) {
      box(hip, 0.028, 0.14 * leg, 0.12, shade(pants, 0.9), sg * (0.082 * LB + 0.008), -0.19 * leg, 0.01, { name: 'cargo_pocket' });
      box(hip, 0.032, 0.035, 0.125, shade(pants, 0.76), sg * (0.082 * LB + 0.008), -0.115 * leg, 0.01, { name: 'cargo_flap' });
    }
    if (KNEE_PAD_KEYS.has(key))
      box(knee, 0.13 * LB, 0.15, 0.032, 0x292524, 0, -0.055, 0.082 * LB, { name: 'knee_pad' });
    else
      box(knee, 0.11 * LB, 0.11, 0.02, shade(pants, 1.14), 0, -0.05, 0.08 * LB, { name: 'knee_patch' });
    // manset celana di atas sepatu (menempel betis, bukan kaki, supaya tidak menusuk saat pitch)
    box(knee, 0.16 * LB, 0.06, 0.17 * LB, shade(pants, 0.82), 0, -0.37 * leg + 0.055, 0, { name: 'pants_cuff' });
    // sepatu: sol (tidak di bawah telapak boot -0,08), toe cap, tumit, 2 tali/velcro
    box(foot, 0.168, 0.026, 0.272, shade(boot, 0.62), 0, -0.061, 0.045, { jitter: 0, name: 'boot_sole' }); // Tahap D: dasar sol -0,074, di atas vertex boot terendah (footRise hanya membaca hull boot)
    box(foot, 0.16, 0.075, 0.05, shade(boot, 0.8), 0, -0.035, 0.152, { jitter: 0.002, name: 'boot_toe' });
    box(foot, 0.16, 0.09, 0.04, shade(boot, 0.85), 0, -0.027, -0.072, { jitter: 0.002, name: 'boot_heel' });
    for (const [i, z] of [0.055, 0.115].entries())
      box(foot, 0.162, 0.018, 0.038, i ? shade(accent, 0.9) : shade(boot, 1.25), 0, 0.026, z,
        { jitter: 0.001, name: 'boot_strap' });
    box(foot, 0.05, 0.02, 0.03, 0xb6c2cf, sg * 0.082, 0.026, 0.115, { jitter: 0.001, name: 'boot_buckle' });
  }

  rig.root.userData.terrainEnhanced = true;
  rig.root.userData.terrainDetailCount = n;
  return rig;
}

/** Instance karakter roster + detail terrain, format builder kit {id,module,category,root,rig,seekTo}. */
export function makeRosterBuilder(key, defaultClip = 'idle_breathe', opts = {}) {
  const overrides = opts.overrides || {};
  const rig = createCharacter(key, overrides);
  enhanceCharacterTerrain(rig, key, overrides);
  if (opts.attach) opts.attach(rig);
  const seekTo = (t, clip = defaultClip) => rig.seekTo(t, resolveClip('compat', clip));
  seekTo(opts.initialT ?? 0, defaultClip);
  return {
    id: opts.id || key,
    module: opts.module || '06_characters',
    category: 'character_rig',
    root: rig.root,
    rig,
    defaultClip,
    seekTo,
  };
}

/** Versi fungsi-builder untuk peta *_BUILDERS: rosterBuilder('foreman','point_explain') -> () => instance. */
export function rosterBuilder(key, defaultClip = 'idle_breathe', opts = {}) {
  return () => makeRosterBuilder(key, defaultClip, opts);
}
