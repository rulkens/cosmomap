import type { GalaxyBarGuide } from './GalaxyBarGuide';
import type { GalaxyBulgeGuide } from './GalaxyBulgeGuide';

/**
 * Where a disc's light is, as tools/galaxy-dust/extractGalaxyLight.py writes it, lengths in the
 * disc's outer radius. A cell's value is `max * (code / 255)^2`, a code maybe fractional, linear
 * dust-free surface brightness; young and old share a unit and add up to all the light.
 */
export type GalaxyLightGuide = {
  /** A library irregular's id. */
  readonly id?: string;
  /** Drawn in 3D; the maps below hold only what is left. */
  readonly bulge?: GalaxyBulgeGuide;
  readonly bar?: GalaxyBarGuide;
  /**
   * Absent: log-polar, `az` columns of azimuth by `rings` of radius `rMin`..1. 'square', for a
   * disc without a centre: `az` columns (x) by `rings` rows (z) over -1..1, `rMin` unused.
   */
  readonly grid?: 'square';
  readonly az: number;
  readonly rings: number;
  readonly rMin: number;
  /** Mean face-on A_V of the disc's dust, measured in the photo; absent = the type's. */
  readonly dustAv?: number;
  readonly youngMax: number;
  readonly young: readonly number[];
  readonly oldMax: number;
  readonly old: readonly number[];
  /** Each cell's dust-free g-r, byte 0..255 over -0.2..1.4 mag; absent = the fixed tints. */
  readonly colour?: readonly number[];
  /** Measured H-alpha per cell outside `hii`, byte = 255 sqrt(value / max); any unit. */
  readonly ha?: readonly number[];
  /** Measured bright HII regions: [x, z, share of the galaxy's H-alpha, radius in parsecs]. */
  readonly hii?: readonly (readonly [number, number, number, number])[];
};
