import type { GalaxyArmCurve } from '../../../src/@types/galaxy/GalaxyArmCurve';
import type { GalaxyCurveNode } from '../../../src/@types/galaxy/GalaxyCurveNode';
import { reshapeCurve } from '../curves/reshapeCurve';

/** The arms with curve `id` given new points; its spurs follow where the rules say so. */
export function withNodes(
  arms: readonly GalaxyArmCurve[],
  id: string,
  nodes: readonly GalaxyCurveNode[],
  spursFollow: boolean,
): readonly GalaxyArmCurve[] {
  if (spursFollow) return reshapeCurve(arms, id, nodes);
  return arms.map((curve) => (curve.id === id ? { ...curve, nodes } : curve));
}
