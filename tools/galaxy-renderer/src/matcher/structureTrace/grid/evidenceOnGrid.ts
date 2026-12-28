import type { GalaxyArmEvidence } from '../../../../@types/matcher/GalaxyArmEvidence';
import type { TraceEvidenceGrid } from '../../../../@types/matcher/TraceEvidenceGrid';
import { sampleWrapped } from '../../learnedTrace/link/sampleWrapped';
import { TRACE_COLUMNS, TRACE_ROWS, TRACE_STEP } from '../structureTrace.constants';
import { evidenceCell } from './evidenceCell';

/** Resamples the network's cells onto the tracer's grid. */
export function evidenceOnGrid(
  evidence: GalaxyArmEvidence,
  excluded: Uint8Array,
): TraceEvidenceGrid {
  const { width } = evidence;
  const resample = (plane: Float32Array): Float32Array => {
    const out = new Float32Array(TRACE_ROWS * TRACE_COLUMNS);
    for (let row = 0; row < TRACE_ROWS; row++) {
      const lnRadius = (row - (TRACE_ROWS - 1)) * TRACE_STEP;
      for (let col = 0; col < TRACE_COLUMNS; col++) {
        const { x, y } = evidenceCell(col * TRACE_STEP, lnRadius, width);
        // Inside the network's smallest radius it saw nothing.
        if (y >= -1) out[row * TRACE_COLUMNS + col] = sampleWrapped(plane, width, x, y);
      }
    }
    return out;
  };
  const arm = resample(evidence.arm);
  const spur = resample(evidence.spur);
  const cos2 = resample(evidence.cos2);
  const sin2 = resample(evidence.sin2);
  for (let i = 0; i < arm.length; i++) {
    if (excluded[i]) arm[i] = spur[i] = 0;
    const length = Math.hypot(cos2[i]!, sin2[i]!) || 1;
    cos2[i]! /= length;
    sin2[i]! /= length;
  }
  return { arm, spur, cos2, sin2 };
}
