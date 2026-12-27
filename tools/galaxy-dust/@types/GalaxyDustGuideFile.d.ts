/** The sidecar of a guide's bytes: one byte per cell, ring major, value = max x (byte / 255)^2. */
export type GalaxyDustGuideFile = {
  readonly az: number;
  readonly rings: number;
  /** Log-polar radii of the inner and outer edge, map units. */
  readonly rMin: number;
  readonly rMax: number;
  /** The column that byte 255 stands for. Byte 0 means unmeasured. */
  readonly max: number;
};
