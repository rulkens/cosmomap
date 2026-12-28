/**
 * A coarse measured column that sets the local mean of a generated map: same disc-plane frame and
 * radii as the output, row = ring. `az` and `rings` must divide the output's.
 */
export type GalaxyDustGuide = {
  readonly az: number;
  readonly rings: number;
  readonly column: Float32Array; // any unit: scaled to the generator's over the covered cells
  readonly coverage: Float32Array; // 0..1 per cell, share of it that was measured
};
