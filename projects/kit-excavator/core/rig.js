import * as THREE from 'three';
import { fBox, fCyl, fSphere } from './faceted.js';

/**
 * Builds a chunky, articulated hierarchical character rig with realistic pivots
 * so animations have natural weight, hip sway, spine counter-rotation, and secondary motion.
 */
export function buildCharacterRig(opts = {}) {
  const {
    suitColor = 0xf1f5f9,
    secondaryColor = 0x334155,
    accentColor = 0x0ea5e9,
    skinColor = 0xf1c29b,
    bootColor = 0x1e293b,
    headgear = 'visor_helmet', // 'visor_helmet' | 'hard_hat' | 'goggles_cap' | 'hair_short' | 'elder_cap'
    helmetColor = 0xf8fafc,
    visorColor = 0x06b6d4,
    backpack = false,
    toolBelt = true,
    seed = 101
  } = opts;

  const root = new THREE.Group();
  const joints = {};

  // Pelvis (center of gravity at y = 0.88)
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.88, 0);
  root.add(pelvis);
  joints.pelvis = pelvis;

  const pelvisMesh = fBox(0.42, 0.2, 0.26, suitColor, { seed: seed + 1, jitter: 0.008 });
  pelvis.add(pelvisMesh);

  if (toolBelt) {
    const belt = fBox(0.45, 0.07, 0.29, 0x3f2e21, { seed: seed + 2, jitter: 0.005 });
    belt.position.y = 0.06;
    pelvis.add(belt);

    const buckle = fBox(0.08, 0.06, 0.04, 0xfbbf24, { seed: seed + 3, jitter: 0.002 });
    buckle.position.set(0, 0.06, 0.145);
    pelvis.add(buckle);

    const pouchL = fBox(0.08, 0.12, 0.1, secondaryColor, { seed: seed + 4, jitter: 0.005 });
    pouchL.position.set(-0.23, 0.03, 0.02);
    pelvis.add(pouchL);
    joints.pouchL = pouchL;

    const pouchR = fBox(0.08, 0.12, 0.1, secondaryColor, { seed: seed + 5, jitter: 0.005 });
    pouchR.position.set(0.23, 0.03, 0.02);
    pelvis.add(pouchR);
    joints.pouchR = pouchR;
  }

  // Spine / Torso
  const torso = new THREE.Group();
  torso.position.set(0, 0.1, 0);
  pelvis.add(torso);
  joints.torso = torso;

  const chestMesh = fBox(0.46, 0.48, 0.28, suitColor, { seed: seed + 6, jitter: 0.01 });
  chestMesh.position.y = 0.24;
  torso.add(chestMesh);

  // Chest detail / vest or stripe
  const chestPlate = fBox(0.47, 0.24, 0.295, secondaryColor, { seed: seed + 7, jitter: 0.006 });
  chestPlate.position.y = 0.31;
  torso.add(chestPlate);

  const badge = fBox(0.09, 0.05, 0.02, accentColor, { seed: seed + 8, jitter: 0.002, emissive: accentColor, emissiveIntensity: 0.2 });
  badge.position.set(0.12, 0.36, 0.15);
  torso.add(badge);

  if (backpack) {
    const pack = fBox(0.34, 0.38, 0.16, secondaryColor, { seed: seed + 9, jitter: 0.009 });
    pack.position.set(0, 0.25, -0.2);
    torso.add(pack);
    const packStrip = fBox(0.28, 0.05, 0.17, accentColor, { seed: seed + 10, jitter: 0.003 });
    packStrip.position.set(0, 0.34, -0.2);
    torso.add(packStrip);
  }

  // Neck & Head
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.5, 0);
  torso.add(headPivot);
  joints.head = headPivot;

  const neck = fCyl(0.08, 0.09, 0.08, 7, skinColor, { seed: seed + 11, jitter: 0.004 });
  neck.position.y = 0.03;
  headPivot.add(neck);

  const headMesh = fBox(0.32, 0.32, 0.32, skinColor, { seed: seed + 12, jitter: 0.008, segments: [2, 2, 2] });
  headMesh.position.y = 0.22;
  headPivot.add(headMesh);

  // Stylized eyes
  const eyeL = fBox(0.04, 0.04, 0.02, 0x0f172a, { jitter: 0.001 });
  eyeL.position.set(-0.07, 0.23, 0.16);
  const eyeR = fBox(0.04, 0.04, 0.02, 0x0f172a, { jitter: 0.001 });
  eyeR.position.set(0.07, 0.23, 0.16);
  headPivot.add(eyeL, eyeR);

  if (headgear === 'visor_helmet') {
    const shell = fBox(0.38, 0.37, 0.38, helmetColor, { seed: seed + 13, jitter: 0.009, segments: [2, 2, 2] });
    shell.position.set(0, 0.23, -0.01);
    headPivot.add(shell);

    const visor = fBox(0.34, 0.16, 0.08, visorColor, {
      seed: seed + 14,
      jitter: 0.003,
      roughness: 0.25,
      metalness: 0.5,
      emissive: visorColor,
      emissiveIntensity: 0.35
    });
    visor.position.set(0, 0.23, 0.175);
    headPivot.add(visor);
    joints.visor = visor;

    const sideLamp = fCyl(0.035, 0.035, 0.08, 6, 0xfbbf24, { seed: seed + 15, jitter: 0.002 });
    sideLamp.rotation.x = Math.PI / 2;
    sideLamp.position.set(0.2, 0.28, 0.06);
    headPivot.add(sideLamp);
  } else if (headgear === 'hard_hat') {
    const dome = fSphere(0.21, 8, 5, helmetColor, { seed: seed + 16, jitter: 0.007 });
    dome.scale.set(1, 0.72, 1.05);
    dome.position.set(0, 0.34, 0);
    headPivot.add(dome);

    const brim = fCyl(0.24, 0.25, 0.03, 8, helmetColor, { seed: seed + 17, jitter: 0.005 });
    brim.position.set(0, 0.31, 0.03);
    headPivot.add(brim);
  } else if (headgear === 'goggles_cap') {
    const cap = fBox(0.34, 0.12, 0.35, helmetColor, { seed: seed + 18, jitter: 0.006 });
    cap.position.set(0, 0.36, 0);
    const peak = fBox(0.26, 0.03, 0.14, helmetColor, { seed: seed + 19, jitter: 0.004 });
    peak.position.set(0, 0.32, 0.2);
    const goggles = fBox(0.33, 0.09, 0.07, visorColor, { seed: seed + 20, jitter: 0.003, roughness: 0.3 });
    goggles.position.set(0, 0.24, 0.165);
    headPivot.add(cap, peak, goggles);
  } else {
    const hair = fBox(0.34, 0.14, 0.35, headgear === 'elder_cap' ? 0x94a3b8 : 0x3b2f2f, { seed: seed + 21, jitter: 0.008 });
    hair.position.set(0, 0.35, -0.01);
    headPivot.add(hair);
  }

  // Arms builder
  function makeArm(side) {
    const dir = side === 'L' ? -1 : 1;
    const shoulder = new THREE.Group();
    shoulder.position.set(dir * 0.29, 0.42, 0);
    torso.add(shoulder);

    const upperArm = fBox(0.13, 0.24, 0.13, suitColor, { seed: seed + 30 + dir, jitter: 0.006 });
    upperArm.position.y = -0.1;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.22, 0);
    shoulder.add(elbow);

    const forearm = fBox(0.115, 0.22, 0.115, suitColor, { seed: seed + 35 + dir, jitter: 0.006 });
    forearm.position.y = -0.1;
    elbow.add(forearm);

    const hand = new THREE.Group();
    hand.position.set(0, -0.23, 0);
    elbow.add(hand);

    const handMesh = fBox(0.1, 0.1, 0.1, secondaryColor, { seed: seed + 40 + dir, jitter: 0.004 });
    hand.add(handMesh);

    const socket = new THREE.Group();
    socket.position.set(0, -0.02, 0.04);
    hand.add(socket);

    joints[`shoulder${side}`] = shoulder;
    joints[`elbow${side}`] = elbow;
    joints[`hand${side}`] = hand;
    joints[`socket${side}`] = socket;
  }

  makeArm('L');
  makeArm('R');

  // Legs builder
  function makeLeg(side) {
    const dir = side === 'L' ? -1 : 1;
    const hip = new THREE.Group();
    hip.position.set(dir * 0.12, -0.08, 0);
    pelvis.add(hip);

    const thigh = fBox(0.16, 0.36, 0.17, suitColor, { seed: seed + 50 + dir, jitter: 0.007 });
    thigh.position.y = -0.18;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.36, 0);
    hip.add(knee);

    const kneePad = fBox(0.17, 0.1, 0.19, secondaryColor, { seed: seed + 55 + dir, jitter: 0.004 });
    knee.add(kneePad);

    const shin = fBox(0.145, 0.34, 0.155, suitColor, { seed: seed + 60 + dir, jitter: 0.007 });
    shin.position.y = -0.17;
    knee.add(shin);

    const boot = fBox(0.16, 0.11, 0.24, bootColor, { seed: seed + 65 + dir, jitter: 0.006 });
    boot.position.set(0, -0.36, 0.04);
    knee.add(boot);

    joints[`hip${side}`] = hip;
    joints[`knee${side}`] = knee;
  }

  makeLeg('L');
  makeLeg('R');

  root.userData.joints = joints;
  return root;
}

