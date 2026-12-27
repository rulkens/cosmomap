import type { GalaxyCurveNode } from '../../../src/@types/galaxy/GalaxyCurveNode';
import type { PlacedOutline } from '../@types/PlacedOutline';
import { nearestAngle } from '../../../src/utils/math/nearestAngle';

/** The point of an outline at parameter `t`, turns; 0 ends the `a` axis, .25 the `b`. */
export function ellipsePoint(
  e: PlacedOutline,
  t: number,
  near = 0,
): Pick<GalaxyCurveNode, 'angle' | 'radius'> {
  const u = e.a * Math.cos(2 * Math.PI * t);
  const v = e.b * Math.sin(2 * Math.PI * t);
  const x = (e.x ?? 0) + u * Math.cos(e.angle) - v * Math.sin(e.angle);
  const y = (e.y ?? 0) + u * Math.sin(e.angle) + v * Math.cos(e.angle);
  return { angle: nearestAngle(Math.atan2(y, x), near), radius: Math.hypot(x, y) };
}
