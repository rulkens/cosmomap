import type { PaintArm } from '../@types/PaintArm';
import { curvePoints } from './curvePoints';

/**
 * A spur or short piece: its strength at each point drawn along it. Ends trail off over some
 * widths, never more than a quarter of its length, so the middle half stays whole however short.
 */
export function stubTaper(arm: PaintArm): Float64Array {
  const { px, py } = curvePoints(arm);
  const along = new Float64Array(px.length);
  for (let i = 1; i < px.length; i++) {
    along[i] = along[i - 1]! + Math.hypot(px[i]! - px[i - 1]!, py[i]! - py[i - 1]!);
  }
  const length = along[px.length - 1]!;
  let width = 0;
  for (let i = 0; i < arm.lw.length; i++) width += Math.exp(arm.lw[i]!) / arm.lw.length;
  const over = Math.max(1e-4, Math.min(length / 4, 4 * width));
  return along.map((s) => {
    const t = Math.min(1, Math.max(0, Math.min(s, length - s) / over));
    return t * t * (3 - 2 * t);
  });
}
