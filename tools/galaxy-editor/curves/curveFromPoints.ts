import type { GalaxyArmCurve } from '../../../src/@types/galaxy/GalaxyArmCurve';
import type { GalaxyCurveNode } from '../../../src/@types/galaxy/GalaxyCurveNode';
import { nearestAngle } from '../../../src/utils/math/nearestAngle';

/** A hand-drawn arm `id` through clicked points, angles unwrapped click to click. */
export function curveFromPoints(
  points: readonly Pick<GalaxyCurveNode, 'angle' | 'radius'>[],
  id: string,
): GalaxyArmCurve {
  let angle = points[0]!.angle;
  const nodes = points.map((p) => {
    angle = nearestAngle(p.angle, angle);
    return { angle, radius: p.radius, width: 0.06, contrast: 0.5 };
  });
  return { id, kind: 'arm', parent: null, look: null, significance: 1, nodes };
}
