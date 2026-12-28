import type { StructureScale } from '../../../../@types/data/structure/StructureScale';
import type { StructureShowKey } from '../@types/StructureShowKey';

export const STRUCTURE_SHOW_KEYS: Readonly<Record<StructureScale, StructureShowKey>> = {
  cosmic: 'cosmicStructure',
  milkyWay: 'milkyWayStructure',
};
