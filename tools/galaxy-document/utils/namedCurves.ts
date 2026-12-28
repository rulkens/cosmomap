import type { GalaxyArmCurve } from '../../../src/@types/galaxy/GalaxyArmCurve';
import type { GalaxyCurve } from '../../../src/@types/galaxy/GalaxyCurve';
import { nameCurves } from '../../../src/utils/galaxy/structure/curves/nameCurves';
import { reduceNodes } from '../../../src/utils/galaxy/structure/curves/nodes/reduceNodes';

/** Fitted curves as a galaxy holds them: named, and reduced from dense samples to their points. */
export function namedCurves(curves: readonly GalaxyCurve[]): readonly GalaxyArmCurve[] {
  return nameCurves(curves).map((curve) => ({ ...curve, nodes: reduceNodes(curve.nodes) }));
}
