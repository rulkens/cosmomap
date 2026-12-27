/** The first index whose running total reaches `wanted`: a draw by weight. */
export function cumulativeIndexOf(cumulative: Float64Array, wanted: number): number {
  let low = 0;
  let high = cumulative.length - 1;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (cumulative[mid]! < wanted) low = mid + 1;
    else high = mid;
  }
  return low;
}
