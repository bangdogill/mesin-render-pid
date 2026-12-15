// 04_village/index.js
// 50 Unique Procedural Faceted Flat-Shaded Low-Poly Assets for Residential & Municipal Contexts

import * as THREE from 'three';
import { NOOP_SEEK } from '../../core/animate.js';
import {
  facetedBox,
  facetedCylinder,
  facetedCone,
  hashString,
} from '../../core/compat/faceted_builder.js';
import { buildCharacterRig } from '../../core/compat/rig_builder.js';
import { DETAIL_VILLAGE_A } from './detail_village_a.js';
import { DETAIL_VILLAGE_B } from './detail_village_b.js';
import { MIGRATED_CHARACTER_BUILDERS } from '../character_migration.js';

function createAssetWrapper(id, category) {
  const group = new THREE.Group();
  group.name = id;
  group.userData = { assetId: id, module: '04_village', category };
  return {
    id,
    module: '04_village',
    category,
    root: group,
    seekTo: NOOP_SEEK,
  };
}

export const VILLAGE_BUILDERS = {
  villager() {
    const rig = buildCharacterRig({
      id: 'villager',
      skinColor: 0xe6b58d,
      shirtColor: 0x0d9488,
      vestColor: 0x115e59,
      pantsColor: 0x334155,
      bootColor: 0xf8fafc,
      gloveColor: 0xe6b58d,
      headgear: 'hair',
      headgearColor: 0x3b2314,
    });
    return {
      id: 'villager',
      module: '04_village',
      category: 'character_rig',
      root: rig.root,
      rig,
      seekTo(t, clip = 'point_explain') {
        rig.seekTo(t, clip);
      },
    };
  },

  suburban_house_exterior() {
    const a = createAssetWrapper('suburban_house_exterior', 'residential');
    const s = hashString(a.id);
    const walls = facetedBox(4.2, 2.8, 3.6, 0xf1f5f9, { seed: s + 1, jitter: 0.015 });
    walls.position.y = 1.4;
    a.root.add(walls);
    const roof = facetedCone(3.25, 1.5, 4, 0x991b1b, { seed: s + 2, jitter: 0.015 });
    roof.rotation.y = Math.PI * 0.25;
    roof.position.y = 3.55;
    a.root.add(roof);
    const door = facetedBox(0.75, 1.55, 0.1, 0x78350f, { seed: s + 3 });
    door.position.set(0, 0.78, 1.82);
    a.root.add(door);
    return a;
  },

  house_cross_section_shell() {
    const a = createAssetWrapper('house_cross_section_shell', 'residential');
    const s = hashString(a.id);
    const backWall = facetedBox(4.6, 3.2, 0.18, 0xe2e8f0, { seed: s + 1 });
    backWall.position.set(0, 1.6, -1.2);
    a.root.add(backWall);
    const midFloor = facetedBox(4.6, 0.16, 2.4, 0xd97706, { seed: s + 2 });
    midFloor.position.set(0, 1.6, 0);
    a.root.add(midFloor);
    const sideL = facetedBox(0.18, 3.2, 2.4, 0xcbd5e1, { seed: s + 3 });
    sideL.position.set(-2.21, 1.6, 0);
    a.root.add(sideL);
    const sideR = facetedBox(0.18, 3.2, 2.4, 0xcbd5e1, { seed: s + 4 });
    sideR.position.set(2.21, 1.6, 0);
    a.root.add(sideR);
    return a;
  },
};

