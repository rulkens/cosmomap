import type { GalaxyArmCurve } from '../../../../@types/galaxy/GalaxyArmCurve';
import type { GalaxyCurve } from '../../../../@types/galaxy/GalaxyCurve';
import { nameCurves } from './nameCurves';
import { reduceNodes } from './nodes/reduceNodes';

/** Fitted curves as a galaxy holds them: named, and reduced from dense samples to their points. */
export function namedCurves(curves: readonly GalaxyCurve[]): readonly GalaxyArmCurve[] {
  return nameCurves(curves).map((curve) => ({ ...curve, nodes: reduceNodes(curve.nodes) }));
}
