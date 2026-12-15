// 05_nature/index.js
// 45 Unique Procedural Faceted Flat-Shaded Low-Poly Assets for Terrain, Ecosystems & Raw Materials

import * as THREE from 'three';
import { NOOP_SEEK } from '../../core/animate.js';
import { DETAIL_NATURE_A } from './detail_nature_a.js';
import { DETAIL_NATURE_B } from './detail_nature_b.js';
import {
  facetedBox,
  facetedCylinder,
  facetedCone,
  facetedRock,
  hashString,
} from '../../core/compat/faceted_builder.js';

function createAssetWrapper(id, category) {
  const group = new THREE.Group();
  group.name = id;
  group.userData = { assetId: id, module: '05_nature', category };
  return {
    id,
    module: '05_nature',
    category,
    root: group,
    seekTo: NOOP_SEEK,
  };
}

export const NATURE_BUILDERS = {
  pine_tree_tall() {
    const a = createAssetWrapper('pine_tree_tall', 'foliage');
    const s = hashString(a.id);
    const trunk = facetedCylinder(0.14, 0.22, 1.3, 6, 0x5c3a21, { seed: s + 1, jitter: 0.015 });
    trunk.position.y = 0.65;
    a.root.add(trunk);
    for (let i = 0; i < 3; i++) {
      const tier = facetedCone(1.15 - i * 0.24, 1.35, 7, 0x2d6a4f, { seed: s + 10 + i, jitter: 0.04 });
      tier.position.y = 1.55 + i * 0.85;
      a.root.add(tier);
    }
    return a;
  },

  oak_tree_broad() {
    const a = createAssetWrapper('oak_tree_broad', 'foliage');
    const s = hashString(a.id);
    const trunk = facetedCylinder(0.22, 0.34, 1.65, 7, 0x6b4423, { seed: s + 1, jitter: 0.02 });
    trunk.position.y = 0.825;
    a.root.add(trunk);
    const c1 = facetedRock(1.35, 1, 0x40916c, { seed: s + 2, scaleY: 0.82 });
    c1.position.set(0, 2.35, 0);
    a.root.add(c1);
    const c2 = facetedRock(0.95, 1, 0x52b788, { seed: s + 3, scaleY: 0.85 });
    c2.position.set(0.75, 2.1, 0.35);
    a.root.add(c2);
    return a;
  },

  waterfall_cascade_sheets() {
    const a = createAssetWrapper('waterfall_cascade_sheets', 'geology_water');
    const s = hashString(a.id);
    const cliff = facetedBox(2.4, 3.2, 1.2, 0x64748b, { seed: s + 1, segW: 4, segH: 5, jitter: 0.08 });
    cliff.position.set(0, 1.6, -0.4);
    a.root.add(cliff);
    const water = facetedBox(1.4, 3.1, 0.22, 0x38bdf8, {
      seed: s + 2,
      segW: 4,
      segH: 8,
      jitter: 0.03,
      emissive: 0x0284c7,
      emissiveIntensity: 0.25,
    });
    water.position.set(0, 1.55, 0.26);
    a.root.add(water);
    a.seekTo = (t) => {
      water.position.y = 1.55 - ((t * 0.9) % 0.35);
    };
    return a;
  },

  flowing_river_surface() {
    const a = createAssetWrapper('flowing_river_surface', 'geology_water');
    const s = hashString(a.id);
    const surf = facetedBox(2.4, 0.14, 4.2, 0x0ea5e9, {
      seed: s + 1,
      segW: 6,
      segD: 12,
      jitter: 0.03,
      emissive: 0x0369a1,
      emissiveIntensity: 0.2,
    });
    surf.position.y = 0.07;
    a.root.add(surf);
    a.seekTo = (t) => {
      surf.position.z = ((t * 0.6) % 0.35) - 0.175;
    };
    return a;
  },

  aquifer_groundwater_cutaway() {
    const a = createAssetWrapper('aquifer_groundwater_cutaway', 'terrain');
    const s = hashString(a.id);
    const bedrock = facetedBox(3.6, 0.7, 2.2, 0x475569, { seed: s + 1, jitter: 0.03 });
    bedrock.position.y = 0.35;
    a.root.add(bedrock);
    const aquifer = facetedBox(3.6, 0.65, 2.2, 0x0284c7, {
      seed: s + 2,
      jitter: 0.025,
      emissive: 0x0369a1,
      emissiveIntensity: 0.3,
    });
    aquifer.position.y = 1.025;
    a.root.add(aquifer);
    const topsoil = facetedBox(3.6, 0.55, 2.2, 0x4d7c3f, { seed: s + 3, jitter: 0.03 });
    topsoil.position.y = 1.625;
    a.root.add(topsoil);
    return a;
  },

  crystal_ore_vein() {
    const a = createAssetWrapper('crystal_ore_vein', 'geology_water');
    const s = hashString(a.id);
    const host = facetedRock(0.95, 1, 0x334155, { seed: s + 1 });
    host.position.y = 0.55;
    a.root.add(host);
    for (let i = 0; i < 4; i++) {
      const cry = facetedCone(0.14, 0.58, 5, 0x22d3ee, {
        seed: s + 10 + i,
        emissive: 0x06b6d4,
        emissiveIntensity: 0.55,
      });
      cry.position.set((i - 1.5) * 0.22, 0.92, 0.15);
      cry.rotation.z = (i - 1.5) * 0.25;
      a.root.add(cry);
    }
    return a;
  },
};

