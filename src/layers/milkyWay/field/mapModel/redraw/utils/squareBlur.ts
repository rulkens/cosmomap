/** The mean within `sigma` disc radii each way of every cell of a square map over -1..1. */
export function squareBlur(
  values: Float32Array,
  side: number,
  sigma: number,
): Float32Array<ArrayBuffer> {
  const half = Math.round((sigma * side) / 2);
  const sums = new Float64Array(side + 1);
  const pass = (from: Float32Array, step: number, line: number) => {
    const out = new Float32Array(from.length);
    for (let at = 0; at < side; at++) {
      const first = at * line;
      for (let i = 0; i < side; i++) sums[i + 1] = sums[i]! + from[first + i * step]!;
      for (let i = 0; i < side; i++) {
        const [low, high] = [Math.max(0, i - half), Math.min(side, i + half + 1)];
        out[first + i * step] = (sums[high]! - sums[low]!) / (high - low);
      }
    }
    return out;
  };
  return pass(pass(values, 1, side), side, 1);
}
