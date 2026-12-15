import * as THREE from 'three';
import { fBox, fCyl, fTorus, fTube, fSphere } from '../../core/faceted.js';

export const HS_PIPE_VALVE_ASSETS = [
  {
    id: 'hs_pipe_straight_copper',
    module: 'hidden-systems',
    category: 'Pipes & Valves',
    tags: ['pipe', 'copper', 'water', 'plumbing'],
    description: '1.5m Type-L copper water supply pipe with brass saddle mounting clips.',
    build: () => {
      const g = new THREE.Group();
      const pipe = fCyl(0.055, 0.055, 1.5, 10, 0xea580c, { seed: 1101, jitter: 0.003, metalness: 0.55, roughness: 0.4 });
      pipe.rotation.z = Math.PI / 2;
      pipe.position.y = 0.15;
      g.add(pipe);
      [-0.48, 0.48].forEach((x, idx) => {
        const clamp = fCyl(0.072, 0.072, 0.05, 8, 0xfbbf24, { seed: 1102 + idx, jitter: 0.002 });
        clamp.rotation.z = Math.PI / 2;
        clamp.position.set(x, 0.15, 0);
        const foot = fBox(0.04, 0.12, 0.06, 0x64748b, { jitter: 0.002 });
        foot.position.set(x, 0.06, 0);
        g.add(clamp, foot);
      });
      return g;
    }
  },
  {
    id: 'hs_pipe_straight_pvc',
    module: 'hidden-systems',
    category: 'Pipes & Valves',
    tags: ['pipe', 'pvc', 'drain', 'waste'],
    description: '1.5m Schedule-40 grey PVC waste & vent pipe with bell coupling hub.',
    build: () => {
      const g = new THREE.Group();
      const pipe = fCyl(0.085, 0.085, 1.5, 10, 0xcbd5e1, { seed: 1110, jitter: 0.004 });
      pipe.rotation.z = Math.PI / 2;
      pipe.position.y = 0.15;
      const hub = fCyl(0.102, 0.102, 0.16, 10, 0x94a3b8, { seed: 1111, jitter: 0.003 });
      hub.rotation.z = Math.PI / 2;
      hub.position.set(0.68, 0.15, 0);
      g.add(pipe, hub);
      return g;
    }
  },
  {
    id: 'hs_pipe_straight_steel',
    module: 'hidden-systems',
    category: 'Pipes & Valves',
    tags: ['pipe', 'steel', 'main', 'flange'],
    description: 'Heavy-duty blue epoxy-coated flanged steel water main segment.',
    build: () => {
      const g = new THREE.Group();
      const pipe = fCyl(0.12, 0.12, 1.6, 12, 0x0284c7, { seed: 1120, jitter: 0.005, metalness: 0.35 });
      pipe.rotation.z = Math.PI / 2;
      pipe.position.y = 0.22;
      [-0.78, 0.78].forEach((x, idx) => {
        const flange = fCyl(0.18, 0.18, 0.045, 12, 0x0369a1, { seed: 1121 + idx, jitter: 0.003 });
        flange.rotation.z = Math.PI / 2;
        flange.position.set(x, 0.22, 0);
        g.add(flange);
      });
      g.add(pipe);
      return g;
    }
  },
  {
    id: 'hs_pipe_elbow_90',
    module: 'hidden-systems',
    category: 'Pipes & Valves',
    tags: ['pipe', 'elbow', 'fitting', '90-degree'],
    description: '90-degree flanged pipe elbow bend.',
    build: () => {
      const g = new THREE.Group();
      const bend = fTube([[-0.35, 0.2, 0], [-0.08, 0.2, 0], [0.05, 0.33, 0], [0.05, 0.6, 0]], 0.09, 10, 10, 0x0284c7, { seed: 1130, jitter: 0.004 });
      const f1 = fCyl(0.135, 0.135, 0.04, 10, 0x0369a1, { jitter: 0.002 });
      f1.rotation.z = Math.PI / 2;
      f1.position.set(-0.35, 0.2, 0);
      const f2 = fCyl(0.135, 0.135, 0.04, 10, 0x0369a1, { jitter: 0.002 });
      f2.position.set(0.05, 0.6, 0);
      g.add(bend, f1, f2);
      return g;
    }
  },
  {
    id: 'hs_pipe_tee_junction',
    module: 'hidden-systems',
    category: 'Pipes & Valves',
    tags: ['pipe', 'tee', 'junction', 'splitter'],
    description: 'Three-way flanged T-junction pipe splitter.',
    build: () => {
      const g = new THREE.Group();
      const main = fCyl(0.09, 0.09, 0.85, 10, 0x0284c7, { seed: 1140, jitter: 0.004 });
      main.rotation.z = Math.PI / 2;
      main.position.y = 0.2;
      const branch = fCyl(0.085, 0.085, 0.42, 10, 0x0284c7, { seed: 1141, jitter: 0.004 });
      branch.position.set(0, 0.41, 0);
      [[-0.42, 0.2, 0, Math.PI / 2], [0.42, 0.2, 0, Math.PI / 2], [0, 0.62, 0, 0]].forEach(([x, y, z, rz]) => {
        const fl = fCyl(0.135, 0.135, 0.04, 10, 0x0369a1, { jitter: 0.002 });
        fl.rotation.z = rz;
        fl.position.set(x, y, z);
        g.add(fl);
      });
      g.add(main, branch);
      return g;
    }
  },
  {
    id: 'hs_pipe_cross_manifold',
    module: 'hidden-systems',
    category: 'Pipes & Valves',
    tags: ['pipe', 'cross', 'manifold', '4-way'],
    description: '4-way flanged cross distribution manifold.',
    build: () => {
      const g = new THREE.Group();
      const horiz = fCyl(0.085, 0.085, 0.84, 10, 0x0284c7, { seed: 1150, jitter: 0.004 });
      horiz.rotation.z = Math.PI / 2;
      horiz.position.y = 0.45;
      const vert = fCyl(0.085, 0.085, 0.84, 10, 0x0284c7, { seed: 1151, jitter: 0.004 });
      vert.position.y = 0.45;
      g.add(horiz, vert);
      return g;
    }
  },
  {
    id: 'hs_pipe_u_trap',
    module: 'hidden-systems',
    category: 'Pipes & Valves',
    tags: ['p-trap', 'plumbing', 'drain', 'water-seal'],
    description: 'Under-fixture P-trap drain assembly demonstrating water seal barrier.',
    build: () => {
      const g = new THREE.Group();
      const trap = fTube([
        [-0.25, 0.65, 0],
        [-0.25, 0.22, 0],
        [-0.08, 0.1, 0],
        [0.08, 0.22, 0],
        [0.08, 0.42, 0],
        [0.35, 0.42, 0]
      ], 0.055, 16, 8, 0xe2e8f0, { seed: 1160, jitter: 0.003 });
      g.add(trap);
      return g;
    }
  },
  {
    id: 'hs_pipe_corroded_leak',
    module: 'hidden-systems',
    category: 'Pipes & Valves',
    tags: ['leak', 'burst', 'corroded', 'damage', 'water'],
    description: 'Corroded steel pipe section with ruptured seam and pressurized water spray droplets.',
    animated: true,
    build: () => {
      const g = new THREE.Group();
      const pipe = fCyl(0.09, 0.09, 1.3, 10, 0x78350f, { seed: 1170, jitter: 0.014 });
      pipe.rotation.z = Math.PI / 2;
      pipe.position.y = 0.2;
      const rupture = fBox(0.18, 0.05, 0.08, 0x0f172a, { jitter: 0.004 });
      rupture.position.set(0, 0.28, 0.03);
      g.add(pipe, rupture);

      const sprayGroup = new THREE.Group();
      sprayGroup.name = 'leak_spray';
      for (let i = 0; i < 9; i++) {
        const drop = fSphere(0.022 + (i % 3) * 0.008, 5, 4, 0x38bdf8, {
          seed: 1175 + i,
          jitter: 0.003,
          emissive: 0x0284c7,
          emissiveIntensity: 0.35
        });
        const t = i / 8;
        drop.position.set((t - 0.5) * 0.25, 0.32 + Math.sin(t * Math.PI) * 0.35, 0.05 + t * 0.35);
        sprayGroup.add(drop);
      }
      g.add(sprayGroup);
      return g;
    }
  },
  {
    id: 'hs_pipe_clogged_cutaway',
    module: 'hidden-systems',
    category: 'Pipes & Valves',
    tags: ['clog', 'blockage', 'scale', 'cutaway'],
    description: 'Cutaway drain pipe illustrating mineral scale buildup and flow restriction.',
    build: () => {
      const g = new THREE.Group();
      const outer = fCyl(0.11, 0.11, 1.3, 10, 0x94a3b8, { seed: 1180, jitter: 0.005, transparent: true, opacity: 0.55 });
      outer.rotation.z = Math.PI / 2;
      outer.position.y = 0.2;
      const clog = fSphere(0.095, 7, 5, 0x713f12, { seed: 1181, jitter: 0.018 });
      clog.scale.set(2.4, 0.85, 0.85);
      clog.position.set(0, 0.18, 0);
      g.add(outer, clog);
      return g;
    }
  },
  {
    id: 'hs_pipe_insulated',
    module: 'hidden-systems',
    category: 'Pipes & Valves',
    tags: ['insulated', 'thermal', 'lagging', 'pipe'],
    description: 'Closed-cell elastomeric foam insulated HVAC/hot-water pipe with aluminum bands.',
    build: () => {
      const g = new THREE.Group();
      const core = fCyl(0.045, 0.045, 1.5, 8, 0xea580c, { jitter: 0.002 });
      core.rotation.z = Math.PI / 2;
      core.position.y = 0.18;
      const jacket = fCyl(0.085, 0.085, 1.25, 10, 0x1e293b, { seed: 1190, jitter: 0.005 });
      jacket.rotation.z = Math.PI / 2;
      jacket.position.y = 0.18;
      g.add(core, jacket);
      [-0.4, 0, 0.4].forEach(x => {
        const band = fCyl(0.089, 0.089, 0.03, 10, 0xcbd5e1, { jitter: 0.001 });
        band.rotation.z = Math.PI / 2;
        band.position.set(x, 0.18, 0);
        g.add(band);
      });
      return g;
    }
  },
  {
    id: 'hs_pipe_flex_braided',
    module: 'hidden-systems',
    category: 'Pipes & Valves',
    tags: ['hose', 'flexible', 'braided', 'connector'],
    description: 'Braided stainless-steel flexible appliance supply connector.',
    build: () => {
      const g = new THREE.Group();
      const hose = fTube([[-0.4, 0.15, 0], [-0.15, 0.35, 0.1], [0.15, 0.12, -0.08], [0.4, 0.3, 0]], 0.025, 14, 6, 0xcbd5e1, { seed: 1195, jitter: 0.003, metalness: 0.6 });
      g.add(hose);
      return g;
    }
  },
  {
    id: 'hs_pipe_header_collector',
    module: 'hidden-systems',
    category: 'Pipes & Valves',
    tags: ['manifold', 'collector', 'brass', 'radiant'],
    description: '4-loop brass radiant heating distribution manifold with flow-meter sight glasses.',
    build: () => {
      const g = new THREE.Group();
      const bar = fCyl(0.055, 0.055, 0.9, 8, 0xfbbf24, { seed: 1200, jitter: 0.003, metalness: 0.55 });
      bar.rotation.z = Math.PI / 2;
      bar.position.y = 0.35;
      g.add(bar);
      [-0.3, -0.1, 0.1, 0.3].forEach((x, idx) => {
        const port = fCyl(0.022, 0.022, 0.18, 6, 0xef4444, { seed: 1201 + idx, jitter: 0.002 });
        port.position.set(x, 0.22, 0);
        const sight = fCyl(0.024, 0.024, 0.09, 6, 0x38bdf8, { jitter: 0.001 });
        sight.position.set(x, 0.45, 0);
        g.add(port, sight);
      });
      return g;
    }
  },
  {
    id: 'hs_valve_gate_wheel',
    module: 'hidden-systems',
    category: 'Pipes & Valves',
    tags: ['valve', 'gate', 'handwheel', 'shutoff'],
    description: 'Cast-brass main shutoff gate valve with red spoked handwheel.',
    animated: true,
    build: () => {
      const g = new THREE.Group();
      const body = fCyl(0.095, 0.095, 0.36, 10, 0xd97706, { seed: 1210, jitter: 0.004, metalness: 0.5 });
      body.rotation.z = Math.PI / 2;
      body.position.y = 0.18;
      const bonnet = fCyl(0.055, 0.075, 0.18, 8, 0xb45309, { jitter: 0.003, metalness: 0.5 });
      bonnet.position.y = 0.32;
      const stem = fCyl(0.018, 0.018, 0.14, 6, 0xcbd5e1, { jitter: 0.001 });
      stem.position.y = 0.46;

      const wheelGroup = new THREE.Group();
      wheelGroup.position.y = 0.53;
      wheelGroup.name = 'valve_wheel';
      const rim = fTorus(0.14, 0.02, 6, 10, 0xdc2626, { seed: 1212, jitter: 0.003 });
      rim.rotation.x = Math.PI / 2;
      const spoke1 = fBox(0.26, 0.02, 0.02, 0xdc2626, { jitter: 0.001 });
      const spoke2 = fBox(0.02, 0.02, 0.26, 0xdc2626, { jitter: 0.001 });
      wheelGroup.add(rim, spoke1, spoke2);

      g.add(body, bonnet, stem, wheelGroup);
      return g;
    }
  },
  {
    id: 'hs_valve_ball_lever',
    module: 'hidden-systems',
    category: 'Pipes & Valves',
    tags: ['valve', 'ball-valve', 'lever', 'shutoff'],
    description: 'Quarter-turn brass ball valve with yellow vinyl-coated lever handle.',
    build: () => {
      const g = new THREE.Group();
      const body = fSphere(0.095, 8, 6, 0xfbbf24, { seed: 1220, jitter: 0.004, metalness: 0.5 });
      body.scale.set(1.5, 1, 1);
      body.position.y = 0.16;
      const lever = fBox(0.26, 0.025, 0.04, 0xfacc15, { seed: 1221, jitter: 0.002 });
      lever.position.set(0.08, 0.29, 0);
      g.add(body, lever);
      return g;
    }
  },
  {
    id: 'hs_valve_check_nonreturn',
    module: 'hidden-systems',
    category: 'Pipes & Valves',
    tags: ['valve', 'check', 'non-return', 'backflow'],
    description: 'Spring-loaded one-way check valve preventing reverse water flow.',
    build: () => {
      const g = new THREE.Group();
      const body = fCyl(0.1, 0.1, 0.34, 8, 0xd97706, { seed: 1230, jitter: 0.004, metalness: 0.5 });
      body.rotation.z = Math.PI / 2;
      body.position.y = 0.16;
      const cap = fCyl(0.06, 0.06, 0.08, 6, 0xb45309, { jitter: 0.002 });
      cap.position.set(0, 0.26, 0);
      g.add(body, cap);
      return g;
    }
  },
  {
    id: 'hs_valve_solenoid_auto',
    module: 'hidden-systems',
    category: 'Pipes & Valves',
    tags: ['valve', 'solenoid', 'actuator', 'automation'],
    description: 'Motorized smart solenoid control valve with blue actuator coil.',
    build: () => {
      const g = new THREE.Group();
      const body = fCyl(0.075, 0.075, 0.3, 8, 0xd97706, { seed: 1240, jitter: 0.003 });
      body.rotation.z = Math.PI / 2;
      body.position.y = 0.14;
      const coil = fBox(0.14, 0.16, 0.14, 0x2563eb, { seed: 1241, jitter: 0.004 });
      coil.position.y = 0.29;
      g.add(body, coil);
      return g;
    }
  },
  {
    id: 'hs_pump_centrifugal',
    module: 'hidden-systems',
    category: 'Pipes & Valves',
    tags: ['pump', 'centrifugal', 'booster', 'motor'],
    description: 'Electric centrifugal water booster pump with finned motor housing and volute.',
    build: () => {
      const g = new THREE.Group();
      const skid = fBox(0.65, 0.05, 0.34, 0x1e293b, { seed: 1250, jitter: 0.004 });
      skid.position.y = 0.025;
      const motor = fCyl(0.14, 0.14, 0.36, 10, 0x0284c7, { seed: 1251, jitter: 0.005 });
      motor.rotation.z = Math.PI / 2;
      motor.position.set(-0.1, 0.21, 0);
      const volute = fCyl(0.17, 0.17, 0.14, 10, 0x0369a1, { seed: 1252, jitter: 0.005 });
      volute.rotation.z = Math.PI / 2;
      volute.position.set(0.16, 0.22, 0);
      const outlet = fCyl(0.055, 0.055, 0.18, 8, 0x0369a1, { jitter: 0.002 });
      outlet.position.set(0.16, 0.4, 0);
      g.add(skid, motor, volute, outlet);
      return g;
    }
  },
  {
    id: 'hs_pump_submersible',
    module: 'hidden-systems',
    category: 'Pipes & Valves',
    tags: ['pump', 'submersible', 'sump', 'drainage'],
    description: 'Submersible sump pump with tethered float level switch.',
    build: () => {
      const g = new THREE.Group();
      const body = fCyl(0.14, 0.16, 0.42, 10, 0x16a34a, { seed: 1260, jitter: 0.006 });
      body.position.y = 0.21;
      const floatBall = fSphere(0.06, 6, 5, 0xfacc15, { seed: 1261, jitter: 0.004 });
      floatBall.position.set(0.24, 0.32, 0);
      const cord = fTube([[0.12, 0.28, 0], [0.18, 0.26, 0], [0.24, 0.32, 0]], 0.01, 6, 4, 0x0f172a, { jitter: 0.001 });
      g.add(body, floatBall, cord);
      return g;
    }
  },
  {
    id: 'hs_tank_expansion_pressure',
    module: 'hidden-systems',
    category: 'Pipes & Valves',
    tags: ['tank', 'expansion', 'pressure', 'vessel'],
    description: 'Pressurized diaphragm expansion tank for hydronic & well systems.',
    build: () => {
      const g = new THREE.Group();
      const stand = fCyl(0.2, 0.22, 0.12, 10, 0x1e293b, { jitter: 0.004 });
      stand.position.y = 0.06;
      const tank = fCyl(0.24, 0.24, 0.68, 12, 0x0284c7, { seed: 1270, jitter: 0.008 });
      tank.position.y = 0.46;
      const dome = fSphere(0.24, 12, 6, 0x0284c7, { seed: 1271, jitter: 0.008 });
      dome.scale.set(1, 0.55, 1);
      dome.position.y = 0.8;
      g.add(stand, tank, dome);
      return g;
    }
  },
  {
    id: 'hs_tank_water_heater',
    module: 'hidden-systems',
    category: 'Pipes & Valves',
    tags: ['heater', 'boiler', 'tank', 'hot-water'],
    description: 'Insulated domestic water heater cylinder with top cold/hot risers and T&P relief valve.',
    build: () => {
      const g = new THREE.Group();
      const cylinder = fCyl(0.32, 0.32, 1.35, 12, 0xf1f5f9, { seed: 1280, jitter: 0.008 });
      cylinder.position.y = 0.68;
      const topCap = fCyl(0.325, 0.325, 0.08, 12, 0x334155, { jitter: 0.004 });
      topCap.position.y = 1.36;
      const hotRiser = fCyl(0.025, 0.025, 0.25, 6, 0xef4444, { jitter: 0.002 });
      hotRiser.position.set(-0.1, 1.48, 0);
      const coldRiser = fCyl(0.025, 0.025, 0.25, 6, 0x0284c7, { jitter: 0.002 });
      coldRiser.position.set(0.1, 1.48, 0);
      g.add(cylinder, topCap, hotRiser, coldRiser);
      return g;
    }
  },
  {
    id: 'hs_meter_water_flow',
    module: 'hidden-systems',
    category: 'Pipes & Valves',
    tags: ['meter', 'water-meter', 'flow', 'utility'],
    description: 'Brass residential water utility meter with sealed register dial.',
    build: () => {
      const g = new THREE.Group();
      const body = fCyl(0.075, 0.075, 0.34, 8, 0xd97706, { seed: 1290, jitter: 0.003, metalness: 0.5 });
      body.rotation.z = Math.PI / 2;
      body.position.y = 0.12;
      const dial = fCyl(0.065, 0.065, 0.06, 10, 0xf8fafc, { jitter: 0.002 });
      dial.position.set(0, 0.21, 0);
      const lid = fCyl(0.068, 0.068, 0.02, 10, 0x2563eb, { jitter: 0.002 });
      lid.position.set(-0.06, 0.24, 0);
      lid.rotation.z = 0.5;
      g.add(body, dial, lid);
      return g;
    }
  },
  {
    id: 'hs_gauge_pressure_dial',
    module: 'hidden-systems',
    category: 'Pipes & Valves',
    tags: ['gauge', 'pressure', 'bar', 'psi'],
    description: 'Analog Bourdon-tube pressure gauge with red indicator needle.',
    build: () => {
      const g = new THREE.Group();
      const stem = fCyl(0.02, 0.02, 0.12, 6, 0xfbbf24, { jitter: 0.001 });
      stem.position.y = 0.06;
      const caseMesh = fCyl(0.11, 0.11, 0.05, 12, 0xcbd5e1, { seed: 1295, jitter: 0.003, metalness: 0.5 });
      caseMesh.rotation.x = Math.PI / 2;
      caseMesh.position.y = 0.22;
      const face = fCyl(0.095, 0.095, 0.01, 12, 0xf8fafc, { jitter: 0.001 });
      face.rotation.x = Math.PI / 2;
      face.position.set(0, 0.22, 0.026);
      const needle = fBox(0.012, 0.075, 0.008, 0xdc2626, { jitter: 0.001 });
      needle.position.set(0.015, 0.235, 0.032);
      needle.rotation.z = -0.55;
      g.add(stem, caseMesh, face, needle);
      return g;
    }
  }
];
