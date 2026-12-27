/**
 * What filling a guide borrows from measured galaxies, as tools/galaxy-dust writes it; plain
 * JSON, so it travels in a tuning. Levels are ln(column / mean + floor).
 */
export type GalaxyDustLibrary = {
  readonly az: number;
  readonly rings: number;
  readonly armGain: number;
  /** Median ring level, per ring. */
  readonly profile: readonly number[];
  /** Per ring, how far above the profile nearly all measured cells stay. */
  readonly excess: readonly number[];
  /** Per galaxy, one residual per cell in DUST_LIBRARY_STEP units, DUST_LIBRARY_UNKNOWN unmeasured. */
  readonly patches: readonly (readonly number[])[];
};
