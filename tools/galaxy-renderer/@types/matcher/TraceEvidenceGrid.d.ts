/** The network's evidence on the tracer's grid, oriented so that arms wind the positive way. */
export type TraceEvidenceGrid = {
  /** Arm and spur heat, 0 where nothing was observed. */
  readonly arm: Float32Array;
  readonly spur: Float32Array;
  /** Crest tangent angle, doubled, as a unit vector. */
  readonly cos2: Float32Array;
  readonly sin2: Float32Array;
};
