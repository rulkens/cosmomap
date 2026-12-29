import type { GalaxyMapGrid } from '../../@types/galaxy/GalaxyMapGrid';

/**
 * The mean of a map's cells by the disc area each covers. A polar grid's cell is taken at its
 * ring's middle radius and the hole inside its first ring counted at that ring's mean, as
 * `lightGridOf` measures them.
 */
export function galaxyMapAreaMean(values: ArrayLike<number>, grid: GalaxyMapGrid): number {
  if (grid.kind === 'square') {
    let sum = 0;
    for (let cell = 0; cell < values.length; cell++) sum += values[cell]!;
    return sum / values.length;
  }
  const { columns, rings, rMin } = grid;
  const step = -Math.log(rMin) / rings;
  let weighted = 0;
  let area = 0;
  for (let ring = 0; ring < rings; ring++) {
    const radius = rMin ** (1 - (ring + 0.5) / rings);
    const cellArea = radius ** 2 * ((2 * Math.PI * step) / columns);
    let sum = 0;
    for (let column = 0; column < columns; column++) sum += values[ring * columns + column]!;
    weighted += cellArea * sum;
    area += cellArea * columns;
    if (ring === 0) {
      const core = Math.PI * rMin ** 2;
      weighted += (core * sum) / columns;
      area += core;
    }
  }
  return weighted / area;
}
