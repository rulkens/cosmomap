import type { DiscEnd } from '../@types/DiscEnd';
import { DISC_END_FALL } from '../data/lightMap.constants';

/**
 * The share of a disc left at `radius`, in guide radii. `dustNetWrite.wesl` computes the same
 * from the same uniforms, with `ratio` the dust's longer scale.
 */
export function discEndWeight(radius: number, { from, scale }: DiscEnd, ratio = 1): number {
  const past = Math.max(0, radius - from);
  return Math.exp(-(past / scale + (past / DISC_END_FALL) ** 2) / ratio);
}
