/**
 * Cosmic structure overlay: the section on, and every category's ring and name on. Keys are
 * DERIVED from the scale's ids so the rows can't drift from the registry.
 */

import { STRUCTURE_IDS_BY_SCALE } from '../../../../data/structure/structureIdsByScale';
import type { CosmicStructureId } from '../../../../@types/data/structure/CosmicStructureId';
import type { StructureItemSettings } from '../../@types/StructureItemSettings';
import type { CosmicStructureSettings } from '../../@types/CosmicStructureSettings';

export const initialState: CosmicStructureSettings = {
  enabled: true,
  items: Object.fromEntries(
    STRUCTURE_IDS_BY_SCALE.cosmic.map((c) => [c, { enabled: true, labelEnabled: true }]),
  ) as Record<CosmicStructureId, StructureItemSettings>,
};
