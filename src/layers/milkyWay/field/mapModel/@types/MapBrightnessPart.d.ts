/**
 * One part of a Map galaxy's light as `mapExposureOf` sees it: a Gaussian about the centre,
 * `radial` in the plane and `polar` across it, model units.
 */
export type MapBrightnessPart = {
  readonly light: number;
  readonly radial: number;
  readonly polar: number;
  /** Mean face-on optical depth of the dust these stars stand in; 0 = none. */
  readonly tau: number;
  /** The share of the stars inside the dust layer. */
  readonly inDust: number;
  /** The sine of the flattest sight line: past it the dust's path ends at the disc's edge. */
  readonly floorSine: number;
};
