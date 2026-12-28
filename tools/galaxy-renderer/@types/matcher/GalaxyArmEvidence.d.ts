/**
 * What the learned tracer's network says about each cell of the disc, before any curve is drawn.
 * Cells are azimuth x ln radius (row 0 innermost, r = 0.04..1, azimuth wraps), row-major.
 */
export type GalaxyArmEvidence = {
  readonly width: number;
  readonly height: number;
  /** 0..1, not calibrated: an arm crest, resp. a spur crest, is within reach of the cell. */
  readonly arm: Float32Array;
  readonly spur: Float32Array;
  /** From the cell centre to the nearest crest, in cells. */
  readonly offsetAzimuth: Float32Array;
  readonly offsetLnRadius: Float32Array;
  /** ln(FWHM / radius) of synthetic arm envelopes; annotated crests are narrower. */
  readonly logWidth: Float32Array;
  /** Crest tangent angle in (azimuth, ln radius), doubled. */
  readonly cos2: Float32Array;
  readonly sin2: Float32Array;
  /** 1 where the image covers the cell. */
  readonly coverage: Uint8Array;
  /** Brightness over its ring's mean, minus 1, on the network's input grid (twice as fine). */
  readonly contrast: Float32Array;
};
