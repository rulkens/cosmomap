/**
 * StructureSettings — the cosmic structure overlays (the `structures` cluster): the row's section
 * switch, and one `items` row per category with ring and caption axes.
 */

import type { CosmicStructureId } from '../../../@types/data/structure/CosmicStructureId';
import type { StructureItemSettings } from './StructureItemSettings';

export type StructureSettings = {
  enabled: boolean;
  items: Record<CosmicStructureId, StructureItemSettings>;
};
