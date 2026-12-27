import type { GalaxyArmCurve } from '../../../../@types/galaxy/GalaxyArmCurve';
import type { GalaxyCurve } from '../../../../@types/galaxy/GalaxyCurve';
import { sampleCurve } from './nodes/sampleCurve';

/** One list per galaxy list: what is made from the curves is kept by their identity. */
const held = new WeakMap<readonly GalaxyArmCurve[], readonly GalaxyCurve[]>();

/**
 * A galaxy's curves as the tracers' lists have them: the smooth line through the points, densely
 * sampled, and a spur's parent by position.
 */
export function indexedCurves(curves: readonly GalaxyArmCurve[]): readonly GalaxyCurve[] {
  const known = held.get(curves);
  if (known) return known;
  const places = new Map(curves.map((curve, i) => [curve.id, i]));
  const indexed = curves.map((curve) => ({
    ...curve,
    nodes: sampleCurve(curve.nodes),
    parent: curve.parent === null ? null : places.get(curve.parent)!,
  }));
  held.set(curves, indexed);
  return indexed;
}
