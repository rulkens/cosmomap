/** A face-on elliptical Gaussian: centre `at` along `angle`, lengths in disc radii. */
export type CentreGaussian = {
  readonly light: number;
  readonly gr: number;
  readonly at: number;
  readonly along: number;
  readonly across: number;
  readonly angle: number;
};
