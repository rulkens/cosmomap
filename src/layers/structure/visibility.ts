// Data only: `appVisibility.ts` derives core's address types from this.

import type { VisibilityEntry } from '../../@types/engine/layer/VisibilityEntry';
import { SURVEY_DEEP_ZOOM } from '../../data/bands/surveyDeepZoom';
import { FOREGROUND_MAX_DISTANCE_MPC } from '../../data/rendering/foregroundMaxDistance';
import { MILKY_WAY_RADIUS_MPC } from '../../data/milkyWay/milkyWayRadiusMpc';
import { STRUCTURE_IDS_BY_SCALE } from '../../data/structure/structureIdsByScale';

// One show and label pair per scale: each is its own layer row, switch and marker pass.
export const structureVisibility = [
  {
    key: 'structureRing',
    cluster: 'structures',
    items: STRUCTURE_IDS_BY_SCALE.cosmic,
    recession: 'mild',
    // Cosmic rings yield to the local starfield with the survey.
    bands: { cosmic: SURVEY_DEEP_ZOOM },
  },
  {
    label: 'structure',
    cluster: 'structures',
    items: STRUCTURE_IDS_BY_SCALE.cosmic,
    of: 'structureRing',
    recession: 'mild',
  },
  {
    key: 'milkyWayStructureRing',
    cluster: 'milkyWayStructures',
    items: STRUCTURE_IDS_BY_SCALE.milkyWay,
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
    items: STRUCTURE_IDS_BY_SCALE.milkyWay,
    of: 'milkyWayStructureRing',
    recession: 'mild',
  },
] as const satisfies readonly VisibilityEntry[];
