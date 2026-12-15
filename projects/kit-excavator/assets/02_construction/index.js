// 02_construction/index.js
// 45 Unique Procedural Faceted Flat-Shaded Low-Poly Assets for "How Buildings Are Built"

import * as THREE from 'three';
import { NOOP_SEEK } from '../../core/animate.js';
import {
  facetedBox,
  facetedCylinder,
  facetedCone,
  facetedRock,
  hashString,
  mulberry32,
} from '../../core/compat/faceted_builder.js';
import { buildCharacterRig } from '../../core/compat/rig_builder.js';
import { DETAIL_MACHINERY } from './detail_machinery.js';
import { DETAIL_STRUCTURAL } from './detail_structural.js';
import { DETAIL_PROPS } from './detail_props.js';
import { MIGRATED_CHARACTER_BUILDERS } from '../character_migration.js';

function createAssetWrapper(id, category) {
  const group = new THREE.Group();
  group.name = id;
  group.userData = { assetId: id, module: '02_construction', category };
  return {
    id,
    module: '02_construction',
    category,
    root: group,
    seekTo: NOOP_SEEK,
  };
}

export const CONSTRUCTION_BUILDERS = {
  construction_worker() {
    const rig = buildCharacterRig({
      id: 'construction_worker',
      skinColor: 0xe6b084,
      shirtColor: 0x3b6998,
      vestColor: 0x84cc16,
      pantsColor: 0x293548,
      bootColor: 0x452715,
      gloveColor: 0xd97706,
      headgear: 'hardhat',
      headgearColor: 0xfacc15,
      hasToolbelt: true,
      hasHeadlamp: true,
    });
    return {
      id: 'construction_worker',
      module: '02_construction',
      category: 'character_rig',
      root: rig.root,
      rig,
      seekTo(t, clip = 'point_explain') {
        rig.seekTo(t, clip);
      },
    };
  },

  tower_crane() {
    const a = createAssetWrapper('tower_crane', 'machinery');
    const s = hashString(a.id);
    // Base ballast
    const base = facetedBox(1.8, 0.45, 1.8, 0x64748b, { seed: s + 1 });
    base.position.y = 0.225;
    a.root.add(base);
    // Mast segments
    for (let i = 0; i < 6; i++) {
      const mast = facetedBox(0.55, 1.15, 0.55, 0xeab308, { seed: s + 10 + i, jitter: 0.006 });
      mast.position.y = 1.0 + i * 1.15;
      a.root.add(mast);
    }
    const slewing = new THREE.Group();
    slewing.position.y = 7.6;
    a.root.add(slewing);

    const cab = facetedBox(0.65, 0.75, 0.75, 0xfacc15, { seed: s + 20 });
    cab.position.set(0.35, 0.2, 0.25);
    slewing.add(cab);

    const jib = facetedBox(6.2, 0.38, 0.42, 0xeab308, { seed: s + 21 });
    jib.position.set(1.6, 0.65, 0);
    slewing.add(jib);

    const counterWeight = facetedBox(0.9, 0.65, 0.55, 0x475569, { seed: s + 22 });
    counterWeight.position.set(-1.35, 0.55, 0);
    slewing.add(counterWeight);

    const trolley = new THREE.Group();
    trolley.position.set(2.4, 0.42, 0);
    slewing.add(trolley);
    const trolleyBox = facetedBox(0.45, 0.2, 0.48, 0xdc2626, { seed: s + 23 });
    trolley.add(trolleyBox);

    const cable = facetedCylinder(0.02, 0.02, 2.4, 5, 0x1e293b, { seed: s + 24 });
    cable.position.y = -1.2;
    trolley.add(cable);

    const hook = facetedBox(0.24, 0.28, 0.16, 0xf97316, { seed: s + 25 });
    hook.position.y = -2.45;
    trolley.add(hook);

    a.seekTo = (t) => {
      slewing.rotation.y = Math.sin(t * 0.55) * 0.48;
      trolley.position.x = 2.4 + Math.cos(t * 0.7) * 1.1;
      const drop = 1.8 + Math.sin(t * 0.9) * 0.75;
      cable.scale.y = drop / 2.4;
      cable.position.y = -drop * 0.5;
      hook.position.y = -drop - 0.12;
    };
    return a;
  },

  excavator() {
    const a = createAssetWrapper('excavator', 'machinery');
    const s = hashString(a.id);
    const trackL = facetedBox(0.45, 0.42, 2.3, 0x1e293b, { seed: s + 1 });
    trackL.position.set(-0.72, 0.21, 0);
    a.root.add(trackL);
    const trackR = facetedBox(0.45, 0.42, 2.3, 0x1e293b, { seed: s + 2 });
    trackR.position.set(0.72, 0.21, 0);
    a.root.add(trackR);

    const upper = new THREE.Group();
    upper.position.y = 0.52;
    a.root.add(upper);

    const body = facetedBox(1.5, 0.75, 1.85, 0xf59e0b, { seed: s + 3, jitter: 0.01 });
    body.position.set(0, 0.38, -0.15);
    upper.add(body);

    const cab = facetedBox(0.68, 0.85, 0.85, 0x38bdf8, { seed: s + 4, opacity: 0.85, transparent: true });
    cab.position.set(-0.38, 0.85, 0.25);
    upper.add(cab);

    const boom = new THREE.Group();
    boom.position.set(0.3, 0.55, 0.55);
    upper.add(boom);
    const boomArm = facetedBox(0.28, 1.65, 0.34, 0xd97706, { seed: s + 5 });
    boomArm.position.set(0, 0.72, 0.35);
    boomArm.rotation.x = 0.48;
    boom.add(boomArm);

    const stick = new THREE.Group();
    stick.position.set(0, 1.38, 0.72);
    boom.add(stick);
    const stickArm = facetedBox(0.22, 1.25, 0.26, 0xf59e0b, { seed: s + 6 });
    stickArm.position.set(0, -0.45, 0.32);
    stickArm.rotation.x = -0.55;
    stick.add(stickArm);

    const bucket = facetedBox(0.56, 0.44, 0.52, 0x334155, { seed: s + 7, jitter: 0.012 });
    bucket.position.set(0, -0.95, 0.58);
    stick.add(bucket);

    a.seekTo = (t) => {
      const cyc = Math.sin(t * 1.1);
      upper.rotation.y = Math.cos(t * 0.55) * 0.32;
      boom.rotation.x = cyc * 0.22;
      stick.rotation.x = -cyc * 0.35;
      bucket.rotation.x = cyc * 0.45;
    };
    return a;
  },

  concrete_mixer_truck() {
    const a = createAssetWrapper('concrete_mixer_truck', 'machinery');
    const s = hashString(a.id);
    const chassis = facetedBox(1.3, 0.32, 3.6, 0x1e293b, { seed: s + 1 });
    chassis.position.y = 0.52;
    a.root.add(chassis);
    const cab = facetedBox(1.28, 1.15, 1.05, 0xf8fafc, { seed: s + 2, jitter: 0.01 });
    cab.position.set(0, 1.12, 1.15);
    a.root.add(cab);
    const drum = facetedCylinder(0.45, 0.68, 2.1, 9, 0xf97316, { seed: s + 3, jitter: 0.01 });
    drum.position.set(0, 1.28, -0.45);
    drum.rotation.x = Math.PI * 0.42;
    a.root.add(drum);
    for (const z of [-1.2, -0.4, 1.15]) {
      for (const x of [-0.68, 0.68]) {
        const w = facetedCylinder(0.32, 0.32, 0.22, 8, 0x0f172a, { seed: s + 10 });
        w.rotation.z = Math.PI * 0.5;
        w.position.set(x, 0.32, z);
        a.root.add(w);
      }
    }
    a.seekTo = (t) => {
      drum.rotation.y = t * 2.4;
    };
    return a;
  },

  plate_compactor() {
    const a = createAssetWrapper('plate_compactor', 'machinery');
    const s = hashString(a.id);
    const plate = facetedBox(0.55, 0.1, 0.72, 0x334155, { seed: s + 1 });
    plate.position.y = 0.05;
    a.root.add(plate);
    const motor = facetedBox(0.38, 0.36, 0.42, 0xdc2626, { seed: s + 2 });
    motor.position.set(0, 0.28, 0.05);
    a.root.add(motor);
    const handle = facetedBox(0.44, 0.75, 0.06, 0xfacc15, { seed: s + 3 });
    handle.position.set(0, 0.55, -0.35);
    handle.rotation.x = -0.42;
    a.root.add(handle);
    a.seekTo = (t) => {
      motor.position.y = 0.28 + Math.sin(t * 38) * 0.012;
    };
    return a;
  },

  scissor_lift() {
    const a = createAssetWrapper('scissor_lift', 'machinery');
    const s = hashString(a.id);
    const base = facetedBox(1.15, 0.32, 2.0, 0xd97706, { seed: s + 1 });
    base.position.y = 0.26;
    a.root.add(base);
    const arm1 = facetedBox(0.12, 1.4, 0.12, 0x334155, { seed: s + 2 });
    arm1.position.set(-0.42, 0.95, 0);
    arm1.rotation.x = 0.55;
    a.root.add(arm1);
    const arm2 = facetedBox(0.12, 1.4, 0.12, 0x334155, { seed: s + 3 });
    arm2.position.set(0.42, 0.95, 0);
    arm2.rotation.x = -0.55;
    a.root.add(arm2);
    const deck = new THREE.Group();
    deck.position.y = 1.55;
    a.root.add(deck);
    deck.add(facetedBox(1.2, 0.14, 2.05, 0xf59e0b, { seed: s + 4 }));
    const rail = facetedBox(1.18, 0.85, 2.02, 0xfacc15, { seed: s + 5, transparent: true, opacity: 0.35 });
    rail.position.y = 0.45;
    deck.add(rail);
    a.seekTo = (t) => {
      const lift = 1.45 + (Math.sin(t * 0.8) * 0.5 + 0.5) * 0.85;
      deck.position.y = lift;
      arm1.scale.y = lift / 1.45;
      arm2.scale.y = lift / 1.45;
    };
    return a;
  },

  soil_trench_cutaway() {
    const a = createAssetWrapper('soil_trench_cutaway', 'structural_cutaway');
    const s = hashString(a.id);
    const clay = facetedBox(3.4, 0.65, 2.4, 0x7c4a2d, { seed: s + 1, jitter: 0.03, lockAxes: 'xz' });
    clay.position.y = 0.325;
    a.root.add(clay);
    const topL = facetedBox(1.05, 0.45, 2.4, 0x4d7c3f, { seed: s + 2, jitter: 0.025, lockAxes: 'xz' });
    topL.position.set(-1.175, 0.875, 0);
    a.root.add(topL);
    const topR = facetedBox(1.05, 0.45, 2.4, 0x4d7c3f, { seed: s + 3, jitter: 0.025, lockAxes: 'xz' });
    topR.position.set(1.175, 0.875, 0);
    a.root.add(topR);
    return a;
  },

  gravel_subbase_layer() {
    const a = createAssetWrapper('gravel_subbase_layer', 'structural_cutaway');
    const s = hashString(a.id);
    const slab = facetedBox(1.3, 0.22, 2.2, 0x94a3b8, { seed: s + 1, segW: 6, segD: 8, jitter: 0.025, shadeVariance: 0.1 });
    slab.position.y = 0.11;
    a.root.add(slab);
    return a;
  },

  steel_rebar_cage() {
    const a = createAssetWrapper('steel_rebar_cage', 'structural_cutaway');
    const s = hashString(a.id);
    for (const x of [-0.32, 0.32]) {
      for (const z of [-0.32, 0.32]) {
        const bar = facetedCylinder(0.022, 0.022, 2.1, 6, 0x991b1b, { seed: s + 1, metalness: 0.6, roughness: 0.4 });
        bar.position.set(x, 1.05, z);
        a.root.add(bar);
      }
    }
    for (let y = 0.25; y <= 1.9; y += 0.32) {
      const tie = facetedBox(0.7, 0.025, 0.7, 0x7f1d1d, { seed: s + Math.round(y * 10), metalness: 0.5 });
      tie.position.y = y;
      a.root.add(tie);
    }
    return a;
  },

  concrete_formwork_panel() {
    const a = createAssetWrapper('concrete_formwork_panel', 'structural_cutaway');
    const s = hashString(a.id);
    const board = facetedBox(1.2, 1.5, 0.08, 0xd97706, { seed: s + 1, jitter: 0.006 });
    board.position.y = 0.75;
    a.root.add(board);
    for (const y of [0.3, 0.75, 1.2]) {
      const waler = facetedBox(1.26, 0.09, 0.14, 0x475569, { seed: s + 2 });
      waler.position.set(0, y, 0.08);
      a.root.add(waler);
    }
    return a;
  },

  poured_concrete_footing() {
    const a = createAssetWrapper('poured_concrete_footing', 'structural_cutaway');
    const s = hashString(a.id);
    const pad = facetedBox(1.4, 0.36, 1.4, 0xcbd5e1, { seed: s + 1, jitter: 0.01 });
    pad.position.y = 0.18;
    a.root.add(pad);
    const pier = facetedBox(0.65, 0.45, 0.65, 0x94a3b8, { seed: s + 2, jitter: 0.008 });
    pier.position.y = 0.58;
    a.root.add(pier);
    return a;
  },

  concrete_column_segment() {
    const a = createAssetWrapper('concrete_column_segment', 'structural_cutaway');
    const s = hashString(a.id);
    const col = facetedBox(0.55, 2.4, 0.55, 0xbec8d4, { seed: s + 1, jitter: 0.008 });
    col.position.y = 1.2;
    a.root.add(col);
    for (const x of [-0.18, 0.18]) {
      for (const z of [-0.18, 0.18]) {
        const dowel = facetedCylinder(0.018, 0.018, 0.45, 6, 0x991b1b, { seed: s + 3 });
        dowel.position.set(x, 2.55, z);
        a.root.add(dowel);
      }
    }
    return a;
  },

  structural_i_beam() {
    const a = createAssetWrapper('structural_i_beam', 'structural_cutaway');
    const s = hashString(a.id);
    const web = facetedBox(0.04, 0.38, 2.8, 0x7f1d1d, { seed: s + 1, metalness: 0.45, roughness: 0.45 });
    web.position.y = 0.22;
    a.root.add(web);
    const topF = facetedBox(0.24, 0.035, 2.8, 0x991b1b, { seed: s + 2, metalness: 0.45 });
    topF.position.y = 0.41;
    a.root.add(topF);
    const botF = facetedBox(0.24, 0.035, 2.8, 0x991b1b, { seed: s + 3, metalness: 0.45 });
    botF.position.y = 0.02;
    a.root.add(botF);
    return a;
  },

  bolted_gusset_joint() {
    const a = createAssetWrapper('bolted_gusset_joint', 'structural_cutaway');
    const s = hashString(a.id);
    const plate = facetedBox(0.04, 0.65, 0.65, 0x475569, { seed: s + 1, metalness: 0.5 });
    plate.position.y = 0.35;
    a.root.add(plate);
    for (const y of [0.2, 0.5]) {
      for (const z of [-0.18, 0.18]) {
        const bolt = facetedCylinder(0.03, 0.03, 0.1, 6, 0xe2e8f0, { seed: s + 4, metalness: 0.7 });
        bolt.rotation.z = Math.PI * 0.5;
        bolt.position.set(0, y, z);
        a.root.add(bolt);
      }
    }
    return a;
  },

  precast_floor_slab() {
    const a = createAssetWrapper('precast_floor_slab', 'structural_cutaway');
    const s = hashString(a.id);
    const slab = facetedBox(1.2, 0.24, 2.6, 0xcbd5e1, { seed: s + 1, jitter: 0.008 });
    slab.position.y = 0.12;
    a.root.add(slab);
    for (const x of [-0.36, 0, 0.36]) {
      const core = facetedCylinder(0.065, 0.065, 2.62, 6, 0x334155, { seed: s + 2 });
      core.rotation.x = Math.PI * 0.5;
      core.position.set(x, 0.12, 0);
      a.root.add(core);
    }
    return a;
  },

  brick_wall_course() {
    const a = createAssetWrapper('brick_wall_course', 'structural_cutaway');
    const s = hashString(a.id);
    const mortar = facetedBox(1.6, 1.1, 0.18, 0xcbd5e1, { seed: s + 1 });
    mortar.position.y = 0.55;
    a.root.add(mortar);
    for (let row = 0; row < 6; row++) {
      for (let col = 0; col < 4; col++) {
        const offset = (row % 2) * 0.18 - 0.09;
        const brick = facetedBox(0.36, 0.15, 0.21, 0xb45309, { seed: s + row * 10 + col, jitter: 0.005 });
        brick.position.set(-0.56 + col * 0.38 + offset, 0.1 + row * 0.18, 0);
        a.root.add(brick);
      }
    }
    return a;
  },

  cmu_block_wall() {
    const a = createAssetWrapper('cmu_block_wall', 'structural_cutaway');
    const s = hashString(a.id);
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 3; col++) {
        const blk = facetedBox(0.48, 0.22, 0.24, 0x94a3b8, { seed: s + row * 7 + col, jitter: 0.005 });
        blk.position.set(-0.5 + col * 0.5 + (row % 2) * 0.12, 0.12 + row * 0.24, 0);
        a.root.add(blk);
      }
    }
    return a;
  },

  wooden_roof_truss() {
    const a = createAssetWrapper('wooden_roof_truss', 'structural_cutaway');
    const s = hashString(a.id);
    const bottomChord = facetedBox(2.8, 0.12, 0.1, 0xd97706, { seed: s + 1 });
    bottomChord.position.y = 0.06;
    a.root.add(bottomChord);
    const kingPost = facetedBox(0.1, 0.85, 0.1, 0xd97706, { seed: s + 2 });
    kingPost.position.y = 0.45;
    a.root.add(kingPost);
    const rafterL = facetedBox(1.65, 0.12, 0.1, 0xb45309, { seed: s + 3 });
    rafterL.position.set(-0.7, 0.46, 0);
    rafterL.rotation.z = 0.54;
    a.root.add(rafterL);
    const rafterR = facetedBox(1.65, 0.12, 0.1, 0xb45309, { seed: s + 4 });
    rafterR.position.set(0.7, 0.46, 0);
    rafterR.rotation.z = -0.54;
    a.root.add(rafterR);
    return a;
  },

  corrugated_roof_panel() {
    const a = createAssetWrapper('corrugated_roof_panel', 'structural_cutaway');
    const s = hashString(a.id);
    const sheet = facetedBox(1.4, 0.05, 2.2, 0x64748b, { seed: s + 1, segW: 10, jitter: 0.015, metalness: 0.5 });
    sheet.position.y = 0.04;
    a.root.add(sheet);
    return a;
  },

  scaffolding_bay() {
    const a = createAssetWrapper('scaffolding_bay', 'structural_cutaway');
    const s = hashString(a.id);
    for (const x of [-0.9, 0.9]) {
      for (const z of [-0.45, 0.45]) {
        const post = facetedCylinder(0.035, 0.035, 2.4, 6, 0x2563eb, { seed: s + 1, metalness: 0.4 });
        post.position.set(x, 1.2, z);
        a.root.add(post);
      }
    }
    for (const y of [1.1, 2.1]) {
      const plank = facetedBox(1.9, 0.06, 0.85, 0xd97706, { seed: s + 2 });
      plank.position.y = y;
      a.root.add(plank);
    }
    return a;
  },

  window_frame_assembly() {
    const a = createAssetWrapper('window_frame_assembly', 'structural_cutaway');
    const s = hashString(a.id);
    const frame = facetedBox(1.1, 1.3, 0.14, 0xf8fafc, { seed: s + 1 });
    frame.position.y = 0.65;
    a.root.add(frame);
    const glass = facetedBox(0.92, 1.12, 0.16, 0x7dd3fc, { seed: s + 2, roughness: 0.15, metalness: 0.2 });
    glass.position.y = 0.65;
    a.root.add(glass);
    return a;
  },

  wall_insulation_cutaway() {
    const a = createAssetWrapper('wall_insulation_cutaway', 'structural_cutaway');
    const s = hashString(a.id);
    const drywall = facetedBox(1.4, 1.6, 0.05, 0xe2e8f0, { seed: s + 1 });
    drywall.position.set(0, 0.8, -0.08);
    a.root.add(drywall);
    const batt = facetedBox(1.25, 1.45, 0.1, 0xf472b6, { seed: s + 2, jitter: 0.015 });
    batt.position.set(0, 0.8, 0);
    a.root.add(batt);
    for (const x of [-0.65, 0, 0.65]) {
      const stud = facetedBox(0.07, 1.6, 0.14, 0xd97706, { seed: s + 3 });
      stud.position.set(x, 0.8, 0.01);
      a.root.add(stud);
    }
    return a;
  },
};

