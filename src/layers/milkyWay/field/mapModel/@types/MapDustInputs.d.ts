import type { GalaxyMap } from '../../../../../@types/galaxy/GalaxyMap';

/** All that the dust network reads: its cache key. Lengths in them are in outer radii. */
export type MapDustInputs = {
  readonly dust: GalaxyMap;
  readonly seed: number;
  readonly radiusKpc: number;
};
