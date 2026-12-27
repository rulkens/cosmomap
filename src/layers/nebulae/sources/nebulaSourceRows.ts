import type { NebulaVolumeSourceEntry } from '../../../@types/data/volume/NebulaVolumeSourceEntry';

import { PILLARS_OF_CREATION_ENTRY } from './pillars-of-creation';

/** The Layer's `sources` field: the rows `compositions/appSources.ts` collects into `APP_SOURCE_REGISTRY`. */
export const NEBULA_SOURCE_ROWS = [
  PILLARS_OF_CREATION_ENTRY,
] as const satisfies readonly NebulaVolumeSourceEntry[];
