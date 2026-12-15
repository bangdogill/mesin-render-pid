// 03_factory/index.js
// 45 Unique Procedural Faceted Flat-Shaded Low-Poly Assets for "How Things Are Made"

import * as THREE from 'three';
import { NOOP_SEEK } from '../../core/animate.js';
import {
  facetedBox,
  facetedCylinder,
  facetedCone,
  hashString,
} from '../../core/compat/faceted_builder.js';
import { buildCharacterRig } from '../../core/compat/rig_builder.js';
import { DETAIL_MACHINERY } from './detail_machinery.js';
import { DETAIL_EXTRA_A } from './detail_extra_a.js';
import { DETAIL_EXTRA_B } from './detail_extra_b.js';
import { MIGRATED_CHARACTER_BUILDERS } from '../character_migration.js';

function createAssetWrapper(id, category) {
  const group = new THREE.Group();
  group.name = id;
  group.userData = { assetId: id, module: '03_factory', category };
  return {
    id,
    module: '03_factory',
    category,
    root: group,
    seekTo: NOOP_SEEK,
  };
}

export const FACTORY_BUILDERS = {
  factory_worker() {
    const rig = buildCharacterRig({
      id: 'factory_worker',
      skinColor: 0xdfb18c,
      shirtColor: 0x1d4ed8,
      vestColor: 0x2563eb,
      pantsColor: 0x1e3a8a,
      bootColor: 0x0f172a,
      gloveColor: 0x38bdf8,
      headgear: 'workcap',
      headgearColor: 0x1e40af,
      hasGoggles: true,
    });
    return {
      id: 'factory_worker',
      module: '03_factory',
      category: 'character_rig',
      root: rig.root,
      rig,
      seekTo(t, clip = 'gesture_explain') {
        rig.seekTo(t, clip);
      },
    };
  },

  conveyor_straight() {
    const a = createAssetWrapper('conveyor_straight', 'machinery');
    const s = hashString(a.id);
    const frame = facetedBox(0.85, 0.18, 2.8, 0x334155, { seed: s + 1 });
    frame.position.y = 0.78;
    a.root.add(frame);
    for (const x of [-0.36, 0.36]) {
      for (const z of [-1.15, 0, 1.15]) {
        const leg = facetedBox(0.07, 0.72, 0.07, 0x475569, { seed: s + 2 });
        leg.position.set(x, 0.36, z);
        a.root.add(leg);
      }
    }
    const slats = [];
    for (let i = 0; i < 10; i++) {
      const slat = facetedBox(0.72, 0.03, 0.2, 0x0f172a, { seed: s + 10 + i });
      slat.position.set(0, 0.885, -1.2 + i * 0.27);
      a.root.add(slat);
      slats.push(slat);
    }
    a.seekTo = (t) => {
      const shift = (t * 0.85) % 0.27;
      for (let i = 0; i < slats.length; i++) {
        slats[i].position.z = -1.25 + i * 0.27 + shift;
      }
    };
    return a;
  },

  conveyor_curved() {
    const a = createAssetWrapper('conveyor_curved', 'machinery');
    const s = hashString(a.id);
    for (let i = 0; i < 7; i++) {
      const ang = (i / 6) * Math.PI * 0.5;
      const seg = facetedBox(0.82, 0.16, 0.34, 0x334155, { seed: s + i });
      seg.position.set(Math.cos(ang) * 1.2 - 1.2, 0.78, Math.sin(ang) * 1.2);
      seg.rotation.y = -ang;
      a.root.add(seg);
    }
    return a;
  },

  robotic_arm_6axis() {
    const a = createAssetWrapper('robotic_arm_6axis', 'machinery');
    const s = hashString(a.id);
    const ped = facetedCylinder(0.36, 0.44, 0.45, 8, 0x334155, { seed: s + 1 });
    ped.position.y = 0.225;
    a.root.add(ped);

    const waist = new THREE.Group();
    waist.position.y = 0.45;
    a.root.add(waist);

    const turret = facetedBox(0.46, 0.38, 0.46, 0xf97316, { seed: s + 2 });
    turret.position.y = 0.19;
    waist.add(turret);

    const shoulder = new THREE.Group();
    shoulder.position.set(0, 0.34, 0.08);
    waist.add(shoulder);

    const upperArm = facetedBox(0.22, 0.88, 0.24, 0xf97316, { seed: s + 3 });
    upperArm.position.y = 0.42;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.y = 0.84;
    shoulder.add(elbow);

    const forearm = facetedBox(0.18, 0.76, 0.18, 0xf8fafc, { seed: s + 4 });
    forearm.position.set(0, 0.12, 0.32);
    forearm.rotation.x = Math.PI * 0.42;
    elbow.add(forearm);

    const jawL = facetedBox(0.04, 0.06, 0.22, 0x0f172a, { seed: s + 5 });
    jawL.position.set(-0.08, 0.22, 0.74);
    elbow.add(jawL);

    const jawR = facetedBox(0.04, 0.06, 0.22, 0x0f172a, { seed: s + 6 });
    jawR.position.set(0.08, 0.22, 0.74);
    elbow.add(jawR);

    a.seekTo = (t) => {
      const w = t * Math.PI * 1.1;
      waist.rotation.y = Math.sin(w) * 0.75;
      shoulder.rotation.x = 0.28 + Math.cos(w) * 0.24;
      elbow.rotation.x = -0.22 - Math.cos(w) * 0.28;
      const grip = 0.05 + (Math.sin(w * 2) * 0.5 + 0.5) * 0.06;
      jawL.position.x = -grip;
      jawR.position.x = grip;
    };
    return a;
  },

  hydraulic_stamping_press() {
    const a = createAssetWrapper('hydraulic_stamping_press', 'machinery');
    const s = hashString(a.id);
    const frame = facetedBox(1.4, 2.5, 1.3, 0x1d4ed8, { seed: s + 1 });
    frame.position.y = 1.25;
    a.root.add(frame);
    const bolster = facetedBox(1.05, 0.35, 1.35, 0x334155, { seed: s + 2 });
    bolster.position.set(0, 0.85, 0.1);
    a.root.add(bolster);
    const ram = facetedBox(0.95, 0.42, 0.95, 0xfacc15, { seed: s + 3 });
    ram.position.set(0, 1.65, 0.15);
    a.root.add(ram);
    a.seekTo = (t) => {
      const stroke = Math.pow(Math.sin(t * Math.PI * 1.4) * 0.5 + 0.5, 2);
      ram.position.y = 1.72 - stroke * 0.48;
    };
    return a;
  },

  injection_molding_machine() {
    const a = createAssetWrapper('injection_molding_machine', 'machinery');
    const s = hashString(a.id);
    const bed = facetedBox(1.1, 0.75, 3.4, 0x0284c7, { seed: s + 1 });
    bed.position.y = 0.375;
    a.root.add(bed);
    const barrel = facetedCylinder(0.18, 0.18, 1.4, 8, 0x94a3b8, { seed: s + 2, metalness: 0.6 });
    barrel.rotation.x = Math.PI * 0.5;
    barrel.position.set(0, 1.05, -0.65);
    a.root.add(barrel);
    const hopper = facetedCone(0.32, 0.55, 7, 0xe2e8f0, { seed: s + 3 });
    hopper.rotation.x = Math.PI;
    hopper.position.set(0, 1.45, -1.05);
    a.root.add(hopper);
    const platen = facetedBox(0.85, 0.85, 0.32, 0xf97316, { seed: s + 4 });
    platen.position.set(0, 1.15, 0.65);
    a.root.add(platen);
    a.seekTo = (t) => {
      platen.position.z = 0.55 + (Math.sin(t * 1.8) * 0.5 + 0.5) * 0.45;
    };
    return a;
  },

  industrial_furnace() {
    const a = createAssetWrapper('industrial_furnace', 'machinery');
    const s = hashString(a.id);
    const shell = facetedBox(1.8, 1.9, 2.2, 0x475569, { seed: s + 1 });
    shell.position.y = 0.95;
    a.root.add(shell);
    const core = facetedBox(0.95, 0.75, 0.15, 0xf97316, {
      seed: s + 2,
      emissive: 0xea580c,
      emissiveIntensity: 0.95,
    });
    core.position.set(0, 0.95, 1.08);
    a.root.add(core);
    a.seekTo = (t) => {
      core.material.emissiveIntensity = 0.75 + Math.sin(t * 4.5) * 0.25;
    };
    return a;
  },

  optical_scanner_arch() {
    const a = createAssetWrapper('optical_scanner_arch', 'machinery');
    const s = hashString(a.id);
    const arch = facetedBox(1.2, 1.55, 0.45, 0xe2e8f0, { seed: s + 1 });
    arch.position.y = 0.775;
    a.root.add(arch);
    const beam = facetedBox(0.85, 0.75, 0.02, 0x22d3ee, {
      seed: s + 2,
      transparent: true,
      opacity: 0.45,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.85,
    });
    beam.position.y = 0.95;
    a.root.add(beam);
    a.seekTo = (t) => {
      beam.position.z = Math.sin(t * 3.5) * 0.16;
    };
    return a;
  },

  automated_box_sealer() {
    const a = createAssetWrapper('automated_box_sealer', 'machinery');
    const s = hashString(a.id);
    const base = facetedBox(1.05, 1.35, 1.3, 0x3b82f6, { seed: s + 1 });
    base.position.y = 0.675;
    a.root.add(base);
    return a;
  },

  overhead_gantry_crane() {
    const a = createAssetWrapper('overhead_gantry_crane', 'machinery');
    const s = hashString(a.id);
    const girder = facetedBox(4.8, 0.35, 0.35, 0xfacc15, { seed: s + 1 });
    girder.position.y = 3.4;
    a.root.add(girder);
    const hoist = facetedBox(0.55, 0.42, 0.48, 0x1d4ed8, { seed: s + 2 });
    hoist.position.y = 3.05;
    a.root.add(hoist);
    a.seekTo = (t) => {
      hoist.position.x = Math.sin(t * 0.75) * 1.6;
    };
    return a;
  },
};

