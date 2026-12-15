import { HS_CUTAWAY_ASSETS } from './cutaways.js';
import { HS_PIPE_VALVE_ASSETS } from './pipes_valves.js';
import { HS_ELECTRICAL_ASSETS } from './electrical.js';
import { HS_FX_SENSOR_ASSETS } from './fx_sensors.js';
import { HS_DETAIL_OVERRIDES } from './detail_motion.js';

// Tahap C: 20 aset detail+animasi menggantikan builder lama.
// 5 aset gerak lama tetap lewat motion.js (withMotion di register_all).
function applyOverrides(defs) {
  return defs.map(d => {
    const build = HS_DETAIL_OVERRIDES[d.id];
    if (!build) return d;
    return { ...d, animated: true, build };
  });
}

export const HIDDEN_SYSTEMS_ASSETS = applyOverrides([
  ...HS_CUTAWAY_ASSETS,
  ...HS_PIPE_VALVE_ASSETS,
  ...HS_ELECTRICAL_ASSETS,
  ...HS_FX_SENSOR_ASSETS
]);
