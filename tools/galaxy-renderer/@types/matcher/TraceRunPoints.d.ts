import type { TracePoint } from './TracePoint';

/** A likely stretch of a candidate, before duplicates are cut away. */
export type TraceRunPoints = {
  readonly points: readonly TracePoint[];
  /** Arm probability per point. */
  readonly probability: readonly number[];
};
