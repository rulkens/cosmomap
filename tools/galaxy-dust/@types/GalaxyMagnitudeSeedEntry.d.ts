/**
 * `data/seeds/galaxy_magnitudes.seed.json`: one galaxy's one distance, and what it turns into
 * kiloparsecs and light.
 */
export type GalaxyMagnitudeSeedEntry = {
  readonly id: string;
  readonly distanceMpc: number;
  /** Outer radius of its picture's maps. Absent: `galaxy_extents.seed.json` holds it, or none. */
  readonly radiusArcsec?: number;
  /**
   * b/a its photo is laid out flat by, where the famous catalogue's is not it: there that ratio is
   * the one the galaxy's famous picture was stretched with.
   */
  readonly axisRatio?: number;
  readonly band: 'r' | 'B';
  readonly magnitude: number;
  /** Total B-V corrected for extinction and tilt, for a `B` magnitude. */
  readonly bv?: number;
  /** Magnitudes of the Galaxy's own extinction, in `band`. */
  readonly foreground: number;
  /** Magnitudes the galaxy's tilt costs it against a face-on view, in `band`. */
  readonly inclination: number;
  readonly from: string;
};
