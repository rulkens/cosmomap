import type { GalaxyCurve } from '../../../../../../@types/galaxy/GalaxyCurve';
import type { GalaxyCurveNode } from '../../../../../../@types/galaxy/GalaxyCurveNode';
import { curvesClash } from './curvesClash';

/** Whether a drawn curve stays on the disc and crosses none there is, its parent's root aside. */
export function curveFits(
  curves: readonly Pick<GalaxyCurve, 'nodes'>[],
  nodes: readonly GalaxyCurveNode[],
  parent: number | null,
): boolean {
  const root = nodes[0]!;
  if (nodes.length < 2 || Math.max(root.radius, nodes.at(-1)!.radius) > 0.95) return false;
  return !curves.some((other, i) =>
    curvesClash(nodes, other.nodes, i === parent ? 3 * root.width : 0),
  );
}
