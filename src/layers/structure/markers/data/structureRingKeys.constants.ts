import type { StructureScale } from '../../../../@types/data/structure/StructureScale';
import type { StructureRingKey } from '../@types/StructureRingKey';

export const STRUCTURE_RING_KEYS: Readonly<Record<StructureScale, StructureRingKey>> = {
  cosmic: 'structureRing',
  milkyWay: 'milkyWayStructureRing',
};
