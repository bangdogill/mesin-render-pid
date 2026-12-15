// assets/00_shared/detail_characters_shared.js — Tahap C: override 8 char_*
// Batch 1 (rig lama core/rig.js, siluet seragam) ke rig v3 roster + detail
// terrain, dengan siluet berbeda per varian.
//
// Format: SHARED_CHARACTER_OVERRIDES = { <id>: () => THREE.Group }
// Group membawa userData.seek(t, clip?), userData.rig, userData.clips —
// perilaku sama dengan aset 06_characters lewat adaptBuilders: clip string
// diteruskan lewat resolveClip('compat', clip) (alias lama walk/inspect_point/
// wrench_work/carry_box tetap jalan), tanpa argumen memakai clip default varian.
//
// Koordinator: pakai override ini sebagai `build` def char_* di
// 00_shared (ganti build lama di characters.js / index.js) dan hapus aturan
// skala char_* 0,92 di core/scale.js — rig v3 sudah terkalibrasi HUMAN_SCALE.
import { facetedBox } from '../../core/compat/faceted_builder.js';
import { CHARACTER_PRESETS } from '../../core/compat/roster_v3.js';
import { resolveClip } from '../../core/animate.js';
import { makeRosterBuilder } from '../06_characters/detail_characters.js';

/** Proporsi varian: preset roster + delta shoulder/belly/neck (siluet beda, rig sama). */
function variantProportions(key, delta) {
  const base = CHARACTER_PRESETS[key].proportions || {};
  const out = { ...base };
  for (const [k, d] of Object.entries(delta)) out[k] = +(((base[k] ?? 1) + d).toFixed(3));
  return out;
}

/** Balok kayu dipeluk di dada untuk char_construction_worker_carry (clip walk_carry). */
function attachTimberBeam(rig) {
  const beam = facetedBox(1.05, 0.12, 0.14, 0xb45309, { seed: 209, jitter: 0.006 });
  beam.name = 'terrain_timber_beam';
  for (const sg of [-1, 1]) { // serat ujung balok
    const cap = facetedBox(0.02, 0.1, 0.12, 0xd9a05b, { seed: 210 + (sg > 0 ? 1 : 0), jitter: 0.003 });
    cap.position.set(sg * 0.53, 0, 0);
    beam.add(cap);
  }
  const strap = facetedBox(0.05, 0.135, 0.155, 0x334155, { seed: 212, jitter: 0.002 });
  strap.position.set(-0.28, 0, 0);
  beam.add(strap);
  // Menempel di dada (ikut chest di semua clip), di depan torso, setinggi lengan memeluk.
  beam.position.set(0, 0.08, 0.27);
  beam.rotation.z = 0.03;
  rig.joints.chest.add(beam);
  return beam;
}

function sharedCharacter(id, key, defaultClip, opts = {}) {
  return () => {
    const inst = makeRosterBuilder(key, defaultClip, {
      id,
      module: '00_shared',
      overrides: { id, ...(opts.overrides || {}) },
      attach: opts.attach,
    });
    const root = inst.root;
    root.name = id;
    root.userData.assetId = id;
    root.userData.module = '00_shared';
    root.userData.category = 'character_rig';
    root.userData.rig = inst.rig;
    root.userData.clips = inst.rig.clips.slice(); // clipsExtra (sit/stairs) sengaja tidak didaftarkan, sama seperti adaptBuilders
    root.userData.defaultClip = defaultClip;
    root.userData.seek = (t, clip) =>
      inst.seekTo(t, typeof clip === 'string' ? resolveClip('compat', clip) : defaultClip);
    return root;
  };
}

export const SHARED_CHARACTER_OVERRIDES = {
  // Basis roster apa adanya; scanner hanya di varian inspect (seperti aset lama).
  char_maintenance_tech: sharedCharacter('char_maintenance_tech', 'maintenance_tech', 'idle_breathe',
    { overrides: { props: [] } }),
  char_maintenance_tech_inspect: sharedCharacter('char_maintenance_tech_inspect', 'maintenance_tech', 'point_explain',
    { overrides: { props: ['scanner'], proportions: variantProportions('maintenance_tech', { shoulder: +0.07, belly: +0.10, neck: -0.08 }) } }),
  char_construction_worker: sharedCharacter('char_construction_worker', 'construction_worker', 'idle_breathe'),
  char_construction_worker_carry: sharedCharacter('char_construction_worker_carry', 'construction_worker', 'walk_carry',
    { overrides: { proportions: variantProportions('construction_worker', { shoulder: -0.08, belly: -0.08, neck: +0.08 }) },
      attach: attachTimberBeam }),
  char_factory_worker: sharedCharacter('char_factory_worker', 'factory_worker', 'idle_breathe'),
  char_factory_worker_wrench: sharedCharacter('char_factory_worker_wrench', 'factory_worker', 'crouch_repair',
    { overrides: { props: ['wrench'], proportions: variantProportions('factory_worker', { shoulder: +0.08, belly: -0.09, neck: -0.08 }) } }),
  char_villager_civilian: sharedCharacter('char_villager_civilian', 'villager', 'idle_breathe'),
  char_villager_elder: sharedCharacter('char_villager_elder', 'villager_elder', 'idle_breathe'),
};

export const SHARED_CHARACTER_OVERRIDE_IDS = Object.keys(SHARED_CHARACTER_OVERRIDES);
