import type { DiscEnd } from '../@types/DiscEnd';
import {
  DISC_END_SCALE,
  LIGHT_MAP_END_WIDTH,
  LIGHT_MAP_MEASURED_TO,
} from '../data/lightMap.constants';

/** Light and dust both fall past the measured radius: a disc that only rolls off shows a circle. */
export function discEndOf(measuredTo?: number): DiscEnd {
  return measuredTo === undefined
    ? { from: LIGHT_MAP_MEASURED_TO, scale: DISC_END_SCALE }
    : { from: measuredTo - LIGHT_MAP_END_WIDTH, scale: DISC_END_SCALE };
}
