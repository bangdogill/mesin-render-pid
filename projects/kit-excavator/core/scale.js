// core/scale.js — Normalisasi skala kit final (dari upgrade v2.1, kini lapisan core).
// Patokan manusia 1,75 m. Aset cutaway/props kecil dipertahankan sebagai model
// panggung; mesin, kendaraan, bangunan, pohon dinaikkan ke skala relatif masuk akal.
// Karakter rig v3 (06_characters + roster) sudah terkalibrasi HUMAN_SCALE=0,838
// ke 1,75 m di rig_v3.js, jadi TIDAK diskalakan lagi di sini.
import * as THREE from 'three';

export const SCALE_OVERRIDES = {
  // Tahap C: construction_worker/factory_worker/villager + 8 char_* sudah
  // migrasi ke rig v3 (terkalibrasi 1,75 m) — override skala rig lama dicabut.
  veh_service_van: 1.15, veh_pickup_utility: 1.15, env_utility_pole: 1.5,
  prop_street_lamp: 1.25, env_road_straight: 1.6, env_road_corner: 1.6,
  env_sidewalk_slab: 1.5,
  tower_crane: 3.0, excavator: 2.1, concrete_mixer_truck: 2.0,
  scissor_lift: 1.8, plate_compactor: 1.0, floodlight_tower: 1.6,
  portable_site_office: 1.2, dumpster_skip: 1.4,
  forklift_vehicle: 1.5, pallet_rack_bay: 1.4, factory_pillar_bay: 1.4,
  cnc_milling_center: 1.3, laser_cutter_bed: 1.3, cooling_water_chiller: 1.3,
  industrial_air_compressor: 1.3, stretch_wrap_turntable: 1.3,
  exhaust_scrubber_tower: 1.3, steel_mezzanine_stairs: 1.3,
  robot_safety_cage: 1.3, overhead_vent_duct: 1.3, overhead_busbar_track: 1.3,
  suburban_house_exterior: 1.15, house_cross_section_shell: 1.5,
  pitched_roof_assembly: 1.5, foundation_basement_cutaway: 1.5,
  chimney_flue_stack: 1.3, garage_door_unit: 1.1, asphalt_road_segment: 1.6,
  sidewalk_curb_segment: 1.5, crosswalk_marking: 1.5,
  utility_pole_transformer: 1.8, overhead_power_lines: 1.8,
  street_lamp_post: 1.5, bus_stop_shelter: 1.2, water_tower_tank: 2.0,
  community_substation_box: 1.3, driveway_car_lowpoly: 1.25,
  delivery_van_lowpoly: 1.15, bicycle_parked: 1.1, septic_tank_cutaway: 1.3,
  rooftop_water_tank: 1.2,
  pine_tree_tall: 2.6, oak_tree_broad: 2.6, pine_tree_cluster: 2.6,
  birch_tree_slender: 2.6, palm_tree_curved: 2.6, acacia_tree_flat: 2.6,
  waterfall_cascade_sheets: 2.2,
  cloud_cumulus_cluster: 1.5, cloud_stratus_layer: 1.5, sun_disc_glow: 1.5,
  wind_gust_ribbons: 1.5, campfire_ring: 1.0, reed_cattail_cluster: 1.2,
  lily_pad_group: 1.2
};

export const FLOATING = new Set(['hs_ceiling_plenum_cutaway', 'overhead_gantry_crane',
  'conveyor_curved', 'ceiling_fan_assembly', 'overhead_power_lines']);

/** Faktor skala untuk definisi registry {id, module, category}. */
export function scaleFor(def) {
  if (SCALE_OVERRIDES[def.id]) return SCALE_OVERRIDES[def.id];
  if (def.id.startsWith('char_')) return 1;               // Tahap C: char_* rig v3, sudah 1,75 m
  if (def.module === '06_characters') return 1;          // rig v3 sudah 1,75 m
  if (def.category === 'character_rig') return 1;        // roster Batch 2/3 rig v3
  if (def.category === 'structural_cutaway') return 1.4;
  if (def.module === '02_construction' && def.category === 'machinery') return 1.5;
  if (def.module === '03_factory' && def.category === 'machinery') return 1.5;
  if (def.module === '05_nature' && (def.category === 'terrain' || def.category === 'geology_water')) return 1.8;
  if (def.module === '05_nature' && def.category === 'foliage') return 1.2;
  return 1;
}

/** Skalakan root aset dan tempelkan ke tanah (kecuali aset melayang). */
export function applyScale(def, root) {
  const f = scaleFor(def);
  root.userData.scaleFactor = f;
  if (f !== 1) root.scale.multiplyScalar(f);
  if (!FLOATING.has(def.id)) {
    root.updateMatrixWorld(true);
    // Karakter: minY dari VERTEX sebenarnya. Box3.setFromObject memakai AABB per mesh,
    // boot miring (pose awal walk) terbaca 1-2 mm lebih rendah dari vertex terendah ->
    // karakter terangkat segitu dan boot melayang saat idle (Tahap D).
    const isCharacter = def.category === 'character_rig' || def.module === '06_characters' || def.id.startsWith('char_');
    let minY;
    if (isCharacter) {
      // Patokan tanah karakter = telapak boot, bukan mesh terendah pose awal
      // (tangan welder menyentuh tanah saat crouch ikut mengangkat root 5 mm).
      minY = Infinity;
      const v = new THREE.Vector3();
      const boots = [];
      root.traverse(m => { if (m.isMesh && (m.name === 'boot_L' || m.name === 'boot_R')) boots.push(m); });
      const meshes = boots.length ? boots : (() => { const all = []; root.traverse(m => { if (m.isMesh) all.push(m); }); return all; })();
      for (const m of meshes) {
        if (!m.geometry?.attributes?.position) continue;
        const pos = m.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
          if (v.y < minY) minY = v.y;
        }
      }
    } else {
      minY = new THREE.Box3().setFromObject(root).min.y;
    }
    if (isFinite(minY) && Math.abs(minY) > 1e-4) root.position.y -= minY;
  }
  return root;
}
