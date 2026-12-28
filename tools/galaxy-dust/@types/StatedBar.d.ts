/**
 * A published bar that a galaxy's own picture cannot give (`data/seeds/galaxy_bars.seed.json`):
 * too steep to fit, or read without one.
 */
export type StatedBar = {
  readonly id: string; // the galaxy document's
  readonly lengthKpc: number; // half length
  readonly angleDeg: number; // in the disc plane, from the major axis
  /** Whose light the bar's is: a `share` of the fitted bulge's, or of disc and bulge together. */
  readonly of: 'bulge' | 'galaxy';
  readonly share: number;
  /** Width over length; unread with `box`. */
  readonly axisRatio?: number;
  /** A box/peanut holding `share` of the bar, the rest a thin bar out to `lengthKpc`. */
  readonly box?: { readonly lengthKpc: number; readonly ratio: number; readonly share: number };
  readonly from: string;
};
