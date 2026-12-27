import type { GalaxyArmCurve } from '../../../src/@types/galaxy/GalaxyArmCurve';
import type { GalaxyCurveNode } from '../../../src/@types/galaxy/GalaxyCurveNode';
import { carrySpurs } from './carrySpurs';

/** The arms with curve `id` given new points, its spurs following it. */
export function reshapeCurve(
  arms: readonly GalaxyArmCurve[],
  id: string,
  nodes: readonly GalaxyCurveNode[],
): readonly GalaxyArmCurve[] {
  const index = arms.findIndex((curve) => curve.id === id);
  const next = arms.map((curve, i) => (i === index ? { ...curve, nodes } : curve));
  return carrySpurs(next, index, arms[index]!);
}
