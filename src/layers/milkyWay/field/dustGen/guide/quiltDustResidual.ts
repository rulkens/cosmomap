import { mulberry32 } from '../../../../../../packages/shared/src/utils/random/mulberry32';
import type { GalaxyDustGuideParts } from '../@types/GalaxyDustGuideParts';
import type { GalaxyDustPatchSource } from '../@types/GalaxyDustPatchSource';

const PATCH = 8;
const STEP = 5;
/** Rings a patch may be borrowed from, above or below: cavity and cloud sizes follow radius. */
const RING_REACH = 5;
const TRIES = 50;
const CHOICES = 4;
const SEAM_ROUNDS = 60;
/** Per round of spreading the border mismatch into the fill. */
const SEAM_DECAY = 0.93;

/**
 * Fills the unmeasured cells of a residual with patches from measured galaxies, matched on their
 * overlap (Efros & Freeman image quilting); the mismatch left at the measured border is spread
 * into the fill so no edge shows. Patches keep their ring band but take any azimuth.
 */
export function quiltDustResidual(
  target: GalaxyDustGuideParts,
  sources: readonly GalaxyDustPatchSource[],
  seed: number,
): Float32Array {
  const { az, rings, residual, known } = target;
  const random = mulberry32(seed);
  const cellAt = (x: number, y: number) => y * az + (((x % az) + az) % az);
  const sum = new Float32Array(az * rings);
  const weightSq = new Float32Array(az * rings);

  // Per source and corner, whether a whole patch there is measured: the search asks often.
  const whole = sources.map((source) => {
    const found = new Uint8Array(az * rings);
    for (let y = 0; y <= rings - PATCH; y++) {
      for (let x = 0; x < az; x++) {
        let all = 1;
        for (let dy = 0; all && dy < PATCH; dy++) {
          for (let dx = 0; all && dx < PATCH; dx++) all = source.known[cellAt(x + dx, y + dy)]!;
        }
        found[y * az + x] = all;
      }
    }
    return found;
  });

  for (let top = 1 - STEP; top < rings; top += STEP) {
    for (let left = 0; left < az; left += STEP) {
      const cells: { cell: number; dx: number; dy: number }[] = [];
      for (let dy = Math.max(0, -top); dy < Math.min(PATCH, rings - top); dy++) {
        for (let dx = 0; dx < PATCH; dx++)
          cells.push({ cell: cellAt(left + dx, top + dy), dx, dy });
      }
      if (cells.every(({ cell }) => known[cell])) continue;
      const best: { source: GalaxyDustPatchSource; x: number; y: number; cost: number }[] = [];
      // The ring band widens until a measured patch turns up.
      for (let reach = RING_REACH; best.length === 0 && reach <= 4 * rings; reach *= 2) {
        for (let k = 0; k < TRIES; k++) {
          const pickedSource = Math.floor(random() * sources.length);
          const source = sources[pickedSource]!;
          const x = Math.floor(random() * az);
          const wanted = top + Math.floor(random() * (2 * reach + 1)) - reach;
          const y = Math.min(rings - PATCH, Math.max(0, wanted));
          if (!whole[pickedSource]![y * az + x]) continue;
          let cost = 0;
          let count = 0;
          for (const { cell, dx, dy } of cells) {
            if (!known[cell] && !weightSq[cell]) continue;
            const current = known[cell] ? residual[cell]! : sum[cell]! / Math.sqrt(weightSq[cell]!);
            cost += (source.residual[cellAt(x + dx, y + dy)]! - current) ** 2;
            count++;
          }
          best.push({ source, x, y, cost: cost / (count || 1) });
          best.sort((a, b) => a.cost - b.cost);
          best.length = Math.min(best.length, CHOICES);
        }
      }
      const pick = best[Math.floor(random() * best.length)];
      if (!pick) continue;
      for (const { cell, dx, dy } of cells) {
        const weight = Math.min(dx + 1, PATCH - dx) * Math.min(dy + 1, PATCH - dy);
        sum[cell]! += weight * pick.source.residual[cellAt(pick.x + dx, pick.y + dy)]!;
        weightSq[cell]! += weight * weight;
      }
    }
  }
  // Root of squares, not the sum of weights: a plain average would flatten the contrast.
  const filled = sum.map((total, cell) => total / (Math.sqrt(weightSq[cell]!) || 1));

  const seam = new Float32Array(az * rings);
  const pinned = (cell: number) => known[cell] === 1 && weightSq[cell]! > 0;
  for (let cell = 0; cell < az * rings; cell++) {
    if (pinned(cell)) seam[cell] = residual[cell]! - filled[cell]!;
  }
  for (let round = 0; round < SEAM_ROUNDS; round++) {
    for (let y = 0; y < rings; y++) {
      for (let x = 0; x < az; x++) {
        const cell = y * az + x;
        if (known[cell]) continue;
        const around =
          seam[cellAt(x - 1, y)]! +
          seam[cellAt(x + 1, y)]! +
          seam[cellAt(x, Math.max(0, y - 1))]! +
          seam[cellAt(x, Math.min(rings - 1, y + 1))]!;
        seam[cell] = (SEAM_DECAY * around) / 4;
      }
    }
  }
  return filled.map((value, cell) => (known[cell] ? residual[cell]! : value + seam[cell]!));
}
