/** Each sample averaged with its neighbours, weighted 1:2:1. */
export function smoothed(values: readonly number[]): number[] {
  return values.map((v, i) => (values[i - 1] ?? v) * 0.25 + v * 0.5 + (values[i + 1] ?? v) * 0.25);
}
