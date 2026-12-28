import type { GalaxyArmCurve } from '../../../src/@types/galaxy/GalaxyArmCurve';
import { CURVE_RADIUS_LIMITS } from '../../../src/data/galaxy/curveLimits.constants';
import { nearestOnCurve } from '../../../src/utils/galaxy/structure/curves/nearestOnCurve';
import { moveNode } from '../../../src/utils/galaxy/structure/curves/nodes/moveNode';
import { reshapeCurve } from './reshapeCurve';

/**
 * The arms with point `i` of curve `id` put at `to`. A spur's first point goes to the place on its
 * parent nearest `to`.
 */
export function moveCurvePoint(
  arms: readonly GalaxyArmCurve[],
  id: string,
  i: number,
  to: { readonly angle: number; readonly radius: number },
): readonly GalaxyArmCurve[] {
  const curve = arms.find((c) => c.id === id)!;
  const [least, most] = CURVE_RADIUS_LIMITS;
  const held = { angle: to.angle, radius: Math.min(most, Math.max(least, to.radius)) };
  const parent = i === 0 ? arms.find((other) => other.id === curve.parent) : undefined;
  const at = parent ? nearestOnCurve(parent.nodes, held) : held;
  return reshapeCurve(arms, id, moveNode(curve.nodes, i, at));
}
