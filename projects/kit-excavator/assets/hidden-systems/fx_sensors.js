import * as THREE from 'three';
import { fBox, fCyl, fCone, fSphere } from '../../core/faceted.js';

export const HS_FX_SENSOR_ASSETS = [
  {
    id: 'hs_fx_water_flow_pulses',
    module: 'hidden-systems',
    category: 'Flow & Sensors',
    tags: ['fx', 'flow', 'water', 'animation', 'arrows'],
    description: 'Animated sequence of glowing cyan directional water flow pulses.',
    animated: true,
    build: () => {
      const g = new THREE.Group();
      g.name = 'fx_water_flow';
      for (let i = 0; i < 6; i++) {
        const pulse = fCone(0.055, 0.14, 6, 0x38bdf8, {
          seed: 1500 + i,
          jitter: 0.002,
          emissive: 0x0284c7,
          emissiveIntensity: 0.65
        });
        pulse.rotation.z = -Math.PI / 2;
        pulse.position.set(-0.6 + i * 0.24, 0.15, 0);
        g.add(pulse);
      }
      return g;
    }
  },
  {
    id: 'hs_fx_electric_current_pulses',
    module: 'hidden-systems',
    category: 'Flow & Sensors',
    tags: ['fx', 'electricity', 'current', 'pulses', 'animation'],
    description: 'Animated sequence of glowing amber-gold electrical current packets.',
    animated: true,
    build: () => {
      const g = new THREE.Group();
      g.name = 'fx_electric_flow';
      for (let i = 0; i < 7; i++) {
        const spark = fSphere(0.036, 6, 4, 0xfef08a, {
          seed: 1510 + i,
          jitter: 0.003,
          emissive: 0xf59e0b,
          emissiveIntensity: 0.85
        });
        spark.scale.set(1.8, 0.8, 0.8);
        spark.position.set(-0.6 + i * 0.2, 0.15, 0);
        g.add(spark);
      }
      return g;
    }
  },
  {
    id: 'hs_fx_heat_thermal_wave',
    module: 'hidden-systems',
    category: 'Flow & Sensors',
    tags: ['fx', 'heat', 'thermal', 'convection'],
    description: 'Rising warm orange/red thermal convection chevron indicators.',
    animated: true,
    build: () => {
      const g = new THREE.Group();
      for (let i = 0; i < 4; i++) {
        const wave = fCone(0.08, 0.12, 6, 0xf97316, {
          seed: 1520 + i,
          jitter: 0.004,
          emissive: 0xea580c,
          emissiveIntensity: 0.55
        });
        wave.position.set((i - 1.5) * 0.24, 0.15 + (i % 2) * 0.12, 0);
        g.add(wave);
      }
      return g;
    }
  },
  {
    id: 'hs_fx_pressure_arrows',
    module: 'hidden-systems',
    category: 'Flow & Sensors',
    tags: ['fx', 'pressure', 'force', 'arrows'],
    description: '3D faceted force & pressure vector arrows for engineering explainers.',
    build: () => {
      const g = new THREE.Group();
      [-0.25, 0, 0.25].forEach((z, idx) => {
        const shaft = fBox(0.32, 0.04, 0.04, 0xef4444, { seed: 1530 + idx, jitter: 0.002, emissive: 0xdc2626, emissiveIntensity: 0.3 });
        shaft.position.set(-0.08, 0.15, z);
        const head = fCone(0.06, 0.14, 6, 0xef4444, { jitter: 0.002, emissive: 0xdc2626, emissiveIntensity: 0.3 });
        head.rotation.z = -Math.PI / 2;
        head.position.set(0.15, 0.15, z);
        g.add(shaft, head);
      });
      return g;
    }
  },
  {
    id: 'hs_sensor_leak_detector',
    module: 'hidden-systems',
    category: 'Flow & Sensors',
    tags: ['sensor', 'iot', 'leak', 'detector'],
    description: 'Smart IoT pipe/floor moisture & acoustic leak sensor node with status LED.',
    build: () => {
      const g = new THREE.Group();
      const puck = fCyl(0.11, 0.12, 0.06, 8, 0xf8fafc, { seed: 1540, jitter: 0.003 });
      puck.position.y = 0.03;
      const led = fCyl(0.025, 0.025, 0.015, 6, 0x22c55e, { jitter: 0.001, emissive: 0x22c55e, emissiveIntensity: 0.8 });
      led.position.y = 0.065;
      g.add(puck, led);
      return g;
    }
  },
  {
    id: 'hs_hvac_duct_cutaway',
    module: 'hidden-systems',
    category: 'Flow & Sensors',
    tags: ['hvac', 'duct', 'damper', 'airflow', 'cutaway'],
    description: 'Galvanized rectangular HVAC supply duct cutaway revealing internal balancing damper blade.',
    build: () => {
      const g = new THREE.Group();
      const bottom = fBox(1.3, 0.03, 0.55, 0xcbd5e1, { seed: 1550, jitter: 0.004, metalness: 0.45 });
      bottom.position.y = 0.015;
      const back = fBox(1.3, 0.38, 0.03, 0x94a3b8, { seed: 1551, jitter: 0.004, metalness: 0.45 });
      back.position.set(0, 0.2, -0.26);
      const top = fBox(1.3, 0.03, 0.55, 0xcbd5e1, { seed: 1552, jitter: 0.004, metalness: 0.45 });
      top.position.y = 0.39;
      const damper = fBox(0.32, 0.32, 0.02, 0x38bdf8, { seed: 1553, jitter: 0.003 });
      damper.position.set(0, 0.2, 0);
      damper.rotation.y = 0.55;
      g.add(bottom, back, top, damper);
      return g;
    }
  }
];
