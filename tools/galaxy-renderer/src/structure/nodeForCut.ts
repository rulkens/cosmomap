import type { GalaxyCurveNode } from '../../../../src/@types/galaxy/GalaxyCurveNode';
import { nearestOnCurve } from '../../../../src/utils/galaxy/structure/curves/nearestOnCurve';
import { insertNode } from '../../../../src/utils/galaxy/structure/curves/nodes/insertNode';

/** `nodes` with a point added where the line passes nearest `place`, and that point's index. */
export function nodeForCut(
  nodes: readonly GalaxyCurveNode[],
  place: { readonly angle: number; readonly radius: number },
): { readonly nodes: readonly GalaxyCurveNode[]; readonly index: number } {
  // Never at an end, where there is nothing to cut off.
  const at = Math.min(nodes.length - 1.01, Math.max(0.01, nearestOnCurve(nodes, place).at));
  return { nodes: insertNode(nodes, at), index: Math.floor(at) + 1 };
}
