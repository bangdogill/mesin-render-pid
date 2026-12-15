import * as THREE from 'three';
import { fBox, fCyl } from '../../core/faceted.js';

export const HS_CUTAWAY_ASSETS = [
  {
    id: 'hs_wall_cutaway_drywall',
    module: 'hidden-systems',
    category: 'Cutaways',
    tags: ['wall', 'cutaway', 'studs', 'insulation', 'drywall'],
    description: 'Residential/commercial wall cross-section revealing timber studs, pink fiberglass insulation, concealed copper pipes, and electrical conduit.',
    build: () => {
      const g = new THREE.Group();
      // Left finished plasterboard section
      const finishLeft = fBox(0.85, 2.2, 0.22, 0xf1f5f9, { seed: 1001, jitter: 0.008 });
      finishLeft.position.set(-0.82, 1.1, 0);
      g.add(finishLeft);

      // Rear backing board
      const backBoard = fBox(2.5, 2.2, 0.04, 0xe2e8f0, { seed: 1002, jitter: 0.006 });
      backBoard.position.set(0, 1.1, -0.09);
      g.add(backBoard);

      // Top & bottom plates
      const solePlate = fBox(2.5, 0.08, 0.16, 0xb45309, { seed: 1003, jitter: 0.005 });
      solePlate.position.set(0, 0.04, 0);
      const topPlate = solePlate.clone();
      topPlate.position.y = 2.16;
      g.add(solePlate, topPlate);

      // Exposed timber studs
      [-0.35, 0.25, 0.85, 1.2].forEach((x, idx) => {
        const stud = fBox(0.07, 2.04, 0.15, 0xd97706, { seed: 1010 + idx, jitter: 0.006 });
        stud.position.set(x, 1.1, 0);
        g.add(stud);
      });

      // Insulation batt in first bay
      const batt = fBox(0.52, 1.98, 0.11, 0xf472b6, { seed: 1020, jitter: 0.015 });
      batt.position.set(-0.05, 1.1, -0.02);
      g.add(batt);

      // Concealed vertical copper riser & electrical conduit
      const pipe = fCyl(0.024, 0.024, 2.1, 8, 0xea580c, { seed: 1021, jitter: 0.003, metalness: 0.45 });
      pipe.position.set(0.52, 1.1, 0.02);
      const conduit = fCyl(0.018, 0.018, 2.1, 6, 0x94a3b8, { seed: 1022, jitter: 0.003, metalness: 0.5 });
      conduit.position.set(1.02, 1.1, 0.02);
      g.add(pipe, conduit);

      return g;
    }
  },
  {
    id: 'hs_wall_cutaway_brick',
    module: 'hidden-systems',
    category: 'Cutaways',
    tags: ['brick', 'masonry', 'wall', 'cutaway'],
    description: 'Double-leaf brick masonry wall cutaway showing air cavity, steel wall ties, and chased PVC conduit.',
    build: () => {
      const g = new THREE.Group();
      const base = fBox(2.2, 0.16, 0.36, 0x64748b, { seed: 1030, jitter: 0.008 });
      base.position.y = 0.08;
      g.add(base);

      // Back masonry wall
      const backWall = fBox(2.1, 1.9, 0.12, 0xb91c1c, { seed: 1031, jitter: 0.015, segments: [6, 6, 1] });
      backWall.position.set(0, 1.1, -0.09);
      g.add(backWall);

      // Front cutaway brick leaf (stepped)
      const frontLeft = fBox(0.95, 1.9, 0.12, 0xdc2626, { seed: 1032, jitter: 0.015, segments: [3, 6, 1] });
      frontLeft.position.set(-0.55, 1.1, 0.1);
      const frontLow = fBox(1.1, 0.75, 0.12, 0xdc2626, { seed: 1033, jitter: 0.015, segments: [3, 3, 1] });
      frontLow.position.set(0.48, 0.52, 0.1);
      g.add(frontLeft, frontLow);

      // Cavity chased pipe
      const pipe = fCyl(0.03, 0.03, 1.85, 8, 0x0284c7, { seed: 1034, jitter: 0.004 });
      pipe.position.set(0.45, 1.08, 0.01);
      g.add(pipe);
      return g;
    }
  },
  {
    id: 'hs_floor_slab_cutaway',
    module: 'hidden-systems',
    category: 'Cutaways',
    tags: ['floor', 'radiant', 'slab', 'cutaway', 'underfloor'],
    description: 'Multi-layer floor cutaway exposing concrete subfloor, rigid foam insulation, PEX radiant heating loops, and tile finish.',
    build: () => {
      const g = new THREE.Group();
      const concrete = fBox(2.2, 0.16, 2.2, 0x64748b, { seed: 1040, jitter: 0.012 });
      concrete.position.y = 0.08;
      const foam = fBox(2.0, 0.08, 2.0, 0x38bdf8, { seed: 1041, jitter: 0.006 });
      foam.position.set(-0.08, 0.2, -0.08);
      const screed = fBox(1.15, 0.08, 1.95, 0x94a3b8, { seed: 1042, jitter: 0.006 });
      screed.position.set(-0.48, 0.28, -0.08);
      const tile = fBox(0.85, 0.03, 1.85, 0xf8fafc, { seed: 1043, jitter: 0.004 });
      tile.position.set(-0.62, 0.335, -0.08);
      g.add(concrete, foam, screed, tile);

      // Exposed PEX heating pipes on right side
      [0.25, 0.5, 0.75].forEach((x, idx) => {
        const pex = fCyl(0.018, 0.018, 1.75, 8, 0xef4444, { seed: 1045 + idx, jitter: 0.003 });
        pex.rotation.x = Math.PI / 2;
        pex.position.set(x, 0.26, 0);
        g.add(pex);
      });
      return g;
    }
  },
  {
    id: 'hs_trench_cutaway_soil',
    module: 'hidden-systems',
    category: 'Cutaways',
    tags: ['trench', 'underground', 'soil', 'earth', 'cutaway'],
    description: 'Stratified underground utility trench cutaway with grass turf, topsoil, clay, gravel bed, and buried water/power mains.',
    build: () => {
      const g = new THREE.Group();
      // Left & right earth banks with geological strata
      [-1.15, 1.15].forEach((x, sideIdx) => {
        const clay = fBox(1.1, 0.75, 2.4, 0x78350f, { seed: 1050 + sideIdx, jitter: 0.025 });
        clay.position.set(x, 0.375, 0);
        const topsoil = fBox(1.1, 0.38, 2.4, 0x92400e, { seed: 1052 + sideIdx, jitter: 0.02 });
        topsoil.position.set(x, 0.94, 0);
        const turf = fBox(1.12, 0.12, 2.42, 0x65a30d, { seed: 1054 + sideIdx, jitter: 0.015 });
        turf.position.set(x, 1.19, 0);
        g.add(clay, topsoil, turf);
      });

      // Gravel bedding in trench floor
      const gravel = fBox(1.2, 0.22, 2.4, 0x94a3b8, { seed: 1056, jitter: 0.02, segments: [4, 1, 6] });
      gravel.position.set(0, 0.11, 0);
      g.add(gravel);

      // Buried blue water main & red armored power duct
      const waterMain = fCyl(0.11, 0.11, 2.45, 10, 0x0284c7, { seed: 1057, jitter: 0.005 });
      waterMain.rotation.x = Math.PI / 2;
      waterMain.position.set(-0.22, 0.32, 0);

      const powerDuct = fCyl(0.08, 0.08, 2.45, 8, 0xdc2626, { seed: 1058, jitter: 0.005 });
      powerDuct.rotation.x = Math.PI / 2;
      powerDuct.position.set(0.26, 0.3, 0);

      // Yellow caution warning tape buried above pipes
      const warnTape = fBox(0.55, 0.01, 2.35, 0xfacc15, { seed: 1059, jitter: 0.005 });
      warnTape.position.set(0, 0.65, 0);

      g.add(waterMain, powerDuct, warnTape);
      return g;
    }
  },
  {
    id: 'hs_road_cutaway_subsurface',
    module: 'hidden-systems',
    category: 'Cutaways',
    tags: ['road', 'sewer', 'subsurface', 'cutaway', 'infrastructure'],
    description: 'Urban street cross-section revealing asphalt, crushed aggregate, deep concrete sewer trunk, and pressurized water pipe.',
    build: () => {
      const g = new THREE.Group();
      const subSoil = fBox(2.8, 0.85, 2.0, 0x713f12, { seed: 1060, jitter: 0.02 });
      subSoil.position.y = 0.425;
      const aggregate = fBox(2.8, 0.25, 2.0, 0x94a3b8, { seed: 1061, jitter: 0.015 });
      aggregate.position.y = 0.975;
      const asphalt = fBox(2.8, 0.14, 2.0, 0x1e293b, { seed: 1062, jitter: 0.01 });
      asphalt.position.y = 1.17;
      g.add(subSoil, aggregate, asphalt);

      // Deep concrete sewer pipe protruding from cutaway face
      const sewer = fCyl(0.24, 0.24, 2.12, 12, 0xcbd5e1, { seed: 1063, jitter: 0.006 });
      sewer.rotation.x = Math.PI / 2;
      sewer.position.set(-0.45, 0.36, 0);

      // Blue water supply pipe
      const water = fCyl(0.12, 0.12, 2.12, 10, 0x0ea5e9, { seed: 1064, jitter: 0.004 });
      water.rotation.x = Math.PI / 2;
      water.position.set(0.55, 0.68, 0);

      g.add(sewer, water);
      return g;
    }
  },
  {
    id: 'hs_foundation_cutaway',
    module: 'hidden-systems',
    category: 'Cutaways',
    tags: ['foundation', 'footing', 'drainage', 'french-drain'],
    description: 'Concrete strip foundation cutaway showing bitumen waterproofing membrane and perforated perimeter French drain.',
    build: () => {
      const g = new THREE.Group();
      const footing = fBox(1.1, 0.28, 1.8, 0x94a3b8, { seed: 1070, jitter: 0.01 });
      footing.position.set(-0.2, 0.14, 0);
      const wall = fBox(0.32, 1.4, 1.8, 0xcbd5e1, { seed: 1071, jitter: 0.01 });
      wall.position.set(-0.2, 0.98, 0);
      const membrane = fBox(0.03, 1.35, 1.78, 0x0f172a, { seed: 1072, jitter: 0.004 });
      membrane.position.set(-0.03, 0.96, 0);
      const gravelPocket = fBox(0.52, 0.45, 1.75, 0x64748b, { seed: 1073, jitter: 0.018 });
      gravelPocket.position.set(0.26, 0.46, 0);
      const drainPipe = fCyl(0.08, 0.08, 1.86, 8, 0xfacc15, { seed: 1074, jitter: 0.004 });
      drainPipe.rotation.x = Math.PI / 2;
      drainPipe.position.set(0.24, 0.36, 0);
      g.add(footing, wall, membrane, gravelPocket, drainPipe);
      return g;
    }
  },
  {
    id: 'hs_ceiling_plenum_cutaway',
    module: 'hidden-systems',
    category: 'Cutaways',
    tags: ['ceiling', 'plenum', 'hvac', 'sprinkler', 'cutaway'],
    description: 'Suspended acoustic tile ceiling cutaway revealing galvanized HVAC duct, fire sprinkler pipe, and ladder cable tray.',
    build: () => {
      const g = new THREE.Group();
      const slab = fBox(2.4, 0.16, 2.0, 0x64748b, { seed: 1080, jitter: 0.01 });
      slab.position.y = 2.4;
      const tilePanel = fBox(1.1, 0.04, 1.9, 0xf8fafc, { seed: 1081, jitter: 0.004 });
      tilePanel.position.set(-0.6, 1.75, 0);
      const hvac = fBox(0.55, 0.32, 1.95, 0xcbd5e1, { seed: 1082, jitter: 0.006, metalness: 0.4 });
      hvac.position.set(0.35, 2.08, 0);
      const sprinkler = fCyl(0.035, 0.035, 1.98, 8, 0xdc2626, { seed: 1083, jitter: 0.003 });
      sprinkler.rotation.x = Math.PI / 2;
      sprinkler.position.set(-0.25, 2.05, 0);
      g.add(slab, tilePanel, hvac, sprinkler);
      return g;
    }
  },
  {
    id: 'hs_manhole_shaft_cutaway',
    module: 'hidden-systems',
    category: 'Cutaways',
    tags: ['manhole', 'shaft', 'chamber', 'underground'],
    description: 'Half-section vertical underground inspection chamber with precast concrete rings and steel step rungs.',
    build: () => {
      const g = new THREE.Group();
      const floor = fCyl(0.75, 0.8, 0.16, 12, 0x64748b, { seed: 1090, jitter: 0.008 });
      floor.position.y = 0.08;
      // Half-cylinder cutaway shaft
      const shaftGeo = new THREE.CylinderGeometry(0.68, 0.68, 1.85, 12, 4, true, Math.PI * 0.5, Math.PI * 1.15);
      const shaft = fCyl(0.68, 0.68, 1.85, 12, 0x94a3b8, { seed: 1091, jitter: 0.01 });
      shaft.geometry.dispose();
      // Build C-shaped wall segments so interior is cleanly open
      for (let i = 0; i < 7; i++) {
        const a = Math.PI * 0.65 + (i / 6) * Math.PI * 1.1;
        const seg = fBox(0.34, 1.8, 0.12, 0x94a3b8, { seed: 1092 + i, jitter: 0.008 });
        seg.position.set(Math.cos(a) * 0.62, 1.0, Math.sin(a) * 0.62);
        seg.rotation.y = -a + Math.PI / 2;
        g.add(seg);
      }
      // Yellow ladder rungs inside
      for (let y = 0.4; y <= 1.65; y += 0.3) {
        const rung = fBox(0.3, 0.03, 0.14, 0xfacc15, { jitter: 0.002 });
        rung.position.set(0, y, -0.48);
        g.add(rung);
      }
      g.add(floor);
      return g;
    }
  }
];
