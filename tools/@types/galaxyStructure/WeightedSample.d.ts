import type { CurveSample } from './CurveSample';

/** A curve sample with its stretch's doubt and the arc length it stands for, disc radii. */
export type WeightedSample = CurveSample & {
  readonly doubtful: boolean;
  readonly length: number;
};
