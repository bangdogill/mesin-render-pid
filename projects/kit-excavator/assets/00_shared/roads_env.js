import * as THREE from 'three';
import { fBox, fCyl } from '../../core/faceted.js';

export const SHARED_ROAD_ASSETS = [
  {
    id: 'env_road_straight',
    module: '00_shared',
    category: 'Roads & Infrastructure',
    tags: ['road', 'asphalt', 'street', 'curb'],
    description: '4m asphalt road segment with concrete curbs and dashed center stripe.',
    build: () => {
      const g = new THREE.Group();
      const asphalt = fBox(4.0, 0.12, 4.0, 0x334155, { seed: 601, jitter: 0.015 });
      asphalt.position.y = 0.06;
      g.add(asphalt);

      [-2.15, 2.15].forEach((x, idx) => {
        const curb = fBox(0.3, 0.2, 4.0, 0x94a3b8, { seed: 602 + idx, jitter: 0.01 });
        curb.position.set(x, 0.1, 0);
        g.add(curb);
      });

      [-1.1, 1.1].forEach((z, idx) => {
        const stripe = fBox(0.14, 0.015, 1.1, 0xf8fafc, { seed: 604 + idx, jitter: 0.003 });
        stripe.position.set(0, 0.125, z);
        g.add(stripe);
      });
      return g;
    }
  },
  {
    id: 'env_road_corner',
    module: '00_shared',
    category: 'Roads & Infrastructure',
    tags: ['road', 'corner', 'turn', 'crosswalk'],
    description: '90-degree asphalt road intersection corner with pedestrian zebra stripes.',
    build: () => {
      const g = new THREE.Group();
      const asphalt = fBox(4.3, 0.12, 4.3, 0x334155, { seed: 610, jitter: 0.015 });
      asphalt.position.y = 0.06;
      g.add(asphalt);

      for (let i = -2; i <= 2; i++) {
        const bar = fBox(0.32, 0.015, 0.85, 0xf8fafc, { seed: 611 + i, jitter: 0.003 });
        bar.position.set(i * 0.65, 0.125, 1.45);
        g.add(bar);
      }
      return g;
    }
  },
  {
    id: 'env_sidewalk_slab',
    module: '00_shared',
    category: 'Roads & Infrastructure',
    tags: ['sidewalk', 'pavement', 'concrete'],
    description: 'Modular concrete sidewalk slab with tactile yellow warning strip.',
    build: () => {
      const g = new THREE.Group();
      const slab = fBox(2.0, 0.18, 2.0, 0xcbd5e1, { seed: 620, jitter: 0.01 });
      slab.position.y = 0.09;
      const tactile = fBox(2.0, 0.02, 0.32, 0xfacc15, { seed: 621, jitter: 0.004 });
      tactile.position.set(0, 0.185, 0.78);
      g.add(slab, tactile);
      return g;
    }
  },
  {
    id: 'env_manhole_cover',
    module: '00_shared',
    category: 'Roads & Infrastructure',
    tags: ['manhole', 'sewer', 'utility', 'cover'],
    description: 'Cast-iron utility manhole cover seated in concrete collar.',
    build: () => {
      const g = new THREE.Group();
      const collar = fCyl(0.52, 0.56, 0.08, 10, 0x94a3b8, { seed: 630, jitter: 0.008 });
      collar.position.y = 0.04;
      const lid = fCyl(0.42, 0.42, 0.09, 10, 0x1e293b, { seed: 631, jitter: 0.005, metalness: 0.4 });
      lid.position.y = 0.048;
      g.add(collar, lid);
      return g;
    }
  },
  {
    id: 'env_storm_drain',
    module: '00_shared',
    category: 'Roads & Infrastructure',
    tags: ['drain', 'grate', 'stormwater'],
    description: 'Roadside cast-iron storm drain grate with recessed catch basin.',
    build: () => {
      const g = new THREE.Group();
      const frame = fBox(0.76, 0.1, 0.54, 0x475569, { seed: 640, jitter: 0.005 });
      frame.position.y = 0.05;
      g.add(frame);
      for (let i = -3; i <= 3; i++) {
        const bar = fBox(0.05, 0.115, 0.44, 0x1e293b, { jitter: 0.002, metalness: 0.4 });
        bar.position.set(i * 0.09, 0.055, 0);
        g.add(bar);
      }
      return g;
    }
  },
  {
    id: 'env_concrete_barrier',
    module: '00_shared',
    category: 'Roads & Infrastructure',
    tags: ['barrier', 'jersey', 'concrete', 'roadblock'],
    description: 'Interlocking precast concrete Jersey road barrier.',
    build: () => {
      const g = new THREE.Group();
      const foot = fBox(2.2, 0.22, 0.62, 0x94a3b8, { seed: 650, jitter: 0.01 });
      foot.position.y = 0.11;
      const mid = fBox(2.18, 0.35, 0.4, 0x94a3b8, { seed: 651, jitter: 0.01 });
      mid.position.y = 0.38;
      const top = fBox(2.16, 0.32, 0.24, 0xcbd5e1, { seed: 652, jitter: 0.008 });
      top.position.y = 0.7;
      g.add(foot, mid, top);
      return g;
    }
  },
  {
    id: 'env_bollard_steel',
    module: '00_shared',
    category: 'Roads & Infrastructure',
    tags: ['bollard', 'post', 'safety'],
    description: 'High-visibility yellow steel safety bollard with black reflective band.',
    build: () => {
      const g = new THREE.Group();
      const base = fCyl(0.14, 0.16, 0.06, 8, 0x334155, { jitter: 0.003 });
      base.position.y = 0.03;
      const post = fCyl(0.085, 0.085, 0.95, 8, 0xfacc15, { seed: 660, jitter: 0.004 });
      post.position.y = 0.5;
      const band = fCyl(0.089, 0.089, 0.14, 8, 0x0f172a, { jitter: 0.002 });
      band.position.y = 0.78;
      g.add(base, post, band);
      return g;
    }
  },
  {
    id: 'env_utility_pole',
    module: '00_shared',
    category: 'Roads & Infrastructure',
    tags: ['pole', 'utility', 'powerline', 'insulator'],
    description: 'Timber utility pole with crossarm and ceramic power insulators.',
    build: () => {
      const g = new THREE.Group();
      const pole = fCyl(0.14, 0.18, 6.2, 7, 0x78350f, { seed: 670, jitter: 0.015 });
      pole.position.y = 3.1;
      const arm = fBox(1.8, 0.12, 0.12, 0x92400e, { seed: 671, jitter: 0.006 });
      arm.position.set(0, 5.65, 0.08);
      g.add(pole, arm);

      [-0.72, -0.26, 0.26, 0.72].forEach((x, idx) => {
        const ins = fCyl(0.04, 0.05, 0.14, 6, 0x38bdf8, { seed: 672 + idx, jitter: 0.002 });
        ins.position.set(x, 5.78, 0.08);
        g.add(ins);
      });
      return g;
    }
  }
];
