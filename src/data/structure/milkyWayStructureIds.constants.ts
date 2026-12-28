import type { MilkyWayStructureId } from '../../@types/data/structure/MilkyWayStructureId';
import { SOURCE_ENTRIES } from '../sourceEntries';

/** The Milky Way structure categories in registry order, read from each registry row's `scale`. */
export const MILKY_WAY_STRUCTURE_IDS: readonly MilkyWayStructureId[] = SOURCE_ENTRIES.flatMap(
  (e) => (e.type === 'structure' && e.scale === 'milkyWay' ? [e.id as MilkyWayStructureId] : []),
);
