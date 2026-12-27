// Data only: `appVisibility.ts` derives core's address types from this.

import type { VisibilityEntry } from '../../@types/engine/layer/VisibilityEntry';
import { SCALE_UNITS } from '../../data/scaleUnits';

const PC = SCALE_UNITS.PC_TO_MPC;

// At 150 pc a nebula's box is about 1.4° tall. One target serves the Layer, so no two nebulae's
// bands may overlap.
export const nebulaeVisibility = [
  {
    key: 'nebulae',
    bands: { pillars: { from: 'pillars-of-creation', out: [150 * PC, 250 * PC] } },
  },
] as const satisfies readonly VisibilityEntry[];
