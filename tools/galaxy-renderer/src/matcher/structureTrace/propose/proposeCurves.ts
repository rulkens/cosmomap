import type { GalaxyCurve } from '../../../../../../src/@types/galaxy/GalaxyCurve';
import type { TraceEvidenceGrid } from '../../../../@types/matcher/TraceEvidenceGrid';
import type { TraceProposal } from '../../../../@types/matcher/TraceProposal';
import type { TraceSide } from '../../../../@types/matcher/TraceSide';
import { candidateFromPath } from '../curve/candidateFromPath';
import { gaussianBlur } from '../filter/gaussianBlur';
import { candidatePaths } from '../path/candidatePaths';
import { segmentRewards } from '../path/segmentRewards';
import { TRACE_ROWS, TRACE_SLOPES, TRACE_STRIDE } from '../structureTrace.constants';
import { linkedProposal } from './linkedProposal';

/** Scales arm heat (0..1) to the reward units of a ridge response in row noise. */
const HEAT_GAIN = 10;

/**
 * Three ways to find a curve: ridge filters on the image, the best paths through the
 * network's heat, and the network's own linked crests.
 */
export function proposeCurves(
  side: TraceSide,
  evidence: TraceEvidenceGrid,
  arms: readonly GalaxyCurve[],
  minRow: number,
): TraceProposal[] {
  const onImage = [
    { grid: gaussianBlur(side.contrast, 3), reach: 8 },
    { grid: gaussianBlur(side.contrast, 1.5), reach: 4 },
  ];
  const onHeat = [
    { grid: gaussianBlur(evidence.arm, 3), reach: 6 },
    { grid: gaussianBlur(evidence.arm, 1.5), reach: 3 },
  ];
  // Heat whose crest tangent agrees with the path's slope counts in full, across it half.
  const heatBank = TRACE_SLOPES.map((slope) => {
    const tilt = Math.atan(slope / TRACE_STRIDE);
    const c = Math.cos(2 * tilt);
    const s = Math.sin(2 * tilt);
    return evidence.arm.map(
      (v, i) =>
        HEAT_GAIN * v * (0.5 + 0.5 * Math.max(0, c * evidence.cos2[i]! + s * evidence.sin2[i]!)),
    );
  });
  const found = (
    source: 'ridge' | 'heat',
    rewards: Float32Array,
    bank: readonly Float32Array[],
    passes: typeof onImage,
  ): TraceProposal[] =>
    candidatePaths(rewards, minRow).map((path) => {
      const { columns, rows } = candidateFromPath(path, bank, passes);
      return { source, columns, rows, significance: 0 };
    });
  const unitNoise = new Float64Array(TRACE_ROWS).fill(1);
  return [
    ...side.sets.flatMap(({ bank, rewards }) => found('ridge', rewards, bank, onImage)),
    ...found('heat', segmentRewards(heatBank, unitNoise), heatBank, onHeat),
    ...arms.flatMap((curve) => linkedProposal(curve, side.sense) ?? []),
  ];
}
