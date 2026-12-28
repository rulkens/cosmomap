/** A shape: `sigma` in bulge radii, shares sum to 1, `gr` is added to the bulge's. */
export type GalaxyBulgeShell = {
  readonly sigma: number;
  readonly share: number;
  readonly gr: number;
};
