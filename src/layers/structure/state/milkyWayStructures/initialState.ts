import { STRUCTURE_IDS_BY_SCALE } from '../../../../data/structure/structureIdsByScale';
import type { MilkyWayStructureId } from '../../../../@types/data/structure/MilkyWayStructureId';
import type { StructureItemSettings } from '../../@types/StructureItemSettings';
import type { MilkyWayStructureSettings } from '../../@types/MilkyWayStructureSettings';

// Nebulae have no rendering of their own yet, so a ring would circle empty sky.
const OFF_BY_DEFAULT: ReadonlySet<MilkyWayStructureId> = new Set(['nebula']);

/**
 * Milky Way structure overlay: the section on, rings and names on except the categories in
 * `OFF_BY_DEFAULT`.
 */
export const initialState: MilkyWayStructureSettings = {
  enabled: true,
  items: Object.fromEntries(
    STRUCTURE_IDS_BY_SCALE.milkyWay.map((c) => {
      const on = !OFF_BY_DEFAULT.has(c);
      return [c, { enabled: on, labelEnabled: on }];
    }),
  ) as Record<MilkyWayStructureId, StructureItemSettings>,
};
