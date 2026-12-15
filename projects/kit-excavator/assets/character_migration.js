// assets/character_migration.js — Tahap C: migrasi 3 pekerja rig lama
// (construction_worker 02_construction, factory_worker 03_factory,
// villager 04_village — masih core/compat/rig_builder.js) ke rig v3 roster
// + detail terrain.
//
// MIGRATED_CHARACTER_BUILDERS = { <id>: () => {id,module,category,root,rig,seekTo} }
// format sama dengan builder Batch 2/3 lain, siap di-override koordinator ke
// CONSTRUCTION_BUILDERS / FACTORY_BUILDERS / VILLAGE_BUILDERS (mis.
// Object.assign di akhir index masing-masing, pola Tahap B). Clip default
// dipertahankan dari builder lama. Module field mengikuti aset asal.
//
// Koordinator: setelah override ini terpasang, hapus override skala 0,84
// untuk ketiga id ini di core/scale.js (rig v3 sudah HUMAN_SCALE 1,75 m).
import { rosterBuilder } from './06_characters/detail_characters.js';

export const MIGRATED_CHARACTER_BUILDERS = {
  construction_worker: rosterBuilder('construction_worker', 'point_explain', { module: '02_construction' }),
  factory_worker: rosterBuilder('factory_worker', 'gesture_explain', { module: '03_factory' }),
  villager: rosterBuilder('villager', 'point_explain', { module: '04_village' }),
};

export const MIGRATED_CHARACTER_IDS = Object.keys(MIGRATED_CHARACTER_BUILDERS);
