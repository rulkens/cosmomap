import type { GalaxyMaps } from '../../../src/layers/milkyWay/@types/galaxy/GalaxyMaps';
import { GALAXY_MAP_NAMES } from '../../../src/layers/milkyWay/document/data/maps/galaxyMapNames.constants';
import { unpaintedMaps } from '../../../src/layers/milkyWay/document/utils/invent/unpaintedMaps';

/** Whether the five maps are `unpaintedMaps`' to the code: a document need not store those. */
export function areUnpaintedMaps(maps: GalaxyMaps): boolean {
  const blank = unpaintedMaps([]);
  return GALAXY_MAP_NAMES.every((name) => {
    const { grid, codes } = maps[name];
    const { grid: size, codes: empty } = blank[name];
    return (
      grid.kind === 'square' &&
      size.kind === 'square' &&
      grid.size === size.size &&
      codes.length === empty.length &&
      codes.every((code, i) => code === empty[i])
    );
  });
}
