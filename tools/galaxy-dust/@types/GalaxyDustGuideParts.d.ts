/** A guide as ln(column) = ring profile + armGain x arm field (ring mean removed) + residual. */
export type GalaxyDustGuideParts = {
  readonly az: number;
  readonly rings: number;
  /** Covered area-weighted mean of the column, the unit of the other fields. */
  readonly mean: number;
  /** Per ring; NaN where too little of the ring is measured. */
  readonly profile: Float32Array;
  /** ln of the arm crest over its ring; NaN where too little is measured to fit it. */
  readonly armGain: number;
  /** Arm field minus its ring mean, per cell. */
  readonly arms: Float32Array;
  /** Per cell; 0 where unmeasured. */
  readonly residual: Float32Array;
  readonly known: Uint8Array;
};
