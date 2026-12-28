import type { GalaxyMapGrid } from '../../@types/galaxy/GalaxyMapGrid';

/** A map's cells across and down: columns and rings, or a square's side twice. */
export function galaxyMapSizeOf(grid: GalaxyMapGrid): { width: number; height: number } {
  return grid.kind === 'square'
    ? { width: grid.size, height: grid.size }
    : { width: grid.columns, height: grid.rings };
}
