export type WarpedDust = {
  /** Radius (arcsec), inclination and position angle (degrees), radius rising. */
  readonly rings: readonly (readonly [number, number, number])[];
  /** Face-on A_V of the densest cell. */
  readonly peakAv: number;
  readonly distanceMpc: number;
  readonly from: string;
};
