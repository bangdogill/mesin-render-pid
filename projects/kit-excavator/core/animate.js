import { applyCharacterAction } from './rig.js';

/**
 * API gerak tunggal untuk SEMUA asset (Batch 1, 2, 3).
 *
 *   obj.userData.seek(t, arg)   // t = detik (fungsi murni dari t, aman untuk render frame-per-frame)
 *     - karakter : arg = nama klip (string), mis. 'walk' atau 'walk_cycle'
 *     - alat/FX  : arg = opsi (object), mis. { intensity: 0..1, angle: radian }
 *
 * Aset tanpa gerak tidak punya userData.seek (cek dengan isAnimated).
 */

/** Penanda seekTo kosong pada aset statis (dipakai adapter untuk mendeteksi aset tanpa gerak). */
export const NOOP_SEEK = function noopSeek() {};

const B1_CLIPS = ['idle_breathe', 'walk', 'inspect_point', 'wrench_work', 'carry_box'];

// nama klip apa pun -> klip asli rig Batch 1
const TO_B1 = {
  walk_cycle: 'walk',
  point_explain: 'inspect_point', gesture_explain: 'inspect_point',
  inspect_blueprint: 'inspect_point', inspect_home: 'inspect_point', quality_inspect: 'inspect_point',
  hammer_work: 'wrench_work', operate_lever: 'wrench_work', use_appliance: 'wrench_work',
  monitor_console: 'inspect_point',
  pick_and_place: 'carry_box',
  react_surprised: 'idle_breathe'
};

// nama klip apa pun -> klip asli rig compat (Batch 2/3)
const TO_COMPAT = {
  walk: 'walk_cycle',
  inspect_point: 'point_explain',
  wrench_work: 'hammer_work',
  carry_box: 'pick_and_place'
};

export function resolveClip(kind, name) {
  if (!name) return 'idle_breathe';
  if (kind === 'b1') return B1_CLIPS.includes(name) ? name : (TO_B1[name] || 'idle_breathe');
  return TO_COMPAT[name] || name;
}

/** Dipanggil registry.create(): beri rig Batch 1 antarmuka seek() yang sama dengan rig Batch 2/3. */
export function attachSeek(obj) {
  const u = obj.userData;
  if (u.joints && !u.seek) {
    u.clips = B1_CLIPS.slice();
    u.seek = (t, clip) => applyCharacterAction(obj, resolveClip('b1', clip), t);
  }
  return obj;
}

export function isAnimated(obj) { return typeof obj.userData.seek === 'function'; }
export function listClips(obj) { return obj.userData.clips ? obj.userData.clips.slice() : []; }

export function seekAsset(obj, t, arg) {
  if (isAnimated(obj)) obj.userData.seek(t, arg);
}

/** Seek semua aset beranimasi di bawah sebuah root (mis. satu scene penuh). */
export function seekTree(root, t, argFor = () => undefined) {
  root.traverse(o => { if (isAnimated(o)) o.userData.seek(t, argFor(o)); });
}
