/**
 * Where a disc's light and dust end: past `from` (guide radii) both fall as
 * exp(-(d / scale + (d / DISC_END_FALL)^2)), the dust at 1 / DUST_SCALE_RATIO of that exponent.
 */
export type DiscEnd = {
  readonly from: number;
  readonly scale: number;
};
