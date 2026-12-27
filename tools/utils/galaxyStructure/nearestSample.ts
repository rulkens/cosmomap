import type { CurveSample } from '../../@types/galaxyStructure/CurveSample';

export function nearestSample<T extends CurveSample>(
  from: CurveSample,
  to: readonly T[],
): { distance: number; sample: T } {
  let best = { distance: Infinity, sample: to[0]! };
  for (const sample of to) {
    const distance = Math.hypot(sample.x - from.x, sample.y - from.y);
    if (distance < best.distance) best = { distance, sample };
  }
  return best;
}
