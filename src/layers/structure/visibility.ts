// Data only: `appVisibility.ts` derives core's address types from this.

import type { VisibilityEntry } from '../../@types/engine/layer/VisibilityEntry';
import { SURVEY_DEEP_ZOOM } from '../../data/bands/surveyDeepZoom';
import { FOREGROUND_MAX_DISTANCE_MPC } from '../../data/rendering/foregroundMaxDistance';
import { MILKY_WAY_RADIUS_MPC } from '../../data/milkyWay/milkyWayRadiusMpc';
import { COSMIC_STRUCTURE_IDS } from '../../data/structure/cosmicStructureIds.constants';
import { MILKY_WAY_STRUCTURE_IDS } from '../../data/structure/milkyWayStructureIds.constants';

// One show and label pair per scale: each is its own layer row, switch and marker pass.
export const structureVisibility = [
  {
    key: 'cosmicStructure',
    cluster: 'cosmicStructures',
    items: COSMIC_STRUCTURE_IDS,
    recession: 'mild',
    // Cosmic rings yield to the local starfield with the survey.
    bands: { cosmic: SURVEY_DEEP_ZOOM },
  },
  {
    label: 'cosmicStructure',
    cluster: 'cosmicStructures',
    items: COSMIC_STRUCTURE_IDS,
    of: 'cosmicStructure',
    recession: 'mild',
  },
  {
    key: 'milkyWayStructure',
    cluster: 'milkyWayStructures',
    items: MILKY_WAY_STRUCTURE_IDS,
    recession: 'mild',
    // The Milky Way's own places are full out to two radii and gone at the foreground gate,
    // where the survey markers take over.
    bands: {
      milkyWayPlaces: { out: [MILKY_WAY_RADIUS_MPC * 2, FOREGROUND_MAX_DISTANCE_MPC] },
    },
  },
  {
    label: 'milkyWayStructure',
    cluster: 'milkyWayStructures',
    items: MILKY_WAY_STRUCTURE_IDS,
    of: 'milkyWayStructure',
    recession: 'mild',
  },
] as const satisfies readonly VisibilityEntry[];
