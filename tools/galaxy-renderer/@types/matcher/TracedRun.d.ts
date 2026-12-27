import type { TracePoint } from './TracePoint';

/** A kept stretch of a candidate, on the log-polar grid. */
export type TracedRun = {
  readonly points: readonly TracePoint[];
  /** Mean arm probability over it. */
  readonly probability: number;
  /** Index of the stronger run it branches from, or null. */
  readonly parent: number | null;
};
