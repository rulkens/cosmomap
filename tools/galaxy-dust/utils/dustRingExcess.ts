import type { GalaxyDustGuideParts } from '../@types/GalaxyDustGuideParts';

const RING_REACH = 5;
const QUANTILE = 0.98;

/** Per ring, how far above the ring profile nearly all measured cells of the rings around stay. */
export function dustRingExcess(
  parts: readonly GalaxyDustGuideParts[],
  rings: number,
): Float32Array {
  return new Float32Array(rings).map((_, ring) => {
    const found: number[] = [];
    // The band widens until it holds enough cells to have a tail.
    for (let reach = RING_REACH; found.length < 100 && reach <= 4 * rings; reach *= 2) {
      found.length = 0;
      for (const one of parts) {
        const end = Math.min(one.rings, ring + reach + 1) * one.az;
        for (let cell = Math.max(0, ring - reach) * one.az; cell < end; cell++) {
          if (one.known[cell]) {
            found.push((one.armGain || 0) * one.arms[cell]! + one.residual[cell]!);
          }
        }
      }
    }
    found.sort((a, b) => a - b);
    return found[Math.floor(QUANTILE * (found.length - 1))] ?? 2;
  });
}
