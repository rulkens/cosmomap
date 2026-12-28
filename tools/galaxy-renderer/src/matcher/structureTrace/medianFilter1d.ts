import { quantileOf } from '../../../../utils/math/quantileOf';

/** Running median over `size` (odd) samples, edges repeated. */
export function medianFilter1d(values: ArrayLike<number>, size: number): Float64Array {
  const n = values.length;
  const half = size >> 1;
  const window = new Float64Array(size);
  const out = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    for (let k = -half; k <= half; k++)
      window[k + half] = values[Math.min(n - 1, Math.max(0, i + k))]!;
    out[i] = quantileOf(window, 0.5);
  }
  return out;
}
