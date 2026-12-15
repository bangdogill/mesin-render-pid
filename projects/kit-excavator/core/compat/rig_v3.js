// core_compat/rig_v3.js
// Drop-in pengganti rig_builder.js: API sama (buildCharacterRig(config) -> {id, root, joints, clips, seekTo}).
// Baru: IK kaki + foot planting, gait (walk/brisk/run/elder/carry), 9 clip baru, blend antar clip,
// socket tangan untuk properti, proporsi tubuh (anak/tegap/kurus), kedip mata, rambut panjang/cepol/topi jerami.

import * as THREE from 'three';
import { facetedBox, facetedCylinder, hashString } from './faceted_builder.js';
import { LEG0, GAITS, scaleGait, gaitSample, gaitSpeed, solveLegIK, legFK, footRise, bootCorners, STAIRS, stairFoot } from './gait_ik.js';

const smooth = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const lerp = (a, b, k) => a + (b - a) * k;

// ---- Skala manusia ----
// Model rig dibangun dalam unit "mentah" (dewasa roster rata-rata 2,089 m total, termasuk rambut/topi; anak 1,82 m).
// HUMAN_SCALE mengkalibrasi supaya rata-rata dewasa roster = STANDARD_HEIGHT (1,75 m). Diterapkan otomatis pada root,
// jadi `scale` di config sekarang MULTIPLIER di atas standar (default 1), bukan skala mutlak.
// Anak memakai faktor yang sama -> tetap lebih pendek secara proporsional (~1,52 m).
export const STANDARD_HEIGHT = 1.75;
export const HUMAN_SCALE = 0.838;

export const CLIPS = [
  'idle_breathe', 'walk_cycle', 'run_cycle', 'walk_carry',
  'point_explain', 'gesture_explain', 'talk_gesture',
  'inspect_blueprint', 'inspect_home', 'quality_inspect',
  'operate_lever', 'monitor_console', 'use_appliance',
  'hammer_work', 'pick_and_place', 'crouch_repair', 'lift_object',
  'wave', 'look_around', 'nod_yes', 'shake_no', 'react_surprised',
];

// ---- Clip tambahan v2.10 (sengaja TIDAK masuk CLIPS: sapuan tes lama memakai CLIPS di lantai datar tanpa gerak root) ----
// sit_chair    : duduk di kursi/bangku. Pinggul 90 derajat, lutut ~90 derajat, telapak rata di lantai.
//                Tinggi dudukan SEAT_HEIGHT (m dunia) untuk karakter berkaki standar (proportions.leg = 1, scale = 1);
//                rig.seatHeight = (SEAT_HEIGHT * proportions.leg - 0,071 * (proportions.limb - 1)) * scale -> pakai itu untuk tinggi kursi karakter tertentu.
//                (Rig ini berkaki pendek/stilasi: tinggi lutut dari lantai ~0,38 m, jadi dudukan 0,30 m, bukan 0,45 m.)
//                Root di titik belakang-tengah dudukan; dudukan membentang ke depan (+z) >= 0,40 m. Berdiri<->duduk: rig.blend().
// climb_stairs : naik tangga STAIRS (rise 0,17 m, run 0,28 m). Posisi root HARUS diset dari rig.stairRoot(t) tiap frame
//                (bidang miring); ujung bawah tangga (riser pertama) di z = 0, lantai di z < 0.
export const SEAT_HEIGHT = 0.30;
export const CLIPS_EXTRA = ['sit_chair', 'climb_stairs'];
export { STAIRS };

