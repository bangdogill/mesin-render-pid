// core_compat/rig_builder.js
// Hierarchical Articulated Faceted Character Rig System
// Natural non-stiff procedural motion with anticipation, follow-through, counter-rotation & weight shift.

import * as THREE from 'three';
import { facetedBox, facetedCylinder, facetedCone, hashString } from './faceted_builder.js';

export function buildCharacterRig(config) {
  const {
    id = 'character',
    skinColor = 0xe8b48a,
    shirtColor = 0x3b6ea5,
    vestColor = null,
    pantsColor = 0x2d3748,
    bootColor = 0x1e2022,
    gloveColor = 0xd99b26,
    headgear = 'none', // 'hardhat' | 'workcap' | 'hair'
    headgearColor = 0xf59e0b,
    hasGoggles = false,
    hasToolbelt = false,
    hasHeadlamp = false,
  } = config;

  const s = hashString(id);
  const root = new THREE.Group();
  root.name = id;

  // Joint hierarchy
  const pelvis = new THREE.Group();
  pelvis.name = 'pelvis';
  pelvis.position.set(0, 0.92, 0);
  root.add(pelvis);

  const pelvisMesh = facetedBox(0.42, 0.2, 0.26, pantsColor, { seed: s + 1, jitter: 0.008 });
  pelvis.add(pelvisMesh);

  if (hasToolbelt) {
    const belt = facetedBox(0.45, 0.08, 0.29, 0x5c3a21, { seed: s + 2, jitter: 0.005 });
    belt.position.y = 0.07;
    pelvis.add(belt);
    const pouchL = facetedBox(0.09, 0.13, 0.1, 0x7c4d2b, { seed: s + 3 });
    pouchL.position.set(-0.24, 0.03, 0.04);
    pelvis.add(pouchL);
    const pouchR = facetedBox(0.09, 0.13, 0.1, 0x7c4d2b, { seed: s + 4 });
    pouchR.position.set(0.24, 0.03, 0.04);
    pelvis.add(pouchR);
  }

  // Spine & Chest
  const spine = new THREE.Group();
  spine.name = 'spine';
  spine.position.set(0, 0.1, 0);
  pelvis.add(spine);

  const abdomen = facetedBox(0.38, 0.24, 0.24, shirtColor, { seed: s + 5, jitter: 0.008 });
  abdomen.position.y = 0.12;
  spine.add(abdomen);

  const chest = new THREE.Group();
  chest.name = 'chest';
  chest.position.set(0, 0.24, 0);
  spine.add(chest);

  const torso = facetedBox(0.46, 0.34, 0.28, vestColor ?? shirtColor, { seed: s + 6, jitter: 0.01 });
  torso.position.y = 0.17;
  chest.add(torso);

  if (vestColor) {
    // Reflective safety stripes
    const stripeL = facetedBox(0.06, 0.33, 0.295, 0xe2e8f0, { seed: s + 7, emissive: 0x222222, emissiveIntensity: 0.2 });
    stripeL.position.set(-0.13, 0.17, 0);
    chest.add(stripeL);
    const stripeR = facetedBox(0.06, 0.33, 0.295, 0xe2e8f0, { seed: s + 8, emissive: 0x222222, emissiveIntensity: 0.2 });
    stripeR.position.set(0.13, 0.17, 0);
    chest.add(stripeR);
  }

  // Neck & Head
  const neck = new THREE.Group();
  neck.name = 'neck';
  neck.position.set(0, 0.35, 0);
  chest.add(neck);

  const neckMesh = facetedCylinder(0.075, 0.085, 0.1, 7, skinColor, { seed: s + 9 });
  neckMesh.position.y = 0.04;
  neck.add(neckMesh);

  const head = new THREE.Group();
  head.name = 'head';
  head.position.set(0, 0.09, 0);
  neck.add(head);

  const headMesh = facetedBox(0.28, 0.3, 0.28, skinColor, { seed: s + 10, jitter: 0.012, segW: 2, segH: 2, segD: 2 });
  headMesh.position.y = 0.15;
  head.add(headMesh);

  // Nose & Eyes (chunky low-poly readability)
  const nose = facetedBox(0.05, 0.07, 0.06, skinColor, { seed: s + 11 });
  nose.position.set(0, 0.14, 0.155);
  head.add(nose);

  const eyeL = facetedBox(0.04, 0.035, 0.02, 0x1a202c, { seed: s + 12 });
  eyeL.position.set(-0.065, 0.175, 0.142);
  head.add(eyeL);

  const eyeR = facetedBox(0.04, 0.035, 0.02, 0x1a202c, { seed: s + 13 });
  eyeR.position.set(0.065, 0.175, 0.142);
  head.add(eyeR);

  if (hasGoggles) {
    const goggleFrame = facetedBox(0.26, 0.085, 0.06, 0x334155, { seed: s + 14 });
    goggleFrame.position.set(0, 0.18, 0.145);
    head.add(goggleFrame);
    const lens = facetedBox(0.22, 0.055, 0.02, 0x38bdf8, {
      seed: s + 15,
      roughness: 0.25,
      metalness: 0.3,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.25,
    });
    lens.position.set(0, 0.18, 0.172);
    head.add(lens);
  }

  if (headgear === 'hardhat') {
    const dome = facetedCylinder(0.13, 0.175, 0.13, 8, headgearColor, { seed: s + 16, jitter: 0.008 });
    dome.position.set(0, 0.33, 0);
    head.add(dome);
    const brim = facetedCylinder(0.18, 0.19, 0.025, 8, headgearColor, { seed: s + 17 });
    brim.position.set(0, 0.275, 0.02);
    head.add(brim);
    if (hasHeadlamp) {
      const lamp = facetedBox(0.07, 0.05, 0.05, 0xf8fafc, {
        seed: s + 18,
        emissive: 0xfef08a,
        emissiveIntensity: 0.85,
      });
      lamp.position.set(0, 0.33, 0.155);
      head.add(lamp);
    }
  } else if (headgear === 'workcap') {
    const capCrown = facetedBox(0.29, 0.11, 0.29, headgearColor, { seed: s + 19, jitter: 0.008 });
    capCrown.position.set(0, 0.31, -0.005);
    head.add(capCrown);
    const visor = facetedBox(0.24, 0.02, 0.14, headgearColor, { seed: s + 20 });
    visor.position.set(0, 0.265, 0.18);
    head.add(visor);
  } else {
    const hairTop = facetedBox(0.3, 0.11, 0.31, headgearColor, { seed: s + 21, jitter: 0.015 });
    hairTop.position.set(0, 0.31, -0.01);
    head.add(hairTop);
  }

  // Arms helper
  function buildArm(side) {
    const sign = side === 'L' ? -1 : 1;
    const shoulder = new THREE.Group();
    shoulder.name = `shoulder_${side}`;
    shoulder.position.set(sign * 0.29, 0.28, 0);
    chest.add(shoulder);

    const upperArm = facetedBox(0.13, 0.28, 0.13, shirtColor, { seed: s + (side === 'L' ? 30 : 40), jitter: 0.007 });
    upperArm.position.y = -0.12;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.name = `elbow_${side}`;
    elbow.position.set(0, -0.26, 0);
    shoulder.add(elbow);

    const forearm = facetedBox(0.115, 0.25, 0.115, skinColor, { seed: s + (side === 'L' ? 31 : 41), jitter: 0.006 });
    forearm.position.y = -0.11;
    elbow.add(forearm);

    const hand = new THREE.Group();
    hand.name = `hand_${side}`;
    hand.position.set(0, -0.24, 0);
    elbow.add(hand);

    const handMesh = facetedBox(0.11, 0.11, 0.12, gloveColor, { seed: s + (side === 'L' ? 32 : 42), jitter: 0.006 });
    handMesh.position.y = -0.04;
    hand.add(handMesh);

    return { shoulder, elbow, hand };
  }

  // Legs helper
  function buildLeg(side) {
    const sign = side === 'L' ? -1 : 1;
    const hip = new THREE.Group();
    hip.name = `hip_${side}`;
    hip.position.set(sign * 0.12, -0.08, 0);
    pelvis.add(hip);

    const thigh = facetedBox(0.16, 0.4, 0.17, pantsColor, { seed: s + (side === 'L' ? 50 : 60), jitter: 0.008 });
    thigh.position.y = -0.19;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.name = `knee_${side}`;
    knee.position.set(0, -0.39, 0);
    hip.add(knee);

    const shin = facetedBox(0.145, 0.38, 0.155, pantsColor, { seed: s + (side === 'L' ? 51 : 61), jitter: 0.007 });
    shin.position.y = -0.18;
    knee.add(shin);

    const foot = new THREE.Group();
    foot.name = `foot_${side}`;
    foot.position.set(0, -0.37, 0);
    knee.add(foot);

    const boot = facetedBox(0.155, 0.1, 0.26, bootColor, { seed: s + (side === 'L' ? 52 : 62), jitter: 0.006 });
    boot.position.set(0, -0.03, 0.045);
    foot.add(boot);

    return { hip, knee, foot };
  }

  const armL = buildArm('L');
  const armR = buildArm('R');
  const legL = buildLeg('L');
  const legR = buildLeg('R');

  const joints = {
    root,
    pelvis,
    spine,
    chest,
    neck,
    head,
    shoulder_L: armL.shoulder,
    elbow_L: armL.elbow,
    hand_L: armL.hand,
    shoulder_R: armR.shoulder,
    elbow_R: armR.elbow,
    hand_R: armR.hand,
    hip_L: legL.hip,
    knee_L: legL.knee,
    foot_L: legL.foot,
    hip_R: legR.hip,
    knee_R: legR.knee,
    foot_R: legR.foot,
  };

  function resetPose() {
    pelvis.position.set(0, 0.92, 0);
    pelvis.rotation.set(0, 0, 0);
    spine.rotation.set(0, 0, 0);
    chest.rotation.set(0, 0, 0);
    neck.rotation.set(0, 0, 0);
    head.rotation.set(0, 0, 0);
    armL.shoulder.rotation.set(0, 0, 0.08);
    armR.shoulder.rotation.set(0, 0, -0.08);
    armL.elbow.rotation.set(-0.15, 0, 0);
    armR.elbow.rotation.set(-0.15, 0, 0);
    armL.hand.rotation.set(0, 0, 0);
    armR.hand.rotation.set(0, 0, 0);
    legL.hip.rotation.set(0, 0, 0);
    legR.hip.rotation.set(0, 0, 0);
    legL.knee.rotation.set(0, 0, 0);
    legR.knee.rotation.set(0, 0, 0);
    legL.foot.rotation.set(0, 0, 0);
    legR.foot.rotation.set(0, 0, 0);
  }

  /**
   * Deterministic non-stiff animation evaluator with secondary motion & weight transfer
   */
  function seekTo(t, clip = 'idle_breathe') {
    resetPose();
    const w = t * Math.PI * 2;

    if (clip === 'idle_breathe') {
      const breath = Math.sin(w * 0.45);
      const follow = Math.sin(w * 0.45 - 0.55); // delayed head/shoulder follow-through
      pelvis.position.y = 0.92 + breath * 0.012;
      pelvis.rotation.z = Math.sin(w * 0.225) * 0.025;
      spine.rotation.x = 0.03 + breath * 0.025;
      chest.rotation.x = breath * 0.03;
      head.rotation.x = -follow * 0.04;
      head.rotation.y = Math.sin(w * 0.18) * 0.12;
      armL.shoulder.rotation.z = 0.09 + follow * 0.025;
      armR.shoulder.rotation.z = -0.09 - follow * 0.025;
      armL.elbow.rotation.x = -0.18 - follow * 0.04;
      armR.elbow.rotation.x = -0.18 - follow * 0.04;
      legL.knee.rotation.x = Math.max(0, -breath * 0.04);
      legR.knee.rotation.x = Math.max(0, -breath * 0.04);
    } else if (clip === 'walk_cycle') {
      const freq = 1.35;
      const phase = w * freq;
      const sL = Math.sin(phase);
      const sR = Math.sin(phase + Math.PI);
      const bounce = Math.abs(Math.cos(phase));

      pelvis.position.y = 0.895 + bounce * 0.038;
      pelvis.rotation.y = sL * 0.11;
      pelvis.rotation.z = sL * 0.045;
      // Counter-rotation in upper torso
      spine.rotation.y = -sL * 0.08;
      chest.rotation.y = -sL * 0.09;
      chest.rotation.x = 0.07;
      head.rotation.y = sL * 0.06;
      head.rotation.x = -0.05 + bounce * 0.03;

      legL.hip.rotation.x = sL * 0.58;
      legR.hip.rotation.x = sR * 0.58;
      legL.knee.rotation.x = Math.max(0, -Math.cos(phase) * 0.85);
      legR.knee.rotation.x = Math.max(0, -Math.cos(phase + Math.PI) * 0.85);
      legL.foot.rotation.x = -legL.hip.rotation.x * 0.35 - legL.knee.rotation.x * 0.4;
      legR.foot.rotation.x = -legR.hip.rotation.x * 0.35 - legR.knee.rotation.x * 0.4;

      // Opposite arm swing with elbow lag
      armL.shoulder.rotation.x = sR * 0.48;
      armR.shoulder.rotation.x = sL * 0.48;
      armL.elbow.rotation.x = -0.25 - Math.max(0, -sR) * 0.38;
      armR.elbow.rotation.x = -0.25 - Math.max(0, -sL) * 0.38;
    } else if (clip === 'point_explain' || clip === 'gesture_explain') {
      const pulse = Math.sin(w * 0.7);
      const lag = Math.sin(w * 0.7 - 0.5);
      pelvis.position.y = 0.915 + pulse * 0.015;
      pelvis.rotation.y = -0.14 + pulse * 0.04;
      chest.rotation.y = -0.16 + lag * 0.06;
      chest.rotation.x = 0.06;
      head.rotation.y = 0.18;
      head.rotation.x = -0.06 + lag * 0.05;

      // Right arm raised gesturing toward subject
      armR.shoulder.rotation.set(-1.18 + pulse * 0.14, -0.22, -0.18);
      armR.elbow.rotation.set(-0.32 + lag * 0.18, 0, 0);
      armR.hand.rotation.set(lag * 0.2, 0, 0);

      // Left arm balanced on hip / natural counter-pose
      armL.shoulder.rotation.set(-0.2, 0, 0.26);
      armL.elbow.rotation.set(-0.75, 0, 0.35);
    } else if (clip === 'inspect_blueprint' || clip === 'inspect_home' || clip === 'quality_inspect') {
      const scan = Math.sin(w * 0.55);
      pelvis.position.y = 0.91;
      spine.rotation.x = 0.14;
      chest.rotation.x = 0.12;
      head.rotation.x = 0.26;
      head.rotation.y = scan * 0.22;

      armL.shoulder.rotation.set(-0.85, 0.25, 0.15);
      armL.elbow.rotation.set(-0.95, 0, 0);
      armR.shoulder.rotation.set(-0.92, -0.25, -0.15);
      armR.elbow.rotation.set(-0.88 + Math.sin(w * 1.1) * 0.08, 0, 0);
    } else if (clip === 'operate_lever' || clip === 'monitor_console' || clip === 'use_appliance') {
      const cycle = Math.sin(w * 0.85);
      pelvis.position.y = 0.91 + Math.abs(cycle) * 0.01;
      chest.rotation.x = 0.09 + cycle * 0.05;
      chest.rotation.y = cycle * 0.08;
      head.rotation.x = 0.12;
      armR.shoulder.rotation.set(-0.95 + cycle * 0.35, -0.1, -0.1);
      armR.elbow.rotation.set(-0.55 - cycle * 0.25, 0, 0);
      armL.shoulder.rotation.set(-0.5, 0.15, 0.15);
      armL.elbow.rotation.set(-0.6, 0, 0);
    } else if (clip === 'hammer_work' || clip === 'pick_and_place') {
      // Asymmetric snap-down with anticipation wind-up
      const raw = (t * 1.4) % 1;
      const swing = raw < 0.35 ? -Math.sin((raw / 0.35) * Math.PI * 0.5) * 0.65 : Math.cos(((raw - 0.35) / 0.65) * Math.PI) * 0.95;
      pelvis.position.y = 0.9 - Math.max(0, swing) * 0.04;
      chest.rotation.x = 0.1 + swing * 0.18;
      chest.rotation.y = -0.12 - swing * 0.12;
      head.rotation.x = 0.15 + swing * 0.1;
      armR.shoulder.rotation.set(-1.25 + swing * 1.05, -0.1, -0.12);
      armR.elbow.rotation.set(-0.65 + swing * 0.35, 0, 0);
      armL.shoulder.rotation.set(-0.35, 0.1, 0.2);
      armL.elbow.rotation.set(-0.5, 0, 0);
    } else if (clip === 'react_surprised') {
      const pop = Math.sin(Math.min(1, t * 2.5) * Math.PI);
      pelvis.position.y = 0.92 + pop * 0.06;
      chest.rotation.x = -0.16 * pop;
      head.rotation.x = -0.2 * pop;
      armL.shoulder.rotation.set(-0.75 * pop, 0, 0.45 * pop + 0.1);
      armR.shoulder.rotation.set(-0.75 * pop, 0, -0.45 * pop - 0.1);
      armL.elbow.rotation.set(-0.9 * pop - 0.2, 0, 0);
      armR.elbow.rotation.set(-0.9 * pop - 0.2, 0, 0);
    }
  }

  return {
    id,
    root,
    joints,
    clips: [
      'idle_breathe',
      'walk_cycle',
      'point_explain',
      'inspect_blueprint',
      'operate_lever',
      'hammer_work',
      'monitor_console',
      'pick_and_place',
      'quality_inspect',
      'gesture_explain',
      'use_appliance',
      'inspect_home',
      'react_surprised',
    ],
    seekTo,
  };
}
