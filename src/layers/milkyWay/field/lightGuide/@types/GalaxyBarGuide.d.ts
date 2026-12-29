/** A photo's bar, as Gaussians along its long axis. Lengths in outer radii. */
export type GalaxyBarGuide = {
  /** Of all the disc's light, the map's included. */
  readonly share: number;
  /** Position angle of the long axis in the disc, `atan2(z, x)`. */
  readonly angle: number;
  readonly length: number;
  /** (offset along, sigma along, sigma across, sigma polar, share of the bar). */
  readonly blobs: readonly (readonly [number, number, number, number, number])[];
  readonly gr: number;
};
