import {
  TRACE_ROWS,
  TRACE_SEGMENTS,
  TRACE_SENSE_MIN_SLOPE,
  TRACE_SLOPES,
} from '../structureTrace.constants';
import { bestPath } from './bestPath';
import { maskPath } from './maskPath';

/**
 * Total score of the three best clearly winding paths. Judged on whole curves: a sum of filter
 * responses is won by the short, steep feathers of a dust map.
 */
export function windingScore(rewards: Float32Array): number {
  const work = rewards.slice();
  const flat = TRACE_SLOPES.findIndex((slope) => slope >= TRACE_SENSE_MIN_SLOPE);
  work.fill(-99, 0, flat * TRACE_ROWS * TRACE_SEGMENTS);
  let total = 0;
  for (let n = 0; n < 3; n++) {
    const { score, steps } = bestPath(work);
    total += score;
    if (steps.length === 0) break;
    maskPath(work, steps);
  }
  return total;
}
