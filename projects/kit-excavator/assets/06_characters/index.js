// 06_characters/index.js — 13 karakter rig v3 + detail terrain (Tahap C).
// 11 karakter baru v2.11 + maintenance_tech & villager_elder dari roster asli
// (sebelumnya hanya ada sebagai preset, belum terdaftar sebagai aset).
// Semua builder memakai makeRosterBuilder (createCharacter roster +
// enhanceCharacterTerrain); rig/proporsi v2.11 tidak diubah.
import { makeRosterBuilder } from './detail_characters.js';

export const NEW_CHARACTER_META = {
  maintenance_tech:  ['Teknisi maintenance: helm visor cyan, ransel, scanner', 'quality_inspect'],
  villager_elder:    ['Lansia warga: janggut uban, kacamata, tongkat, jalan pelan', 'idle_breathe'],
  technician_f:      ['Teknisi wanita: helm putih, cepol, clipboard', 'point_explain'],
  site_engineer:     ['Insinyur lapangan: rompi oranye, helm putih, clipboard (jalan cepat)', 'inspect_blueprint'],
  foreman:           ['Mandor bertubuh tegap: helm merah, rompi kuning', 'point_explain'],
  welder:            ['Tukang las: helm visor gelap, sarung tangan kulit', 'crouch_repair'],
  forklift_operator: ['Operator forklift: rompi kuning, topi kerja', 'monitor_console'],
  qa_inspector:      ['Inspektur QA: kacamata pelindung, rambut panjang, clipboard', 'quality_inspect'],
  courier:           ['Kurir: topi dan ransel oranye (jalan cepat)', 'walk_cycle'],
  farmer:            ['Petani: topi jerami, kepala plontos', 'idle_breathe'],
  villager_f:        ['Warga wanita: jaket ungu, rambut panjang', 'idle_breathe'],
  elder_f:           ['Lansia wanita: cepol uban, tongkat, jalan pelan', 'idle_breathe'],
  child:             ['Anak: proporsi kepala besar, kaki pendek', 'idle_breathe'],
};

export const CHARACTER_BUILDERS = Object.fromEntries(
  Object.entries(NEW_CHARACTER_META).map(([id, [, defaultClip]]) => [id, () =>
    makeRosterBuilder(id, defaultClip, { module: '06_characters' })])
);

export function createCharacterAsset(id) {
  const b = CHARACTER_BUILDERS[id];
  if (!b) throw new Error(`Unknown character asset: ${id}`);
  const a = b();
  a.root.userData = { ...a.root.userData, assetId: id, module: '06_characters', category: 'character_rig' };
  return a;
}
export const CHARACTER_ASSET_IDS = Object.keys(CHARACTER_BUILDERS);
