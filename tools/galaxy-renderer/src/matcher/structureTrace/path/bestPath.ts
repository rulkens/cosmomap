import type { TracePath } from '../../../../@types/matcher/TracePath';
import type { TracePathStep } from '../../../../@types/matcher/TracePathStep';
import {
  TRACE_ROWS,
  TRACE_SEGMENTS,
  TRACE_SLOPE_CHANGE_COST,
  TRACE_SLOPES,
  TRACE_TURNS,
} from '../structureTrace.constants';

// Read once: the test runner turns every use of an import into a getter call, too slow here.
const ROWS = TRACE_ROWS;
const SLOPES = TRACE_SLOPES;
const SEGMENTS = TRACE_SEGMENTS;
const SLOPE_CHANGE_COST = TRACE_SLOPE_CHANGE_COST;

/**
 * The highest-scoring run of segments, by dynamic programming over (row, slope) with free
 * ends. A gap costs its negative reward, so a path bridges it when the far side pays more.
 */
export function bestPath(rewards: Float32Array): TracePath {
  const slopes = SLOPES.length;
  const columns = SEGMENTS * TRACE_TURNS;
  let ending = new Float64Array(slopes * ROWS);
  let next = new Float64Array(slopes * ROWS);
  // Per cell: the slope change that led here, or -1 where the path starts.
  const back = new Int8Array(columns * slopes * ROWS);
  let best = 0;
  let bestAt = -1;
  for (let k = 0; k < columns; k++) {
    next.fill(0);
    const segment = k % SEGMENTS;
    for (let s = 0; s < slopes; s++) {
      const rise = SLOPES[s]!;
      for (let row = Math.max(0, -rise); row < ROWS - Math.max(0, rise); row++) {
        let prior = 0;
        let from = -1;
        for (let d = -2; d <= 2; d++) {
          if (s + d < 0 || s + d >= slopes) continue;
          const value = ending[(s + d) * ROWS + row]! - SLOPE_CHANGE_COST * d * d;
          if (value > prior) {
            prior = value;
            from = d + 2;
          }
        }
        const total = prior + rewards[(s * ROWS + row) * SEGMENTS + segment]!;
        const end = s * ROWS + row + rise;
        next[end] = total;
        back[k * slopes * ROWS + s * ROWS + row] = from;
        if (total > best) {
          best = total;
          bestAt = k * slopes * ROWS + end;
        }
      }
    }
    [ending, next] = [next, ending];
  }

  const steps: TracePathStep[] = [];
  if (bestAt >= 0) {
    let k = Math.floor(bestAt / (slopes * ROWS));
    let slope = Math.floor((bestAt % (slopes * ROWS)) / ROWS);
    let end = bestAt % ROWS;
    for (; k >= 0; k--) {
      const row = end - SLOPES[slope]!;
      steps.push({ segment: k, row, slope });
      const from = back[k * slopes * ROWS + slope * ROWS + row]!;
      if (from < 0) break;
      slope += from - 2;
      end = row;
    }
  }
  return { score: best, steps: steps.reverse() };
}
