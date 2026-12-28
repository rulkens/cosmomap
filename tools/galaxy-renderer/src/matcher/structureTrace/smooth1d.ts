/** Gaussian smoothing truncated at 4 sigma, edges repeated. */
export function smooth1d(values: ArrayLike<number>, sigma: number): Float64Array {
  const n = values.length;
  const reach = Math.floor(4 * sigma + 0.5);
  const kernel = new Float64Array(2 * reach + 1);
  let total = 0;
  for (let k = -reach; k <= reach; k++)
    total += kernel[k + reach] = Math.exp(-0.5 * (k / sigma) ** 2);
  const out = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let sum = 0;
    for (let k = -reach; k <= reach; k++)
      sum += kernel[k + reach]! * values[Math.min(n - 1, Math.max(0, i + k))]!;
    out[i] = sum / total;
  }
  return out;
}
