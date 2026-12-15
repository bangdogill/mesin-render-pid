import { NOOP_SEEK, resolveClip } from '../core/animate.js';
import { COMPAT_META } from './catalog_meta.js';

/**
 * Mengubah *_BUILDERS (Batch 2/3, bentuk { root, rig, seekTo }) menjadi definisi registry
 * biasa. Hasil registry.create(id) adalah THREE.Group dengan userData.seek(t, arg),
 * persis seperti aset Batch 1.
 */
export function adaptBuilders(moduleName, builders) {
  return Object.keys(builders).map(id => {
    const m = COMPAT_META[id] || {};
    return {
      id,
      module: moduleName,
      category: m.category || 'general',
      description: m.description || '',
      tags: id.split('_'),
      build: () => {
        const inst = builders[id]();
        const root = inst.root;
        if (inst.rig) {
          root.userData.rig = inst.rig;
          root.userData.clips = inst.rig.clips.slice();
        }
        if (inst.seekTo !== NOOP_SEEK) {
          root.userData.seek = (t, arg) =>
            inst.seekTo(t, typeof arg === 'string' ? resolveClip('compat', arg) : undefined);
        }
        return root;
      }
    };
  });
}
