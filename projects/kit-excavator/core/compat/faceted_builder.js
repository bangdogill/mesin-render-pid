// core_compat/faceted_builder.js
// Pure Faceted Flat-Shaded Low-Poly Geometry & Material Builder
// Deterministic seeded RNG, non-indexed triangles, per-triangle shade variance, organic jitter.

import * as THREE from 'three';

export function mulberry32(seed = 1337) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Converts any BufferGeometry into non-indexed flat-shaded faceted geometry
 * with subtle per-triangle luminance/hue variance and optional organic vertex jitter.
 */
export function toFacetedGeometry(geometry, baseColorHex, options = {}) {
  const {
    seed = 42,
    shadeVariance = 0.065,
    hueVariance = 0.012,
    jitter = 0.0,
    lockAxes = '', // e.g. 'y' or 'xz' to preserve flat floor/joint contact
  } = options;

  const rng = mulberry32(seed);
  const nonIndexed = geometry.index ? geometry.toNonIndexed() : geometry.clone();
  const pos = nonIndexed.attributes.position;
  const vertCount = pos.count;

  // Welded vertex jitter so shared vertices on a mesh stay watertight without cracking
  if (jitter > 0) {
    const map = new Map();
    for (let i = 0; i < vertCount; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const key = `${vx.toFixed(4)}_${vy.toFixed(4)}_${vz.toFixed(4)}`;
      let offset = map.get(key);
      if (!offset) {
        offset = [
          lockAxes.includes('x') ? 0 : (rng() - 0.5) * 2 * jitter,
          lockAxes.includes('y') ? 0 : (rng() - 0.5) * 2 * jitter,
          lockAxes.includes('z') ? 0 : (rng() - 0.5) * 2 * jitter,
        ];
        map.set(key, offset);
      }
      pos.setXYZ(i, vx + offset[0], vy + offset[1], vz + offset[2]);
    }
    pos.needsUpdate = true;
  }

  nonIndexed.computeVertexNormals();

  // Per-triangle facet color variation
  const colors = new Float32Array(vertCount * 3);
  const baseColor = new THREE.Color(baseColorHex);
  const hsl = { h: 0, s: 0, l: 0 };
  baseColor.getHSL(hsl);
  const triColor = new THREE.Color();

  for (let i = 0; i < vertCount; i += 3) {
    const dL = (rng() - 0.5) * 2 * shadeVariance;
    const dH = (rng() - 0.5) * 2 * hueVariance;
    const h = (hsl.h + dH + 1) % 1;
    const l = Math.max(0.04, Math.min(0.96, hsl.l + dL));
    triColor.setHSL(h, hsl.s, l);

    for (let v = 0; v < 3; v++) {
      const idx = (i + v) * 3;
      colors[idx] = triColor.r;
      colors[idx + 1] = triColor.g;
      colors[idx + 2] = triColor.b;
    }
  }

  nonIndexed.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return nonIndexed;
}

export function createFacetedMaterial(options = {}) {
  return new THREE.MeshStandardMaterial({
    vertexColors: true,
    flatShading: true,
    roughness: options.roughness ?? 0.78,
    metalness: options.metalness ?? 0.08,
    emissive: options.emissive ?? 0x000000,
    emissiveIntensity: options.emissiveIntensity ?? 0.0,
    transparent: options.transparent ?? false,
    opacity: options.opacity ?? 1.0,
    side: options.side ?? THREE.FrontSide,
  });
}

export function makeFacetedMesh(geometry, colorHex, options = {}) {
  const geo = toFacetedGeometry(geometry, colorHex, options);
  const mat = createFacetedMaterial(options);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = options.castShadow ?? true;
  mesh.receiveShadow = options.receiveShadow ?? true;
  return mesh;
}

export function facetedBox(w, h, d, colorHex, opts = {}) {
  const segW = opts.segW ?? 1;
  const segH = opts.segH ?? 1;
  const segD = opts.segD ?? 1;
  return makeFacetedMesh(new THREE.BoxGeometry(w, h, d, segW, segH, segD), colorHex, opts);
}

export function facetedCylinder(rTop, rBot, h, radialSegs, colorHex, opts = {}) {
  return makeFacetedMesh(
    new THREE.CylinderGeometry(rTop, rBot, h, radialSegs, opts.heightSegs ?? 1),
    colorHex,
    opts
  );
}

export function facetedCone(r, h, radialSegs, colorHex, opts = {}) {
  return makeFacetedMesh(new THREE.ConeGeometry(r, h, radialSegs, 1), colorHex, opts);
}

export function facetedRock(radius, detail, colorHex, opts = {}) {
  const geo = new THREE.IcosahedronGeometry(radius, detail);
  const pos = geo.attributes.position;
  const scaleX = opts.scaleX ?? 1.15;
  const scaleY = opts.scaleY ?? 0.78;
  const scaleZ = opts.scaleZ ?? 1.05;
  for (let i = 0; i < pos.count; i++) {
    pos.setXYZ(i, pos.getX(i) * scaleX, pos.getY(i) * scaleY, pos.getZ(i) * scaleZ);
  }
  return makeFacetedMesh(geo, colorHex, {
    jitter: radius * 0.14,
    shadeVariance: 0.09,
    ...opts,
  });
}
