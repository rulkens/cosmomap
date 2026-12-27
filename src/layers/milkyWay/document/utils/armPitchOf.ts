import type { GalaxyArmCurve } from '../../../../@types/galaxy/GalaxyArmCurve';
import { radToDeg } from '../../../../utils/math/radToDeg';
import { leastSquaresSlope } from '../../../../utils/math/leastSquaresSlope';

/**
 * Pitch in degrees of a galaxy's arms, from the log spiral fitted to each; null without arms.
 *
 * @note Slopes are averaged, not angles, so scaling every arm's winding by one factor scales the
 * tangent of this exactly.
 */
export function armPitchOf(curves: readonly GalaxyArmCurve[]): number | null {
  let slopes = 0;
  let weight = 0;
  for (const { kind, nodes } of curves) {
    if (kind !== 'arm') continue;
    const slope = leastSquaresSlope(nodes.map((node) => [node.angle, Math.log(node.radius)]));
    if (slope === null) continue;
    slopes += nodes.length * Math.abs(slope);
    weight += nodes.length;
  }
  return weight > 0 ? radToDeg(Math.atan(slopes / weight)) : null;
}
