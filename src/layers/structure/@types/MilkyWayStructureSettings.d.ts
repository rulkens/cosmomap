import type { MilkyWayStructureId } from '../../../@types/data/structure/MilkyWayStructureId';
import type { StructureItemSettings } from './StructureItemSettings';

/** The Milky Way's own structure overlays (the `milkyWayStructures` cluster); see `CosmicStructureSettings`. */
export type MilkyWayStructureSettings = {
  enabled: boolean;
  items: Record<MilkyWayStructureId, StructureItemSettings>;
};
