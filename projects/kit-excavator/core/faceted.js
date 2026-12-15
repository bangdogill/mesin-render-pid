import * as THREE from 'three';

function hash3(x, y, z, seed = 1337) {
  let h = Math.imul(Math.round(x * 10000), 374761393)
        ^ Math.imul(Math.round(y * 10000), 668265263)
        ^ Math.imul(Math.round(z * 10000), 2147483647)
        ^ Math.imul(seed, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

/**
 * Converts any BufferGeometry into watertight faceted flat-shaded geometry:
 * - Welded spatial-hash vertex jitter (zero cracks between adjacent triangles)
 * - Non-indexed faces for crisp per-triangle normals
 * - Per-triangle shade variance & subtle height gradient via vertexColors
 */
export function makeFaceted(geometry, options = {}) {
  const {
    jitter = 0.012,
    shadeVariance = 0.06,
    gradient = 0.08,
    seed = 42,
    baseColor = null
  } = options;

  const nonIndexed = geometry.index ? geometry.toNonIndexed() : geometry.clone();
  const pos = nonIndexed.attributes.position;
  const count = pos.count;

  // Compute bounding box for normalized height gradient
  nonIndexed.computeBoundingBox();
  const minY = nonIndexed.boundingBox.min.y;
  const maxY = nonIndexed.boundingBox.max.y;
  const spanY = Math.max(0.0001, maxY - minY);

  // 1. Apply welded organic jitter so shared vertices move identically
  if (jitter > 0) {
    for (let i = 0; i < count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const jx = (hash3(x, y, z, seed + 1) - 0.5) * 2 * jitter;
      const jy = (hash3(x, y, z, seed + 2) - 0.5) * 2 * jitter;
      const jz = (hash3(x, y, z, seed + 3) - 0.5) * 2 * jitter;
      pos.setXYZ(i, x + jx, y + jy, z + jz);
    }
    pos.needsUpdate = true;
  }

  // 2. Recompute crisp flat normals per triangle
  nonIndexed.computeVertexNormals();

  // 3. Assign per-triangle color modulation
  const colors = new Float32Array(count * 3);
  const c = new THREE.Color(baseColor !== null ? baseColor : 0xffffff);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);

  for (let i = 0; i < count; i += 3) {
    const triIdx = i / 3;
    const triRand = (hash3(triIdx, seed, 99, seed) - 0.5) * 2; // -1..1
    const avgY = (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3;
    const normY = (avgY - minY) / spanY; // 0..1

    const deltaL = triRand * shadeVariance + (normY - 0.5) * gradient;
    const triColor = new THREE.Color().setHSL(
      hsl.h,
      THREE.MathUtils.clamp(hsl.s + triRand * 0.02, 0, 1),
      THREE.MathUtils.clamp(hsl.l + deltaL, 0.04, 0.96)
    );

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

export function createFacetedMaterial(opts = {}) {
  const {
    roughness = 0.82,
    metalness = 0.08,
    emissive = 0x000000,
    emissiveIntensity = 0,
    transparent = false,
    opacity = 1,
    side = THREE.FrontSide
  } = opts;

  return new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    flatShading: true,
    roughness,
    metalness,
    emissive,
    emissiveIntensity,
    transparent,
    opacity,
    side
  });
}

export function fMesh(geometry, hexColor, opts = {}) {
  const {
    jitter = 0.01,
    shadeVariance = 0.055,
    gradient = 0.07,
    seed = 42,
    roughness = 0.82,
    metalness = 0.08,
    emissive = 0x000000,
    emissiveIntensity = 0,
    transparent = false,
    opacity = 1,
    side = THREE.FrontSide,
    castShadow = true,
    receiveShadow = true
  } = opts;

  const geo = makeFaceted(geometry, {
    jitter,
    shadeVariance,
    gradient,
    seed,
    baseColor: hexColor
  });
  const mat = createFacetedMaterial({
    roughness,
    metalness,
    emissive,
    emissiveIntensity,
    transparent,
    opacity,
    side
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  return mesh;
}

export function fBox(w, h, d, hexColor, opts = {}) {
  const segs = opts.segments || [
    Math.max(1, Math.round(w * 2)),
    Math.max(1, Math.round(h * 2)),
    Math.max(1, Math.round(d * 2))
  ];
  const geo = new THREE.BoxGeometry(w, h, d, segs[0], segs[1], segs[2]);
  return fMesh(geo, hexColor, opts);
}

export function fCyl(rt, rb, h, radialSegs, hexColor, opts = {}) {
  const hSegs = opts.heightSegments || Math.max(1, Math.round(h * 2));
  const geo = new THREE.CylinderGeometry(rt, rb, h, radialSegs, hSegs, opts.openEnded || false);
  return fMesh(geo, hexColor, opts);
}

export function fSphere(r, wSegs, hSegs, hexColor, opts = {}) {
  const geo = new THREE.SphereGeometry(r, wSegs, hSegs);
  return fMesh(geo, hexColor, opts);
}

export function fCone(r, h, radialSegs, hexColor, opts = {}) {
  const geo = new THREE.ConeGeometry(r, h, radialSegs, opts.heightSegments || 1);
  return fMesh(geo, hexColor, opts);
}

export function fTorus(r, tube, rSegs, tSegs, hexColor, opts = {}) {
  const geo = new THREE.TorusGeometry(r, tube, rSegs, tSegs);
  return fMesh(geo, hexColor, opts);
}

export function fTube(points, radius, tubularSegs, radialSegs, hexColor, opts = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  const geo = new THREE.TubeGeometry(curve, tubularSegs, radius, radialSegs, opts.closed || false);
  return fMesh(geo, hexColor, opts);
}
