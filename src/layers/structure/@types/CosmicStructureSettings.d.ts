/**
 * CosmicStructureSettings — the cosmic structure overlays (the `cosmicStructures` cluster): the row's section
 * switch, and one `items` row per category with ring and caption axes.
 */

import type { CosmicStructureId } from '../../../@types/data/structure/CosmicStructureId';
import type { StructureItemSettings } from './StructureItemSettings';

export type CosmicStructureSettings = {
  enabled: boolean;
  items: Record<CosmicStructureId, StructureItemSettings>;
};
