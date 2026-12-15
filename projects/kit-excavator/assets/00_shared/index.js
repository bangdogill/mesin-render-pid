import { SHARED_CHARACTER_ASSETS } from './characters.js';
import { SHARED_TOOL_ASSETS } from './tools_props.js';
import { SHARED_ROAD_ASSETS } from './roads_env.js';
import { SHARED_VEHICLE_SITE_ASSETS } from './vehicles_site.js';
import { SHARED_DETAIL_OVERRIDES } from './detail_shared.js';
import { SHARED_CHARACTER_OVERRIDES } from './detail_characters_shared.js';

// Tahap C: builder detail+animasi menggantikan builder balok lama;
// 8 char_* migrasi rig lama -> rig v3 roster siluet beda + detail terrain.
const OVERRIDES = { ...SHARED_DETAIL_OVERRIDES, ...SHARED_CHARACTER_OVERRIDES };
function applyOverrides(defs) {
  return defs.map(d => {
    const build = OVERRIDES[d.id];
    if (!build) return d;
    const probe = build();
    return { ...d, animated: typeof probe.userData.seek === 'function', build };
  });
}

export const SHARED_ASSETS = applyOverrides([
  ...SHARED_CHARACTER_ASSETS,
  ...SHARED_TOOL_ASSETS,
  ...SHARED_ROAD_ASSETS,
  ...SHARED_VEHICLE_SITE_ASSETS
]);
