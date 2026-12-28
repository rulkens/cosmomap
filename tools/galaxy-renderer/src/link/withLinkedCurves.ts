import type { GalaxyArmCurve } from '../../../../src/@types/galaxy/GalaxyArmCurve';
import type { Galaxy } from '../../../../src/layers/milkyWay/@types/galaxy/Galaxy';
import { asLinked } from './asLinked';

/** `next`, an edit of `was`, with the curves it wrote as a link will carry them (`asLinked`). */
export function withLinkedCurves(was: Galaxy, next: Galaxy): Galaxy {
  if (next.arms === was.arms && next.maps.curves === was.maps.curves) return next;
  const had = new Set([...was.arms, ...was.maps.curves]);
  const linked = asLinked([...was.maps.curves, ...was.arms]);
  const written = (curves: readonly GalaxyArmCurve[]) =>
    curves.map((curve) => (had.has(curve) ? curve : { ...curve, nodes: curve.nodes.map(linked) }));
  return {
    ...next,
    arms: next.arms === was.arms ? next.arms : written(next.arms),
    maps:
      next.maps.curves === was.maps.curves
        ? next.maps
        : { ...next.maps, curves: written(next.maps.curves) },
  };
}
