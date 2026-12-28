/** One segment of a traced path on the log-polar grid. */
export type TracePathStep = {
  /** Unwrapped segment index; `STRIDE` columns each. */
  readonly segment: number;
  /** Row the segment starts on. */
  readonly row: number;
  /** Index into the slope table. */
  readonly slope: number;
};
