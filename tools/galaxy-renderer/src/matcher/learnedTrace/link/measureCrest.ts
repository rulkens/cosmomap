import type { GalaxyCurveNode } from '../../../../../../src/@types/galaxy/GalaxyCurveNode';
import type { CrestField } from '../../../../@types/matcher/CrestField';
import type { CrestPoint } from '../../../../@types/matcher/CrestPoint';
import { smooth1d } from '../../structureTrace/smooth1d';
import {
  ARM_LOW,
  ARM_NET_COLUMNS,
  ARM_NET_MIN_RADIUS,
  ARM_NET_ROWS,
  ARM_NET_STEP_AZIMUTH,
  ARM_NET_STEP_LN,
} from '../learnedTrace.constants';
import { sampleWrapped } from './sampleWrapped';

/** A linked crest as curve nodes, inner end first, with the local width at each. */
export function measureCrest(
  field: CrestField,
  points: readonly CrestPoint[],
  contrast: Float32Array,
): GalaxyCurveNode[] {
  const { width } = field;
  const smooth = points.length > 6;
  let x: ArrayLike<number> = points.map((p) => p.x);
  let y: ArrayLike<number> = points.map((p) => p.y);
  if (smooth) [x, y] = [smooth1d(x, 1.2), smooth1d(y, 1.2)];
  // Where the heat is low the width head means nothing; bridge from its neighbours.
  const known: number[] = [];
  const logs: number[] = [];
  for (let i = 0; i < points.length; i++) {
    const heat = sampleWrapped(field.heat, width, x[i]!, y[i]!);
    if (heat <= ARM_LOW) continue;
    known.push(i);
    logs.push(sampleWrapped(field.logWidth, width, x[i]!, y[i]!) / (heat + 1e-6));
  }
  const filled = points.map((_, i) => {
    if (known.length === 0) return Math.log(0.15);
    const next = known.findIndex((k) => k >= i);
    if (next === 0) return logs[0]!;
    if (next < 0) return logs.at(-1)!;
    const t = (i - known[next - 1]!) / (known[next]! - known[next - 1]!);
    return logs[next - 1]! + t * (logs[next]! - logs[next - 1]!);
  });
  const logWidth = smooth1d(filled, 3);
  const order = points.map((_, i) => i);
  if (y[0]! > y[points.length - 1]!) order.reverse();
  return order
    .filter((_, k) => k % 2 === 0 || k === order.length - 1)
    .map((i) => {
      const lnRadius = Math.log(ARM_NET_MIN_RADIUS) + (y[i]! + 0.5) * 2 * ARM_NET_STEP_LN;
      const radius = Math.exp(lnRadius);
      const angle = (x[i]! + 0.5) * 2 * ARM_NET_STEP_AZIMUTH;
      const row = Math.min(
        ARM_NET_ROWS - 1,
        Math.max(0, Math.floor((lnRadius - Math.log(ARM_NET_MIN_RADIUS)) / ARM_NET_STEP_LN)),
      );
      const turn = angle / (2 * Math.PI);
      const col = Math.floor((turn - Math.floor(turn)) * ARM_NET_COLUMNS) % ARM_NET_COLUMNS;
      return {
        angle,
        radius,
        width: Math.exp(logWidth[i]!) * radius,
        contrast: contrast[row * ARM_NET_COLUMNS + col]!,
      };
    });
}
