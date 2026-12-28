import type { Galaxy } from '../../../../src/layers/milkyWay/@types/galaxy/Galaxy';
import { curvesToWire } from './curvesToWire';

/**
 * A galaxy's curves as a link compares and carries them: `a` the arms, `m` the maps' curves,
 * which only a split or a join changes. The maps' images never go in a link.
 */
export function armsToWire({ arms, maps }: Galaxy) {
  return { a: curvesToWire(arms), m: curvesToWire(maps.curves) };
}
