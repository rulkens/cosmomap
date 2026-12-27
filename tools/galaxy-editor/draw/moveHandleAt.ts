import type { DiscProjection } from '../@types/DiscProjection';
import type { GalaxyCurveNode } from '../../../src/@types/galaxy/GalaxyCurveNode';
import { sampleCurve } from '../../../src/utils/galaxy/structure/curves/nodes/sampleCurve';

/**
 * Where a curve's move handle sits: `gap` drawing units off the middle of the line by length, on
 * the side away from the disc's centre. Null where the picture cannot show it.
 */
export function moveHandleAt(
  nodes: readonly GalaxyCurveNode[],
  projection: Pick<DiscProjection, 'toScreen'>,
  gap: number,
): readonly [number, number] | null {
  const points = sampleCurve(nodes)
    .map((n) => projection.toScreen(n.angle, n.radius))
    .filter((p) => p !== null);
  const steps = points
    .slice(1)
    .map((p, i) => Math.hypot(p[0] - points[i]![0], p[1] - points[i]![1]));
  const half = steps.reduce((sum, step) => sum + step, 0) / 2;
  let walked = 0;
  const at = steps.findIndex((step) => (walked += step) >= half);
  const centre = projection.toScreen(0, 0);
  if (at < 0 || !centre) return null;
  const [ax, ay] = points[at]!;
  const [bx, by] = points[at + 1]!;
  const [x, y] = [(ax + bx) / 2, (ay + by) / 2];
  const length = steps[at]! || 1;
  const [nx, ny] = [(ay - by) / length, (bx - ax) / length];
  const out = nx * (x - centre[0]) + ny * (y - centre[1]) < 0 ? -gap : gap;
  return [x + nx * out, y + ny * out];
}
