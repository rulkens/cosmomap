import type { PaintArm } from '../@types/PaintArm';
import { upsampleKnots } from './upsampleKnots';

/** The points drawn along a curve, in the disc plane. */
export function curvePoints(arm: PaintArm): { px: Float64Array; py: Float64Array } {
  const a = upsampleKnots(arm.a);
  const u = upsampleKnots(arm.u);
  const px = a.map((angle, i) => Math.exp(u[i]!) * Math.cos(angle));
  const py = a.map((angle, i) => Math.exp(u[i]!) * Math.sin(angle));
  return { px, py };
}
