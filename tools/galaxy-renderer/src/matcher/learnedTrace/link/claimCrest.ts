import type { CrestField } from '../../../../@types/matcher/CrestField';
import type { CrestPoint } from '../../../../@types/matcher/CrestPoint';
import { ARM_NET_STEP_LN } from '../learnedTrace.constants';
import { sampleWrapped } from './sampleWrapped';

/** Mark the cells a curve covers, with its direction there, so later walks do not repeat it. */
export function claimCrest(
  claimed: Map<number, readonly [number, number]>,
  field: CrestField,
  points: readonly CrestPoint[],
): void {
  const { width, height } = field;
  points.forEach(({ x, y }, i) => {
    const a = points[Math.max(i - 2, 0)]!;
    const b = points[Math.min(i + 2, points.length - 1)]!;
    const length = Math.hypot(b.x - a.x, b.y - a.y) + 1e-9;
    const tangent = [(b.x - a.x) / length, (b.y - a.y) / length] as const;
    const fwhm = Math.exp(
      sampleWrapped(field.logWidth, width, x, y) / (sampleWrapped(field.heat, width, x, y) + 1e-6),
    );
    // In units of an output cell, twice the input step.
    const reach = Math.max(2, (0.45 * fwhm) / (2 * ARM_NET_STEP_LN));
    const r = Math.ceil(reach);
    for (let dy = -r; dy <= r; dy++) {
      const row = Math.round(y) + dy;
      if (row < 0 || row >= height) continue;
      for (let dx = -r; dx <= r; dx++)
        if (dx * dx + dy * dy <= reach * reach)
          claimed.set(row * width + ((((Math.round(x) + dx) % width) + width) % width), tangent);
    }
  });
}