export function buildCharacterRig(config = {}) {
  const {
    id = 'character',
    skinColor = 0xe8b48a,
    shirtColor = 0x3b6ea5,
    vestColor = null,
    pantsColor = 0x2d3748,
    bootColor = 0x1e2022,
    gloveColor = 0xd99b26,
    headgear = 'none',          // 'hardhat'|'workcap'|'visor_helmet'|'strawhat'|'none'
    headgearColor = 0xf59e0b,
    hairStyle = 'short',        // 'short'|'long'|'bun'|'bald'
    hairColor = 0x3b2f2f,
    hasGoggles = false,
    hasToolbelt = false,
    hasHeadlamp = false,
    backpack = false,
    backpackColor = 0x475569,
    // proporsi: 1 = standar. anak: {leg:.72, torso:.78, arm:.74, head:1.25, width:.85}
    proportions = {},
    // postur membungkuk (rad) & gaya jalan default: 'walk'|'brisk'|'elder'|'run'
    posture = 0,
    scale = 1,                  // MULTIPLIER di atas skala manusia standar (1 = ~1,75 m dewasa); mis. 1.06 untuk tokoh lebih tinggi
    walkStyle = 'walk',
  } = config;

  // Proporsi (semua 1 = netral = bentuk lama). width = pengali lebar seluruh badan (lama).
  // Baru v2.11 (siluet): shoulder = lebar bahu/dada (torso + posisi bahu), hips = lebar pinggul (panggul + jarak pinggul),
  // belly = lebar & kedalaman perut (abdomen), depth = ketebalan depan-belakang torso/perut/panggul,
  // limb = ketebalan lengan & paha/betis (panjang tidak berubah), neck = panjang leher (mengubah tinggi total sedikit).
  // Rentang aman: shoulder/hips 0,8-1,2; belly 0,8-1,5; depth 0,8-1,25; limb 0,85-1,2; neck 0,8-1,3.
  const P = { leg: 1, torso: 1, arm: 1, head: 1, width: 1, shoulder: 1, hips: 1, belly: 1, depth: 1, limb: 1, neck: 1, ...proportions };
  const s = hashString(id);
  const root = new THREE.Group();
  root.name = id;
  const totalScale = scale * HUMAN_SCALE;   // skala dunia akhir (untuk kecepatan gerak)
  root.scale.set(totalScale, totalScale, totalScale);

  const L1 = LEG0.thigh * P.leg, L2 = LEG0.shin * P.leg, ankleH = LEG0.ankleH;
  const hulls = { L: null, R: null };        // vertex boot (frame foot) untuk footRise
  const thighMinZ = { L: -0.085 * P.limb, R: -0.085 * P.limb }; // sisi bawah paha saat horizontal (z lokal paha, termasuk jitter) untuk dudukan
  const leg = { thigh: L1, shin: L2, ankleH, rise: (side, pitch, roll = 0) => footRise(hulls[side], pitch, roll) };
  const legLen = L1 + L2;
  const restH = ankleH + 0.757 * (legLen / 0.76); // hip height, kaki hampir lurus
  const W = P.width, SH = P.shoulder, HP = P.hips, BL = P.belly, DP = P.depth, LB = P.limb, NK = P.neck;

  // ---------- Hierarki ----------
  const pelvis = new THREE.Group();
  pelvis.name = 'pelvis';
  pelvis.position.set(0, restH + LEG0.hipDrop, 0);
  root.add(pelvis);
  pelvis.add(facetedBox(0.42 * W * HP, 0.2, 0.26 * DP, pantsColor, { seed: s + 1, jitter: 0.008 }));

  if (hasToolbelt) {
    const belt = facetedBox(0.45 * W * HP, 0.08, 0.29 * DP, 0x5c3a21, { seed: s + 2, jitter: 0.005 });
    belt.position.y = 0.07; pelvis.add(belt);
    for (const sg of [-1, 1]) {
      const pouch = facetedBox(0.09, 0.13, 0.1, 0x7c4d2b, { seed: s + 3 + (sg > 0 ? 1 : 0) });
      pouch.position.set(sg * 0.24 * W * HP, 0.03, 0.04 * DP); pelvis.add(pouch);
    }
  }

  const spine = new THREE.Group();
  spine.name = 'spine';
  spine.position.set(0, 0.1, 0);
  pelvis.add(spine);
  const abdomen = facetedBox(0.38 * W * BL, 0.24 * P.torso, 0.24 * DP * BL, shirtColor, { seed: s + 5, jitter: 0.008 });
  abdomen.position.y = 0.12 * P.torso; spine.add(abdomen);

  const chest = new THREE.Group();
  chest.name = 'chest';
  chest.position.set(0, 0.24 * P.torso, 0);
  spine.add(chest);
  const torso = facetedBox(0.46 * W * SH, 0.34 * P.torso, 0.28 * DP, vestColor ?? shirtColor, { seed: s + 6, jitter: 0.01 });
  torso.position.y = 0.17 * P.torso; chest.add(torso);
  if (vestColor) {
    for (const sg of [-1, 1]) {
      const st = facetedBox(0.06, 0.33 * P.torso, 0.295 * DP, 0xe2e8f0, { seed: s + 7, emissive: 0x222222, emissiveIntensity: 0.2 });
      st.position.set(sg * 0.13 * W * SH, 0.17 * P.torso, 0); chest.add(st);
    }
  }
  if (backpack) {
    const pack = facetedBox(0.34 * W * SH, 0.34 * P.torso, 0.16, backpackColor, { seed: s + 8, jitter: 0.009 });
    pack.position.set(0, 0.16 * P.torso, -(0.06 + 0.14 * DP)); chest.add(pack);
  }

  const neck = new THREE.Group();
  neck.name = 'neck';
  neck.position.set(0, 0.35 * P.torso, 0);
  chest.add(neck);
  const neckMesh = facetedCylinder(0.075, 0.085, 0.1 * NK, 7, skinColor, { seed: s + 9 });
  neckMesh.position.y = 0.04 * NK; neck.add(neckMesh);

  const head = new THREE.Group();
  head.name = 'head';
  head.position.set(0, 0.09 * NK, 0);
  neck.add(head);
  const hm = P.head;
  const headMesh = facetedBox(0.28 * hm, 0.3 * hm, 0.28 * hm, skinColor, { seed: s + 10, jitter: 0.012, segW: 2, segH: 2, segD: 2 });
  headMesh.name = 'head_skin';
  headMesh.position.y = 0.15 * hm; head.add(headMesh);
  const nose = facetedBox(0.05, 0.07, 0.06, skinColor, { seed: s + 11 });
  nose.position.set(0, 0.14 * hm, 0.155 * hm); head.add(nose);
  const eyes = [];
  for (const sg of [-1, 1]) {
    const e = facetedBox(0.04, 0.035, 0.02, 0x1a202c, { seed: s + 12 });
    e.position.set(sg * 0.065 * hm, 0.175 * hm, 0.142 * hm);
    head.add(e); eyes.push(e);
  }

  if (hasGoggles) {
    const fr = facetedBox(0.26 * hm, 0.085, 0.06, 0x334155, { seed: s + 14 });
    fr.position.set(0, 0.18 * hm, 0.145 * hm); head.add(fr);
    const lens = facetedBox(0.22 * hm, 0.055, 0.02, 0x38bdf8, { seed: s + 15, roughness: 0.25, metalness: 0.3, emissive: 0x0ea5e9, emissiveIntensity: 0.25 });
    lens.position.set(0, 0.18 * hm, 0.172 * hm); head.add(lens);
  }

  // rambut (di bawah headgear)
  const top = 0.3 * hm;
  if (hairStyle !== 'bald' && headgear !== 'visor_helmet') {
    const hair = facetedBox(0.3 * hm, 0.11, 0.31 * hm, hairColor, { seed: s + 21, jitter: 0.015 });
    hair.position.set(0, top + 0.01, -0.01); head.add(hair);
    if (hairStyle === 'long') {
      const back = facetedBox(0.3 * hm, 0.3 * hm, 0.07, hairColor, { seed: s + 22, jitter: 0.012 });
      back.position.set(0, 0.1 * hm, -0.15 * hm); head.add(back);
    } else if (hairStyle === 'bun') {
      const bun = facetedBox(0.12, 0.12, 0.12, hairColor, { seed: s + 23, jitter: 0.01 });
      bun.position.set(0, top + 0.08, -0.12); head.add(bun);
    }
  }
  if (headgear === 'hardhat') {
    const dome = facetedCylinder(0.13, 0.175, 0.13, 8, headgearColor, { seed: s + 16, jitter: 0.008 });
    dome.position.set(0, top + 0.03, 0); head.add(dome);
    const brim = facetedCylinder(0.18, 0.19, 0.025, 8, headgearColor, { seed: s + 17 });
    brim.position.set(0, top - 0.025, 0.02); head.add(brim);
    if (hasHeadlamp) {
      const lamp = facetedBox(0.07, 0.05, 0.05, 0xf8fafc, { seed: s + 18, emissive: 0xfef08a, emissiveIntensity: 0.85 });
      lamp.position.set(0, top + 0.03, 0.155); head.add(lamp);
    }
  } else if (headgear === 'workcap') {
    const crown = facetedBox(0.29 * hm, 0.11, 0.29 * hm, headgearColor, { seed: s + 19, jitter: 0.008 });
    crown.position.set(0, top + 0.01, -0.005); head.add(crown);
    const visor = facetedBox(0.24, 0.02, 0.14, headgearColor, { seed: s + 20 });
    visor.position.set(0, top - 0.035, 0.18 * hm); head.add(visor);
  } else if (headgear === 'visor_helmet') {
    const shell = facetedBox(0.36 * hm, 0.36 * hm, 0.36 * hm, headgearColor, { seed: s + 24, jitter: 0.009, segW: 2, segH: 2, segD: 2 });
    shell.position.set(0, 0.17 * hm, -0.01); head.add(shell);
    const vis = facetedBox(0.32 * hm, 0.15, 0.08, 0x06b6d4, { seed: s + 25, roughness: 0.25, metalness: 0.5, emissive: 0x06b6d4, emissiveIntensity: 0.35 });
    vis.position.set(0, 0.17 * hm, 0.175 * hm); head.add(vis);
  } else if (headgear === 'strawhat') {
    const crown = facetedCylinder(0.12, 0.15, 0.1, 8, headgearColor, { seed: s + 26 });
    crown.position.set(0, top + 0.04, 0); head.add(crown);
    const brim = facetedCylinder(0.3, 0.3, 0.02, 10, headgearColor, { seed: s + 27 });
    brim.position.set(0, top - 0.015, 0); head.add(brim);
  }

  // ---------- Lengan ----------
  const AK = P.arm;
  function buildArm(side) {
    const sign = side === 'L' ? -1 : 1;
    const shoulder = new THREE.Group();
    shoulder.name = `shoulder_${side}`;
    shoulder.position.set(sign * 0.29 * W * SH, 0.28 * P.torso, 0);
    chest.add(shoulder);
    const ua = facetedBox(0.13 * LB, 0.28 * AK, 0.13 * LB, shirtColor, { seed: s + (side === 'L' ? 30 : 40), jitter: 0.007 });
    ua.position.y = -0.12 * AK; shoulder.add(ua);
    const elbow = new THREE.Group();
    elbow.name = `elbow_${side}`;
    elbow.position.set(0, -0.26 * AK, 0);
    shoulder.add(elbow);
    const fa = facetedBox(0.115 * LB, 0.25 * AK, 0.115 * LB, skinColor, { seed: s + (side === 'L' ? 31 : 41), jitter: 0.006 });
    fa.position.y = -0.11 * AK; elbow.add(fa);
    const hand = new THREE.Group();
    hand.name = `hand_${side}`;
    hand.position.set(0, -0.24 * AK, 0);
    elbow.add(hand);
    const hmesh = facetedBox(0.11, 0.11, 0.12, gloveColor, { seed: s + (side === 'L' ? 32 : 42), jitter: 0.006 });
    hmesh.position.y = -0.04; hand.add(hmesh);
    const socket = new THREE.Group(); // tempat menempelkan properti
    socket.name = `socket_${side}`;
    socket.position.set(0, -0.06, 0.05);
    hand.add(socket);
    return { shoulder, elbow, hand, socket };
  }

  // ---------- Kaki ----------
  function buildLeg(side) {
    const sign = side === 'L' ? -1 : 1;
    const hip = new THREE.Group();
    hip.name = `hip_${side}`;
    hip.position.set(sign * 0.12 * W * HP, -LEG0.hipDrop, 0);
    pelvis.add(hip);
    const th = facetedBox(0.16 * LB, 0.4 * P.leg, 0.17 * LB, pantsColor, { seed: s + (side === 'L' ? 50 : 60), jitter: 0.008 });
    th.position.y = -L1 / 2; hip.add(th);
    const tp = th.geometry?.attributes?.position;
    if (tp) { let m = Infinity; for (let i = 0; i < tp.count; i++) m = Math.min(m, tp.getZ(i) + th.position.z); thighMinZ[side] = m; }
    const knee = new THREE.Group();
    knee.name = `knee_${side}`;
    knee.position.set(0, -L1, 0);
    hip.add(knee);
    const sh = facetedBox(0.145 * LB, 0.38 * P.leg, 0.155 * LB, pantsColor, { seed: s + (side === 'L' ? 51 : 61), jitter: 0.007 });
    sh.position.y = -L2 / 2; knee.add(sh);
    const foot = new THREE.Group();
    foot.name = `foot_${side}`;
    foot.position.set(0, -L2, 0);
    knee.add(foot);
    const boot = facetedBox(0.155, 0.1, 0.26, bootColor, { seed: s + (side === 'L' ? 52 : 62), jitter: 0.006 });
    boot.name = `boot_${side}`;
    boot.position.set(0, -0.03, 0.045); foot.add(boot);
    // Hull boot di frame foot: vertex mesh sebenarnya (termasuk jitter), fallback ke sudut kotak nominal (stub tanpa geometri).
    const pa = boot.geometry?.attributes?.position;
    hulls[side] = pa ? Array.from({ length: pa.count }, (_, i) => ({ x: pa.getX(i) + boot.position.x, y: pa.getY(i) + boot.position.y, z: pa.getZ(i) + boot.position.z })) : bootCorners();
    return { hip, knee, foot };
  }

  const armL = buildArm('L'), armR = buildArm('R');
  const legL = buildLeg('L'), legR = buildLeg('R');

  const joints = {
    root, pelvis, spine, chest, neck, head,
    shoulder_L: armL.shoulder, elbow_L: armL.elbow, hand_L: armL.hand, socket_L: armL.socket,
    shoulder_R: armR.shoulder, elbow_R: armR.elbow, hand_R: armR.hand, socket_R: armR.socket,
    hip_L: legL.hip, knee_L: legL.knee, foot_L: legL.foot,
    hip_R: legR.hip, knee_R: legR.knee, foot_R: legR.foot,
  };

  // ---------- Util pose ----------
  // restH mengasumsikan tinggi ankle nominal 0,08, tetapi footRise boot sebenarnya
  // bervariasi per seed (jitter vertex): rise kecil -> target ankle lebih rendah ->
  // kaki kehabisan jangkauan IK dan boot melayang ~1 mm di klip berdiri (Tahap D).
  const restDrop = Math.max(0, 0.082 - Math.min(leg.rise('L', 0), leg.rise('R', 0)));
  const poseJoints = Object.entries(joints).filter(([k]) => k !== 'root' && !k.startsWith('socket'));

  function resetPose() {
    pelvis.position.set(0, restH + LEG0.hipDrop - restDrop, 0);
    pelvis.rotation.set(0, 0, 0);
    spine.rotation.set(posture * 0.5, 0, 0);
    chest.rotation.set(posture * 0.3, 0, 0);
    neck.rotation.set(posture * 0.2, 0, 0);
    head.rotation.set(0, 0, 0);
    armL.shoulder.rotation.set(0, 0, 0.08); armR.shoulder.rotation.set(0, 0, -0.08);
    armL.elbow.rotation.set(-0.15, 0, 0);   armR.elbow.rotation.set(-0.15, 0, 0);
    armL.hand.rotation.set(0, 0, 0);        armR.hand.rotation.set(0, 0, 0);
    for (const l of [legL, legR]) { l.hip.rotation.set(0, 0, 0); l.knee.rotation.set(0, 0, 0); l.foot.rotation.set(0, 0, 0); }
    for (const e of eyes) e.scale.y = 1;
  }

  /**
   * Taruh kaki: footZ = z ankle relatif root; lift = tinggi titik TERENDAH boot di atas lantai (0 = menapak);
   * pitch = sudut telapak terhadap pelvis (+ = ujung kaki turun). Tinggi ankle = footRise(boot, pitch) + lift, sehingga
   * boot menyentuh lantai tepat, berapa pun pitch. Roll pelvis ikut dihitung: tinggi pinggul dunia = y + x*sin(roll) - drop*cos(roll).
   */
  function ikLeg(l, side, footZ, lift = 0, pitch = 0) {
    const roll = pelvis.rotation.z, cr = Math.cos(roll), sr = Math.sin(roll);
    const ankleY = leg.rise(side, pitch) + lift;
    const hipWorldY = pelvis.position.y + l.hip.position.x * sr - LEG0.hipDrop * cr;
    // Yaw pelvis menggeser hip ke z dunia (-x*sin(yaw)) dan memutar bidang kaki (cos(yaw)).
    // Tanpa kompensasi ini ankle meleset ±8 mm mengikuti ayunan pelvis -> telapak ikut meluncur.
    const yaw = pelvis.rotation.y, cy = Math.cos(yaw);
    const hipWorldZ = pelvis.position.z - l.hip.position.x * Math.sin(yaw);
    const sol = solveLegIK((footZ - hipWorldZ) / cy, (ankleY - hipWorldY) / cr, L1, L2);
    l.hip.rotation.x = sol.hip;
    l.knee.rotation.x = sol.knee;
    l.foot.rotation.x = pitch - sol.hip - sol.knee;
    l.foot.rotation.z = -roll;           // telapak tetap rata terhadap lantai walau pelvis miring
  }
  const plant = (zL = 0.03, zR = -0.03) => { ikLeg(legL, 'L', zL); ikLeg(legR, 'R', zR); };
  /** Kebalikan ikLeg (untuk blend): z, lift, pitch dari pose sendi saat ini. */
  function legTarget(l, side) {
    const roll = pelvis.rotation.z, cr = Math.cos(roll), sr = Math.sin(roll);
    const fk = legFK(l.hip.rotation.x, l.knee.rotation.x, L1, L2);
    const pitch = l.foot.rotation.x + l.hip.rotation.x + l.knee.rotation.x;
    const ankleY = pelvis.position.y + l.hip.position.x * sr - LEG0.hipDrop * cr + fk.y * cr;
    const yaw = pelvis.rotation.y;
    return { z: pelvis.position.z - l.hip.position.x * Math.sin(yaw) + fk.z * Math.cos(yaw), pitch, lift: ankleY - leg.rise(side, pitch) };
  }

  // Tongkat lansia (prop roster 'prop_cane' di socket_R): saat duduk tongkat dimiringkan
  // ke depan + digeser naik di genggaman supaya ujungnya menapak lantai, bukan tembus
  // -0,13 m (temuan Tahap C). k=0 pose bawaan roster, k=1 pose duduk; blend menginterpolasi k.
  let caneMesh = null;
  function setCane(k) {
    if (!caneMesh || caneMesh.parent !== armR.socket)
      caneMesh = armR.socket.children.find(c => c.name === 'prop_cane') || null;
    if (!caneMesh) return;
    const base = caneMesh.userData.caneBase || { pos: [0, -0.3, 0.02] };
    caneMesh.position.set(base.pos[0], base.pos[1] + 0.045 * k, base.pos[2]);
    caneMesh.rotation.set(-0.70 * k, 0, 0);
  }
  const caneK = (clip) => (clip === 'sit_chair' ? 1 : 0);

  function blink(t) {
    const ph = (t + s % 7 * 0.37) % 3.7;
    const k = ph < 0.12 ? 1 - Math.sin((ph / 0.12) * Math.PI) * 0.9 : 1;
    for (const e of eyes) e.scale.y = k;
  }

  const gaitFor = (name) => scaleGait(GAITS[name] || GAITS.walk, legLen);

  // ---- Parameter clip tambahan (satuan raw rig; dunia = raw * totalScale) ----
  const seatRaw = SEAT_HEIGHT / HUMAN_SCALE * P.leg - 0.085 * (P.limb - 1);   // paha lebih tebal -> dudukan turun, tinggi pinggul tetap (paha tetap horizontal)
  const seatHeight = seatRaw * totalScale;
  const SR = { r: STAIRS.rise / totalScale, d: STAIRS.run / totalScale, T: STAIRS.T, duty: STAIRS.duty, clr: STAIRS.clear / totalScale };
  const stairZ0 = SR.d * (0.5 - SR.duty), stairY0 = SR.r * (1 - 2 * SR.duty);
  // Root = bidang miring sejajar kaki tumpu paling bawah: tinggi telapak relatif root selalu >= 0, tinggi pinggul tetap.
  // Tinggi pinggul dipilih agar kaki tumpu paling belakang masih 95,5% terjulur (tidak pernah terpotong IK -> tidak meluncur).
  const stairHip = () => {
    const a = SR.duty * SR.d, reach = 0.955 * legLen;
    return Math.sqrt(Math.max(0.01, reach * reach - a * a)) + (leg.rise('L', 0) + leg.rise('R', 0)) / 2;
  };
  const zOff = (side) => { const h = hulls[side]; let a = Infinity, b = -Infinity; for (const p of h) { a = Math.min(a, p.z); b = Math.max(b, p.z); } return (a + b) / 2; };
  const stairRoot = (t) => ({ x: 0, y: (stairY0 + 2 * SR.r * t / SR.T) * totalScale, z: (stairZ0 + 2 * SR.d * t / SR.T) * totalScale });

  function doGait(t, name, upper = {}) {
    const g = gaitFor(name);
    const G = gaitSample(g, leg, t);
    const phi = G.p * Math.PI * 2;
    const c = Math.cos(phi);
    pelvis.position.y = G.H + LEG0.hipDrop;
    pelvis.rotation.y = g.yaw * c;
    pelvis.rotation.z = g.roll * Math.cos(2 * Math.PI * (G.p - 0.81));
    spine.rotation.x += g.lean * 0.5;
    chest.rotation.x += g.lean * 0.5;
    spine.rotation.y = -g.yaw * c * 0.6;
    chest.rotation.y = -g.yaw * c * 0.9;
    head.rotation.y = g.yaw * c * 0.9;             // kepala menstabilkan pandangan
    head.rotation.x = -g.lean * 0.6 + 0.02 * Math.cos(2 * phi);
    ikLeg(legL, 'L', G.L.z, G.L.y, G.L.pitch);
    ikLeg(legR, 'R', G.R.z, G.R.y, G.R.pitch);
    if (!upper.skipArms) {
      const A = g.armSwing, lagC = Math.cos(phi - 0.4); // siku tertinggal sedikit (follow-through)
      const fwL = Math.max(0, -lagC), fwR = Math.max(0, lagC);
      armL.shoulder.rotation.x = A * c;  armR.shoulder.rotation.x = -A * c;
      armL.elbow.rotation.x = -0.2 - g.elbow * (0.5 + 0.5 * fwL);
      armR.elbow.rotation.x = -0.2 - g.elbow * (0.5 + 0.5 * fwR);
    }
    return G;
  }

  // ---------- Clip evaluator (deterministik, tanpa state) ----------
  function seekTo(t, clip = 'idle_breathe') {
    resetPose();
    const w = t * Math.PI * 2;
    root.userData.gaitSpeed = 0;
    blink(t);

    if (clip === 'idle_breathe') {
      const breath = Math.sin(w * 0.45), follow = Math.sin(w * 0.45 - 0.55);
      pelvis.rotation.z = Math.sin(w * 0.225) * 0.025;
      // Bob napas KE BAWAH saja (puncak = tinggi rest): restH nyaris sejulur penuh kaki,
      // pelvis naik +0,01 melewati jangkauan IK -> boot melayang 5-9 mm (Tahap D).
      // Kompensasi roll: pinggul sisi tinggi tidak boleh melewati tinggi rest juga.
      pelvis.position.y += (breath - 1) * 0.005 - Math.abs(Math.sin(pelvis.rotation.z)) * 0.12 * W * HP;
      spine.rotation.x += 0.03 + breath * 0.025;
      chest.rotation.x += breath * 0.03;
      head.rotation.x = -follow * 0.04;
      head.rotation.y = Math.sin(w * 0.18) * 0.12;
      armL.shoulder.rotation.z = 0.09 + follow * 0.025;
      armR.shoulder.rotation.z = -0.09 - follow * 0.025;
      armL.elbow.rotation.x = -0.18 - follow * 0.04;
      armR.elbow.rotation.x = -0.18 - follow * 0.04;
      plant();
    } else if (clip === 'walk_cycle' || clip === 'run_cycle') {
      const name = clip === 'run_cycle' ? 'run' : walkStyle;
      doGait(t, name);
      root.userData.gaitSpeed = gaitSpeed(gaitFor(name)) * totalScale;
    } else if (clip === 'walk_carry') {
      const G = doGait(t, 'carry', { skipArms: true });
      // lengan memeluk beban di depan dada
      armL.shoulder.rotation.set(-0.85, 0.3, 0.1); armL.elbow.rotation.set(-1.0, 0, 0);
      armR.shoulder.rotation.set(-0.85, -0.3, -0.1); armR.elbow.rotation.set(-1.0, 0, 0);
      root.userData.gaitSpeed = G.speed * totalScale;
    } else if (clip === 'point_explain' || clip === 'gesture_explain') {
      const pulse = Math.sin(w * 0.7), lag = Math.sin(w * 0.7 - 0.5);
      pelvis.position.y += (pulse - 1) * 0.005; // ke bawah saja, alasan sama dengan idle (boot tetap menapak)
      pelvis.rotation.y = -0.14 + pulse * 0.04;
      chest.rotation.y = -0.16 + lag * 0.06;
      chest.rotation.x += 0.06;
      head.rotation.y = 0.18; head.rotation.x = -0.06 + lag * 0.05;
      armR.shoulder.rotation.set(-1.18 + pulse * 0.14, -0.22, -0.18);
      armR.elbow.rotation.set(-0.32 + lag * 0.18, 0, 0);
      armR.hand.rotation.set(lag * 0.2, 0, 0);
      armL.shoulder.rotation.set(-0.2, 0, 0.26); armL.elbow.rotation.set(-0.75, 0, 0.35);
      plant(0.05, -0.05);
    } else if (clip === 'talk_gesture') {
      const a = Math.sin(w * 0.9), b = Math.sin(w * 1.3 + 1);
      chest.rotation.y = a * 0.07; head.rotation.y = a * 0.1 + 0.04; head.rotation.x = -0.03 + b * 0.05;
      armR.shoulder.rotation.set(-0.8 + b * 0.25, -0.2, -0.2 + a * 0.1); armR.elbow.rotation.set(-1.0 + a * 0.3, 0, 0);
      armL.shoulder.rotation.set(-0.55 - b * 0.2, 0.2, 0.2); armL.elbow.rotation.set(-0.9 - a * 0.25, 0, 0);
      plant();
    } else if (clip === 'inspect_blueprint' || clip === 'inspect_home' || clip === 'quality_inspect') {
      const scan = Math.sin(w * 0.55);
      pelvis.position.y -= 0.01;
      spine.rotation.x += 0.14; chest.rotation.x += 0.12;
      head.rotation.x = 0.26; head.rotation.y = scan * 0.22;
      armL.shoulder.rotation.set(-0.85, 0.25, 0.15); armL.elbow.rotation.set(-0.95, 0, 0);
      armR.shoulder.rotation.set(-0.92, -0.25, -0.15); armR.elbow.rotation.set(-0.88 + Math.sin(w * 1.1) * 0.08, 0, 0);
      plant();
    } else if (clip === 'operate_lever' || clip === 'monitor_console' || clip === 'use_appliance') {
      const cycle = Math.sin(w * 0.85);
      pelvis.position.y -= 0.005 - Math.abs(cycle) * 0.005;
      chest.rotation.x += 0.09 + cycle * 0.05; chest.rotation.y = cycle * 0.08;
      head.rotation.x = 0.12;
      armR.shoulder.rotation.set(-0.95 + cycle * 0.35, -0.1, -0.1); armR.elbow.rotation.set(-0.55 - cycle * 0.25, 0, 0);
      armL.shoulder.rotation.set(-0.5, 0.15, 0.15); armL.elbow.rotation.set(-0.6, 0, 0);
      plant();
    } else if (clip === 'hammer_work' || clip === 'pick_and_place') {
      const raw = (t * 1.4) % 1;
      const swing = raw < 0.35 ? -Math.sin((raw / 0.35) * Math.PI * 0.5) * 0.65 : Math.cos(((raw - 0.35) / 0.65) * Math.PI) * 0.95;
      pelvis.position.y -= Math.max(0, swing) * 0.05; // kaki tetap menapak berkat IK
      chest.rotation.x += 0.1 + swing * 0.18; chest.rotation.y = -0.12 - swing * 0.12;
      head.rotation.x = 0.15 + swing * 0.1;
      armR.shoulder.rotation.set(-1.25 + swing * 1.05, -0.1, -0.12); armR.elbow.rotation.set(-0.65 + swing * 0.35, 0, 0);
      armL.shoulder.rotation.set(-0.35, 0.1, 0.2); armL.elbow.rotation.set(-0.5, 0, 0);
      plant(0.05, -0.05); // 0,1 melewati jangkauan IK di tinggi rest -> boot melayang (Tahap D)
    } else if (clip === 'crouch_repair') {
      const work = Math.sin(w * 1.6);
      pelvis.position.set(0, 0.55, -0.12);
      spine.rotation.x += 0.45; chest.rotation.x += 0.3;
      head.rotation.x = 0.1 + work * 0.03;
      armR.shoulder.rotation.set(-1.25 + work * 0.2, -0.15, -0.1); armR.elbow.rotation.set(-0.55 - work * 0.2, 0, 0);
      armL.shoulder.rotation.set(-0.9, 0.25, 0.15); armL.elbow.rotation.set(-0.6, 0, 0);
      plant(0.06, -0.12);
    } else if (clip === 'lift_object') {
      const k = smooth(Math.sin(w * 0.3) * 0.5 + 0.5); // 0 = jongkok, 1 = berdiri
      pelvis.position.y = 0.58 + (restH + LEG0.hipDrop - restDrop - 0.58) * k;
      pelvis.position.z = -0.1 * (1 - k);
      spine.rotation.x += 0.5 * (1 - k); chest.rotation.x += 0.2 * (1 - k);
      head.rotation.x = 0.1 * (1 - k);
      const sh = -0.6 - 0.5 * (1 - k);
      armL.shoulder.rotation.set(sh, 0.1, 0.1); armR.shoulder.rotation.set(sh, -0.1, -0.1);
      armL.elbow.rotation.set(-0.5 - 0.5 * k, 0, 0); armR.elbow.rotation.set(-0.5 - 0.5 * k, 0, 0);
      plant(0.06, -0.06);
    } else if (clip === 'sit_chair') {
      const breath = Math.sin(w * 0.45), follow = Math.sin(w * 0.45 - 0.55);
      const hipY = seatRaw - Math.min(thighMinZ.L, thighMinZ.R);      // paha horizontal: sisi bawah paha tepat di dudukan
      pelvis.position.set(0, hipY + LEG0.hipDrop, 0);
      spine.rotation.x += 0.12 + breath * 0.02; chest.rotation.x += 0.07 + follow * 0.02;   // condong sedikit ke depan
      head.rotation.x = -0.08 - follow * 0.02; head.rotation.y = Math.sin(w * 0.18) * 0.1;
      armL.shoulder.rotation.set(-0.3, 0, 0.22); armL.elbow.rotation.set(-0.15, 0, 0);       // tangan rileks tepat di atas paha
      armR.shoulder.rotation.set(-0.3, 0, -0.22); armR.elbow.rotation.set(-0.15, 0, 0);
      for (const [l, side] of [[legL, 'L'], [legR, 'R']]) {
        const dy = hipY - leg.rise(side, 0);                          // tinggi pinggul di atas pergelangan saat telapak rata
        // paha horizontal, betis miring ke belakang bila dy < L2; bila dy > L2 (dudukan tinggi) paha menurun, betis tegak
        ikLeg(l, side, dy < L2 ? L1 - Math.sqrt(L2 * L2 - dy * dy) : Math.sqrt(Math.max(0, L1 * L1 - (dy - L2) ** 2)), 0, 0);
      }
    } else if (clip === 'climb_stairs') {
      const phi = (t / SR.T) * Math.PI * 2, rt = stairRoot(t), zr = rt.z / totalScale, yr = rt.y / totalScale;
      pelvis.position.y = stairHip() + LEG0.hipDrop + 0.012 * Math.cos(2 * (phi - 2 * Math.PI * 0.275));
      pelvis.rotation.y = 0.06 * Math.cos(phi); pelvis.rotation.z = 0.02 * Math.cos(phi - 0.5);
      spine.rotation.x += 0.12; chest.rotation.x += 0.08; head.rotation.x = -0.1;
      spine.rotation.y = -0.04 * Math.cos(phi); chest.rotation.y = -0.05 * Math.cos(phi); head.rotation.y = 0.05 * Math.cos(phi);
      armL.shoulder.rotation.x = 0.3 * Math.cos(phi); armR.shoulder.rotation.x = -0.3 * Math.cos(phi);
      armL.elbow.rotation.x = -0.4; armR.elbow.rotation.x = -0.4;
      for (const [l, side, ph] of [[legL, 'L', 0], [legR, 'R', 0.5]]) {
        const f = stairFoot(SR, ph, t);
        ikLeg(l, side, f.zc - zr - zOff(side), f.h - yr, f.pitch);
      }
      root.userData.gaitSpeed = 2 * STAIRS.run / STAIRS.T;
    } else if (clip === 'wave') {
      const sw = Math.sin(w * 2.2);
      head.rotation.y = 0.12; head.rotation.z = 0.05;
      armR.shoulder.rotation.set(-0.2, 0, 2.35); armR.elbow.rotation.set(0, 0, 0.55 + sw * 0.45);
      chest.rotation.z = -0.03;
      plant();
    } else if (clip === 'look_around') {
      const k = Math.sin(w * 0.25);
      head.rotation.y = k * 0.7; chest.rotation.y = k * 0.15; head.rotation.x = Math.sin(w * 0.5) * 0.05;
      plant();
    } else if (clip === 'nod_yes') {
      head.rotation.x = Math.sin(w * 1.5) * 0.18; plant();
    } else if (clip === 'shake_no') {
      head.rotation.y = Math.sin(w * 1.6) * 0.35; plant();
    } else if (clip === 'react_surprised') {
      const pop = Math.sin(Math.min(1, t * 2.5) * Math.PI);
      pelvis.position.y += pop * 0.03; // loncat kecil, kaki terangkat natural lewat IK
      chest.rotation.x -= 0.16 * pop; head.rotation.x = -0.2 * pop;
      armL.shoulder.rotation.set(-0.75 * pop, 0, 0.45 * pop + 0.1); armR.shoulder.rotation.set(-0.75 * pop, 0, -0.45 * pop - 0.1);
      armL.elbow.rotation.set(-0.9 * pop - 0.2, 0, 0); armR.elbow.rotation.set(-0.9 * pop - 0.2, 0, 0);
      plant();
    } else {
      plant();
    }
    setCane(caneK(clip));
  }

  // ---------- Blend antar clip ----------
  const capture = () => poseJoints.map(([, j]) => [j.position.x, j.position.y, j.position.z, j.rotation.x, j.rotation.y, j.rotation.z]);
  /** Crossfade: w=0 -> clipA penuh, w=1 -> clipB penuh. Panggil per frame dengan t absolut. */
  function blend(t, clipA, clipB, wgt, tB = t) {
    const k = smooth(wgt);
    seekTo(t, clipA); const A = capture(); const tA = { L: legTarget(legL, 'L'), R: legTarget(legR, 'R') };
    seekTo(tB, clipB); const B = capture(); const tB2 = { L: legTarget(legL, 'L'), R: legTarget(legR, 'R') };
    poseJoints.forEach(([, j], i) => {
      const a = A[i], b = B[i];
      j.position.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k);
      j.rotation.set(a[3] + (b[3] - a[3]) * k, a[4] + (b[4] - a[4]) * k, a[5] + (b[5] - a[5]) * k);
    });
    // Sudut sendi kaki TIDAK boleh diinterpolasi linear (IK tidak linear -> kaki tembus lantai/melayang di tengah blend).
    // Yang diinterpolasi: target telapak (z, tinggi boot di atas lantai, pitch); sudut dihitung ulang lewat IK pada pelvis hasil blend.
    for (const [l, side] of [[legL, 'L'], [legR, 'R']]) {
      const a = tA[side], b = tB2[side];
      ikLeg(l, side, lerp(a.z, b.z, k), Math.max(0, lerp(a.lift, b.lift, k)), lerp(a.pitch, b.pitch, k));
    }
    setCane(lerp(caneK(clipA), caneK(clipB), k)); // tongkat ikut crossfade, tidak lompat di awal blend
    root.userData.gaitSpeed = 0; // tidak dipakai saat blend; hitung manual bila perlu
  }

  /** Kecepatan root (m/s, skala dunia) untuk clip gerak; 0 untuk clip di tempat. */
  function speedOf(clip) {
    if (clip === 'climb_stairs') return 2 * STAIRS.run / STAIRS.T;   // horizontal, m/s dunia (tidak bergantung skala karakter)
    const name = clip === 'run_cycle' ? 'run' : clip === 'walk_carry' ? 'carry' : clip === 'walk_cycle' ? walkStyle : null;
    return name ? gaitSpeed(gaitFor(name)) * totalScale : 0;
  }
  /** Tempelkan properti ke tangan: rig.attach(mesh,'R'). */
  const attach = (obj, side = 'R') => { joints[`socket_${side}`].add(obj); return obj; };

  return { id, root, joints, clips: CLIPS, clipsExtra: CLIPS_EXTRA, seekTo, blend, speedOf, stairRoot, seatHeight, attach, config: { walkStyle, proportions: P } };
}
