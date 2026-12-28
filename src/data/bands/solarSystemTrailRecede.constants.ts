import { SCALE_UNITS } from '../scaleUnits';

// Orbit and flight-path trails: from 5,000 AU the widest of them is a few pixels, so the fade
// lands on nothing visible and the HUD stops offering them.
export const SOLAR_SYSTEM_TRAIL_RECEDE = {
  from: 'solar-system',
  out: [5_000 * SCALE_UNITS.AU_TO_MPC, 20_000 * SCALE_UNITS.AU_TO_MPC],
} as const;
