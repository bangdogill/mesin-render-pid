import * as THREE from 'three';
import { fBox, fCyl, fCone } from '../../core/faceted.js';

function addWheels(group, positions, radius = 0.36, width = 0.24) {
  positions.forEach(([x, y, z], idx) => {
    const tire = fCyl(radius, radius, width, 10, 0x1e293b, { seed: 700 + idx, jitter: 0.005 });
    tire.rotation.z = Math.PI / 2;
    tire.position.set(x, y, z);
    const rim = fCyl(radius * 0.55, radius * 0.55, width + 0.02, 8, 0xcbd5e1, { jitter: 0.003 });
    rim.rotation.z = Math.PI / 2;
    rim.position.set(x, y, z);
    group.add(tire, rim);
  });
}

export const SHARED_VEHICLE_SITE_ASSETS = [
  {
    id: 'veh_service_van',
    module: '00_shared',
    category: 'Vehicles & Site',
    tags: ['van', 'vehicle', 'maintenance', 'service'],
    description: 'White utility maintenance van with cyan safety stripe and roof ladder rack.',
    build: () => {
      const g = new THREE.Group();
      const chassis = fBox(1.85, 0.35, 4.1, 0x334155, { seed: 710, jitter: 0.01 });
      chassis.position.y = 0.45;
      const body = fBox(1.9, 1.35, 3.1, 0xf8fafc, { seed: 711, jitter: 0.015 });
      body.position.set(0, 1.25, -0.45);
      const cab = fBox(1.84, 1.15, 1.15, 0xf8fafc, { seed: 712, jitter: 0.012 });
      cab.position.set(0, 1.15, 1.45);
      const windshield = fBox(1.66, 0.56, 0.1, 0x0ea5e9, { jitter: 0.004, roughness: 0.2 });
      windshield.rotation.x = -0.32;
      windshield.position.set(0, 1.36, 1.98);
      const stripe = fBox(1.94, 0.16, 4.05, 0x06b6d4, { jitter: 0.004 });
      stripe.position.set(0, 0.88, 0.02);
      const rack = fBox(1.4, 0.08, 2.6, 0x64748b, { jitter: 0.005 });
      rack.position.set(0, 1.98, -0.45);

      g.add(chassis, body, cab, windshield, stripe, rack);
      addWheels(g, [
        [-0.95, 0.36, 1.3],
        [0.95, 0.36, 1.3],
        [-0.95, 0.36, -1.25],
        [0.95, 0.36, -1.25]
      ]);
      return g;
    }
  },
  {
    id: 'veh_pickup_utility',
    module: '00_shared',
    category: 'Vehicles & Site',
    tags: ['truck', 'pickup', 'utility', 'vehicle'],
    description: 'Amber utility flatbed pickup truck with rear toolboxes and beacon.',
    build: () => {
      const g = new THREE.Group();
      const frame = fBox(1.85, 0.32, 4.3, 0x1e293b, { seed: 720, jitter: 0.01 });
      frame.position.y = 0.48;
      const cab = fBox(1.86, 1.15, 1.55, 0xf59e0b, { seed: 721, jitter: 0.012 });
      cab.position.set(0, 1.18, 0.75);
      const hood = fBox(1.82, 0.72, 0.95, 0xf59e0b, { seed: 722, jitter: 0.01 });
      hood.position.set(0, 0.96, 1.85);
      const glass = fBox(1.68, 0.5, 0.08, 0x38bdf8, { jitter: 0.003 });
      glass.rotation.x = -0.25;
      glass.position.set(0, 1.4, 1.5);
      const bed = fBox(1.92, 0.48, 2.1, 0x475569, { seed: 723, jitter: 0.01 });
      bed.position.set(0, 0.85, -1.05);
      const beacon = fCyl(0.09, 0.11, 0.12, 8, 0xf97316, { jitter: 0.002, emissive: 0xf97316, emissiveIntensity: 0.5 });
      beacon.position.set(0, 1.82, 0.75);

      g.add(frame, cab, hood, glass, bed, beacon);
      addWheels(g, [
        [-0.96, 0.38, 1.45],
        [0.96, 0.38, 1.45],
        [-0.96, 0.38, -1.3],
        [0.96, 0.38, -1.3]
      ], 0.38, 0.26);
      return g;
    }
  },
  {
    id: 'prop_traffic_cone',
    module: '00_shared',
    category: 'Vehicles & Site',
    tags: ['cone', 'safety', 'traffic'],
    description: 'Orange PVC safety traffic cone with white reflective collar.',
    build: () => {
      const g = new THREE.Group();
      const base = fBox(0.38, 0.04, 0.38, 0x1e293b, { seed: 730, jitter: 0.004 });
      base.position.y = 0.02;
      const cone = fCone(0.15, 0.62, 8, 0xf97316, { seed: 731, jitter: 0.005 });
      cone.position.y = 0.34;
      const stripe = fCyl(0.072, 0.105, 0.14, 8, 0xf8fafc, { jitter: 0.003 });
      stripe.position.y = 0.38;
      g.add(base, cone, stripe);
      return g;
    }
  },
  {
    id: 'prop_barricade_sawhorse',
    module: '00_shared',
    category: 'Vehicles & Site',
    tags: ['barricade', 'hazard', 'fence'],
    description: 'Striped orange & white safety barricade with dual blinking beacons.',
    build: () => {
      const g = new THREE.Group();
      [-0.65, 0.65].forEach((x, idx) => {
        const leg1 = fBox(0.06, 0.92, 0.06, 0xcbd5e1, { seed: 740 + idx, jitter: 0.004 });
        leg1.position.set(x, 0.45, -0.14);
        leg1.rotation.x = 0.26;
        const leg2 = fBox(0.06, 0.92, 0.06, 0xcbd5e1, { seed: 742 + idx, jitter: 0.004 });
        leg2.position.set(x, 0.45, 0.14);
        leg2.rotation.x = -0.26;
        g.add(leg1, leg2);
      });
      const boardTop = fBox(1.55, 0.22, 0.05, 0xf97316, { seed: 745, jitter: 0.005 });
      boardTop.position.y = 0.78;
      const boardMid = fBox(1.55, 0.18, 0.05, 0xf8fafc, { seed: 746, jitter: 0.005 });
      boardMid.position.y = 0.52;
      const lamp = fCyl(0.06, 0.06, 0.08, 8, 0xfbbf24, { jitter: 0.002, emissive: 0xf59e0b, emissiveIntensity: 0.5 });
      lamp.position.set(-0.55, 0.94, 0);
      g.add(boardTop, boardMid, lamp);
      return g;
    }
  },
  {
    id: 'prop_work_tripod_light',
    module: '00_shared',
    category: 'Vehicles & Site',
    tags: ['light', 'tripod', 'worklight', 'floodlight'],
    description: 'Telescoping yellow tripod LED site floodlight.',
    build: () => {
      const g = new THREE.Group();
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        const leg = fBox(0.04, 0.72, 0.04, 0x1e293b, { jitter: 0.003 });
        leg.position.set(Math.cos(a) * 0.22, 0.32, Math.sin(a) * 0.22);
        leg.rotation.z = -Math.cos(a) * 0.45;
        leg.rotation.x = Math.sin(a) * 0.45;
        g.add(leg);
      }
      const mast = fCyl(0.025, 0.03, 1.35, 6, 0xfacc15, { jitter: 0.003 });
      mast.position.y = 1.1;
      const crossbar = fBox(0.55, 0.05, 0.05, 0x1e293b, { jitter: 0.002 });
      crossbar.position.y = 1.78;
      [-0.2, 0.2].forEach((x, idx) => {
        const housing = fBox(0.22, 0.16, 0.1, 0xfacc15, { seed: 750 + idx, jitter: 0.003 });
        housing.position.set(x, 1.9, 0);
        const face = fBox(0.18, 0.12, 0.02, 0xfef9c3, { jitter: 0.001, emissive: 0xfef08a, emissiveIntensity: 0.8 });
        face.position.set(x, 1.9, 0.05);
        g.add(housing, face);
      });
      g.add(mast, crossbar);
      return g;
    }
  },
  {
    id: 'prop_street_lamp',
    module: '00_shared',
    category: 'Vehicles & Site',
    tags: ['streetlight', 'lamp', 'urban'],
    description: 'Municipal galvanized steel street lamp with LED luminaire arm.',
    build: () => {
      const g = new THREE.Group();
      const base = fCyl(0.18, 0.22, 0.45, 8, 0x334155, { jitter: 0.005 });
      base.position.y = 0.225;
      const pole = fCyl(0.06, 0.1, 4.6, 8, 0x64748b, { seed: 760, jitter: 0.008 });
      pole.position.y = 2.5;
      const arm = fBox(0.08, 0.08, 1.15, 0x64748b, { jitter: 0.004 });
      arm.position.set(0, 4.78, 0.5);
      const head = fBox(0.24, 0.08, 0.42, 0x334155, { jitter: 0.004 });
      head.position.set(0, 4.76, 0.98);
      const emitter = fBox(0.18, 0.02, 0.34, 0xfef9c3, { jitter: 0.001, emissive: 0xfde047, emissiveIntensity: 0.6 });
      emitter.position.set(0, 4.71, 0.98);
      g.add(base, pole, arm, head, emitter);
      return g;
    }
  },
  {
    id: 'prop_chainlink_fence',
    module: '00_shared',
    category: 'Vehicles & Site',
    tags: ['fence', 'perimeter', 'security'],
    description: '2.4m galvanized steel perimeter fence panel with concrete footing blocks.',
    build: () => {
      const g = new THREE.Group();
      [-1.15, 1.15].forEach((x, idx) => {
        const block = fBox(0.26, 0.16, 0.42, 0x94a3b8, { seed: 770 + idx, jitter: 0.006 });
        block.position.set(x, 0.08, 0);
        const post = fCyl(0.03, 0.03, 1.9, 6, 0xcbd5e1, { jitter: 0.003 });
        post.position.set(x, 1.0, 0);
        g.add(block, post);
      });
      const topRail = fCyl(0.025, 0.025, 2.3, 6, 0xcbd5e1, { jitter: 0.003 });
      topRail.rotation.z = Math.PI / 2;
      topRail.position.y = 1.9;
      const botRail = topRail.clone();
      botRail.position.y = 0.25;
      const meshPanel = fBox(2.24, 1.6, 0.015, 0x94a3b8, { jitter: 0.004, transparent: true, opacity: 0.45 });
      meshPanel.position.y = 1.08;
      g.add(topRail, botRail, meshPanel);
      return g;
    }
  },
  {
    id: 'prop_warning_sign_tripod',
    module: '00_shared',
    category: 'Vehicles & Site',
    tags: ['sign', 'warning', 'caution', 'a-frame'],
    description: 'Yellow folding A-frame caution sign.',
    build: () => {
      const g = new THREE.Group();
      const front = fBox(0.36, 0.68, 0.025, 0xfacc15, { seed: 780, jitter: 0.003 });
      front.position.set(0, 0.33, 0.12);
      front.rotation.x = -0.22;
      const back = fBox(0.36, 0.68, 0.025, 0xeab308, { seed: 781, jitter: 0.003 });
      back.position.set(0, 0.33, -0.12);
      back.rotation.x = 0.22;
      const mark = fBox(0.16, 0.16, 0.03, 0x0f172a, { jitter: 0.001 });
      mark.position.set(0, 0.38, 0.13);
      mark.rotation.set(-0.22, 0, Math.PI / 4);
      g.add(front, back, mark);
      return g;
    }
  },
  {
    id: 'prop_generator_portable',
    module: '00_shared',
    category: 'Vehicles & Site',
    tags: ['generator', 'power', 'engine'],
    description: 'Tubular-frame portable petrol/diesel site generator.',
    build: () => {
      const g = new THREE.Group();
      const engine = fBox(0.56, 0.42, 0.38, 0xdc2626, { seed: 790, jitter: 0.008 });
      engine.position.y = 0.28;
      const tank = fBox(0.52, 0.12, 0.36, 0x1e293b, { seed: 791, jitter: 0.005 });
      tank.position.y = 0.54;
      const panel = fBox(0.22, 0.32, 0.04, 0xcbd5e1, { jitter: 0.002 });
      panel.position.set(0.28, 0.3, 0);
      panel.rotation.y = Math.PI / 2;
      g.add(engine, tank, panel);
      return g;
    }
  },
  {
    id: 'prop_cable_ramp',
    module: '00_shared',
    category: 'Vehicles & Site',
    tags: ['cable', 'ramp', 'protector', 'safety'],
    description: '2-channel heavy-duty yellow/black floor cable protector ramp.',
    build: () => {
      const g = new THREE.Group();
      const base = fBox(1.0, 0.07, 0.44, 0x1e293b, { seed: 795, jitter: 0.004 });
      base.position.y = 0.035;
      const lid = fBox(0.98, 0.03, 0.24, 0xfacc15, { seed: 796, jitter: 0.003 });
      lid.position.y = 0.075;
      g.add(base, lid);
      return g;
    }
  },
  {
    id: 'prop_pallet_wood',
    module: '00_shared',
    category: 'Vehicles & Site',
    tags: ['pallet', 'wood', 'cargo', 'warehouse'],
    description: 'Standard Euro wooden shipping pallet.',
    build: () => {
      const g = new THREE.Group();
      for (let z = -0.4; z <= 0.4; z += 0.4) {
        const runner = fBox(1.2, 0.1, 0.1, 0x92400e, { seed: 800, jitter: 0.005 });
        runner.position.set(0, 0.05, z);
        g.add(runner);
      }
      for (let i = -2; i <= 2; i++) {
        const plank = fBox(1.2, 0.03, 0.14, 0xb45309, { seed: 805 + i, jitter: 0.004 });
        plank.position.set(0, 0.115, i * 0.21);
        g.add(plank);
      }
      return g;
    }
  },
  {
    id: 'prop_walkie_talkie',
    module: '00_shared',
    category: 'Tools & Equipment',
    tags: ['radio', 'walkie', 'comms'],
    description: 'Two-way rugged field transceiver radio with whip antenna.',
    build: () => {
      const g = new THREE.Group();
      const body = fBox(0.08, 0.18, 0.045, 0x1e293b, { seed: 810, jitter: 0.002 });
      body.position.y = 0.09;
      const antenna = fCyl(0.007, 0.012, 0.18, 6, 0x0f172a, { jitter: 0.001 });
      antenna.position.set(-0.025, 0.26, 0);
      const led = fBox(0.02, 0.015, 0.01, 0x22c55e, { jitter: 0.001, emissive: 0x22c55e, emissiveIntensity: 0.6 });
      led.position.set(0.02, 0.16, 0.024);
      g.add(body, antenna, led);
      return g;
    }
  }
];
