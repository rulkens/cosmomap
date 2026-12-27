import type { GalaxyArmCurve } from '../../../../@types/galaxy/GalaxyArmCurve';
import type { GalaxyCurveNode } from '../../../../@types/galaxy/GalaxyCurveNode';
import { curveArcLengths } from '../curves/curveArcLengths';
import { nearestOnCurve } from '../curves/nearestOnCurve';
import { sampleCurve } from '../curves/nodes/sampleCurve';

/** The middle of the longest stretch of `arm` that no spur leaves. */
export function freeRoot(arms: readonly GalaxyArmCurve[], arm: GalaxyArmCurve): GalaxyCurveNode {
  const samples = sampleCurve(arm.nodes);
  const along = curveArcLengths(samples);
  const at = (length: number) => along.findIndex((s) => s >= length);
  const roots = arms
    .filter((c) => c.parent === arm.id)
    .map((c) => {
      const place = nearestOnCurve(arm.nodes, c.nodes[0]!);
      const radii = samples.map((n) =>
        Math.hypot(n.radius - place.radius, (n.angle - place.angle) * place.radius),
      );
      return along[radii.indexOf(Math.min(...radii))]!;
    });
  const ends = [0, ...roots, along.at(-1)!].sort((a, b) => a - b);
  const gaps = ends.slice(1).map((to, i) => ({ from: ends[i]!, size: to - ends[i]! }));
  const widest = gaps.reduce((best, gap) => (gap.size > best.size ? gap : best));
  return samples[at(widest.from + widest.size / 2)]!;
}
