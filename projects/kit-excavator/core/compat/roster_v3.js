// core_compat/roster_v3.js — roster 16 karakter (bebas impor; satu sumber untuk Batch 1/2/3).
// Dipakai lewat factory supaya tiap batch memakai THREE & builder miliknya sendiri:
//   import { makeCharacterFactory } from './roster_v3.js';
//   const { createCharacter } = makeCharacterFactory({ buildCharacterRig, facetedBox, facetedCylinder });
//   const c = createCharacter('foreman'); c.seekTo(t, 'walk_cycle');
//   c.root.position.z = z0 + c.speedOf('walk_cycle') * t;   // foot-lock: kaki tidak menggeser

export const SKIN_TONES = [0xf1c9a5, 0xe6b084, 0xc68642, 0x9a6a43, 0x6f4a2e, 0x4a2f1f];

export const CHARACTER_PRESETS = {
  // --- 5 karakter asli (warna dipertahankan dari kit v2) ---
  maintenance_tech:  { shirtColor: 0xf8fafc, pantsColor: 0x334155, headgear: 'visor_helmet', headgearColor: 0xf1f5f9, hasToolbelt: true, backpack: true, gloveColor: 0x334155, props: ['scanner'], proportions: { width: 0.95, shoulder: 0.95, hips: 0.95, limb: 0.92, depth: 0.9, belly: 0.9, neck: 1.1 } },
  construction_worker:{ skinColor: 0xe6b084, shirtColor: 0x3b6998, vestColor: 0x84cc16, pantsColor: 0x293548, bootColor: 0x452715, gloveColor: 0xd97706, headgear: 'hardhat', headgearColor: 0xfacc15, hasToolbelt: true, hasHeadlamp: true, proportions: { width: 1.08, shoulder: 1.12, limb: 1.12, depth: 1.1, belly: 1.05, neck: 0.9 } },
  factory_worker:    { shirtColor: 0x1e3a8a, pantsColor: 0x1e3a8a, headgear: 'workcap', headgearColor: 0x1e40af, hasGoggles: true, hasToolbelt: true, gloveColor: 0x475569, proportions: { shoulder: 1.05, hips: 1.0, limb: 1.05, belly: 1.15, depth: 1.05 } },
  villager:          { shirtColor: 0x4d7c0f, pantsColor: 0x78350f, hairStyle: 'short', backpack: true, gloveColor: 0xe6b084, proportions: { shoulder: 0.95, hips: 1.1, limb: 1.0, belly: 1.2, depth: 1.05 } },
  villager_elder:    { shirtColor: 0x9f1239, pantsColor: 0x475569, hairColor: 0x94a3b8, posture: 0.18, walkStyle: 'elder', gloveColor: 0xe6b084, props: ['cane'], proportions: { torso: 0.92, width: 0.95, shoulder: 0.85, hips: 0.95, limb: 0.88, belly: 1.15, depth: 0.95, neck: 0.85 } },
  // --- 11 karakter baru ---
  technician_f:      { shirtColor: 0xf8fafc, pantsColor: 0x334155, hairStyle: 'bun', hairColor: 0x2b1d14, headgear: 'hardhat', headgearColor: 0xe2e8f0, hasToolbelt: true, proportions: { width: 0.9, torso: 0.97, shoulder: 0.82, hips: 1.12, limb: 0.85, depth: 0.85, belly: 0.85, neck: 1.0 }, skinColor: 0xc68642, props: ['clipboard'] },
  site_engineer:     { shirtColor: 0xf1f5f9, vestColor: 0xf97316, pantsColor: 0x44403c, headgear: 'hardhat', headgearColor: 0xf8fafc, skinColor: 0x9a6a43, walkStyle: 'brisk', props: ['clipboard'], proportions: { shoulder: 1.1, hips: 0.92, limb: 0.95, belly: 0.85, depth: 0.95, neck: 1.05 } },
  foreman:           { shirtColor: 0x7f1d1d, vestColor: 0xfacc15, pantsColor: 0x292524, headgear: 'hardhat', headgearColor: 0xdc2626, hasToolbelt: true, proportions: { width: 1.18, torso: 1.05, shoulder: 1.12, hips: 1.05, limb: 1.15, belly: 1.5, depth: 1.25, neck: 0.8 }, skinColor: 0xf1c9a5 },
  welder:            { shirtColor: 0x78350f, pantsColor: 0x44403c, headgear: 'visor_helmet', headgearColor: 0x1f2937, gloveColor: 0x92400e, hasToolbelt: true, proportions: { width: 1.08, shoulder: 1.1, hips: 1.0, limb: 1.2, belly: 1.0, depth: 1.15, neck: 0.85 } },
  forklift_operator: { shirtColor: 0x0f766e, vestColor: 0xfde047, pantsColor: 0x1e293b, headgear: 'workcap', headgearColor: 0xfde047, skinColor: 0x6f4a2e, proportions: { shoulder: 0.95, hips: 1.1, limb: 1.05, belly: 1.35, depth: 1.1 } },
  qa_inspector:      { shirtColor: 0xf8fafc, pantsColor: 0x64748b, hasGoggles: true, hairStyle: 'long', hairColor: 0x1c1917, proportions: { width: 0.88, shoulder: 0.9, hips: 0.9, limb: 0.85, depth: 0.85, belly: 0.8, neck: 1.25 }, skinColor: 0xe6b084, gloveColor: 0x38bdf8, props: ['clipboard'] },
  courier:           { shirtColor: 0xea580c, pantsColor: 0x1e293b, headgear: 'workcap', headgearColor: 0xea580c, backpack: true, backpackColor: 0xf97316, walkStyle: 'brisk', skinColor: 0xc68642, proportions: { shoulder: 1.15, hips: 0.88, limb: 1.0, belly: 0.8, depth: 0.95 } },
  farmer:            { shirtColor: 0x65a30d, pantsColor: 0x57534e, headgear: 'strawhat', headgearColor: 0xd9b650, hairStyle: 'bald', skinColor: 0xb4825a, gloveColor: 0xa16207, proportions: { shoulder: 1.1, hips: 0.95, limb: 1.05, belly: 0.9, depth: 0.95 } },
  villager_f:        { shirtColor: 0x7c3aed, pantsColor: 0x4c1d95, hairStyle: 'long', hairColor: 0x3b2f2f, proportions: { width: 0.9, torso: 0.97, shoulder: 0.85, hips: 1.15, limb: 0.9, depth: 0.9, belly: 0.95, neck: 1.1 }, gloveColor: 0xe6b084 },
  elder_f:           { shirtColor: 0x0369a1, pantsColor: 0x57534e, hairStyle: 'bun', hairColor: 0xcbd5e1, posture: 0.16, walkStyle: 'elder', proportions: { width: 0.88, torso: 0.95, shoulder: 0.82, hips: 1.0, limb: 0.85, belly: 1.2, depth: 0.95, neck: 0.85 }, gloveColor: 0xe6b084, props: ['cane'] },
  child:             { shirtColor: 0xfacc15, pantsColor: 0x2563eb, hairStyle: 'short', hairColor: 0x2b1d14, proportions: { leg: 0.72, torso: 0.78, arm: 0.74, head: 1.25, width: 0.85 }, gloveColor: 0xe6b084 },
};


