import type { GeneratedMaps } from '../../../@types/galaxy/GeneratedMaps';
import type { DrawnArmsRequest } from '../../drawnArms/@types/DrawnArmsRequest';
import { drawnMapsOf } from '../drawnMaps/drawnMapsOf';

/** Task: the read-back codes as maps, the knots placed; too long a block for the main thread. */
export function drawnMaps(
  words: Uint32Array,
  side: number,
  request: DrawnArmsRequest,
): GeneratedMaps {
  return drawnMapsOf(words, side, request);
}
