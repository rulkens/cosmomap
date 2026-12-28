import { DUST_PATCHES_CELL_KPC, DUST_PATCHES_MAX_SIDE } from '../data/dustPatches.constants';

/** Cells across a disc of `radiusKpc`, a multiple of eight. */
export function dustPatchesSideOf(radiusKpc: number): number {
  const cells = Math.round((2 * radiusKpc) / DUST_PATCHES_CELL_KPC / 8) * 8;
  return Math.min(Math.max(cells, 8), DUST_PATCHES_MAX_SIDE);
}
