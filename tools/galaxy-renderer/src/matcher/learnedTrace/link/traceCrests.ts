import type { CrestField } from '../../../../@types/matcher/CrestField';
import type { CrestPoint } from '../../../../@types/matcher/CrestPoint';
import { ARM_SEED } from '../learnedTrace.constants';
import { cellAt } from './cellAt';
import { claimCrest } from './claimCrest';
import { followCrest } from './followCrest';
import { sampleWrapped } from './sampleWrapped';

/** Every crest of one heat plane, strongest seed first; adds what it takes to `claimed`. */
export function traceCrests(
  field: CrestField,
  claimed: Map<number, readonly [number, number]>,
  minMean: number,
  minLength: number,
): CrestPoint[][] {
  const { width, height, heat } = field;
  const seeds: number[] = [];
  heat.forEach((v, i) => v > ARM_SEED && seeds.push(i));
  seeds.sort((a, b) => heat[b]! - heat[a]!);
  const crests: CrestPoint[][] = [];
  for (const seed of seeds) {
    if (claimed.has(seed)) continue;
    const x = seed % width;
    const y = Math.floor(seed / width);
    const phi = 0.5 * Math.atan2(field.sin2[seed]! / heat[seed]!, field.cos2[seed]! / heat[seed]!);
    const tx = Math.cos(phi);
    const ty = Math.sin(phi);
    const inverse = 1 / (heat[seed]! + 1e-6);
    const off = (-field.offsetX[seed]! * ty + field.offsetY[seed]! * tx) * inverse;
    const shift = Math.min(3, Math.max(-3, off));
    const x0 = x - ty * shift;
    const y0 = y + tx * shift;
    if (claimed.has(cellAt(width, height, x0, y0))) continue;
    const forward = followCrest(field, claimed, x0, y0, tx, ty);
    const back = followCrest(field, claimed, x0, y0, -tx, -ty);
    const points = [
      ...back.reverse(),
      { x: x0, y: y0, strength: sampleWrapped(heat, width, x0, y0) },
      ...forward,
    ];
    const mean = points.reduce((sum, p) => sum + p.strength, 0) / points.length;
    if (points.length < minLength || mean < minMean) {
      claimed.set(seed, [tx, ty]);
      continue;
    }
    claimCrest(claimed, field, points);
    crests.push(points);
  }
  return crests;
}