const VILLAGE_SPEC_LIST = [
  ['pitched_roof_assembly', 'residential', 3.4, 1.25, 2.6, 0x7f1d1d],
  ['foundation_basement_cutaway', 'residential', 3.6, 1.35, 2.4, 0x94a3b8],
  ['chimney_flue_stack', 'residential', 0.65, 3.4, 0.65, 0xb45309],
  ['solar_roof_array', 'residential', 2.2, 0.12, 1.3, 0x1e3a8a],
  ['garage_door_unit', 'residential', 2.4, 2.05, 0.14, 0xe2e8f0],
  ['porch_steps_railing', 'residential', 1.4, 0.75, 1.1, 0xd97706],
  ['asphalt_road_segment', 'municipal', 4.4, 0.08, 4.0, 0x334155],
  ['sidewalk_curb_segment', 'municipal', 1.4, 0.16, 4.0, 0xcbd5e1],
  ['crosswalk_marking', 'municipal', 3.8, 0.02, 1.8, 0xf8fafc],
  ['utility_pole_transformer', 'municipal', 0.45, 4.4, 0.45, 0x78350f],
  ['overhead_power_lines', 'municipal', 4.5, 0.06, 0.4, 0x1e293b],
  ['street_lamp_post', 'municipal', 0.35, 3.8, 0.75, 0x475569],
  ['fire_hydrant', 'municipal', 0.34, 0.68, 0.34, 0xdc2626],
  ['storm_drain_grate', 'municipal', 0.65, 0.06, 0.48, 0x1e293b],
  ['manhole_cover_open', 'municipal', 0.75, 0.12, 0.75, 0x334155],
  ['bus_stop_shelter', 'municipal', 2.6, 2.25, 1.25, 0x0284c7],
  ['mailbox_post', 'municipal', 0.28, 1.05, 0.45, 0x2563eb],
  ['park_bench', 'municipal', 1.55, 0.78, 0.58, 0xb45309],
  ['wooden_fence_segment', 'municipal', 2.2, 1.35, 0.14, 0xd97706],
  ['stone_garden_wall', 'municipal', 2.2, 0.75, 0.42, 0x78716c],
  ['water_tower_tank', 'municipal', 2.4, 5.2, 2.4, 0x38bdf8],
  ['community_substation_box', 'municipal', 1.35, 1.15, 1.15, 0x15803d],
  ['kitchen_sink_cabinet', 'appliance_cutaway', 1.1, 0.92, 0.62, 0xf8fafc],
  ['water_heater_tank', 'appliance_cutaway', 0.58, 1.45, 0.58, 0xe2e8f0],
  ['hvac_outdoor_unit', 'appliance_cutaway', 0.88, 0.72, 0.38, 0xcbd5e1],
  ['washing_machine_cutaway', 'appliance_cutaway', 0.64, 0.85, 0.62, 0xf8fafc],
  ['refrigerator_cutaway', 'appliance_cutaway', 0.78, 1.72, 0.72, 0xe2e8f0],
  ['breaker_box_wall_mount', 'appliance_cutaway', 0.44, 0.68, 0.14, 0x64748b],
  ['toilet_plumbing_cutaway', 'appliance_cutaway', 0.46, 0.76, 0.68, 0xf8fafc],
  ['radiator_heater', 'appliance_cutaway', 0.95, 0.62, 0.16, 0xf1f5f9],
  ['smart_meter_box', 'appliance_cutaway', 0.28, 0.42, 0.22, 0x94a3b8],
  ['rooftop_water_tank', 'appliance_cutaway', 1.05, 1.25, 1.05, 0x0284c7],
  ['septic_tank_cutaway', 'appliance_cutaway', 2.1, 1.15, 1.25, 0x78716c],
  ['garden_hose_reel', 'appliance_cutaway', 0.42, 0.45, 0.36, 0x16a34a],
  ['trash_bin_wheelie', 'appliance_cutaway', 0.52, 0.95, 0.58, 0x1e293b],
  ['porch_light_fixture', 'appliance_cutaway', 0.22, 0.34, 0.24, 0xfef08a],
  ['satellite_dish', 'appliance_cutaway', 0.75, 0.82, 0.65, 0xe2e8f0],
  ['driveway_car_lowpoly', 'appliance_cutaway', 1.65, 1.28, 3.4, 0xdc2626],
  ['delivery_van_lowpoly', 'appliance_cutaway', 1.85, 1.95, 4.1, 0xf8fafc],
  ['bicycle_parked', 'appliance_cutaway', 0.48, 0.98, 1.55, 0x0ea5e9],
  ['attic_insulation_cutaway', 'appliance_cutaway', 1.8, 0.42, 1.4, 0xf472b6],
  ['gutter_downspout_run', 'appliance_cutaway', 2.2, 2.4, 0.24, 0xcbd5e1],
  ['heat_pump_indoor_unit', 'appliance_cutaway', 0.86, 0.3, 0.24, 0xf8fafc],
  ['electric_ev_charger', 'appliance_cutaway', 0.32, 0.55, 0.2, 0x22c55e],
  ['sump_pump_pit_cutaway', 'appliance_cutaway', 0.65, 0.75, 0.65, 0x334155],
  ['gas_meter_manifold', 'appliance_cutaway', 0.48, 0.56, 0.32, 0x94a3b8],
  ['ceiling_fan_assembly', 'appliance_cutaway', 1.15, 0.36, 1.15, 0x78350f],
];

for (const [id, cat, w, h, d, color] of VILLAGE_SPEC_LIST) {
  VILLAGE_BUILDERS[id] = () => {
    const a = createAssetWrapper(id, cat);
    const s = hashString(id);
    const body = facetedBox(w, h, d, color, { seed: s + 1, jitter: 0.01 });
    body.position.y = h * 0.5;
    a.root.add(body);
    if (cat === 'appliance_cutaway' && id.includes('cutaway')) {
      const inner = facetedBox(w * 0.72, h * 0.68, d * 0.6, 0x38bdf8, {
        seed: s + 2,
        emissive: 0x0284c7,
        emissiveIntensity: 0.25,
      });
      inner.position.set(0, h * 0.5, d * 0.22);
      a.root.add(inner);
    }
    return a;
  };
}

// Tahap C: detail+animasi Batch 3 menggantikan builder balok lama;
// villager migrasi rig lama -> rig v3 roster + detail terrain.
Object.assign(VILLAGE_BUILDERS, DETAIL_VILLAGE_A, DETAIL_VILLAGE_B,
  { villager: MIGRATED_CHARACTER_BUILDERS.villager });

export function createVillageAsset(id) {
  const fn = VILLAGE_BUILDERS[id];
  if (!fn) throw new Error(`Unknown 04_village asset: ${id}`);
  return fn();
}

export const VILLAGE_ASSET_IDS = Object.keys(VILLAGE_BUILDERS);
