import type { TraceSide } from '../../../../@types/matcher/TraceSide';
import { windingScore } from '../path/windingScore';
import { quantileOf } from '../../../../../utils/math/quantileOf';
import { TRACE_COLUMNS } from '../structureTrace.constants';

/** Rows over which pixel-to-pixel change is compared with change across several pixels. */
const GRAIN_ROWS = [100, 200] as const;
const GRAIN_REACH = 8;

/**
 * What the whole image is like, as the node model's last inputs: ridge strength, how much
 * better one winding sense scores, the network's agreement and heat, and the image's grain.
 * `reference` also scales the per-node brightness features.
 */
export function imageFeatures(
  side: TraceSide,
  other: TraceSide,
  heat: Float32Array,
  agreement: number,
): { reference: number; features: number[] } {
  const bank = side.sets[0]!.bank;
  const strongest = bank[0]!.map((_, i) => bank.reduce((m, p) => Math.max(m, p[i]!), 0));
  const seen = (_: number, i: number) => !side.excluded[i];
  const reference = quantileOf(strongest.filter(seen), 0.95) + 1e-9;
  const seenHeat = heat.filter(seen);
  const winding = (s: TraceSide) =>
    s.sets.reduce((total, { rewards }) => total + windingScore(rewards), 0);
  let fine = 0;
  let coarse = 0;
  for (let row = GRAIN_ROWS[0]; row < GRAIN_ROWS[1]; row++)
    for (let col = 0; col < TRACE_COLUMNS; col++) {
      const i = row * TRACE_COLUMNS + col;
      const at = (d: number) => row * TRACE_COLUMNS + ((col + d) % TRACE_COLUMNS);
      if (side.excluded[i] || side.excluded[at(GRAIN_REACH)]) continue;
      fine += Math.abs(side.clean[at(1)]! - side.clean[i]!);
      coarse += Math.abs(side.clean[at(GRAIN_REACH)]! - side.clean[i]!);
    }
  return {
    reference,
    features: [
      Math.log(reference),
      Math.log((winding(side) + 1) / (winding(other) + 1)),
      agreement,
      quantileOf(seenHeat, 0.9),
      quantileOf(seenHeat, 0.98),
      fine / (coarse + 1e-12),
    ],
  };
}
