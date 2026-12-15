import * as THREE from 'three';
import { attachSeek } from './animate.js';
import { applyScale } from './scale.js';
import { applyMatteAO } from './matte_ao.js';

class AssetRegistry {
  constructor() {
    this.items = new Map();
  }

  register(def) {
    if (!def || !def.id) throw new Error('Asset definition requires an id');
    this.items.set(def.id, {
      module: '00_shared',
      category: 'General',
      tags: [],
      cameraPreset: 'iso',
      animated: false,
      description: '',
      ...def
    });
    return def;
  }

  registerMany(list) {
    for (const item of list) this.register(item);
  }

  get(id) {
    return this.items.get(id) || null;
  }

  create(id, params = {}) {
    const def = this.items.get(id);
    if (!def) throw new Error(`Unknown asset id: ${id}`);
    const obj = def.build(params);
    obj.name = id;
    attachSeek(obj);
    // Kit final: skala ternormalisasi (manusia 1,75 m) + Stylized Matte/AO baked.
    // params.raw=true melewati keduanya (geometri/material asli builder).
    if (!params.raw) {
      applyScale(def, obj);
      if (!params.noAO) applyMatteAO(obj);
    }
    obj.userData.assetId = id;
    obj.userData.module = def.module;
    obj.userData.category = def.category;
    return obj;
  }

  list() {
    return Array.from(this.items.values());
  }

  stats() {
    const all = this.list();
    const byModule = {};
    const byCategory = {};
    for (const item of all) {
      byModule[item.module] = (byModule[item.module] || 0) + 1;
      byCategory[item.category] = (byCategory[item.category] || 0) + 1;
    }
    return { total: all.length, byModule, byCategory };
  }
}

export const registry = new AssetRegistry();

export function measureAsset(obj) {
  const box = new THREE.Box3().setFromObject(obj);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  let triangles = 0;
  obj.traverse(child => {
    if (child.isMesh && child.geometry) {
      const pos = child.geometry.attributes.position;
      if (pos) triangles += Math.floor(pos.count / 3);
    }
  });
  return { box, size, center, triangles };
}
