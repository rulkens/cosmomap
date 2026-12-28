import { ORBIT_TRAIL_COLUMNS } from './orbitTrailColumns.constants';

/** One record per input of `ORBIT_TRAIL_PICK_VERTEX_LAYOUT`: the visual trail's record, then `OrbitPickInstance`. */
export const ORBIT_TRAIL_PICK_COLUMNS = {
  ...ORBIT_TRAIL_COLUMNS,
  pickId: { u32s: 1 },
  pickPx: { floats: 2 },
} as const;
