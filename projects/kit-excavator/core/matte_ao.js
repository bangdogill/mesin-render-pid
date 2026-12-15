// core/matte_ao.js — Stylized Matte + AO baked (dari rombak v2.2, kini lapisan core).
// Material diganti matte (roughness 0,94, metalness 0, flat shading, palet sedikit
// dinaikkan saturasinya), lalu ambient occlusion di-bake ke vertex color tiap aset
// dengan raycast hemisphere deterministik. AO ikut bergerak bersama aset karena
// tersimpan di geometri. Aset sangat besar (> MAX_AO_VERTS vertex) tetap matte,
// AO-nya dilewati demi waktu bangun (ditandai userData.aoSkipped).
import * as THREE from 'three';

export const MAX_AO_VERTS = 60000;

const AO_DIRS = (() => {
  const dirs = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < 8; i++) {
    const y = 1 - (i / 7) * 0.85;              // hemisphere, condong ke normal
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const th = golden * i;
    dirs.push(new THREE.Vector3(Math.cos(th) * r, y, Math.sin(th) * r));
  }
  return dirs;
})();

export function matteMaterial(src) {
  const color = (src && src.color ? src.color.clone() : new THREE.Color(0xcccccc));
  const hsl = {};
  color.getHSL(hsl);
  color.setHSL(hsl.h, Math.min(1, hsl.s * 1.18), Math.min(0.82, Math.max(0.14, hsl.l + (0.52 - hsl.l) * 0.12)));
  const mat = new THREE.MeshStandardMaterial({
    color, roughness: 0.94, metalness: 0.0, flatShading: true, vertexColors: true
  });
  if (src && src.emissive && src.emissive.getHex() !== 0) {
    mat.emissive = src.emissive.clone();
    mat.emissiveIntensity = src.emissiveIntensity ?? 1;
  }
  if (src && src.transparent) { mat.transparent = true; mat.opacity = src.opacity; }
  return mat;
}

export function applyMatteAO(root) {
  root.updateMatrixWorld(true);
  const meshes = [];
  root.traverse(o => { if (o.isMesh && o.geometry?.attributes?.position) meshes.push(o); });
  if (!meshes.length) return root;
  const totalVerts = meshes.reduce((s, m) => s + m.geometry.attributes.position.count, 0);
  const bakeAO = totalVerts <= MAX_AO_VERTS;
  if (!bakeAO) root.userData.aoSkipped = totalVerts;
  const box = new THREE.Box3().setFromObject(root);
  const span = Math.max(box.getSize(new THREE.Vector3()).length(), 0.001);
  const ray = new THREE.Raycaster();
  ray.far = span * 0.55;
  ray.near = span * 0.004;
  const vWorld = new THREE.Vector3(), nWorld = new THREE.Vector3();
  const tangent = new THREE.Vector3(), bitangent = new THREE.Vector3(), dir = new THREE.Vector3();
  const cache = new Map();
  for (const mesh of meshes) {
    let geo = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    if (!geo.attributes.normal) geo.computeVertexNormals();
    mesh.geometry = geo;
    const pos = geo.attributes.position, nor = geo.attributes.normal;
    // Palet faceted kit hidup di vertex color geometri: pertahankan, kalikan AO.
    const baseCol = geo.attributes.color ? geo.attributes.color.array : null;
    const colors = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      let ao = 1;
      if (bakeAO) {
        vWorld.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
        nWorld.fromBufferAttribute(nor, i).transformDirection(mesh.matrixWorld);
        const key = [vWorld.x, vWorld.y, vWorld.z, nWorld.x, nWorld.y, nWorld.z]
          .map(n => n.toFixed(3)).join(',');
        ao = cache.get(key);
        if (ao === undefined) {
          tangent.set(0, 1, 0);
          if (Math.abs(nWorld.y) > 0.9) tangent.set(1, 0, 0);
          tangent.crossVectors(tangent, nWorld).normalize();
          bitangent.crossVectors(nWorld, tangent);
          let hits = 0;
          for (const d of AO_DIRS) {
            dir.copy(tangent).multiplyScalar(d.x)
              .addScaledVector(nWorld, d.y)
              .addScaledVector(bitangent, d.z).normalize();
            ray.set(vWorld.clone().addScaledVector(nWorld, span * 0.006), dir);
            if (ray.intersectObjects(meshes, false).length) hits++;
          }
          ao = 1 - 0.72 * (hits / AO_DIRS.length);
          // kontak tanah: makin dekat dasar aset, makin gelap
          const hNorm = (vWorld.y - box.min.y) / Math.max(box.max.y - box.min.y, 0.001);
          ao *= 0.78 + 0.22 * Math.min(1, hNorm / 0.22);
          cache.set(key, ao);
        }
      }
      if (baseCol) {
        colors[i * 3] = baseCol[i * 3] * ao;
        colors[i * 3 + 1] = baseCol[i * 3 + 1] * ao;
        colors[i * 3 + 2] = baseCol[i * 3 + 2] * ao;
      } else {
        colors[i * 3] = colors[i * 3 + 1] = colors[i * 3 + 2] = ao;
      }
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    // Geometri berpalet: material putih supaya warna vertex tidak tertint dua kali.
    const toMatte = (m) => {
      const mm = matteMaterial(m);
      if (baseCol) mm.color.set(0xffffff);
      return mm;
    };
    mesh.material = Array.isArray(mesh.material)
      ? mesh.material.map(toMatte) : toMatte(mesh.material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
  }
  return root;
}
