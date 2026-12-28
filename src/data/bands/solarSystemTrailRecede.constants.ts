import { SCALE_UNITS } from '../scaleUnits';

// Orbit and flight-path trails fade out from 5,000 AU, where they are only about 10-30 px
// across. The rail drops their switches once the band falls below `IN_BAND_MIN`.
export const SOLAR_SYSTEM_TRAIL_RECEDE = {
  from: 'solar-system',
  out: [5_000 * SCALE_UNITS.AU_TO_MPC, 20_000 * SCALE_UNITS.AU_TO_MPC],
} as const;
