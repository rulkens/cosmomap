/** Index of the cell nearest (x, y), x wrapping and y clamping. */
export function cellAt(width: number, height: number, x: number, y: number): number {
  const row = Math.min(Math.max(Math.round(y), 0), height - 1);
  return row * width + (((Math.round(x) % width) + width) % width);
}
