/** A square grid over -1..1 as a function of place, read between its cells' centres. */
export function sampleSquare(
  values: ArrayLike<number>,
  side: number,
): (x: number, z: number) => number {
  const place = (v: number) => Math.min(side - 1, Math.max(0, ((v + 1) / 2) * side - 0.5));
  return (x, z) => {
    const [column, row] = [place(x), place(z)];
    const [left, top] = [
      Math.min(side - 2, Math.floor(column)),
      Math.min(side - 2, Math.floor(row)),
    ];
    const [u, v] = [column - left, row - top];
    const at = top * side + left;
    const high = values[at]! + (values[at + 1]! - values[at]!) * u;
    const low = values[at + side]! + (values[at + side + 1]! - values[at + side]!) * u;
    return high + (low - high) * v;
  };
}
