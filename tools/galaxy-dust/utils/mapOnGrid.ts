import type { GalaxyMap } from '../../../src/@types/galaxy/GalaxyMap';
import type { GalaxyMapGrid } from '../../../src/@types/galaxy/GalaxyMapGrid';
import { galaxyMapCodesOf } from '../../../src/utils/galaxy/galaxyMapCodesOf';
import { galaxyMapOfCodes } from '../../../src/utils/galaxy/galaxyMapOfCodes';

/**
 * `map` on the finer log-polar `grid` of the same `rMin`, each cell lying inside one of the map's:
 * the cells repeat, code for code. For a grid no finer the map is returned as it is.
 */
export function mapOnGrid(map: GalaxyMap, grid: GalaxyMapGrid): GalaxyMap {
  if (map.grid.kind !== 'polar' || grid.kind !== 'polar') return map;
  if (grid.columns <= map.grid.columns) return map;
  const across = grid.columns / map.grid.columns;
  const down = grid.rings / map.grid.rings;
  if (!Number.isInteger(across) || !Number.isInteger(down)) {
    throw new Error(`a ${map.grid.columns}-column map does not fit ${grid.columns} columns`);
  }
  const codes = galaxyMapCodesOf(map);
  const finer = new Float32Array(grid.columns * grid.rings);
  for (let ring = 0; ring < grid.rings; ring++) {
    const from = Math.floor(ring / down) * map.grid.columns;
    for (let column = 0; column < grid.columns; column++) {
      finer[ring * grid.columns + column] = codes[from + Math.floor(column / across)]!;
    }
  }
  return galaxyMapOfCodes(finer, grid);
}
