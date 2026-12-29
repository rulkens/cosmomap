import { DUST_PATCHES_KNOT_REACH_KPC } from '../data/dustPatches.constants';

/**
 * Move HII knots (`[x, z, share, radius pc]`, the disc's rim at 1) onto the brightest young cell near
 * each, so that pink sits in the clusters the patches made. The first knot chooses first, and no two
 * take one cell.
 */
export function dustPatchesKnotsOnYoung(
  knots: readonly (readonly [number, number, number, number])[],
  young: Float32Array,
  side: number,
  radiusKpc: number,
): (readonly [number, number, number, number])[] {
  const reach = Math.max(1, Math.round((DUST_PATCHES_KNOT_REACH_KPC / radiusKpc) * (side / 2)));
  const cellOf = (v: number) => Math.min(side - 1, Math.max(0, Math.floor(((v + 1) / 2) * side)));
  const at = (i: number) => ((i + 0.5) * 2) / side - 1;
  const taken = new Set<number>();
  return knots.map(([x, z, share, radius]) => {
    let best = -1;
    for (let dy = -reach; dy <= reach; dy++) {
      for (let dx = -reach; dx <= reach; dx++) {
        const column = cellOf(x) + dx;
        const row = cellOf(z) + dy;
        if (dx * dx + dy * dy > reach * reach) continue;
        if (column < 0 || row < 0 || column >= side || row >= side) continue;
        const cell = row * side + column;
        if (!taken.has(cell) && (best < 0 || young[cell]! > young[best]!)) best = cell;
      }
    }
    if (best < 0 || young[best] === 0) return [x, z, share, radius];
    taken.add(best);
    return [at(best % side), at(Math.floor(best / side)), share, radius];
  });
}
