import * as THREE from 'three';
import { fCyl, fCone } from './faceted.js';

/**
 * Builds an expansive faceted low-poly outdoor world (never a small floating square)
 * with distant horizon mountain ridges, sky dome, and 3-point shadow lighting.
 */
export function buildWideWorld(scene, options = {}) {
  const {
    skyHex = 0xdbeafe,
    fogHex = 0xdbeafe,
    groundHex = 0x65a30d,
    ridgeHex = 0x64748b,
    includeRidges = true
  } = options;

  scene.background = new THREE.Color(skyHex);
  scene.fog = new THREE.FogExp2(fogHex, 0.012);

  const worldGroup = new THREE.Group();
  worldGroup.name = 'wide_world_env';

  // Broad faceted ground plane (radius 110m so horizon feels expansive)
  const ground = fCyl(110, 110, 0.4, 36, groundHex, {
    jitter: 0.06,
    shadeVariance: 0.04,
    gradient: 0.02,
    seed: 777
  });
  ground.position.y = -0.2;
  worldGroup.add(ground);

  // Distant horizon mountain ridge ring
  if (includeRidges) {
    const ridgeCount = 22;
    for (let i = 0; i < ridgeCount; i++) {
      const angle = (i / ridgeCount) * Math.PI * 2;
      const dist = 68 + (i % 3) * 8;
      const h = 11 + ((i * 7) % 10);
      const r = 14 + ((i * 5) % 8);
      const peak = fCone(r, h, 6, ridgeHex, {
        jitter: 0.45,
        shadeVariance: 0.08,
        gradient: 0.16,
        seed: 800 + i
      });
      peak.position.set(Math.cos(angle) * dist, h * 0.45 - 0.5, Math.sin(angle) * dist);
      peak.rotation.y = i * 0.7;
      worldGroup.add(peak);
    }
  }

  // Lighting rig
  const hemi = new THREE.HemisphereLight(0xf8fafc, 0x334155, 0.85);
  hemi.position.set(0, 30, 0);
  worldGroup.add(hemi);

  const sun = new THREE.DirectionalLight(0xfffbeb, 1.45);
  sun.position.set(14, 24, 16);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 70;
  const d = 14;
  sun.shadow.camera.left = -d;
  sun.shadow.camera.right = d;
  sun.shadow.camera.top = d;
  sun.shadow.camera.bottom = -d;
  sun.shadow.bias = -0.0005;
  worldGroup.add(sun);

  const rim = new THREE.DirectionalLight(0x93c5fd, 0.45);
  rim.position.set(-14, 10, -14);
  worldGroup.add(rim);

  scene.add(worldGroup);
  return { worldGroup, sun, hemi, rim };
}
