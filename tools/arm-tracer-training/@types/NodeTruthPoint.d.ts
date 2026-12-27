/** A point of a marked line in the disc plane. `unsure` stretches teach the node model nothing. */
export type NodeTruthPoint = {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly unsure: boolean;
};
