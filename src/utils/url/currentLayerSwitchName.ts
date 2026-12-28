import { STRUCTURE_IDS_BY_SCALE } from '../../data/structure/structureIdsByScale';
import { splitVisibilityAddress } from '../visibility/splitVisibilityAddress';

// Bare names that lost the Milky Way's categories to a name of their own.
const SPLIT: Readonly<Record<string, string>> = {
  structureRing: 'milkyWayStructureRing',
  'label:structure': 'label:milkyWayStructure',
};

/** A `layers=` name as it reads today: links made before the structure split still work. */
export function currentLayerSwitchName(name: string): string {
  const { bare, item } = splitVisibilityAddress(name);
  const moved = SPLIT[bare];
  const isMilkyWay = (STRUCTURE_IDS_BY_SCALE.milkyWay as readonly (string | undefined)[]).includes(
    item,
  );
  return moved !== undefined && isMilkyWay ? `${moved}${name.slice(bare.length)}` : name;
}
