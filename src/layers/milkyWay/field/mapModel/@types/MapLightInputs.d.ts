import type { GalaxyHiiRegion } from '../../../@types/galaxy/GalaxyHiiRegion';
import type { GalaxyMap } from '../../../../../@types/galaxy/GalaxyMap';
import type { GalaxyMapEdge } from '../../../@types/galaxy/GalaxyMapEdge';

/** All that `mapLightOf` reads of a `Galaxy`: its cache key. */
export type MapLightInputs = {
  readonly old: GalaxyMap;
  readonly young: GalaxyMap;
  readonly colour: GalaxyMap;
  readonly lineLight: GalaxyMap;
  readonly edge: GalaxyMapEdge;
  readonly regions: readonly GalaxyHiiRegion[];
  readonly light: number; // `disc.light`
  readonly youngShare: number;
  readonly gr: number;
  readonly radiusKpc: number;
};
