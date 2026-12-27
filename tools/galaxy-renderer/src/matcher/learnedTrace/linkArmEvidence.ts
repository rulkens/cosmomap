import type { GalaxyCurve } from '../../../../../src/@types/galaxy/GalaxyCurve';
import type { CrestPoint } from '../../../@types/matcher/CrestPoint';
import type { GalaxyArmEvidence } from '../../../@types/matcher/GalaxyArmEvidence';
import {
  ARM_MIN_LENGTH,
  ARM_MIN_MEAN,
  SPUR_MIN_LENGTH,
  SPUR_MIN_MEAN,
} from './learnedTrace.constants';
import { attachSpur } from './link/attachSpur';
import { crestField } from './link/crestField';
import { joinCrests } from './link/joinCrests';
import { measureCrest } from './link/measureCrest';
import { traceCrests } from './link/traceCrests';

/**
 * The network's evidence as arm and spur curves, untrimmed (see finishArmCurves);
 * `significance` is the mean heat along one.
 */
export function linkArmEvidence(evidence: GalaxyArmEvidence): GalaxyCurve[] {
  const claimed = new Map<number, readonly [number, number]>();
  const mean = (points: readonly CrestPoint[]): number =>
    points.reduce((sum, p) => sum + p.strength, 0) / points.length;

  const arm = crestField(evidence, evidence.arm);
  const arms = joinCrests(traceCrests(arm, claimed, ARM_MIN_MEAN, ARM_MIN_LENGTH), arm.width);
  const curves: GalaxyCurve[] = arms.map((points) => ({
    kind: 'arm',
    parent: null,
    significance: mean(points),
    nodes: measureCrest(arm, points, evidence.contrast),
  }));
  const spur = crestField(evidence, evidence.spur);
  for (const points of traceCrests(spur, claimed, SPUR_MIN_MEAN, SPUR_MIN_LENGTH))
    curves.push({
      kind: 'spur',
      significance: mean(points),
      ...attachSpur(measureCrest(spur, points, evidence.contrast), curves),
    });
  return curves;
}