// Build remaining 35 warehouse & factory items cleanly
const EXTRA_FACTORY_ITEMS = [
  ['raw_pellet_hopper', 0.85, 1.45, 0.85, 0x94a3b8],
  ['metal_ingot_stack', 0.9, 0.48, 0.7, 0x64748b],
  ['sheet_metal_coil', 0.95, 0.95, 0.75, 0x94a3b8],
  ['stamped_part_blank', 0.42, 0.08, 0.34, 0xcbd5e1],
  ['molded_housing_part', 0.36, 0.16, 0.28, 0x38bdf8],
  ['finished_product_unit', 0.38, 0.22, 0.3, 0x0f172a],
  ['cardboard_shipping_box', 0.52, 0.42, 0.45, 0xd97706],
  ['wooden_pallet', 1.1, 0.14, 1.1, 0xb45309],
  ['plastic_tote_bin', 0.58, 0.34, 0.42, 0x2563eb],
  ['pallet_rack_bay', 2.4, 2.8, 1.05, 0xea580c],
  ['forklift_vehicle', 1.15, 1.85, 2.1, 0xf59e0b],
  ['control_console_desk', 1.1, 1.15, 0.65, 0x334155],
  ['safety_bollard', 0.18, 0.95, 0.18, 0xfacc15],
  ['floor_hazard_strip', 0.18, 0.015, 2.6, 0xfacc15],
  ['overhead_vent_duct', 0.65, 0.45, 3.2, 0x94a3b8],
  ['compressed_air_manifold', 0.3, 0.35, 1.4, 0x0284c7],
  ['industrial_worktable', 1.6, 0.88, 0.8, 0x92400e],
  ['quality_gauge_caliper', 0.34, 0.04, 0.12, 0xcbd5e1],
  ['warning_beacon_light', 0.16, 0.52, 0.16, 0x22c55e],
  ['factory_pillar_bay', 0.45, 3.8, 0.45, 0x475569],
  ['cnc_milling_center', 1.8, 2.1, 1.6, 0xe2e8f0],
  ['laser_cutter_bed', 1.9, 1.05, 2.8, 0x1e293b],
  ['cooling_water_chiller', 1.1, 1.45, 1.2, 0x0ea5e9],
  ['pneumatic_valve_bank', 0.55, 0.32, 0.25, 0x3b82f6],
  ['scrap_metal_bin', 1.1, 0.85, 1.2, 0x475569],
  ['stretch_wrap_turntable', 1.4, 1.85, 1.5, 0x334155],
  ['barcode_label_applicator', 0.45, 1.1, 0.45, 0x64748b],
  ['industrial_air_compressor', 1.2, 1.35, 0.95, 0x1d4ed8],
  ['overhead_busbar_track', 0.22, 0.25, 3.4, 0xd97706],
  ['steel_mezzanine_stairs', 0.95, 2.2, 2.4, 0xfacc15],
  ['parts_feeder_bowl', 0.55, 0.65, 0.55, 0x94a3b8],
  ['robot_safety_cage', 2.4, 1.9, 2.4, 0xfacc15],
  ['agv_transport_cart', 0.75, 0.32, 1.05, 0xef4444],
  ['batch_weighing_scale', 0.95, 1.15, 0.95, 0x64748b],
  ['exhaust_scrubber_tower', 1.1, 2.9, 1.1, 0x94a3b8],
];