const NATURE_SPEC_LIST = [
  ['rolling_hill_terrain_patch', 'terrain', 4.4, 1.1, 4.4, 0x5c8d47],
  ['river_channel_cutaway', 'terrain', 3.4, 1.15, 2.6, 0x7c4a2d],
  ['rock_cliff_face', 'terrain', 3.2, 3.6, 1.5, 0x64748b],
  ['mountain_ridge_horizon', 'terrain', 6.5, 4.2, 3.4, 0x6b7f8c],
  ['canyon_strata_cutaway', 'terrain', 3.6, 2.8, 1.8, 0xb45309],
  ['topsoil_grass_strip', 'terrain', 2.8, 0.85, 1.6, 0x4d7c3f],
  ['sand_dune_ridge', 'terrain', 3.8, 1.15, 2.4, 0xeab308],
  ['coastal_shoreline_edge', 'terrain', 3.8, 0.45, 3.2, 0xfde047],
  ['pine_tree_cluster', 'foliage', 2.1, 3.2, 2.1, 0x2d6a4f],
  ['birch_tree_slender', 'foliage', 1.2, 3.1, 1.2, 0x84cc16],
  ['palm_tree_curved', 'foliage', 1.6, 3.4, 1.6, 0x16a34a],
  ['acacia_tree_flat', 'foliage', 2.6, 2.7, 2.4, 0x65a30d],
  ['bush_round_cluster', 'foliage', 1.1, 0.78, 1.0, 0x3f8f4e],
  ['fern_frond_patch', 'foliage', 0.85, 0.42, 0.85, 0x22c55e],
  ['tall_grass_tuft', 'foliage', 0.55, 0.58, 0.55, 0x65a30d],
  ['wildflower_patch', 'foliage', 0.95, 0.32, 0.95, 0xfacc15],
  ['fallen_log_mossy', 'foliage', 0.42, 0.38, 2.1, 0x5c3a21],
  ['tree_stump_rings', 'foliage', 0.62, 0.45, 0.62, 0x78350f],
  ['hedge_row_segment', 'foliage', 2.2, 0.95, 0.55, 0x2d6a4f],
  ['boulder_angular_large', 'geology_water', 1.65, 1.25, 1.45, 0x64748b],
  ['rock_cluster_medium', 'geology_water', 1.15, 0.68, 0.95, 0x78716c],
  ['river_pebble_bed', 'geology_water', 1.4, 0.22, 1.4, 0x94a3b8],
  ['coal_seam_cutaway', 'geology_water', 2.8, 1.5, 1.6, 0x1e293b],
  ['limestone_quarry_wall', 'geology_water', 3.4, 2.6, 1.8, 0xd6d3d1],
  ['wooden_footbridge', 'geology_water', 1.25, 0.72, 2.8, 0x92400e],
  ['stone_arch_bridge', 'geology_water', 1.6, 1.15, 3.2, 0x78716c],
  ['campfire_ring', 'geology_water', 0.95, 0.48, 0.95, 0xf97316],
  ['wooden_dock_pier', 'geology_water', 1.4, 0.65, 3.2, 0x78350f],
  ['reed_cattail_cluster', 'geology_water', 0.55, 0.95, 0.55, 0x4d7c0f],
  ['lily_pad_group', 'geology_water', 0.95, 0.08, 0.95, 0x16a34a],
  ['cloud_cumulus_cluster', 'geology_water', 2.4, 0.95, 1.6, 0xf8fafc],
  ['cloud_stratus_layer', 'geology_water', 3.8, 0.42, 1.8, 0xe2e8f0],
  ['sun_disc_glow', 'geology_water', 1.4, 1.4, 0.25, 0xfef08a],
  ['wind_gust_ribbons', 'geology_water', 2.2, 0.45, 0.35, 0xbae6fd],
  ['iron_ore_outcrop', 'geology_water', 1.35, 0.95, 1.25, 0x9a3412],
  ['copper_vein_cutaway', 'geology_water', 2.2, 1.35, 1.4, 0x0d9488],
  ['geothermal_vent_cutaway', 'geology_water', 2.6, 2.1, 1.6, 0xea580c],
  ['glacial_ice_shelf', 'geology_water', 3.2, 2.2, 1.8, 0xbae6fd],
  ['forest_trail_strip', 'geology_water', 1.35, 0.06, 3.4, 0x92400e],
];

for (const [id, cat, w, h, d, color] of NATURE_SPEC_LIST) {
  NATURE_BUILDERS[id] = () => {
    const a = createAssetWrapper(id, cat);
    const s = hashString(id);
    const mesh =
      cat === 'geology_water' && (id.includes('boulder') || id.includes('rock') || id.includes('ore'))
        ? facetedRock(Math.max(w, h) * 0.48, 1, color, { seed: s + 1 })
        : facetedBox(w, h, d, color, {
            seed: s + 1,
            segW: Math.min(6, Math.max(1, Math.round(w))),
            segH: Math.min(4, Math.max(1, Math.round(h))),
            segD: Math.min(6, Math.max(1, Math.round(d))),
            jitter: Math.min(0.08, h * 0.05),
          });
    mesh.position.y = h * 0.5;
    a.root.add(mesh);
    return a;
  };
}

// Tahap C: detail+animasi Batch 3 menggantikan builder balok lama.
Object.assign(NATURE_BUILDERS, DETAIL_NATURE_A, DETAIL_NATURE_B);

export function createNatureAsset(id) {
  const fn = NATURE_BUILDERS[id];
  if (!fn) throw new Error(`Unknown 05_nature asset: ${id}`);
  return fn();
}

export const NATURE_ASSET_IDS = Object.keys(NATURE_BUILDERS);
