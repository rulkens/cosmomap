import type { GalaxyArmCurve } from '../../../src/@types/galaxy/GalaxyArmCurve';
import type { GalaxyCurveNode } from '../../../src/@types/galaxy/GalaxyCurveNode';
import { CURVE_RADIUS_LIMITS } from '../../../src/data/galaxy/curveLimits.constants';
import { nearestOnCurve } from '../../../src/utils/galaxy/structure/curves/nearestOnCurve';
import { curveSegment } from '../../../src/utils/galaxy/structure/curves/nodes/curveSegment';

const placeAt = (nodes: readonly GalaxyCurveNode[], at: number) =>
  curveSegment(nodes, Math.floor(at))(at - Math.floor(at));

/**
 * `arms` after curve `index` changed from `before`: each spur shifts whole, by what its parent
 * moved under its first point, and its own spurs after it.
 */
export function carrySpurs(
  arms: readonly GalaxyArmCurve[],
  index: number,
  before: GalaxyArmCurve,
): readonly GalaxyArmCurve[] {
  const [least, most] = CURVE_RADIUS_LIMITS;
  const after = arms[index]!;
  return arms.reduce((moved, spur, i) => {
    if (spur.parent !== after.id) return moved;
    const { at } = nearestOnCurve(before.nodes, spur.nodes[0]!);
    const was = placeAt(before.nodes, at);
    // With a point added or removed, `at` counts other stretches: the spur stays where it was.
    const is =
      after.nodes.length === before.nodes.length
        ? placeAt(after.nodes, at)
        : nearestOnCurve(after.nodes, was);
    const turn = is.angle - was.angle;
    const grow = is.radius / was.radius;
    if (turn === 0 && grow === 1) return moved;
    const nodes = spur.nodes.map((n) => ({
      ...n,
      angle: n.angle + turn,
      radius: Math.min(most, Math.max(least, n.radius * grow)),
    }));
    const next = moved.map((curve, j) => (j === i ? { ...curve, nodes } : curve));
    return carrySpurs(next, i, spur);
  }, arms);
}
