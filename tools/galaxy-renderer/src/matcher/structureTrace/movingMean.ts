/** Running mean over `size` samples, edges repeated. */
export function movingMean(values: ArrayLike<number>, size: number): Float64Array {
  const n = values.length;
  const half = size >> 1;
  return Float64Array.from({ length: n }, (_, i) => {
    let sum = 0;
    for (let k = i - half; k < i - half + size; k++)
      sum += values[Math.min(n - 1, Math.max(0, k))]!;
    return sum / size;
  });
}
