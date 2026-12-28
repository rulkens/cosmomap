import type { GalaxyHiiRegion } from '../../../src/layers/milkyWay/@types/galaxy/GalaxyHiiRegion';

/** Where a galaxy's line light stands, as shares of all of it. */
export type GalaxyLineLight = {
  /** Per guide cell, per unit area: the gas and regions not in `regions`. */
  readonly cells: Float32Array;
  /** Bright HII regions, disc plane in outer radii. */
  readonly regions: readonly GalaxyHiiRegion[];
};
