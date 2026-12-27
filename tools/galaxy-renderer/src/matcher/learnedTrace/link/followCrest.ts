import type { CrestField } from '../../../../@types/matcher/CrestField';
import type { CrestPoint } from '../../../../@types/matcher/CrestPoint';
import { ARM_LOW, ARM_MAX_GAP, ARM_MAX_GAP_UNCOVERED } from '../learnedTrace.constants';
import { cellAt } from './cellAt';
import { sampleWrapped } from './sampleWrapped';

/**
 * Walk one cell at a time along the predicted tangent, pulled onto the crest by the predicted
 * offset, until the heat stays low or the walk runs along a curve already `claimed`.
 */
export function followCrest(
  field: CrestField,
  claimed: ReadonlyMap<number, readonly [number, number]>,
  startX: number,
  startY: number,
  headingX: number,
  headingY: number,
): CrestPoint[] {
  const { width, height } = field;
  const read = (plane: Float32Array, x: number, y: number): number =>
    sampleWrapped(plane, width, x, y);
  let x = startX;
  let y = startY;
  let hx = headingX;
  let hy = headingY;
  const points: CrestPoint[] = [];
  let gap = 0;
  let over = 0;
  let turned = 0;
  for (let step = 0; step < 900; step++) {
    if (gap === 0) {
      const phi = 0.5 * Math.atan2(read(field.sin2, x, y), read(field.cos2, x, y));
      let tx = Math.cos(phi);
      let ty = Math.sin(phi);
      if (tx * hx + ty * hy < 0) [tx, ty] = [-tx, -ty];
      if (tx * hx + ty * hy > 0.5) {
        hx = 0.65 * hx + 0.35 * tx;
        hy = 0.65 * hy + 0.35 * ty;
        const length = Math.hypot(hx, hy);
        hx /= length;
        hy /= length;
      }
    }
    let nextX = x + hx;
    let nextY = y + hy;
    const strength = read(field.heat, nextX, nextY);
    if (nextY < -0.5 || nextY > height - 0.5) break;
    if (strength >= ARM_LOW) {
      const inverse = 1 / (strength + 1e-6);
      const off =
        (-read(field.offsetX, nextX, nextY) * hy + read(field.offsetY, nextX, nextY) * hx) *
        inverse;
      const pull = Math.min(2, Math.max(-2, off)) * 0.45;
      nextX -= pull * hy;
      nextY += pull * hx;
      gap = 0;
    } else {
      gap++;
      const seen = field.coverage[cellAt(width, height, nextX, nextY)];
      if (gap > (seen ? ARM_MAX_GAP : ARM_MAX_GAP_UNCOVERED)) break;
    }
    const owner = claimed.get(cellAt(width, height, nextX, nextY));
    over = owner && Math.abs(owner[0] * hx + owner[1] * hy) > 0.9 ? over + 1 : 0;
    if (over > 3) break;
    x = nextX;
    y = nextY;
    points.push({ x, y, strength });
    turned += Math.abs(hx);
    if (turned > 2 * width) break;
  }
  while (points.length > 0 && points.at(-1)!.strength < ARM_LOW) points.pop();
  return over > 3 ? points.slice(0, -3) : points;
}
