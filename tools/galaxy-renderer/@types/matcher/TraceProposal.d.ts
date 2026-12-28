/** A curve on the log-polar grid for the node model to judge, however it was found. */
export type TraceProposal = {
  readonly source: 'ridge' | 'heat' | 'linked';
  /** Unwrapped; increasing. */
  readonly columns: readonly number[];
  readonly rows: readonly number[];
  /** A linked curve's mean heat; 0 otherwise. */
  readonly significance: number;
};
