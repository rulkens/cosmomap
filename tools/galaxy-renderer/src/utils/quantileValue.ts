import { SHAPE_PROBABILITIES } from '../data/shapeProbabilities.constants';

/** The value a share `u` of the galaxies stay below, linearly between the stored quantiles. */
export function quantileValue(q: readonly number[], u: number): number {
  const above = Math.max(
    1,
    SHAPE_PROBABILITIES.findIndex((p) => p >= u),
  );
  const [low, high] = [SHAPE_PROBABILITIES[above - 1]!, SHAPE_PROBABILITIES[above]!];
  return q[above - 1]! + (q[above]! - q[above - 1]!) * ((u - low) / (high - low));
}
