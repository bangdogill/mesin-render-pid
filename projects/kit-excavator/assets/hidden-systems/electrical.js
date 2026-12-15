import * as THREE from 'three';
import { fBox, fCyl, fTube } from '../../core/faceted.js';

export const HS_ELECTRICAL_ASSETS = [
  {
    id: 'hs_panel_breaker_closed',
    module: 'hidden-systems',
    category: 'Electrical & Panels',
    tags: ['breaker', 'panel', 'electrical', 'box'],
    description: 'Surface-mounted steel electrical distribution panel with warning label.',
    build: () => {
      const g = new THREE.Group();
      const box = fBox(0.54, 0.78, 0.18, 0x94a3b8, { seed: 1301, jitter: 0.005 });
      box.position.y = 0.39;
      const door = fBox(0.5, 0.72, 0.025, 0xcbd5e1, { seed: 1302, jitter: 0.004 });
      door.position.set(0, 0.39, 0.095);
      const latch = fBox(0.03, 0.09, 0.02, 0x1e293b, { jitter: 0.001 });
      latch.position.set(0.2, 0.39, 0.11);
      const warn = fBox(0.09, 0.09, 0.008, 0xfacc15, { jitter: 0.001 });
      warn.position.set(0, 0.56, 0.11);
      warn.rotation.z = Math.PI / 4;
      g.add(box, door, latch, warn);
      return g;
    }
  },
  {
    id: 'hs_panel_breaker_open',
    module: 'hidden-systems',
    category: 'Electrical & Panels',
    tags: ['breaker', 'mcb', 'open', 'busbar', 'wiring'],
    description: 'Opened electrical breaker panel exposing main RCD switch, DIN-rail MCB breakers, copper busbar, and color-coded wires.',
    build: () => {
      const g = new THREE.Group();
      const enclosure = fBox(0.56, 0.8, 0.16, 0x64748b, { seed: 1310, jitter: 0.005 });
      enclosure.position.y = 0.4;
      const backplate = fBox(0.48, 0.72, 0.02, 0x1e293b, { jitter: 0.003 });
      backplate.position.set(0, 0.4, 0.075);
      g.add(enclosure, backplate);

      // Two rows of DIN-rail MCB circuit breakers
      [0.54, 0.32].forEach((rowY, rIdx) => {
        for (let i = -3; i <= 3; i++) {
          const mcb = fBox(0.052, 0.14, 0.06, 0xf8fafc, { seed: 1315 + rIdx * 10 + i, jitter: 0.002 });
          mcb.position.set(i * 0.06, rowY, 0.1);
          const toggle = fBox(0.03, 0.022, 0.025, i === 1 && rIdx === 0 ? 0xef4444 : 0x22c55e, { jitter: 0.001 });
          toggle.position.set(i * 0.06, rowY + (i === 1 && rIdx === 0 ? -0.02 : 0.02), 0.135);
          g.add(mcb, toggle);
        }
      });

      // Swung-open steel door on left hinge
      const doorPivot = new THREE.Group();
      doorPivot.position.set(-0.27, 0.4, 0.08);
      doorPivot.rotation.y = -1.85;
      const door = fBox(0.52, 0.74, 0.02, 0xcbd5e1, { seed: 1330, jitter: 0.004 });
      door.position.set(0.26, 0, 0);
      doorPivot.add(door);
      g.add(doorPivot);
      return g;
    }
  },
  {
    id: 'hs_panel_smart_meter',
    module: 'hidden-systems',
    category: 'Electrical & Panels',
    tags: ['smart-meter', 'kwh', 'electricity', 'meter'],
    description: 'Digital smart kilowatt-hour meter with backlit LCD readout.',
    build: () => {
      const g = new THREE.Group();
      const housing = fBox(0.28, 0.38, 0.14, 0xe2e8f0, { seed: 1340, jitter: 0.004 });
      housing.position.y = 0.19;
      const lcd = fBox(0.16, 0.08, 0.015, 0x38bdf8, { jitter: 0.001, emissive: 0x0284c7, emissiveIntensity: 0.45 });
      lcd.position.set(0, 0.25, 0.072);
      g.add(housing, lcd);
      return g;
    }
  },
  {
    id: 'hs_conduit_straight_emt',
    module: 'hidden-systems',
    category: 'Electrical & Panels',
    tags: ['conduit', 'emt', 'electrical', 'pipe'],
    description: '1.5m galvanized steel EMT electrical conduit with mounting straps.',
    build: () => {
      const g = new THREE.Group();
      const tube = fCyl(0.028, 0.028, 1.5, 8, 0xcbd5e1, { seed: 1350, jitter: 0.002, metalness: 0.6 });
      tube.rotation.z = Math.PI / 2;
      tube.position.y = 0.1;
      g.add(tube);
      return g;
    }
  },
  {
    id: 'hs_conduit_bend_90',
    module: 'hidden-systems',
    category: 'Electrical & Panels',
    tags: ['conduit', 'bend', '90-degree', 'electrical'],
    description: 'Factory-swept 90-degree EMT conduit elbow.',
    build: () => {
      const g = new THREE.Group();
      const bend = fTube([[-0.4, 0.1, 0], [-0.12, 0.1, 0], [0.05, 0.27, 0], [0.05, 0.55, 0]], 0.028, 12, 8, 0xcbd5e1, { seed: 1360, jitter: 0.002, metalness: 0.6 });
      g.add(bend);
      return g;
    }
  },
  {
    id: 'hs_junction_box_open',
    module: 'hidden-systems',
    category: 'Electrical & Panels',
    tags: ['junction-box', 'wiring', 'splice', 'electrical'],
    description: 'Open octagonal steel junction box showing live/neutral/ground wire splices.',
    build: () => {
      const g = new THREE.Group();
      const box = fCyl(0.14, 0.14, 0.08, 8, 0x94a3b8, { seed: 1370, jitter: 0.003, metalness: 0.5 });
      box.position.y = 0.04;
      const wireRed = fTube([[-0.06, 0.05, 0], [0, 0.11, 0.02], [0.06, 0.05, 0]], 0.012, 8, 5, 0xdc2626, { jitter: 0.001 });
      const wireBlue = fTube([[0, 0.05, -0.06], [0.02, 0.1, 0], [0, 0.05, 0.06]], 0.012, 8, 5, 0x2563eb, { jitter: 0.001 });
      const wireGreen = fTube([[-0.05, 0.05, -0.04], [0, 0.09, 0], [0.05, 0.05, 0.04]], 0.012, 8, 5, 0x16a34a, { jitter: 0.001 });
      g.add(box, wireRed, wireBlue, wireGreen);
      return g;
    }
  },
  {
    id: 'hs_cable_bundle_armored',
    module: 'hidden-systems',
    category: 'Electrical & Panels',
    tags: ['cable', 'armored', 'copper', 'cutaway'],
    description: 'Stepped cutaway of 3-core SWA armored power cable exposing PVC jacket, steel armor, and stranded copper cores.',
    build: () => {
      const g = new THREE.Group();
      const sheath = fCyl(0.09, 0.09, 0.9, 10, 0x1e293b, { seed: 1380, jitter: 0.004 });
      sheath.rotation.z = Math.PI / 2;
      sheath.position.set(-0.2, 0.12, 0);
      const armor = fCyl(0.072, 0.072, 1.1, 10, 0x94a3b8, { seed: 1381, jitter: 0.003, metalness: 0.6 });
      armor.rotation.z = Math.PI / 2;
      armor.position.set(-0.1, 0.12, 0);
      g.add(sheath, armor);

      const coreConfigs = [
        [0, 0.032, 0xdc2626],
        [0.028, -0.02, 0x2563eb],
        [-0.028, -0.02, 0x16a34a]
      ];
      coreConfigs.forEach(([dy, dz, col], idx) => {
        const ins = fCyl(0.024, 0.024, 1.3, 8, col, { seed: 1382 + idx, jitter: 0.002 });
        ins.rotation.z = Math.PI / 2;
        ins.position.set(0, 0.12 + dy, dz);
        const copper = fCyl(0.014, 0.014, 1.45, 6, 0xf97316, { jitter: 0.001, metalness: 0.65 });
        copper.rotation.z = Math.PI / 2;
        copper.position.set(0.05, 0.12 + dy, dz);
        g.add(ins, copper);
      });
      return g;
    }
  },
  {
    id: 'hs_cable_fiber_optic',
    module: 'hidden-systems',
    category: 'Electrical & Panels',
    tags: ['fiber', 'optic', 'data', 'cutaway'],
    description: 'Cutaway high-density fiber optic trunk revealing yellow aramid strength fibers and glowing glass strands.',
    build: () => {
      const g = new THREE.Group();
      const outer = fCyl(0.075, 0.075, 0.95, 10, 0x0f172a, { seed: 1390, jitter: 0.004 });
      outer.rotation.z = Math.PI / 2;
      outer.position.set(-0.15, 0.1, 0);
      const kevlar = fCyl(0.055, 0.055, 1.15, 8, 0xfacc15, { seed: 1391, jitter: 0.004 });
      kevlar.rotation.z = Math.PI / 2;
      kevlar.position.set(-0.05, 0.1, 0);
      g.add(outer, kevlar);

      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const strand = fCyl(0.009, 0.009, 1.4, 6, 0x38bdf8, {
          jitter: 0.001,
          emissive: 0x06b6d4,
          emissiveIntensity: 0.65
        });
        strand.rotation.z = Math.PI / 2;
        strand.position.set(0.05, 0.1 + Math.cos(a) * 0.022, Math.sin(a) * 0.022);
        g.add(strand);
      }
      return g;
    }
  },
  {
    id: 'hs_transformer_stepdown',
    module: 'hidden-systems',
    category: 'Electrical & Panels',
    tags: ['transformer', 'substation', 'power', 'grid'],
    description: 'Oil-cooled finned step-down utility transformer with high-voltage ceramic bushings.',
    build: () => {
      const g = new THREE.Group();
      const tank = fBox(0.95, 1.1, 0.72, 0x475569, { seed: 1400, jitter: 0.008 });
      tank.position.y = 0.55;
      g.add(tank);
      for (let x = -0.36; x <= 0.36; x += 0.18) {
        const fin = fBox(0.04, 0.85, 0.86, 0x64748b, { jitter: 0.003 });
        fin.position.set(x, 0.55, 0);
        g.add(fin);
      }
      [-0.25, 0, 0.25].forEach((x, idx) => {
        const bushing = fCyl(0.045, 0.06, 0.28, 8, 0x92400e, { seed: 1405 + idx, jitter: 0.002 });
        bushing.position.set(x, 1.24, 0);
        g.add(bushing);
      });
      return g;
    }
  },
  {
    id: 'hs_grounding_rod_clamp',
    module: 'hidden-systems',
    category: 'Electrical & Panels',
    tags: ['grounding', 'earthing', 'copper', 'safety'],
    description: 'Copper-bonded earthing rod driven into earth cutaway with braided ground strap.',
    build: () => {
      const g = new THREE.Group();
      const soil = fBox(0.65, 0.65, 0.65, 0x78350f, { seed: 1410, jitter: 0.018 });
      soil.position.y = 0.325;
      const rod = fCyl(0.022, 0.022, 0.95, 8, 0xea580c, { seed: 1411, jitter: 0.002, metalness: 0.6 });
      rod.position.y = 0.48;
      const clamp = fBox(0.07, 0.06, 0.07, 0xfbbf24, { jitter: 0.002 });
      clamp.position.y = 0.82;
      const wire = fTube([[0, 0.82, 0], [0.18, 0.86, 0.12], [0.35, 0.95, 0.2]], 0.014, 8, 5, 0x16a34a, { jitter: 0.002 });
      g.add(soil, rod, clamp, wire);
      return g;
    }
  }
];
