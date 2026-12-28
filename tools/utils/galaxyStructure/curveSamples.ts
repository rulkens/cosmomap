import type { GalaxyCurve } from '../../../src/@types/galaxy/GalaxyCurve';
import type { CurveSample } from '../../@types/galaxyStructure/CurveSample';
import { sampleCurve } from '../../../src/utils/galaxy/structure/curves/nodes/sampleCurve.ts';

/** A curve's smooth line as points 0.005 apart, fine against any match tolerance. */
export function curveSamples(curve: Pick<GalaxyCurve, 'nodes'>): CurveSample[] {
  return sampleCurve(curve.nodes, 0.005).map((n) => ({
    ...n,
    x: n.radius * Math.cos(n.angle),
    y: n.radius * Math.sin(n.angle),
  }));
}
