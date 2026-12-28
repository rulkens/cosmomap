/** A photo's bulge, taken out of its light map to be drawn as a 3D body. Lengths in outer radii. */
export type GalaxyBulgeGuide = {
  /** Of all the disc's light, the map's included. */
  readonly share: number;
  /** Polar over equatorial axis of the spheroid. */
  readonly flattening: number;
  /** Gaussians, inner first: (sigma, share of the bulge, dust-free g-r there). */
  readonly shells: readonly (readonly [number, number, number])[];
  /** The fitted Sersic effective radius and index. */
  readonly sersic?: readonly [number, number];
  /** Present when the photo's core was flat: the radius the fit was extrapolated inside. */
  readonly clipped?: number;
};
