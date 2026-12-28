import { SHAPE_PROBABILITIES } from '../data/shapeProbabilities.constants';

/** The share of the galaxies below `value`: the inverse of `quantileValue`. */
export function probabilityBelow(q: readonly number[], value: number): number {
  const above = q.findIndex((at) => at >= value);
  if (above === 0) return 0;
  if (above < 0) return 1;
  const t = (value - q[above - 1]!) / (q[above]! - q[above - 1]!);
  return (
    SHAPE_PROBABILITIES[above - 1]! +
    (SHAPE_PROBABILITIES[above]! - SHAPE_PROBABILITIES[above - 1]!) * t
  );
}
