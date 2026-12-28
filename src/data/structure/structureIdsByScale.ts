import type { StructureScale } from '../../@types/data/structure/StructureScale';
import type { StructureId } from '../../@types/data/structure/StructureId';
import type { CosmicStructureId } from '../../@types/data/structure/CosmicStructureId';
import type { MilkyWayStructureId } from '../../@types/data/structure/MilkyWayStructureId';
import { SOURCE_ENTRIES } from '../sourceEntries';

const idsOf = <Id extends StructureId>(scale: StructureScale): readonly Id[] =>
  SOURCE_ENTRIES.flatMap((e) => (e.type === 'structure' && e.scale === scale ? [e.id as Id] : []));

/**
 * Each scale's structure categories in registry order. Read from the registry
 * row's `scale`, so the marker passes, their renderers, the label producers and
 * the settings panel partition the categories the same way.
 */
export const STRUCTURE_IDS_BY_SCALE: {
  readonly cosmic: readonly CosmicStructureId[];
  readonly milkyWay: readonly MilkyWayStructureId[];
} = {
  cosmic: idsOf<CosmicStructureId>('cosmic'),
  milkyWay: idsOf<MilkyWayStructureId>('milkyWay'),
};
