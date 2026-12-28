import { medianFilter1d } from '../medianFilter1d';
import { quantileOf } from '../../../../../utils/math/quantileOf';
import { smooth1d } from '../smooth1d';
import { TRACE_COLUMNS, TRACE_ROWS } from '../structureTrace.constants';

/** Typical response magnitude per row, from an arm-free bank; responses are divided by it. */
export function rowNoiseScale(bank: readonly Float32Array[], excluded?: Uint8Array): Float64Array {
  const medians = new Float64Array(TRACE_ROWS);
  const values = new Float64Array(bank.length * TRACE_COLUMNS);
  for (let row = 0; row < TRACE_ROWS; row++) {
    bank.forEach((plane, k) => {
      for (let col = 0; col < TRACE_COLUMNS; col++)
        values[k * TRACE_COLUMNS + col] = Math.abs(plane[row * TRACE_COLUMNS + col]!);
    });
    const seen = excluded
      ? values.filter((_, i) => !excluded[row * TRACE_COLUMNS + (i % TRACE_COLUMNS)])
      : values;
    medians[row] = seen.length > 0 ? quantileOf(seen, 0.5) : 0;
  }
  const scale = smooth1d(medianFilter1d(medians, 31), 8);
  const floor = 0.15 * quantileOf(scale, 0.5) + 1e-9;
  return scale.map((v) => v + floor);
}
