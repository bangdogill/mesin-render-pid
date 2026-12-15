import { buildCharacterRig, applyCharacterAction } from '../../core/rig.js';
import { fBox } from '../../core/faceted.js';

export const SHARED_CHARACTER_ASSETS = [
  {
    id: 'char_maintenance_tech',
    module: '00_shared',
    category: 'Characters',
    tags: ['character', 'technician', 'maintenance', 'rig', 'visor'],
    description: 'Maintenance Technician in white insulated jumpsuit, cyan visor helmet, and utility belt.',
    animated: true,
    build: () => {
      const rig = buildCharacterRig({
        suitColor: 0xf8fafc,
        secondaryColor: 0x334155,
        accentColor: 0x06b6d4,
        headgear: 'visor_helmet',
        helmetColor: 0xf1f5f9,
        visorColor: 0x06b6d4,
        backpack: true,
        toolBelt: true,
        seed: 101
      });
      applyCharacterAction(rig, 'idle_breathe', 0);
      return rig;
    }
  },
  {
    id: 'char_maintenance_tech_inspect',
    module: '00_shared',
    category: 'Characters',
    tags: ['character', 'technician', 'scanner', 'inspect'],
    description: 'Maintenance Technician in active diagnostic inspection pose holding field scanner.',
    animated: true,
    build: () => {
      const rig = buildCharacterRig({
        suitColor: 0xf8fafc,
        secondaryColor: 0x334155,
        accentColor: 0x22d3ee,
        headgear: 'visor_helmet',
        helmetColor: 0xf1f5f9,
        visorColor: 0x22d3ee,
        backpack: true,
        toolBelt: true,
        seed: 102
      });
      const scanner = fBox(0.11, 0.16, 0.03, 0x0f172a, { jitter: 0.002 });
      const screen = fBox(0.08, 0.1, 0.035, 0x38bdf8, { jitter: 0.001, emissive: 0x38bdf8, emissiveIntensity: 0.5 });
      scanner.add(screen);
      rig.userData.joints.socketL.add(scanner);
      applyCharacterAction(rig, 'inspect_point', 0.4);
      return rig;
    }
  },
  {
    id: 'char_construction_worker',
    module: '00_shared',
    category: 'Characters',
    tags: ['character', 'construction', 'worker', 'hardhat', 'rig'],
    description: 'Construction Worker with high-visibility safety vest, yellow hard hat, and heavy boots.',
    animated: true,
    build: () => {
      const rig = buildCharacterRig({
        suitColor: 0x2563eb,
        secondaryColor: 0xf97316,
        accentColor: 0xfef08a,
        headgear: 'hard_hat',
        helmetColor: 0xfacc15,
        backpack: false,
        toolBelt: true,
        seed: 201
      });
      applyCharacterAction(rig, 'idle_breathe', 0.2);
      return rig;
    }
  },
  {
    id: 'char_construction_worker_carry',
    module: '00_shared',
    category: 'Characters',
    tags: ['character', 'construction', 'carry', 'timber'],
    description: 'Construction Worker carrying structural timber beam.',
    animated: true,
    build: () => {
      const rig = buildCharacterRig({
        suitColor: 0x2563eb,
        secondaryColor: 0xf97316,
        accentColor: 0xfef08a,
        headgear: 'hard_hat',
        helmetColor: 0xfacc15,
        toolBelt: true,
        seed: 202
      });
      const beam = fBox(1.1, 0.12, 0.14, 0xb45309, { jitter: 0.008, seed: 209 });
      beam.position.set(0, 1.12, 0.24);
      rig.add(beam);
      applyCharacterAction(rig, 'carry_box', 0.3);
      return rig;
    }
  },
  {
    id: 'char_factory_worker',
    module: '00_shared',
    category: 'Characters',
    tags: ['character', 'factory', 'engineer', 'goggles', 'rig'],
    description: 'Factory Technician in navy coveralls, safety goggles, and protective cap.',
    animated: true,
    build: () => {
      const rig = buildCharacterRig({
        suitColor: 0x1e3a8a,
        secondaryColor: 0x475569,
        accentColor: 0xf59e0b,
        headgear: 'goggles_cap',
        helmetColor: 0x1e40af,
        visorColor: 0x38bdf8,
        toolBelt: true,
        seed: 301
      });
      applyCharacterAction(rig, 'idle_breathe', 0.5);
      return rig;
    }
  },
  {
    id: 'char_factory_worker_wrench',
    module: '00_shared',
    category: 'Characters',
    tags: ['character', 'factory', 'wrench', 'repair'],
    description: 'Factory Technician crouched in mechanical adjustment pose.',
    animated: true,
    build: () => {
      const rig = buildCharacterRig({
        suitColor: 0x1e3a8a,
        secondaryColor: 0x475569,
        accentColor: 0xf59e0b,
        headgear: 'goggles_cap',
        helmetColor: 0x1e40af,
        visorColor: 0x38bdf8,
        toolBelt: true,
        seed: 302
      });
      const wrench = fBox(0.05, 0.34, 0.03, 0x94a3b8, { jitter: 0.003 });
      wrench.position.set(0, -0.1, 0.06);
      rig.userData.joints.socketR.add(wrench);
      applyCharacterAction(rig, 'wrench_work', 0.2);
      return rig;
    }
  },
  {
    id: 'char_villager_civilian',
    module: '00_shared',
    category: 'Characters',
    tags: ['character', 'villager', 'civilian', 'npc', 'rig'],
    description: 'Villager Resident in warm olive utility jacket and casual trousers.',
    animated: true,
    build: () => {
      const rig = buildCharacterRig({
        suitColor: 0x4d7c0f,
        secondaryColor: 0x78350f,
        accentColor: 0xfbbf24,
        headgear: 'hair_short',
        backpack: true,
        toolBelt: false,
        seed: 401
      });
      applyCharacterAction(rig, 'idle_breathe', 0.7);
      return rig;
    }
  },
  {
    id: 'char_villager_elder',
    module: '00_shared',
    category: 'Characters',
    tags: ['character', 'villager', 'elder', 'shopkeeper', 'rig'],
    description: 'Villager Shopkeeper / Elder variant in burgundy vest and grey hair.',
    animated: true,
    build: () => {
      const rig = buildCharacterRig({
        suitColor: 0x9f1239,
        secondaryColor: 0x475569,
        accentColor: 0xfde68a,
        headgear: 'elder_cap',
        backpack: false,
        toolBelt: false,
        seed: 402
      });
      applyCharacterAction(rig, 'idle_breathe', 0.9);
      return rig;
    }
  }
];