// Remaining 23 Construction Site Props generated with distinct tailored silhouettes
const EXTRA_CONSTRUCTION_PROPS = {
  blueprint_table: () => {
    const a = createAssetWrapper('blueprint_table', 'site_prop');
    const top = facetedBox(1.3, 0.07, 0.85, 0xd97706, { seed: 101 });
    top.position.set(0, 0.92, 0);
    top.rotation.x = 0.18;
    a.root.add(top);
    const sheet = facetedBox(1.05, 0.02, 0.68, 0x1d4ed8, { seed: 102 });
    sheet.position.set(0, 0.96, 0);
    sheet.rotation.x = 0.18;
    a.root.add(sheet);
    for (const x of [-0.55, 0.55]) {
      for (const z of [-0.34, 0.34]) {
        const leg = facetedBox(0.07, 0.9, 0.07, 0x78350f, { seed: 103 });
        leg.position.set(x, 0.45, z);
        a.root.add(leg);
      }
    }
    return a;
  },
  survey_transit_tripod: () => {
    const a = createAssetWrapper('survey_transit_tripod', 'site_prop');
    for (let i = 0; i < 3; i++) {
      const ang = (i * Math.PI * 2) / 3;
      const leg = facetedBox(0.05, 1.25, 0.05, 0xfacc15, { seed: 110 + i });
      leg.position.set(Math.cos(ang) * 0.25, 0.6, Math.sin(ang) * 0.25);
      leg.rotation.z = -Math.cos(ang) * 0.22;
      leg.rotation.x = Math.sin(ang) * 0.22;
      a.root.add(leg);
    }
    const scope = facetedBox(0.18, 0.18, 0.34, 0xf97316, { seed: 115 });
    scope.position.y = 1.28;
    a.root.add(scope);
    return a;
  },
  cement_bag_pallet: () => {
    const a = createAssetWrapper('cement_bag_pallet', 'site_prop');
    const pallet = facetedBox(1.1, 0.12, 1.1, 0xb45309, { seed: 120 });
    pallet.position.y = 0.06;
    a.root.add(pallet);
    for (let layer = 0; layer < 4; layer++) {
      const bag = facetedBox(0.95, 0.14, 0.95, 0xd6d3d1, { seed: 121 + layer, jitter: 0.012 });
      bag.position.y = 0.19 + layer * 0.14;
      a.root.add(bag);
    }
    return a;
  },
  rebar_bundle: () => {
    const a = createAssetWrapper('rebar_bundle', 'site_prop');
    for (let i = 0; i < 7; i++) {
      const bar = facetedCylinder(0.025, 0.025, 2.4, 6, 0x7f1d1d, { seed: 130 + i });
      bar.rotation.z = Math.PI * 0.5;
      bar.position.set(0, 0.06 + (i % 3) * 0.045, -0.08 + Math.floor(i / 3) * 0.06);
      a.root.add(bar);
    }
    return a;
  },
  wheelbarrow: () => {
    const a = createAssetWrapper('wheelbarrow', 'site_prop');
    const tray = facetedBox(0.65, 0.36, 0.85, 0x2563eb, { seed: 140, jitter: 0.01 });
    tray.position.set(0, 0.45, 0.1);
    a.root.add(tray);
    const wheel = facetedCylinder(0.18, 0.18, 0.1, 8, 0x1e293b, { seed: 141 });
    wheel.rotation.z = Math.PI * 0.5;
    wheel.position.set(0, 0.18, 0.55);
    a.root.add(wheel);
    return a;
  },
  portable_generator: () => {
    const a = createAssetWrapper('portable_generator', 'site_prop');
    const body = facetedBox(0.75, 0.58, 0.55, 0xdc2626, { seed: 150 });
    body.position.y = 0.35;
    a.root.add(body);
    return a;
  },
  floodlight_tower: () => {
    const a = createAssetWrapper('floodlight_tower', 'site_prop');
    const base = facetedBox(0.8, 0.55, 1.1, 0xf59e0b, { seed: 160 });
    base.position.y = 0.32;
    a.root.add(base);
    const mast = facetedCylinder(0.05, 0.07, 2.6, 6, 0x94a3b8, { seed: 161 });
    mast.position.y = 1.6;
    a.root.add(mast);
    const lamp = facetedBox(0.65, 0.25, 0.16, 0xfef08a, { seed: 162, emissive: 0xfef08a, emissiveIntensity: 0.75 });
    lamp.position.y = 2.95;
    a.root.add(lamp);
    return a;
  },
  traffic_cone: () => {
    const a = createAssetWrapper('traffic_cone', 'site_prop');
    const base = facetedBox(0.36, 0.05, 0.36, 0x1e293b, { seed: 170 });
    base.position.y = 0.025;
    a.root.add(base);
    const cone = facetedCone(0.14, 0.55, 7, 0xf97316, { seed: 171 });
    cone.position.y = 0.32;
    a.root.add(cone);
    return a;
  },
  safety_barrier: () => {
    const a = createAssetWrapper('safety_barrier', 'site_prop');
    const bar = facetedBox(1.6, 0.78, 0.42, 0xf97316, { seed: 180, jitter: 0.008 });
    bar.position.y = 0.39;
    a.root.add(bar);
    return a;
  },
  site_warning_sign: () => {
    const a = createAssetWrapper('site_warning_sign', 'site_prop');
    const board = facetedBox(0.55, 0.85, 0.08, 0xfacc15, { seed: 190 });
    board.position.y = 0.45;
    a.root.add(board);
    return a;
  },
  tool_chest: () => {
    const a = createAssetWrapper('tool_chest', 'site_prop');
    const box = facetedBox(0.95, 0.88, 0.52, 0xb91c1c, { seed: 200 });
    box.position.y = 0.48;
    a.root.add(box);
    return a;
  },
  ladder_step: () => {
    const a = createAssetWrapper('ladder_step', 'site_prop');
    const l1 = facetedBox(0.45, 1.45, 0.06, 0xfacc15, { seed: 210 });
    l1.position.set(0, 0.7, 0.22);
    l1.rotation.x = -0.26;
    a.root.add(l1);
    const l2 = facetedBox(0.45, 1.45, 0.06, 0xfacc15, { seed: 211 });
    l2.position.set(0, 0.7, -0.22);
    l2.rotation.x = 0.26;
    a.root.add(l2);
    return a;
  },
  mortar_bucket: () => {
    const a = createAssetWrapper('mortar_bucket', 'site_prop');
    const b = facetedCylinder(0.18, 0.14, 0.34, 8, 0x1e293b, { seed: 220 });
    b.position.y = 0.17;
    a.root.add(b);
    return a;
  },
  level_tool: () => {
    const a = createAssetWrapper('level_tool', 'site_prop');
    const bar = facetedBox(0.95, 0.06, 0.03, 0xfacc15, { seed: 230 });
    bar.position.y = 0.03;
    a.root.add(bar);
    return a;
  },
  cinder_block_stack: () => {
    const a = createAssetWrapper('cinder_block_stack', 'site_prop');
    const blk = facetedBox(0.95, 0.85, 0.95, 0x94a3b8, { seed: 240, segW: 2, segH: 3, segD: 2, jitter: 0.01 });
    blk.position.y = 0.425;
    a.root.add(blk);
    return a;
  },
  plywood_sheet_stack: () => {
    const a = createAssetWrapper('plywood_sheet_stack', 'site_prop');
    const stk = facetedBox(1.22, 0.42, 2.44, 0xd97706, { seed: 250, segH: 4, jitter: 0.008 });
    stk.position.y = 0.21;
    a.root.add(stk);
    return a;
  },
  steel_pipe_rack: () => {
    const a = createAssetWrapper('steel_pipe_rack', 'site_prop');
    const frame = facetedBox(0.85, 1.25, 1.6, 0x2563eb, { seed: 260 });
    frame.position.y = 0.625;
    a.root.add(frame);
    return a;
  },
  welding_cart: () => {
    const a = createAssetWrapper('welding_cart', 'site_prop');
    const unit = facetedBox(0.55, 0.72, 0.85, 0x0284c7, { seed: 270 });
    unit.position.y = 0.42;
    a.root.add(unit);
    const cyl = facetedCylinder(0.11, 0.11, 1.05, 8, 0x15803d, { seed: 271 });
    cyl.position.set(0, 0.58, -0.25);
    a.root.add(cyl);
    return a;
  },
  portable_site_office: () => {
    const a = createAssetWrapper('portable_site_office', 'site_prop');
    const box = facetedBox(2.4, 2.5, 5.2, 0xe2e8f0, { seed: 280, jitter: 0.01 });
    box.position.y = 1.35;
    a.root.add(box);
    return a;
  },
  dumpster_skip: () => {
    const a = createAssetWrapper('dumpster_skip', 'site_prop');
    const skip = facetedBox(1.8, 1.15, 3.2, 0x15803d, { seed: 290, jitter: 0.012 });
    skip.position.y = 0.58;
    a.root.add(skip);
    return a;
  },
  rebar_bender_stand: () => {
    const a = createAssetWrapper('rebar_bender_stand', 'site_prop');
    const stand = facetedBox(0.55, 0.85, 0.55, 0xd97706, { seed: 300 });
    stand.position.y = 0.425;
    a.root.add(stand);
    return a;
  },
  concrete_vibrator_unit: () => {
    const a = createAssetWrapper('concrete_vibrator_unit', 'site_prop');
    const motor = facetedBox(0.32, 0.34, 0.36, 0xfacc15, { seed: 310 });
    motor.position.y = 0.18;
    a.root.add(motor);
    return a;
  },
  safety_harness_stand: () => {
    const a = createAssetWrapper('safety_harness_stand', 'site_prop');
    const rack = facetedBox(0.85, 1.65, 0.45, 0x475569, { seed: 320 });
    rack.position.y = 0.825;
    a.root.add(rack);
    return a;
  },
};

Object.assign(CONSTRUCTION_BUILDERS, EXTRA_CONSTRUCTION_PROPS);
// Tahap B: detail geometri + animasi kerja menggantikan builder balok lama
Object.assign(CONSTRUCTION_BUILDERS, DETAIL_MACHINERY, DETAIL_STRUCTURAL, DETAIL_PROPS);
// Tahap C: construction_worker migrasi rig lama -> rig v3 roster + detail terrain.
Object.assign(CONSTRUCTION_BUILDERS, { construction_worker: MIGRATED_CHARACTER_BUILDERS.construction_worker });

export function createConstructionAsset(id) {
  const fn = CONSTRUCTION_BUILDERS[id];
  if (!fn) throw new Error(`Unknown 02_construction asset: ${id}`);
  return fn();
}

export const CONSTRUCTION_ASSET_IDS = Object.keys(CONSTRUCTION_BUILDERS);
