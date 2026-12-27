export type GalaxyDust = {
  /** Face-on A_V (mag) at the column's mean over the whole disc. */
  readonly meanAv: number;
  readonly height: number; // Gaussian sigma
  readonly rV: number;
};
