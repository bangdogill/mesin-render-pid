import * as THREE from 'three';
import { fBox, fCyl, fTorus } from '../../core/faceted.js';

export const SHARED_TOOL_ASSETS = [
  {
    id: 'prop_tool_case',
    module: '00_shared',
    category: 'Tools & Equipment',
    tags: ['case', 'toolbox', 'technician', 'equipment'],
    description: 'Rugged yellow & charcoal diagnostic equipment case with latches and handle.',
    build: () => {
      const g = new THREE.Group();
      const body = fBox(0.56, 0.36, 0.24, 0xeab308, { seed: 501, jitter: 0.006 });
      body.position.y = 0.18;
      g.add(body);

      const lidSeam = fBox(0.575, 0.03, 0.255, 0x1e293b, { seed: 502, jitter: 0.002 });
      lidSeam.position.y = 0.25;
      g.add(lidSeam);

      [-0.18, 0.18].forEach((x, idx) => {
        const latch = fBox(0.05, 0.08, 0.03, 0x0f172a, { seed: 503 + idx, jitter: 0.002 });
        latch.position.set(x, 0.25, 0.125);
        g.add(latch);
      });

      const handleBar = fBox(0.18, 0.03, 0.04, 0x1e293b, { seed: 505, jitter: 0.002 });
      handleBar.position.y = 0.41;
      const postL = fBox(0.03, 0.05, 0.04, 0x1e293b, { jitter: 0.002 });
      postL.position.set(-0.075, 0.38, 0);
      const postR = postL.clone();
      postR.position.x = 0.075;
      g.add(handleBar, postL, postR);
      return g;
    }
  },
  {
    id: 'prop_tool_case_open',
    module: '00_shared',
    category: 'Tools & Equipment',
    tags: ['case', 'open', 'foam', 'tools'],
    description: 'Opened diagnostic equipment case displaying protective foam insert and tools.',
    build: () => {
      const g = new THREE.Group();
      const base = fBox(0.56, 0.22, 0.26, 0xeab308, { seed: 510, jitter: 0.006 });
      base.position.y = 0.11;
      const foam = fBox(0.51, 0.04, 0.22, 0x1e293b, { seed: 511, jitter: 0.003 });
      foam.position.y = 0.21;
      const tool1 = fBox(0.18, 0.03, 0.08, 0x06b6d4, { jitter: 0.002 });
      tool1.position.set(-0.12, 0.23, 0);
      const tool2 = fBox(0.2, 0.03, 0.05, 0x94a3b8, { jitter: 0.002 });
      tool2.position.set(0.12, 0.23, 0.02);

      const lidPivot = new THREE.Group();
      lidPivot.position.set(0, 0.22, -0.13);
      lidPivot.rotation.x = -1.75;
      const lid = fBox(0.56, 0.12, 0.26, 0xeab308, { seed: 512, jitter: 0.006 });
      lid.position.set(0, 0.06, 0.13);
      lidPivot.add(lid);

      g.add(base, foam, tool1, tool2, lidPivot);
      return g;
    }
  },
  {
    id: 'prop_pipe_wrench',
    module: '00_shared',
    category: 'Tools & Equipment',
    tags: ['wrench', 'plumbing', 'tool'],
    description: 'Heavy-duty red cast-iron pipe wrench with serrated steel jaws.',
    build: () => {
      const g = new THREE.Group();
      const handle = fBox(0.055, 0.44, 0.03, 0xdc2626, { seed: 520, jitter: 0.003 });
      handle.position.y = 0.22;
      const fixedJaw = fBox(0.11, 0.06, 0.035, 0x94a3b8, { seed: 521, jitter: 0.003, metalness: 0.5 });
      fixedJaw.position.set(0.025, 0.44, 0);
      const hookJaw = fBox(0.12, 0.05, 0.035, 0x64748b, { seed: 522, jitter: 0.003, metalness: 0.5 });
      hookJaw.position.set(0.03, 0.52, 0);
      const nut = fCyl(0.028, 0.028, 0.04, 6, 0xfbbf24, { jitter: 0.001 });
      nut.position.set(0, 0.47, 0);
      g.add(handle, fixedJaw, hookJaw, nut);
      return g;
    }
  },
  {
    id: 'prop_multimeter',
    module: '00_shared',
    category: 'Tools & Equipment',
    tags: ['multimeter', 'electrical', 'meter', 'diagnostic'],
    description: 'Digital electrical multimeter with rotary dial and red/black test leads.',
    build: () => {
      const g = new THREE.Group();
      const holster = fBox(0.14, 0.24, 0.05, 0xf97316, { seed: 530, jitter: 0.003 });
      holster.position.y = 0.12;
      const lcd = fBox(0.09, 0.06, 0.01, 0xa7f3d0, { jitter: 0.001, emissive: 0x10b981, emissiveIntensity: 0.25 });
      lcd.position.set(0, 0.18, 0.026);
      const dial = fCyl(0.035, 0.035, 0.02, 8, 0x1e293b, { jitter: 0.001 });
      dial.rotation.x = Math.PI / 2;
      dial.position.set(0, 0.1, 0.028);
      g.add(holster, lcd, dial);
      return g;
    }
  },
  {
    id: 'prop_cordless_drill',
    module: '00_shared',
    category: 'Tools & Equipment',
    tags: ['drill', 'powertool', 'construction'],
    description: 'Compact 18V cordless impact drill with battery pack and chuck.',
    build: () => {
      const g = new THREE.Group();
      const battery = fBox(0.09, 0.06, 0.12, 0x1e293b, { seed: 540, jitter: 0.002 });
      battery.position.y = 0.03;
      const grip = fBox(0.055, 0.15, 0.065, 0xfacc15, { seed: 541, jitter: 0.003 });
      grip.position.set(0, 0.12, -0.01);
      grip.rotation.x = 0.2;
      const motor = fCyl(0.048, 0.048, 0.2, 8, 0xfacc15, { seed: 542, jitter: 0.003 });
      motor.rotation.x = Math.PI / 2;
      motor.position.set(0, 0.21, 0.02);
      const chuck = fCyl(0.025, 0.035, 0.07, 8, 0x334155, { jitter: 0.002, metalness: 0.5 });
      chuck.rotation.x = Math.PI / 2;
      chuck.position.set(0, 0.21, 0.15);
      g.add(battery, grip, motor, chuck);
      return g;
    }
  },
  {
    id: 'prop_clipboard_tablet',
    module: '00_shared',
    category: 'Tools & Equipment',
    tags: ['tablet', 'blueprint', 'diagnostic'],
    description: 'Ruggedized field diagnostic tablet showing live schematic display.',
    build: () => {
      const g = new THREE.Group();
      const frame = fBox(0.28, 0.36, 0.025, 0x1e293b, { seed: 550, jitter: 0.002 });
      frame.position.y = 0.18;
      const screen = fBox(0.23, 0.29, 0.008, 0x0ea5e9, { jitter: 0.001, emissive: 0x0284c7, emissiveIntensity: 0.4 });
      screen.position.set(0, 0.18, 0.013);
      g.add(frame, screen);
      return g;
    }
  },
  {
    id: 'prop_flashlight_work',
    module: '00_shared',
    category: 'Tools & Equipment',
    tags: ['lantern', 'flashlight', 'light'],
    description: 'Heavy-duty rectangular LED inspection lantern.',
    build: () => {
      const g = new THREE.Group();
      const body = fBox(0.14, 0.16, 0.24, 0xf97316, { seed: 560, jitter: 0.004 });
      body.position.y = 0.08;
      const bezel = fCyl(0.065, 0.06, 0.05, 8, 0x1e293b, { jitter: 0.002 });
      bezel.rotation.x = Math.PI / 2;
      bezel.position.set(0, 0.09, 0.13);
      const lens = fCyl(0.055, 0.055, 0.01, 8, 0xfef9c3, { jitter: 0.001, emissive: 0xfef08a, emissiveIntensity: 0.7 });
      lens.rotation.x = Math.PI / 2;
      lens.position.set(0, 0.09, 0.155);
      const handle = fBox(0.04, 0.05, 0.18, 0x1e293b, { jitter: 0.002 });
      handle.position.set(0, 0.18, -0.01);
      g.add(body, bezel, lens, handle);
      return g;
    }
  },
  {
    id: 'prop_toolbox_red',
    module: '00_shared',
    category: 'Tools & Equipment',
    tags: ['toolbox', 'metal', 'storage'],
    description: 'Classic red steel gabled mechanic toolbox with chrome handle.',
    build: () => {
      const g = new THREE.Group();
      const base = fBox(0.52, 0.2, 0.24, 0xdc2626, { seed: 570, jitter: 0.005 });
      base.position.y = 0.1;
      const top = fCyl(0.11, 0.15, 0.52, 4, 0xb91c1c, { seed: 571, jitter: 0.004 });
      top.rotation.z = Math.PI / 2;
      top.rotation.x = Math.PI / 4;
      top.position.y = 0.24;
      const handle = fTorus(0.06, 0.012, 5, 8, 0xcbd5e1, { jitter: 0.001 });
      handle.position.y = 0.33;
      g.add(base, top, handle);
      return g;
    }
  }
];
