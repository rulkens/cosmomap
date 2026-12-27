/**
 * One node of a structure curve. Lengths are in units of the disc's outer radius.
 */
export type GalaxyStructureNode = {
  /** Radians in the disc plane, unwrapped along the curve. */
  readonly angle: number;
  /** May rise or fall along the curve. */
  readonly radius: number;
  /** FWHM of the light across the curve; a cloud tier lays its lane narrower to render it. */
  readonly width: number;
  /** Stellar crest over the local disc mean, minus 1. */
  readonly contrast: number;
  /** 0..1 gas and star-formation gathering; 0 at loose ends. */
  readonly gas: number;
  /** Along-curve brightness multiplier, 1 = none. */
  readonly clump: number;
  /** Stellar crest minus gas crest, across the curve. */
  readonly starOffset: number;
  /** Cumulative placement weight from the curve's start, 0..1. */
  readonly measure: number;
};
