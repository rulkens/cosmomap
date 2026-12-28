// Data only: `appVisibility.ts` derives core's address types from this.

import type { VisibilityEntry } from '../../@types/engine/layer/VisibilityEntry';
import { EARTH_REF } from '../../data/selection/earthRef';
import { LIGHT_TIME_SPHERES } from './spheres/data/lightTimeSpheres';

// No lens draws the smallest sphere from closer than 2.1 of its radii, so the band is open before
// it shows.
const SMALLEST_RADIUS_MPC = LIGHT_TIME_SPHERES[0]!.radiusMpc;

export const lightTimeVisibility = [
  {
    key: 'lightTime',
    bands: {
      outside: { from: EARTH_REF.id, in: [1.5 * SMALLEST_RADIUS_MPC, 2 * SMALLEST_RADIUS_MPC] },
    },
  },
  { label: 'lightTime', cluster: 'lightTime', of: 'lightTime' },
] as const satisfies readonly VisibilityEntry[];
