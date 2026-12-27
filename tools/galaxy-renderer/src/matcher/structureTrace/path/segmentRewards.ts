import {
  TRACE_BASELINE,
  TRACE_ROWS,
  TRACE_SEGMENTS,
  TRACE_SLOPES,
  TRACE_STRIDE,
} from '../structureTrace.constants';
import { sampleGrid } from '../grid/sampleGrid';

/**
 * Mean response along every candidate segment, in row noise units, minus the baseline:
 * `reward[(slope * rows + startRow) * segments + segment]`.
 */
export function segmentRewards(bank: readonly Float32Array[], noise: Float64Array): Float32Array {
  const rewards = new Float32Array(TRACE_SLOPES.length * TRACE_ROWS * TRACE_SEGMENTS);
  const scaled = new Float32Array(bank[0]!.length);
  const columns = TRACE_SEGMENTS * TRACE_STRIDE;
  let i = 0;
  TRACE_SLOPES.forEach((slope, k) => {
    bank[k]!.forEach((v, cell) => (scaled[cell] = v / noise[Math.floor(cell / columns)]!));
    for (let row = 0; row < TRACE_ROWS; row++) {
      for (let segment = 0; segment < TRACE_SEGMENTS; segment++, i++) {
        if (row + slope < 0 || row + slope >= TRACE_ROWS) {
          rewards[i] = -99;
          continue;
        }
        let sum = 0;
        for (let t = 0; t < TRACE_STRIDE; t++) {
          const y = row + (slope * (t + 0.5)) / TRACE_STRIDE;
          sum += sampleGrid(scaled, y, segment * TRACE_STRIDE + t);
        }
        rewards[i] = sum / TRACE_STRIDE - TRACE_BASELINE;
      }
    }
  });
  return rewards;
}