export function makeCharacterFactory({ buildCharacterRig, facetedBox, facetedCylinder }) {
const PROP_BUILDERS = {
  clipboard: (rig) => { const b = facetedBox(0.22, 0.3, 0.025, 0x94a3b8, { seed: 5 }); const p = facetedBox(0.18, 0.25, 0.03, 0xf8fafc, { seed: 6 }); b.add(p); b.position.set(0, -0.05, 0.02); rig.attach(b, 'L'); },
  scanner:   (rig) => { const b = facetedBox(0.11, 0.16, 0.03, 0x0f172a, { seed: 7 }); const sc = facetedBox(0.08, 0.1, 0.035, 0x38bdf8, { seed: 8, emissive: 0x38bdf8, emissiveIntensity: 0.5 }); b.add(sc); rig.attach(b, 'L'); },
  cane:      (rig) => { const c = facetedCylinder(0.018, 0.018, 0.85, 6, 0x78350f, { seed: 9 }); c.name = 'prop_cane'; c.position.set(0, -0.3, 0.02); c.userData.caneBase = { pos: [0, -0.3, 0.02] }; rig.attach(c, 'R'); }, // rig_v3 memiringkan tongkat saat sit_chair (Tahap D)
  crate:     (rig) => { const c = facetedBox(0.5, 0.32, 0.4, 0xb45309, { seed: 10 }); c.position.set(0, 0.1, 0.32); rig.joints.chest.add(c); }, // untuk clip walk_carry / lift_object
  wrench:    (rig) => { const w = facetedBox(0.05, 0.34, 0.03, 0x94a3b8, { seed: 11 }); w.position.set(0, -0.1, 0.06); rig.attach(w, 'R'); },
};


  function givePropToRig(rig, name) { PROP_BUILDERS[name]?.(rig); return rig; }

  function createCharacter(key, overrides = {}) {
    const preset = CHARACTER_PRESETS[key];
    if (!preset) throw new Error(`Preset karakter tidak ada: ${key}`);
    const { props = [], ...cfg } = { ...preset, ...overrides, ...(overrides.props ? { props: overrides.props } : {}) };
    const rig = buildCharacterRig({ id: overrides.id || key, ...cfg });
    for (const p of props) givePropToRig(rig, p);
    rig.seekTo(0, 'idle_breathe');
    return rig;
  }
  return { createCharacter, givePropToRig };
}
export const CHARACTER_KEYS = Object.keys(CHARACTER_PRESETS);
