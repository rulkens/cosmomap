import type { GalaxySource } from '../../../src/layers/milkyWay/@types/galaxy/GalaxySource';

/**
 * One value of a measurement file, with where it came from. A length with unit `share` is of the
 * galaxy's outer radius; a part's `light` with unit `share` is of all the galaxy's light, without
 * a unit it is in Milky Way = 1. `frameRadiusKpc`: what radius 1 of the value's curves stands for,
 * when not this galaxy's radius.
 */
export type GalaxyMeasurement = {
  readonly value: unknown;
  readonly unit?: 'kpc' | 'pc' | 'degrees' | 'radians' | 'share';
  readonly source: GalaxySource & { readonly frameRadiusKpc?: number };
};
