import type { GalaxyCurve } from '../../../src/@types/galaxy/GalaxyCurve';
import type { GalaxyCurveNode } from '../../../src/@types/galaxy/GalaxyCurveNode';

/** The curve whose node lies closest to `at` in the disc plane. */
export function nearestCurveIndex(curves: readonly GalaxyCurve[], at: GalaxyCurveNode): number {
  const gap = (n: GalaxyCurveNode) =>
    Math.hypot(
      n.radius * Math.cos(n.angle) - at.radius * Math.cos(at.angle),
      n.radius * Math.sin(n.angle) - at.radius * Math.sin(at.angle),
    );
  const distances = curves.map((curve) => Math.min(...curve.nodes.map(gap)));
  return distances.indexOf(Math.min(...distances));
}