for (const [id, w, h, d, color] of EXTRA_FACTORY_ITEMS) {
  FACTORY_BUILDERS[id] = () => {
    const a = createAssetWrapper(id, 'warehouse_prop');
    const s = hashString(id);
    const isTransparent = id === 'robot_safety_cage';
    const main = facetedBox(w, h, d, color, {
      seed: s + 1,
      jitter: 0.008,
      transparent: isTransparent,
      opacity: isTransparent ? 0.28 : 1.0,
    });
    main.position.y = h * 0.5;
    a.root.add(main);
    if (h > 0.6 && !isTransparent) {
      const accent = facetedBox(w * 0.72, 0.14, d * 1.02, 0x1e293b, { seed: s + 2 });
      accent.position.y = h * 0.68;
      a.root.add(accent);
    }
    return a;
  };
}

// Tahap B: detail geometri + animasi kerja menggantikan builder balok lama
Object.assign(FACTORY_BUILDERS, DETAIL_MACHINERY, DETAIL_EXTRA_A, DETAIL_EXTRA_B);
// Tahap C: factory_worker migrasi rig lama -> rig v3 roster + detail terrain.
Object.assign(FACTORY_BUILDERS, { factory_worker: MIGRATED_CHARACTER_BUILDERS.factory_worker });

export function createFactoryAsset(id) {
  const fn = FACTORY_BUILDERS[id];
  if (!fn) throw new Error(`Unknown 03_factory asset: ${id}`);
  return fn();
}

export const FACTORY_ASSET_IDS = Object.keys(FACTORY_BUILDERS);
