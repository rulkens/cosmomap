import type { GalaxyArmCurve } from '../../../../@types/galaxy/GalaxyArmCurve';
import type { GalaxyHiiRegion } from './GalaxyHiiRegion';
import type { GalaxyMap } from '../../../../@types/galaxy/GalaxyMap';
import type { GalaxyMapEdge } from './GalaxyMapEdge';

export type GalaxyMaps = {
  readonly dust: GalaxyMap;
  readonly old: GalaxyMap;
  readonly young: GalaxyMap;
  readonly lineLight: GalaxyMap;
  readonly colour: GalaxyMap;
  readonly regions: readonly GalaxyHiiRegion[]; // the line light not in `lineLight`
  readonly edge: GalaxyMapEdge; // of the light maps
  readonly curves: readonly GalaxyArmCurve[]; // the arms as they lie in these maps
};
