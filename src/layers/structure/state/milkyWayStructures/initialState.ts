import { MILKY_WAY_STRUCTURE_IDS } from '../../../../data/structure/milkyWayStructureIds.constants';
import type { MilkyWayStructureId } from '../../../../@types/data/structure/MilkyWayStructureId';
import type { StructureItemSettings } from '../../@types/StructureItemSettings';
import type { MilkyWayStructureSettings } from '../../@types/MilkyWayStructureSettings';

// Nebulae have no rendering of their own yet, so a ring would circle empty sky.
const OFF_BY_DEFAULT: ReadonlySet<MilkyWayStructureId> = new Set(['nebula']);

/**
 * Milky Way structure overlay: the section on, names on, and rings on except the categories in
 * `OFF_BY_DEFAULT` (a name follows its ring, `of`).
 */
export const initialState: MilkyWayStructureSettings = {
  enabled: true,
  items: Object.fromEntries(
    MILKY_WAY_STRUCTURE_IDS.map((c) => [
      c,
      { enabled: !OFF_BY_DEFAULT.has(c), labelEnabled: true },
    ]),
  ) as Record<MilkyWayStructureId, StructureItemSettings>,
};
