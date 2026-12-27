import type { GalaxyDustGuide } from '../../../src/layers/milkyWay/field/dustGen/@types/GalaxyDustGuide';

/**
 * A log-polar column map averaged into guide cells: the area-weighted mean of each cell's
 * measured texels, and the share of its area they cover. `width` x `height` must divide evenly.
 */
export function binDustColumn(
  map: {
    readonly width: number;
    readonly height: number;
    readonly rMin: number;
    readonly column: Float32Array;
    /** Non-zero where measured. */
    readonly coverage: Uint8Array;
  },
  az: number,
  rings: number,
): GalaxyDustGuide {
  const across = map.width / az;
  const down = map.height / rings;
  const column = new Float32Array(az * rings);
  const coverage = new Float32Array(az * rings);
  for (let ring = 0; ring < rings; ring++) {
    for (let i = 0; i < az; i++) {
      let sum = 0;
      let seen = 0;
      let area = 0;
      for (let y = ring * down; y < (ring + 1) * down; y++) {
        const weight = map.rMin ** (-2 * (y / map.height));
        for (let x = i * across; x < (i + 1) * across; x++) {
          area += weight;
          if (!map.coverage[y * map.width + x]) continue;
          seen += weight;
          sum += weight * map.column[y * map.width + x]!;
        }
      }
      column[ring * az + i] = seen ? sum / seen : 0;
      coverage[ring * az + i] = seen / area;
    }
  }
  return { az, rings, column, coverage };
}
