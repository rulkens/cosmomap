import { decodeGalaxyMap } from '../../../../../utils/galaxy/decodeGalaxyMap';
import type { GalaxyMaps } from '../../../@types/galaxy/GalaxyMaps';
import type { GalaxyRings } from '../@types/GalaxyRings';

/** A galaxy's amounts by radius, when its maps are one column wide and so say nothing else. */
export function galaxyRingsOf({ dust, young, old, colour }: GalaxyMaps): GalaxyRings | null {
  const { grid } = old;
  if (grid.kind !== 'polar' || grid.columns !== 1) return null;
  return {
    rMin: grid.rMin,
    dust: Array.from(decodeGalaxyMap(dust, 'light')),
    young: Array.from(decodeGalaxyMap(young, 'light')),
    old: Array.from(decodeGalaxyMap(old, 'light')),
    colour: Array.from(decodeGalaxyMap(colour, 'colour')),
  };
}
