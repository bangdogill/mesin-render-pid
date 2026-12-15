// core_compat/world_horizon.js
// Wide Open-World Ground, Distant Horizon Silhouettes & Depth Fog
// Strictly avoids miniature tabletop plinths or floating square islands.

import * as THREE from 'three';
import { facetedBox, facetedCone, mulberry32 } from './faceted_builder.js';

export function buildWideWorldEnvironment(scene, options = {}) {
  const {
    skyColor = 0x9ecae8,
    fogColor = 0xb8d8ee,
    fogDensity = 0.0085,
    groundColor = 0x6c8c58,
    distantGroundColor = 0x577447,
    horizonStyle = 'hills', // 'hills' | 'city' | 'industrial' | 'mountains'
    seed = 700,
  } = options;

  const rng = mulberry32(seed);
  scene.background = new THREE.Color(skyColor);
  scene.fog = new THREE.FogExp2(fogColor, fogDensity);

  const envGroup = new THREE.Group();
  envGroup.name = 'wide_world_environment';

  // Expansive primary ground plane (260m x 260m)
  const mainGround = facetedBox(260, 0.4, 260, groundColor, {
    seed: seed + 1,
    segW: 24,
    segD: 24,
    jitter: 0.12,
    lockAxes: 'xz',
    shadeVariance: 0.05,
    castShadow: false,
  });
  mainGround.position.y = -0.2;
  envGroup.add(mainGround);

  // Outer terrain apron (600m x 600m) so horizon never shows an edge
  const outerGround = facetedBox(600, 0.4, 600, distantGroundColor, {
    seed: seed + 2,
    segW: 16,
    segD: 16,
    jitter: 0.35,
    lockAxes: 'xz',
    shadeVariance: 0.04,
    castShadow: false,
  });
  outerGround.position.y = -0.35;
  envGroup.add(outerGround);

  // 360-degree distant horizon ring at radius 95m–130m
  const ringCount = 36;
  for (let i = 0; i < ringCount; i++) {
    const angle = (i / ringCount) * Math.PI * 2;
    const dist = 98 + rng() * 26;
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;

    if (horizonStyle === 'city' || horizonStyle === 'industrial') {
      const w = 10 + rng() * 14;
      const h = horizonStyle === 'city' ? 14 + rng() * 34 : 8 + rng() * 14;
      const d = 10 + rng() * 14;
      const bldg = facetedBox(w, h, d, 0x71859b, {
        seed: seed + 100 + i,
        shadeVariance: 0.04,
        castShadow: false,
      });
      bldg.position.set(x, h * 0.5 - 0.5, z);
      bldg.rotation.y = rng() * Math.PI;
      envGroup.add(bldg);
    } else {
      const r = 18 + rng() * 22;
      const h = horizonStyle === 'mountains' ? 22 + rng() * 32 : 10 + rng() * 14;
      const peak = facetedCone(r, h, 7, horizonStyle === 'mountains' ? 0x6b7f8c : 0x5c7d52, {
        seed: seed + 200 + i,
        jitter: 1.4,
        shadeVariance: 0.06,
        castShadow: false,
      });
      peak.position.set(x, h * 0.45 - 1.0, z);
      peak.rotation.y = rng() * Math.PI;
      envGroup.add(peak);
    }
  }

  // Lighting setup tuned for crisp faceted planes
  const hemi = new THREE.HemisphereLight(0xf0f7ff, 0x4a5d3f, 0.85);
  envGroup.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff5e4, 1.85);
  sun.position.set(22, 36, 18);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 110;
  const d = 24;
  sun.shadow.camera.left = -d;
  sun.shadow.camera.right = d;
  sun.shadow.camera.top = d;
  sun.shadow.camera.bottom = -d;
  sun.shadow.bias = -0.0005;
  envGroup.add(sun);

  const rim = new THREE.DirectionalLight(0x93c5fd, 0.45);
  rim.position.set(-18, 14, -20);
  envGroup.add(rim);

  scene.add(envGroup);
  return { envGroup, sun, hemi };
}