/**
 * Applies natural, physics-weighted procedural poses & cycles to a character rig.
 */
export function applyCharacterAction(rig, action, t = 0) {
  const j = rig.userData.joints;
  if (!j) return;

  // Reset subtle defaults
  j.pelvis.position.y = 0.88;
  j.pelvis.rotation.set(0, 0, 0);
  j.torso.rotation.set(0, 0, 0);
  j.head.rotation.set(0, 0, 0);
  j.shoulderL.rotation.set(0, 0, 0.08);
  j.shoulderR.rotation.set(0, 0, -0.08);
  j.elbowL.rotation.set(-0.15, 0, 0);
  j.elbowR.rotation.set(-0.15, 0, 0);
  j.hipL.rotation.set(0, 0, 0);
  j.hipR.rotation.set(0, 0, 0);
  j.kneeL.rotation.set(0, 0, 0);
  j.kneeR.rotation.set(0, 0, 0);

  if (action === 'idle_breathe') {
    const breath = Math.sin(t * 2.4);
    const slowLook = Math.sin(t * 1.1);
    j.pelvis.position.y = 0.88 + breath * 0.008;
    j.torso.rotation.x = 0.03 + breath * 0.025;
    j.head.rotation.y = slowLook * 0.14;
    j.head.rotation.x = -0.02 - breath * 0.02;
    j.shoulderL.rotation.z = 0.1 + breath * 0.02;
    j.shoulderR.rotation.z = -0.1 - breath * 0.02;
  } else if (action === 'walk') {
    const freq = 5.2;
    const phase = t * freq;
    const stride = Math.sin(phase);
    const lift = Math.max(0, Math.cos(phase));
    const liftOpp = Math.max(0, -Math.cos(phase));

    j.pelvis.position.y = 0.86 + Math.abs(Math.sin(phase)) * 0.035;
    j.pelvis.rotation.z = stride * 0.05;
    j.pelvis.rotation.y = -stride * 0.08;
    j.torso.rotation.y = stride * 0.11;
    j.torso.rotation.x = 0.08;
    j.head.rotation.y = -stride * 0.05;

    j.hipL.rotation.x = stride * 0.55;
    j.kneeL.rotation.x = lift * 0.75;
    j.hipR.rotation.x = -stride * 0.55;
    j.kneeR.rotation.x = liftOpp * 0.75;

    j.shoulderL.rotation.x = -stride * 0.45;
    j.elbowL.rotation.x = -0.35 - Math.max(0, stride) * 0.25;
    j.shoulderR.rotation.x = stride * 0.45;
    j.elbowR.rotation.x = -0.35 - Math.max(0, -stride) * 0.25;
  } else if (action === 'inspect_point') {
    const pulse = Math.sin(t * 3.0);
    j.pelvis.position.y = 0.86;
    j.torso.rotation.x = 0.16;
    j.torso.rotation.y = -0.18;
    j.head.rotation.x = 0.14 + pulse * 0.03;
    j.head.rotation.y = 0.12;
    j.shoulderR.rotation.set(-1.15 + pulse * 0.06, -0.2, -0.15);
    j.elbowR.rotation.set(-0.35, 0, 0);
    j.shoulderL.rotation.set(-0.45, 0.2, 0.15);
    j.elbowL.rotation.set(-0.85, 0, 0);
  } else if (action === 'wrench_work') {
    const crank = Math.sin(t * 6.0);
    j.pelvis.position.y = 0.76;
    j.hipL.rotation.x = -0.45;
    j.kneeL.rotation.x = 0.65;
    j.hipR.rotation.x = -0.35;
    j.kneeR.rotation.x = 0.55;
    j.torso.rotation.x = 0.28 + crank * 0.04;
    j.head.rotation.x = 0.18;
    j.shoulderR.rotation.set(-1.25 + crank * 0.28, -0.15, -0.1);
    j.elbowR.rotation.set(-0.55 - crank * 0.2, 0, 0);
    j.shoulderL.rotation.set(-0.85, 0.25, 0.15);
    j.elbowL.rotation.set(-0.6, 0, 0);
  } else if (action === 'carry_box') {
    const step = Math.sin(t * 4.5);
    j.pelvis.position.y = 0.86 + Math.abs(step) * 0.02;
    j.torso.rotation.x = -0.06;
    j.hipL.rotation.x = step * 0.35;
    j.kneeL.rotation.x = Math.max(0, Math.cos(t * 4.5)) * 0.5;
    j.hipR.rotation.x = -step * 0.35;
    j.kneeR.rotation.x = Math.max(0, -Math.cos(t * 4.5)) * 0.5;
    j.shoulderL.rotation.set(-0.75, 0.2, 0.12);
    j.elbowL.rotation.set(-0.85, 0, 0);
    j.shoulderR.rotation.set(-0.75, -0.2, -0.12);
    j.elbowR.rotation.set(-0.85, 0, 0);
  }
}
