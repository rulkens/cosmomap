/**
 * The mean within `sigma` disc radii each way of every cell of a polar map with rings at `radii`.
 */
export function polarBlur(
  values: Float32Array,
  radii: ArrayLike<number>,
  sigma: number,
): Float32Array<ArrayBuffer> {
  const rings = radii.length;
  const columns = values.length / rings;
  const around = new Float32Array(values.length);
  const sums = new Float64Array(2 * columns + 1);
  for (let ring = 0; ring < rings; ring++) {
    const first = ring * columns;
    const half = Math.min(
      (columns >> 1) - 1,
      Math.round((sigma * columns) / (2 * Math.PI * radii[ring]!)),
    );
    for (let i = 0; i < 2 * columns; i++) sums[i + 1] = sums[i]! + values[first + (i % columns)]!;
    for (let column = 0; column < columns; column++) {
      const from = (column - half + columns) % columns;
      around[first + column] = (sums[from + 2 * half + 1]! - sums[from]!) / (2 * half + 1);
    }
  }
  const down = new Float64Array(values.length + columns);
  for (let i = 0; i < values.length; i++) down[i + columns] = down[i]! + around[i]!;
  const out = new Float32Array(values.length);
  for (let ring = 0, from = 0, to = 0; ring < rings; ring++) {
    while (radii[from]! < radii[ring]! - sigma) from++;
    while (to < rings && radii[to]! <= radii[ring]! + sigma) to++;
    for (let column = 0; column < columns; column++) {
      out[ring * columns + column] =
        (down[to * columns + column]! - down[from * columns + column]!) / (to - from);
    }
  }
  return out;
}
