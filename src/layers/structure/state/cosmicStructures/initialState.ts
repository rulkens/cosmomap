/**
 * Cosmic structure overlay: the section on, and every category's ring and name on. Keys are
 * DERIVED from the scale's ids so the rows can't drift from the registry.
 */

import { COSMIC_STRUCTURE_IDS } from '../../../../data/structure/cosmicStructureIds.constants';
import type { CosmicStructureId } from '../../../../@types/data/structure/CosmicStructureId';
import type { StructureItemSettings } from '../../@types/StructureItemSettings';
import type { CosmicStructureSettings } from '../../@types/CosmicStructureSettings';

export const initialState: CosmicStructureSettings = {
  enabled: true,
  items: Object.fromEntries(
    COSMIC_STRUCTURE_IDS.map((c) => [c, { enabled: true, labelEnabled: true }]),
  ) as Record<CosmicStructureId, StructureItemSettings>,
};
