import { registry } from '../core/registry.js';
import { SHARED_ASSETS } from './00_shared/index.js';
import { HIDDEN_SYSTEMS_ASSETS } from './hidden-systems/index.js';
import { withMotion } from './hidden-systems/motion.js';
import { adaptBuilders } from './adapt_builders.js';
import { CONSTRUCTION_BUILDERS } from './02_construction/index.js';
import { FACTORY_BUILDERS } from './03_factory/index.js';
import { VILLAGE_BUILDERS } from './04_village/index.js';
import { NATURE_BUILDERS } from './05_nature/index.js';
import { CHARACTER_BUILDERS } from './06_characters/index.js';

// Semua modul terdaftar di satu registry: registry.create('<id>') -> THREE.Group (+ userData.seek bila bergerak)
registry.registerMany(SHARED_ASSETS);
registry.registerMany(HIDDEN_SYSTEMS_ASSETS.map(withMotion));
registry.registerMany(adaptBuilders('02_construction', CONSTRUCTION_BUILDERS));
registry.registerMany(adaptBuilders('03_factory', FACTORY_BUILDERS));
registry.registerMany(adaptBuilders('04_village', VILLAGE_BUILDERS));
registry.registerMany(adaptBuilders('05_nature', NATURE_BUILDERS));
registry.registerMany(adaptBuilders('06_characters', CHARACTER_BUILDERS));

export { registry };
