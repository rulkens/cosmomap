import type { TraceCandidatePath } from '../../../../@types/matcher/TraceCandidatePath';
import { medianFilter1d } from '../medianFilter1d';
import {
  TRACE_BASELINE,
  TRACE_MIN_PATH_SCORE,
  TRACE_PATHS,
  TRACE_ROWS,
  TRACE_SEGMENTS,
  TRACE_TRIM_RESPONSE,
} from '../structureTrace.constants';
import { bestPath } from './bestPath';
import { maskPath } from './maskPath';

/**
 * Every path worth judging, strongest first, with weak ends trimmed off. Generous on purpose:
 * which stretches are arms is decided node by node afterwards.
 */
export function candidatePaths(rewards: Float32Array, minRow: number): TraceCandidatePath[] {
  const work = rewards.slice();
  const found: TraceCandidatePath[] = [];
  for (let n = 0; n < TRACE_PATHS; n++) {
    const { score, steps } = bestPath(work);
    if (steps.length === 0 || score < TRACE_MIN_PATH_SCORE) break;
    maskPath(work, steps);
    const path = steps.slice(0, 2 * TRACE_SEGMENTS).map((step) => ({
      ...step,
      response:
        rewards[
          (step.slope * TRACE_ROWS + step.row) * TRACE_SEGMENTS + (step.segment % TRACE_SEGMENTS)
        ]! + TRACE_BASELINE,
    }));
    const steady = medianFilter1d(
      path.map((p) => p.response),
      5,
    );
    const good = path.map((p, i) => steady[i]! >= TRACE_TRIM_RESPONSE && p.row >= minRow);
    const first = good.indexOf(true);
    const last = good.lastIndexOf(true);
    if (first >= 0 && last > first) found.push(path.slice(first, last + 1));
  }
  return found;
}
