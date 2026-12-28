export type GalaxyHalo = {
  readonly light: number;
  readonly radius: number; // Gaussian sigma in the disc plane
  readonly flattening: number; // polar over equatorial
};
