/** The image's grids as seen from one winding sense, mirrored so that it is anticlockwise. */
export type TraceSide = {
  readonly sense: 1 | -1;
  /** Linear brightness, despeckled. */
  readonly clean: Float32Array;
  readonly contrast: Float32Array;
  readonly excluded: Uint8Array;
  /** Per set of ridge widths. */
  readonly sets: readonly {
    readonly bank: Float32Array[];
    /** Typical response per row, which `rewards` are in units of. */
    readonly noise: Float64Array | Float32Array;
    readonly rewards: Float32Array;
  }[];
};
