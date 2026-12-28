/** A candidate curve on the log-polar grid, one node every few columns. */
export type TraceCandidate = {
  /** Unwrapped; increasing. */
  readonly columns: readonly number[];
  readonly rows: readonly number[];
  /** Per node: ridge response in row noise units. */
  readonly response: readonly number[];
  /** Per node: ridge response of the image itself. */
  readonly ridge: readonly number[];
};
